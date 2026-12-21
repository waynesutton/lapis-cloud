// Run with node --test scripts/google-login.test.mjs. No network or real credentials.
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

const vite = await createServer({
  configFile: false,
  appType: "custom",
  server: { middlewareMode: true, hmr: false, watch: null },
});
after(() => vite.close());
const email = "owner@example.org";
process.env.ALLOWED_EMAILS = email + ",second@example.org";
process.env.SITE_URL = "https://app.example.org";
delete process.env.ALLOW_PASSWORD_SIGNUP;
delete process.env.PASSWORD_SETUP_CODE;
const { createGoogleUser, onSignIn } = await vite.ssrLoadModule("/convex/users.ts");
const { signUp } = await vite.ssrLoadModule("/convex/access.ts");
const { startSignInWithGoogle } = await vite.ssrLoadModule("/convex/auth.ts");
function google(overrides = {}) {
  return { name: "google", profile: { email, emailVerified: true, ...overrides } };
}

test("reject unverified, absent and unapproved addresses before any database calls", async () => {
  for (const profile of [{ emailVerified: false }, { email: undefined }, { email: "other@example.org" }]) {
    await assert.rejects(createGoogleUser._handler({}, { method: google(profile) }), /Not allowed/);
  }
});

test("link a verified Google email to the existing password account", async () => {
  const ctx = {
    runQuery: async (_, args) => {
      assert.equal(args.username, email);
      return "original";
    },
    db: { normalizeId: (_, id) => id },
  };
  assert.equal(await createGoogleUser._handler(ctx, { method: google({ email: email.toUpperCase() }) }), "original");
});

test("create one Google-only user and reject another subject claiming the same email", async () => {
  let row = null;
  const ctx = {
    runQuery: async () => null,
    db: {
      query: () => ({ withIndex: () => ({ unique: async () => row }) }),
      insert: async (_, fields) => { row = fields; return "new"; },
    },
  };
  const method = google();
  assert.equal(await createGoogleUser._handler(ctx, { method }), "new");
  assert.deepEqual(row, { googleEmail: email });
  await onSignIn._handler(ctx, { method, userId: "new" });
  await assert.rejects(createGoogleUser._handler(ctx, { method }), /Not allowed/);
});

test("returning Google account must still have the same verified email", async () => {
  const ctx = { runQuery: async () => email };
  for (const profile of [{ emailVerified: false }, { email: "second@example.org" }]) {
    await assert.rejects(onSignIn._handler(ctx, { method: google(profile), userId: "original" }), /Not allowed/);
  }
  await onSignIn._handler(ctx, { method: google(), userId: "original" });
});

test("both login methods reject a removed address", async () => {
  const ctx = { runQuery: async () => "removed@example.org" };
  for (const method of [google(), { name: "usernamePassword", profile: {} }]) {
    await assert.rejects(onSignIn._handler(ctx, { method, userId: "original" }), /Not allowed/);
  }
});

test("knowing an approved email does not permit password registration", async () => {
  const result = await signUp._handler({}, { username: email, password: "" });
  assert.equal(result.userError.error, "NOT_ALLOWED");
});

test("Google cannot redirect to another site", async () => {
  await assert.rejects(startSignInWithGoogle._handler({}, { redirectTo: "https://app.example.org.example.com/" }), /allowedRedirectOrigins/);
});

test("sign-in options hide Google when it is off or unset and show sign-up only when opened", async () => {
  const { signInOptions } = await vite.ssrLoadModule("/convex/access.ts");
  const saved = { id: process.env.AUTH_GOOGLE_CLIENT_ID, secret: process.env.AUTH_GOOGLE_CLIENT_SECRET };
  try {
    process.env.AUTH_GOOGLE_CLIENT_ID = "off";
    process.env.AUTH_GOOGLE_CLIENT_SECRET = "off";
    assert.deepEqual(await signInOptions._handler({}, {}), { google: false, passwordSignUp: false });
    process.env.ALLOW_PASSWORD_SIGNUP = "true";
    assert.equal((await signInOptions._handler({}, {})).passwordSignUp, false);
    const setupCode = crypto.randomUUID();
    process.env.PASSWORD_SETUP_CODE = setupCode;
    for (const supplied of [undefined, crypto.randomUUID(), setupCode]) {
      const result = await signUp._handler({}, { username: email, password: "", setupCode: supplied });
      assert.equal(result.userError.error, supplied === setupCode ? "PASSWORD_TOO_SHORT" : "NOT_ALLOWED");
    }
    assert.deepEqual(await signInOptions._handler({}, {}), { google: false, passwordSignUp: true });
    delete process.env.AUTH_GOOGLE_CLIENT_ID;
    assert.equal((await signInOptions._handler({}, {})).google, false);
  } finally {
    delete process.env.ALLOW_PASSWORD_SIGNUP;
    delete process.env.PASSWORD_SETUP_CODE;
    for (const [k, v] of [["AUTH_GOOGLE_CLIENT_ID", saved.id], ["AUTH_GOOGLE_CLIENT_SECRET", saved.secret]]) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});

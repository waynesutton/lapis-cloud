import { defineApp } from "convex/server";
import auth from "@convex-dev/auth/convex.config.js";
import authGoogle from "@convex-dev/auth/components/google/convex.config.js";
import authPassword from "@convex-dev/auth/components/password/convex.config.js";
import authUsername from "@convex-dev/auth/components/username/convex.config.js";
import mcp from "@convex-dev/mcp/convex.config.js";
import staticHosting from "@convex-dev/static-hosting/convex.config";
import { v } from "convex/values";

// No httpPrefix here: agents look for sign-in details at /.well-known, so
// convex/http.ts owns the root. It adds /api to device routes itself and hands
// every other path to the static site.
const app = defineApp({
  env: {
    // Comma-separated emails allowed to sign up and sign in. Set it on the
    // deployment (never in code). Required: a deploy without it fails.
    ALLOWED_EMAILS: v.string(),
    // Google login. The Google component needs both values to deploy, so a
    // password-only fork sets both to the word "off" (see README).
    AUTH_GOOGLE_CLIENT_ID: v.string(),
    AUTH_GOOGLE_CLIENT_SECRET: v.string(),
    // Frontend origin. Required for Google login; also used in alert emails.
    SITE_URL: v.optional(v.string()),
    // Opens password sign-up for allowlisted emails. Turn it on to create
    // your account, then remove it.
    PASSWORD_SETUP_CODE: v.optional(v.string()),
    ALLOW_PASSWORD_SIGNUP: v.optional(v.literal("true")),
    // Optional per-file upload cap in bytes. Default 10 MB.
    MAX_FILE_BYTES: v.optional(v.string()),
    // Optional Resend credentials for email alerts. In-app alerts work without them.
    RESEND_API_KEY: v.optional(v.string()),
    RESEND_FROM: v.optional(v.string()),
  },
});
app.use(auth);
app.use(authPassword);
app.use(authUsername);
app.use(authGoogle, {
  httpPrefix: "/oauth/google",
  env: {
    CLIENT_ID: app.env.AUTH_GOOGLE_CLIENT_ID,
    CLIENT_SECRET: app.env.AUTH_GOOGLE_CLIENT_SECRET,
  },
});
app.use(mcp);
app.use(staticHosting);

export default app;

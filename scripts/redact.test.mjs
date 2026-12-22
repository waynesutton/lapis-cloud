// The Lapis (Python) and the server (TypeScript) must hide exactly the same text.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, chmodSync, statSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { after } from "node:test";
import { createServer } from "vite";

const vite = await createServer({ configFile: false, appType: "custom", server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
after(() => vite.close());
const { redactSecrets } = await vite.ssrLoadModule("/convex/lib/redact.ts");
const python = (code, input = "", env = {}) =>
  execFileSync("python3", ["-B", "-c", `import sys, json; sys.path.insert(0, "device")\n${code}`], { input, env: { ...process.env, ...env }, encoding: "utf8" });

// Built at run time so nothing that looks like a key is stored in the repo.
const fill = (n) => "a1B2".repeat(n).slice(0, n);
const secrets = {
  provider: "sk-" + fill(24),
  device: "lps_" + fill(32),
  github: "ghp" + "_" + fill(36),
  aws: "AKIA" + "A1B2".repeat(4),
};
const hidden = [
  ...Object.values(secrets).map((s) => `here it is ${s} ok`),
  `Authorization: Bearer ${fill(20)}`,
  `const apiKey = "${fill(12)}";`,
  `{"client_secret": "${fill(12)}"}`,
  `https://example.org/?access_token=${fill(12)}&page=2`,
  `  export MY_API_KEY=${fill(12)}`,
  `note\nDB_PASSWORD: ${fill(12)}\nend`,
  `-----BEGIN ${"PRIVATE"} KEY-----\n${fill(40)}`,
];
const kept = [
  "How many tokens does this use?",
  "type A = { token: string; password: string }",
  "apiKey: process.env.API_KEY",
  'token = "$TOKEN"',
  "Reset my password, please. 12345678",
  'secret: "[REDACTED]"',
];

test("secrets are hidden and ordinary text is untouched", () => {
  for (const text of hidden) {
    const out = redactSecrets(text);
    assert.match(out, /\[REDACTED\]/);
    assert.doesNotMatch(out, /a1B2/);
    assert.equal(redactSecrets(out), out);
  }
  for (const text of kept) assert.equal(redactSecrets(text), text);
});

test("Python and TypeScript agree", () => {
  const all = [...hidden, ...kept, hidden.join("\n"), kept.join("\n") + hidden.join(" ")];
  const out = JSON.parse(python("import lapis_common as l; print(json.dumps([l.redact_text(t) for t in json.load(sys.stdin)]))", JSON.stringify(all)));
  assert.deepEqual(out, all.map((t) => redactSecrets(t)));
});

test("dense text stays fast", () => {
  const dense = "aB3_".repeat(100_000);
  let start = performance.now();
  redactSecrets(dense);
  assert.ok(performance.now() - start < 3000);
  start = performance.now();
  python("import lapis_common as l; l.redact_text(sys.stdin.read())", dense);
  assert.ok(performance.now() - start < 5000);
});

test("push.py filters chat titles and text before upload", () => {
  const doc = { sessions: [{ id: "s", title: secrets.github, created_at: 1, updated_at: 1 }], messages: [{ session_id: "s", seq: 0, role: "user", text: secrets.provider, created_at: 1 }] };
  const out = python('import push; print(json.dumps(push.normalize(json.load(sys.stdin), "t")))', JSON.stringify(doc));
  assert.doesNotMatch(out, /a1B2/);
});

test("the sync folder closes to other accounts and keeps its group", (t) => {
  const home = mkdtempSync(join(tmpdir(), "lapis-perm-"));
  t.after(() => rmSync(home, { recursive: true }));
  mkdirSync(join(home, "outbox"));
  chmodSync(home, 0o775);
  python('import lapis_common as l; l.write_json(l.sync_home() / "task-commands.json", {}); l.Client()', "", {
    LAPIS_SYNC_HOME: home, CONVEX_HTTP_URL: "https://example.org", LAPIS_SYNC_TOKEN: "unused",
  });
  assert.equal(statSync(home).mode & 0o777, 0o770);
  assert.equal(statSync(join(home, "task-commands.json")).mode & 0o007, 0);
});

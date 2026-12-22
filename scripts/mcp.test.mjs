// Run with node --test scripts/mcp.test.mjs. The live flow is in scripts/mcp-e2e.mjs.
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

const vite = await createServer({ configFile: false, appType: "custom", server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
after(() => vite.close());
process.env.ALLOWED_EMAILS = "owner@example.org";
process.env.SITE_URL = "https://app.example.org/";
process.env.CONVEX_SITE_URL = "https://example.convex.site";
const { mcp } = await vite.ssrLoadModule("/convex/mcp.ts");
const { listChats } = await vite.ssrLoadModule("/convex/mcpTools.ts");
const { default: router } = await vite.ssrLoadModule("/convex/http.ts");

test("every tool is read-only, scoped and declares what it returns", () => {
  assert.deepEqual(mcp.lint(), []);
  for (const [name, tool] of Object.entries(mcp.options.tools)) {
    assert.equal(tool.annotations.readOnlyHint, true, name);
    assert.ok(tool.returns && tool.scope, name);
  }
  assert.equal(mcp.options.consentUrl, "https://app.example.org/connect");
});

test("device API keeps its URLs and discovery sits at the root", () => {
  const path = (p, method = "GET") => router.lookup(p, method)?.[2];
  for (const [p, method] of [["/api/health"], ["/api/sync/ingest", "POST"], ["/api/sync/restore/file"], ["/mcp", "POST"], ["/.well-known/oauth-authorization-server"]]) {
    assert.equal(path(p, method), p);
  }
  assert.equal(path("/api/unknown"), "/api/*");
  assert.equal(path("/docs/gallery"), "/*");
});

test("a query refuses a missing scope or a removed account", async () => {
  const user = { userId: "u1", scopes: ["device:read"], connectionId: "c1" };
  const ctx = { runQuery: async () => "removed@example.org" };
  await assert.rejects(listChats._handler(ctx, { user }), /doesn't include chats:read/);
  await assert.rejects(listChats._handler(ctx, { user: { ...user, scopes: ["chats:read"] } }), /Not allowed/);
});

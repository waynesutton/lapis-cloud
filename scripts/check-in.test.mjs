// Exercise the actual HTTP handlers and device functions against an in-memory device.
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createServer } from "vite";
import { createHash, randomUUID } from "node:crypto";

const vite = await createServer({
  configFile: false,
  appType: "custom",
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
});
after(() => vite.close());
process.env.ALLOWED_EMAILS = "owner@example.org";
process.env.CONVEX_SITE_URL = "https://example.org";
const { default: router } = await vite.ssrLoadModule("/convex/http.ts");
const { authenticate, checkInDue, requestCheckIn } = await vite.ssrLoadModule("/convex/devices.ts");
const { isLate } = await vite.ssrLoadModule("/src/lib/schedule.ts");
const reading = {
  totalBytes: 1038863765504,
  usedBytes: 3176968192,
  availableBytes: 1033821638656,
  ssdBytes: 1000204886016,
};
function fixture() {
  const credential = randomUUID();
  const device = {
    _id: "one",
    slug: "one",
    tokenHash: createHash("sha256").update(credential).digest("hex"),
    cursor: 203,
    lastSyncAt: 5,
    status: "error",
    lastError: "Existing upload error",
  };
  const ctx = {
    auth: { getUserIdentity: async () => ({ subject: "owner|session" }) },
    db: {
      query: () => ({
        withIndex: (_, select) => ({
          unique: async () => (select({ eq: (key, value) => device[key] === value }) ? device : null),
        }),
      }),
      patch: async (table, id, updates) => {
        assert.equal(table, "devices");
        assert.equal(id, device._id);
        Object.assign(device, updates);
      },
    },
    runQuery: (_, args) => (args.tokenHash ? checkInDue._handler(ctx, args) : "owner@example.org"),
    runMutation: (_, args) => authenticate._handler(ctx, args),
  };
  const call = (body, token = credential) => {
    const method = body ? "POST" : "GET";
    const [action] = router.lookup("/api/sync/check-in", method);
    return action._handler(
      ctx,
      new Request("https://example.org/api/sync/check-in", {
        method,
        headers: token ? { Authorization: "Bearer " + token } : {},
        body: JSON.stringify(body),
      }),
    );
  };
  return { device, ctx, call };
}

test("first report, read-only polls and automatic 15 minute cadence", async () => {
  const { device, ctx, call } = fixture();
  assert.deepEqual(await (await call()).json(), { due: true, request: null });
  assert.equal(device.lastSeenAt, undefined);
  assert.equal((await call({ ...reading, request: null })).status, 200);
  const previous = structuredClone(device);
  assert.equal((await (await call()).json()).due, false);
  assert.deepEqual(device, previous);
  const due = await checkInDue._handler(ctx, { tokenHash: device.tokenHash, now: device.storage.reportedAt + 900000 });
  assert.equal(due.due, true);
  assert.equal(device.storage.ssdBytes, reading.ssdBytes);
  assert.equal(device.lastSyncAt, 5);
  assert.equal(device.cursor, 203);
  assert.equal(device.status, "error");
  assert.equal(device.lastError, "Existing upload error");
  assert.equal(isLate("1d", device.lastSyncAt, device.lastSeenAt), true);
});

test("owner requests coalesce and only a matching response clears a request", async () => {
  const { device, ctx, call } = fixture();
  const request = () => requestCheckIn._handler(ctx, { deviceId: "one" });
  await request();
  const pending = device.refreshRequestedAt;
  assert.ok(pending);
  await request();
  assert.equal(device.refreshRequestedAt, pending);
  assert.equal(device.lastSeenAt, undefined);
  await call({ ...reading, request: null });
  assert.equal(device.refreshRequestedAt, pending);
  const { due, request: stamp } = await (await call()).json();
  assert.ok(due);
  assert.equal(stamp, pending);
  await new Promise((resolve) => setTimeout(resolve, 5));
  const res = await call({ ...reading, ssdBytes: undefined, request: stamp });
  assert.equal(res.status, 200);
  assert.equal(device.refreshRequestedAt, undefined);
  assert.equal(device.storage.ssdBytes, undefined);
});

test("unknown, unauthenticated and revoked devices cannot request or post a reading", async () => {
  const { device, ctx, call } = fixture();
  for (const token of ["", randomUUID()]) {
    assert.equal((await call(undefined, token)).status, 401);
    assert.equal((await call({ ...reading, request: null }, token)).status, 401);
  }
  await assert.rejects(requestCheckIn._handler(ctx, { deviceId: "two" }));
  device.revokedAt = 1;
  await assert.rejects(requestCheckIn._handler(ctx, { deviceId: "one" }));
  assert.equal((await call()).status, 401);
  assert.equal((await call({ ...reading, request: null })).status, 401);
  assert.equal(device.lastSeenAt, undefined);
  delete device.revokedAt;
  ctx.auth.getUserIdentity = async () => null;
  await assert.rejects(requestCheckIn._handler(ctx, { deviceId: "one" }));
});

test("reject impossible sizes without touching sync errors or accepting arbitrary metadata", async () => {
  const { device, call } = fixture();
  for (const values of [
    { usedBytes: -1 },
    { totalBytes: 3 },
    { availableBytes: "1" },
    { ssdBytes: 0 },
    { usedBytes: 1.5 },
    { request: "now" },
  ]) {
    assert.equal((await call({ ...reading, request: null, ...values })).status, 422);
  }
  assert.equal(device.lastSeenAt, undefined);
  assert.equal(device.lastError, "Existing upload error");
  await call({ ...reading, request: null, serial: "ignored" });
  assert.equal(device.storage.serial, undefined);
});

test("device timer is silent, skips idle polls and only posts byte counts", () => {
  const output = execFileSync("python3", [
    "-B",
    "-c",
    `
import sys
sys.path.insert(0, "device")
import checkin
from unittest.mock import Mock
client = Mock()
client.get.return_value = {"due": False, "request": None}
checkin.check_in(client)
client.post.assert_not_called()
client.get.return_value = {"due": True, "request": 123}
checkin.storage_reading = lambda: {"totalBytes": 500, "usedBytes": 30, "availableBytes": 465}
checkin.check_in(client)
client.post.assert_called_once_with("/sync/check-in", {"request":123, "totalBytes":500,"usedBytes":30,"availableBytes":465})
`,
  ]);
  assert.equal(output.length, 0);
});

test("device credentials stay on the original request", () => {
  execFileSync("python3", ["-B", "-c", `
import urllib.request
from unittest.mock import patch
from lapis_common import Client
from secrets import token_urlsafe
with patch("urllib.request.urlopen") as send:
    send.return_value.__enter__.return_value.status = 200
    credential = token_urlsafe()
    client = Client.__new__(Client)
    client.timeout = 1
    client._once("GET", "https://example.org/", None, {"Authorization": credential})
    req = send.call_args[0][0]
    assert req.get_header("Authorization") == credential
    redirect = urllib.request.HTTPRedirectHandler().redirect_request(req, None, 302, "", {}, "https://example.net/")
    assert not redirect.has_header("Authorization")
`], { cwd: "device" });
});

test("the device limit says how long to wait", async () => {
  const { device, call } = fixture();
  Object.assign(device, { rateWindowStart: Date.now(), rateCount: 120 });
  const res = await call({ ...reading, request: null });
  assert.equal(res.status, 429);
  assert.equal(res.headers.get("Retry-After"), "60");
});

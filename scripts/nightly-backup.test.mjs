// The timer fires every night. These rules decide whether that night uploads or alerts.
import assert from "node:assert/strict";
import test, { after } from "node:test";
import { createServer } from "vite";

const vite = await createServer({ configFile: false, appType: "custom", server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
after(() => vite.close());
const { filesDue, filesLateDays } = await vite.ssrLoadModule("/convex/lib/schedule.ts");
const HOUR = 3_600_000;
const now = 1000 * 24 * HOUR;
const nights = (device, startHoursAgo = 0) => {
  let last = now - startHoursAgo * HOUR;
  const ran = [];
  // Timer jitter is up to 15 minutes either way of a day.
  for (let n = 1; n <= 14; n++) {
    const at = now + n * 24 * HOUR + (n % 2 ? -0.25 : 0.25) * HOUR;
    if (filesDue(device, last, at)) {
      ran.push(n);
      last = at;
    }
  }
  return ran;
};

test("each frequency runs on the right nights", () => {
  assert.equal(nights({}).length, 14);
  assert.deepEqual(nights({ filesEvery: "3d" }), [3, 6, 9, 12]);
  assert.deepEqual(nights({ filesEvery: "1w" }), [7, 14]);
  assert.deepEqual(nights({ filesOff: true, filesEvery: "1d" }), []);
});

test("a first backup and an afternoon backup both lead to a run that night", () => {
  assert.equal(filesDue({}, undefined, now), true);
  assert.equal(filesDue({}, now - 10 * HOUR, now), true);
  assert.equal(filesDue({}, now - 1 * HOUR, now), false);
});

test("weekly backups are not late at five days, and off is never late", () => {
  assert.equal(filesLateDays({}, 5), 5);
  assert.equal(filesLateDays({ filesEvery: "1w" }, 5), 9);
  assert.equal(filesLateDays({ filesOff: true }, 5), null);
});

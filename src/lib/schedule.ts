export type SyncEvery = "30m" | "1h" | "1d" | "3d" | "1w" | "off";

export const DEFAULT_SYNC_EVERY: SyncEvery = "30m";

const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;
export const DEFAULT_STALE_DAYS = 5;

export const SYNC_OPTIONS: { value: SyncEvery; short: string; phrase: string; ms: number | null }[] = [
  { value: "30m", short: "30 min", phrase: "every 30 minutes", ms: 30 * MIN },
  { value: "1h", short: "1 hour", phrase: "every hour", ms: 60 * MIN },
  { value: "1d", short: "Daily", phrase: "once a day", ms: 24 * 60 * MIN },
  { value: "3d", short: "3 days", phrase: "every 3 days", ms: 3 * 24 * 60 * MIN },
  { value: "1w", short: "Weekly", phrase: "once a week", ms: 7 * 24 * 60 * MIN },
  { value: "off", short: "Off", phrase: "off (sync by hand)", ms: null },
];

export function syncOption(value: SyncEvery | undefined) {
  return SYNC_OPTIONS.find((o) => o.value === (value ?? DEFAULT_SYNC_EVERY))!;
}

/** True when files or settings were backed up before but not lately. Null lateDays means backups are off. */
export function isOld(ts: number | null, now: number, lateDays: number | null) {
  return ts !== null && lateDays !== null && now - ts > lateDays * DAY;
}

/** True when a device hasn't synced within the reminder window (default 5 days). */
export function isLate(
  every: SyncEvery | undefined,
  lastSyncAt: number | undefined,
  now: number,
  staleDays = DEFAULT_STALE_DAYS,
): boolean {
  if (!lastSyncAt) return false;
  if (staleDays > 0) return now - lastSyncAt > staleDays * DAY;
  const ms = syncOption(every).ms;
  if (!ms) return false;
  return now - lastSyncAt > 2 * ms + 10 * MIN;
}

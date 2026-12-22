import { v, type Infer } from "convex/values";

/** How often the Lapis scheduled task runs. Set by the owner on the site. */
export const syncEveryValidator = v.union(
  v.literal("30m"),
  v.literal("1h"),
  v.literal("1d"),
  v.literal("3d"),
  v.literal("1w"),
  v.literal("off"),
);

/** How often the nightly timer on the Lapis backs up files and settings. Unset means every night. */
export const filesEveryValidator = v.union(v.literal("1d"), v.literal("3d"), v.literal("1w"));
export type FilesEvery = Infer<typeof filesEveryValidator>;

const HOUR = 60 * 60 * 1000;
const FILES_EVERY_HOURS: Record<FilesEvery, number> = { "1d": 24, "3d": 72, "1w": 168 };

/**
 * Whether tonight's run should upload. The timer always fires at night, so 20
 * hours of slack keeps an afternoon backup from skipping the next night.
 */
export function filesDue(d: { filesOff?: boolean; filesEvery?: FilesEvery }, lastOkAt: number | undefined, now: number) {
  if (d.filesOff) return false;
  return !lastOkAt || now - lastOkAt >= (FILES_EVERY_HOURS[d.filesEvery ?? "1d"] - 20) * HOUR;
}

/** Days without a file backup before it counts as late. Null while backups are off. */
export function filesLateDays(d: { filesOff?: boolean; filesEvery?: FilesEvery }, staleDays: number) {
  if (d.filesOff) return null;
  return Math.max(staleDays, FILES_EVERY_HOURS[d.filesEvery ?? "1d"] / 24 + 2);
}

import { v } from "convex/values";

/** How often the Lapis scheduled task runs. Set by the owner on the site. */
export const syncEveryValidator = v.union(
  v.literal("30m"),
  v.literal("1h"),
  v.literal("1d"),
  v.literal("3d"),
  v.literal("1w"),
  v.literal("off"),
);

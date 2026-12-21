import { v } from "convex/values";
import { query } from "./_generated/server";
import { requireOwner } from "./lib/owner";

// Counts walk at most this many rows. Past it the UI shows "N+".
const CAP = 5000;

export const stats = query({
  args: {},
  returns: v.any(),
  handler: async (ctx) => {
    await requireOwner(ctx);
    const devices = await ctx.db.query("devices").take(100);
    const sessions = await ctx.db.query("sessions").withIndex("by_updated").order("desc").take(CAP);
    const files = await ctx.db.query("files").take(CAP);
    const live = devices.filter((d) => !d.revokedAt);
    return {
      devices: live.length,
      // Contact times can include storage reports between backups.
      lastSeenAt: live.map((d) => d.lastSeenAt ?? 0),
      sessions: sessions.length,
      messages: sessions.reduce((n, s) => n + s.messageCount, 0),
      files: files.length,
      storageBytes: files.reduce((n, f) => n + f.size, 0),
      lastSyncAt: live.reduce<number | null>((m, d) => (d.lastSyncAt && (!m || d.lastSyncAt > m) ? d.lastSyncAt : m), null),
      anyError: live.some((d) => d.status === "error"),
      capped: sessions.length === CAP || files.length === CAP,
    };
  },
});

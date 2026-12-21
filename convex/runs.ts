import { v } from "convex/values";
import { query } from "./_generated/server";
import { requireOwner } from "./lib/owner";
import { runKind } from "./schema";

export const listRecent = query({
  args: { limit: v.optional(v.number()), kind: v.optional(runKind) },
  handler: async (ctx, { limit, kind }) => {
    await requireOwner(ctx);
    const n = Math.min(Math.max(limit ?? 30, 1), 100);
    const runs = kind
      ? await ctx.db.query("runs").withIndex("by_kind_started", (q) => q.eq("kind", kind)).order("desc").take(n)
      : await ctx.db.query("runs").withIndex("by_started").order("desc").take(n);
    const names = new Map<string, string>();
    for (const r of runs) {
      if (!names.has(r.deviceId)) names.set(r.deviceId, (await ctx.db.get(r.deviceId))?.name ?? "Removed device");
    }
    return runs.map((r) => ({ ...r, deviceName: names.get(r.deviceId)! }));
  },
});

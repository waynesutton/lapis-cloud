import { v, type Infer } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { query, type QueryCtx } from "./_generated/server";
import { requireOwner } from "./lib/owner";
import { runKind } from "./schema";

export type RunKind = Infer<typeof runKind>;

/** The newest finished backup of one kind for a device. */
export async function lastOkRun(ctx: Pick<QueryCtx, "db">, deviceId: Id<"devices">, kind: RunKind) {
  return await ctx.db
    .query("runs")
    .withIndex("by_device_kind_status", (q) => q.eq("deviceId", deviceId).eq("kind", kind).eq("status", "ok"))
    .order("desc")
    .first();
}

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

/** When this device last finished a file backup. */
export const lastFiles = query({
  args: { deviceId: v.id("devices") },
  returns: v.union(v.number(), v.null()),
  handler: async (ctx, { deviceId }) => {
    await requireOwner(ctx);
    return (await lastOkRun(ctx, deviceId, "files"))?.finishedAt ?? null;
  },
});

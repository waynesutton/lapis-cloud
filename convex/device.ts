import { v } from "convex/values";
import { query } from "./_generated/server";
import { requireOwner } from "./lib/owner";
import { snapshotKind } from "./schema";

const KINDS = ["settings", "system", "scheduler", "connectors", "browser", "inventory"] as const;

/** Latest snapshot of each kind for one device. */
export const latestSnapshots = query({
  args: { deviceId: v.id("devices") },
  handler: async (ctx, { deviceId }) => {
    await requireOwner(ctx);
    const out = [];
    for (const kind of KINDS) {
      const s = await ctx.db
        .query("deviceSnapshots")
        .withIndex("by_device_kind_time", (q) => q.eq("deviceId", deviceId).eq("kind", kind))
        .order("desc")
        .first();
      if (s) out.push(s);
    }
    return out;
  },
});

export const snapshotHistory = query({
  args: { deviceId: v.id("devices"), kind: snapshotKind },
  handler: async (ctx, { deviceId, kind }) => {
    await requireOwner(ctx);
    const rows = await ctx.db
      .query("deviceSnapshots")
      .withIndex("by_device_kind_time", (q) => q.eq("deviceId", deviceId).eq("kind", kind))
      .order("desc")
      .take(20);
    return rows.map(({ _id, capturedAt, redactedFields, sha256 }) => ({ _id, capturedAt, redactedFields, sha256 }));
  },
});

export const connectors = query({
  args: { deviceId: v.optional(v.id("devices")) },
  handler: async (ctx, { deviceId }) => {
    await requireOwner(ctx);
    const rows = deviceId
      ? await ctx.db.query("connectors").withIndex("by_device_provider", (q) => q.eq("deviceId", deviceId)).take(20)
      : await ctx.db.query("connectors").take(100);
    return rows;
  },
});

export const scheduledTasks = query({
  args: { deviceId: v.id("devices") },
  handler: async (ctx, { deviceId }) => {
    await requireOwner(ctx);
    return await ctx.db
      .query("scheduledTasks")
      .withIndex("by_device_external", (q) => q.eq("deviceId", deviceId))
      .take(500);
  },
});

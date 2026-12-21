import { v } from "convex/values";
import { internalQuery } from "./_generated/server";

/**
 * Paged chat export for restore.py. Lapis Heap is read-only, so chats come
 * back as export files (JSON + Markdown), not as a re-import.
 */
export const page = internalQuery({
  args: {
    kind: v.union(v.literal("sessions"), v.literal("messages")),
    deviceSlug: v.string(),
    cursor: v.union(v.string(), v.null()),
  },
  returns: v.any(),
  handler: async (ctx, { kind, deviceSlug, cursor }) => {
    const device = await ctx.db
      .query("devices")
      .withIndex("by_slug", (q) => q.eq("slug", deviceSlug))
      .unique();
    if (!device) return null;
    if (kind === "sessions") {
      const res = await ctx.db
        .query("sessions")
        .withIndex("by_device_updated", (q) => q.eq("deviceId", device._id))
        .paginate({ cursor, numItems: 200 });
      return {
        kind,
        isDone: res.isDone,
        continueCursor: res.continueCursor,
        items: res.page.map((s) => ({
          id: s.externalId,
          title: s.title ?? null,
          cwd: s.cwd ?? null,
          workspace: s.workspace ?? null,
          archived: s.archived,
          created_at: s.sourceCreatedAt,
          updated_at: s.sourceUpdatedAt,
          messageCount: s.messageCount,
        })),
      };
    }
    const res = await ctx.db
      .query("messages")
      .withIndex("by_device_source", (q) => q.eq("deviceId", device._id))
      .paginate({ cursor, numItems: 300 });
    return {
      kind,
      isDone: res.isDone,
      continueCursor: res.continueCursor,
      items: res.page.map((m) => ({
        id: m.externalMessageId ?? null,
        session_id: m.externalSessionId,
        seq: m.seq,
        role: m.role,
        text: m.text,
        created_at: m.sourceCreatedAt,
      })),
    };
  },
});

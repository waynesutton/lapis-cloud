import { ConvexError, v } from "convex/values";
import { paginationOptsValidator } from "convex/server";
import { query } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { requireOwner } from "./lib/owner";

/** Sessions newest first, or title search when `search` is set. */
export const list = query({
  args: {
    paginationOpts: paginationOptsValidator,
    deviceId: v.optional(v.id("devices")),
    archived: v.optional(v.boolean()),
    search: v.optional(v.string()),
  },
  handler: async (ctx, { paginationOpts, deviceId, archived, search }) => {
    await requireOwner(ctx);
    const term = search?.trim();
    if (term) {
      return await ctx.db
        .query("sessions")
        .withSearchIndex("search_title", (q) => {
          let s = q.search("title", term);
          if (deviceId) s = s.eq("deviceId", deviceId);
          if (archived !== undefined) s = s.eq("archived", archived);
          return s;
        })
        .paginate(paginationOpts);
    }
    const base =
      deviceId && archived !== undefined
        ? ctx.db.query("sessions").withIndex("by_device_archived_updated", (q) =>
            q.eq("deviceId", deviceId).eq("archived", archived),
          )
        : deviceId
          ? ctx.db.query("sessions").withIndex("by_device_updated", (q) => q.eq("deviceId", deviceId))
          : archived !== undefined
            ? ctx.db.query("sessions").withIndex("by_archived_updated", (q) => q.eq("archived", archived))
            : ctx.db.query("sessions").withIndex("by_updated");
    return await base.order("desc").paginate(paginationOpts);
  },
});

/** Full-text hits inside message bodies, with their session titles. */
export const searchMessages = query({
  args: {
    search: v.string(),
    deviceId: v.optional(v.id("devices")),
  },
  handler: async (ctx, { search, deviceId }) => {
    await requireOwner(ctx);
    const term = search.trim();
    if (!term) return [];
    const hits = await ctx.db
      .query("messages")
      .withSearchIndex("search_text", (q) => {
        const s = q.search("text", term);
        return deviceId ? s.eq("deviceId", deviceId) : s;
      })
      .take(30);
    const chats = new Map<string, Doc<"sessions"> | null>();
    for (const h of hits) {
      if (!chats.has(h.sessionId)) chats.set(h.sessionId, await ctx.db.get(h.sessionId));
    }
    // A deleted chat's messages are cleared just after it. Don't show them in between.
    return hits.filter((h) => chats.get(h.sessionId)).map((h) => ({
      _id: h._id,
      sessionId: h.sessionId,
      sessionTitle: chats.get(h.sessionId)?.title ?? null,
      role: h.role,
      seq: h.seq,
      sourceCreatedAt: h.sourceCreatedAt,
      snippet: snippet(h.text, term),
    }));
  },
});

export function snippet(text: string, term: string) {
  const i = text.toLowerCase().indexOf(term.toLowerCase().split(/\s+/)[0] ?? "");
  const start = Math.max(0, i < 0 ? 0 : i - 80);
  return (start > 0 ? "…" : "") + text.slice(start, start + 240) + (text.length > start + 240 ? "…" : "");
}

export const get = query({
  args: { sessionId: v.string() },
  handler: async (ctx, { sessionId }) => {
    await requireOwner(ctx);
    const id = ctx.db.normalizeId("sessions", sessionId);
    if (!id) throw new ConvexError("Chat not found");
    const s = await ctx.db.get(id);
    if (!s) throw new ConvexError("Chat not found");
    const device = await ctx.db.get(s.deviceId);
    return { ...s, deviceName: device?.name ?? "Unknown device" };
  },
});

/** First message text of each session, for list snippets. */
export const firstMessages = query({
  args: { sessionIds: v.array(v.id("sessions")) },
  handler: async (ctx, { sessionIds }) => {
    await requireOwner(ctx);
    const out: Record<string, string> = {};
    for (const id of sessionIds.slice(0, 50)) {
      const m = await ctx.db
        .query("messages")
        .withIndex("by_session_seq", (q) => q.eq("sessionId", id))
        .first();
      if (m) out[id] = m.text.slice(0, 200);
    }
    return out;
  },
});

export const messages = query({
  args: { sessionId: v.id("sessions"), paginationOpts: paginationOptsValidator },
  handler: async (ctx, { sessionId, paginationOpts }) => {
    await requireOwner(ctx);
    return await ctx.db
      .query("messages")
      .withIndex("by_session_seq", (q) => q.eq("sessionId", sessionId))
      .paginate(paginationOpts);
  },
});

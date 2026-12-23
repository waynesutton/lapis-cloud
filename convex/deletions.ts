// What the owner deleted from the backup. The Lapis still has these files and
// chats, so without this list the next backup would send them straight back.
import { v } from "convex/values";
import { paginationOptsValidator } from "convex/server";
import { internalMutation, internalQuery, mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { requireOwner } from "./lib/owner";

type Kind = Doc<"deletions">["kind"];

async function find(ctx: QueryCtx, deviceId: Id<"devices">, kind: Kind, key: string) {
  return await ctx.db
    .query("deletions")
    .withIndex("by_device_kind_key", (q) => q.eq("deviceId", deviceId).eq("kind", kind).eq("key", key))
    .unique();
}

/** Uploads check this in the same transaction that writes, so a backup already running can't undo a delete. */
export async function isDeleted(ctx: QueryCtx, deviceId: Id<"devices">, kind: Kind, key: string) {
  return (await find(ctx, deviceId, kind, key)) !== null;
}

async function remember(ctx: MutationCtx, row: Omit<Doc<"deletions">, "_id" | "_creationTime" | "deletedAt">) {
  if (await isDeleted(ctx, row.deviceId, row.kind, row.key)) return;
  await ctx.db.insert("deletions", { ...row, deletedAt: Date.now() });
}

/** Deletes one saved file and keeps later backups from adding it again. The Lapis keeps its own copy. */
export const deleteFile = mutation({
  args: { fileId: v.id("files") },
  returns: v.null(),
  handler: async (ctx, { fileId }) => {
    await requireOwner(ctx);
    const file = await ctx.db.get(fileId);
    // Already gone, for example from another tab.
    if (!file) return null;
    await remember(ctx, { deviceId: file.deviceId, kind: "file", key: file.path });
    await ctx.db.delete(fileId);
    const sameBytes = await ctx.db
      .query("files")
      .withIndex("by_device_sha", (q) => q.eq("deviceId", file.deviceId).eq("sha256", file.sha256))
      .filter((q) => q.eq(q.field("storageId"), file.storageId))
      .first();
    if (!sameBytes) await ctx.storage.delete(file.storageId);
    return null;
  },
});

/** Deletes one saved chat. Its messages go in batches right after, since a chat can hold more than one transaction may read. */
export const deleteChat = mutation({
  args: { sessionId: v.id("sessions") },
  returns: v.null(),
  handler: async (ctx, { sessionId }) => {
    await requireOwner(ctx);
    const chat = await ctx.db.get(sessionId);
    if (!chat) return null;
    // The title is left out on purpose: it can be the private part.
    await remember(ctx, { deviceId: chat.deviceId, kind: "chat", key: chat.externalId, chatStartedAt: chat.sourceCreatedAt });
    await ctx.db.delete(sessionId);
    await ctx.scheduler.runAfter(0, internal.deletions.purgeMessages, { sessionId });
    return null;
  },
});

export const purgeMessages = internalMutation({
  args: { sessionId: v.id("sessions") },
  returns: v.null(),
  handler: async (ctx, { sessionId }) => {
    // One message can be 900 KB, so cap by bytes as well as rows.
    const batch = await ctx.db
      .query("messages")
      .withIndex("by_session_seq", (q) => q.eq("sessionId", sessionId))
      .paginate({ cursor: null, numItems: 200, maximumBytesRead: 4_000_000 });
    for (const m of batch.page) await ctx.db.delete(m._id);
    if (!batch.isDone) await ctx.scheduler.runAfter(0, internal.deletions.purgeMessages, { sessionId });
    return null;
  },
});

export const list = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, { paginationOpts }) => {
    await requireOwner(ctx);
    return await ctx.db.query("deletions").order("desc").paginate(paginationOpts);
  },
});

/** Lets later backups save this file or chat again. It doesn't bring back what was deleted. */
export const allow = mutation({
  args: { deletionId: v.id("deletions") },
  returns: v.null(),
  handler: async (ctx, { deletionId }) => {
    await requireOwner(ctx);
    if (await ctx.db.get(deletionId)) await ctx.db.delete(deletionId);
    return null;
  },
});

/** For backup.py, so it doesn't upload files the server would turn away. */
export const filePaths = internalQuery({
  args: { deviceId: v.id("devices"), cursor: v.union(v.string(), v.null()) },
  returns: v.object({ paths: v.array(v.string()), isDone: v.boolean(), continueCursor: v.string() }),
  handler: async (ctx, { deviceId, cursor }) => {
    const page = await ctx.db
      .query("deletions")
      .withIndex("by_device_kind_key", (q) => q.eq("deviceId", deviceId).eq("kind", "file"))
      .paginate({ cursor, numItems: 500 });
    return { paths: page.page.map((d) => d.key), isDone: page.isDone, continueCursor: page.continueCursor };
  },
});

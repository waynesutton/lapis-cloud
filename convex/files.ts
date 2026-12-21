import { ConvexError, v } from "convex/values";
import { paginationOptsValidator } from "convex/server";
import { query } from "./_generated/server";
import { requireOwner } from "./lib/owner";
import { fileKind } from "./schema";

export const list = query({
  args: {
    paginationOpts: paginationOptsValidator,
    deviceId: v.optional(v.id("devices")),
    kind: v.optional(fileKind),
    workspace: v.optional(v.string()),
    search: v.optional(v.string()),
  },
  handler: async (ctx, { paginationOpts, deviceId, kind, workspace, search }) => {
    await requireOwner(ctx);
    const term = search?.trim();
    if (term) {
      return await ctx.db
        .query("files")
        .withSearchIndex("search_path", (q) => {
          let s = q.search("path", term);
          if (deviceId) s = s.eq("deviceId", deviceId);
          if (kind) s = s.eq("kind", kind);
          return s;
        })
        .paginate(paginationOpts);
    }
    if (deviceId && workspace !== undefined) {
      return await ctx.db
        .query("files")
        .withIndex("by_device_workspace", (q) => q.eq("deviceId", deviceId).eq("workspace", workspace))
        .paginate(paginationOpts);
    }
    if (deviceId && kind) {
      return await ctx.db
        .query("files")
        .withIndex("by_device_kind", (q) => q.eq("deviceId", deviceId).eq("kind", kind))
        .paginate(paginationOpts);
    }
    const q = deviceId
      ? ctx.db.query("files").withIndex("by_device_path", (q) => q.eq("deviceId", deviceId))
      : ctx.db.query("files");
    const filtered = q.filter((f) => {
      let cond = f.eq(true, true);
      if (kind) cond = f.and(cond, f.eq(f.field("kind"), kind));
      if (workspace !== undefined) cond = f.and(cond, f.eq(f.field("workspace"), workspace));
      return cond;
    });
    return await filtered.paginate(paginationOpts);
  },
});

/** Workspaces with file counts and sizes, for the browser sidebar. */
export const workspaces = query({
  args: { deviceId: v.optional(v.id("devices")) },
  handler: async (ctx, { deviceId }) => {
    await requireOwner(ctx);
    const rows = deviceId
      ? await ctx.db.query("files").withIndex("by_device_path", (q) => q.eq("deviceId", deviceId)).take(5000)
      : await ctx.db.query("files").take(5000);
    const map = new Map<string, { workspace: string; files: number; bytes: number }>();
    for (const f of rows) {
      const key = f.workspace ?? "(none)";
      const e = map.get(key) ?? { workspace: key, files: 0, bytes: 0 };
      e.files++;
      e.bytes += f.size;
      map.set(key, e);
    }
    return [...map.values()].sort((a, b) => b.bytes - a.bytes);
  },
});

/**
 * Storage URL for one file, fetched on click so URLs never sit in the page.
 * Convex storage URLs work for anyone who has them: don't share or log them.
 */
export const downloadUrl = query({
  args: { fileId: v.id("files") },
  returns: v.union(v.string(), v.null()),
  handler: async (ctx, { fileId }) => {
    await requireOwner(ctx);
    const f = await ctx.db.get(fileId);
    if (!f) throw new ConvexError("File not found");
    return await ctx.storage.getUrl(f.storageId);
  },
});

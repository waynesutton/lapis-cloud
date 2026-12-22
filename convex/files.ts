import { ConvexError, v } from "convex/values";
import { paginationOptsValidator, type Expression, type FilterBuilder, type NamedTableInfo } from "convex/server";
import { query, type QueryCtx } from "./_generated/server";
import type { DataModel, Id } from "./_generated/dataModel";
import { requireOwner } from "./lib/owner";
import { fileKind } from "./schema";

/** Stands for files outside any project folder, such as settings snapshots. */
export const NO_FOLDER = "(none)";
const folderValue = (workspace: string) => (workspace === NO_FOLDER ? undefined : workspace);

export const fileType = v.union(
  v.literal("image"),
  v.literal("document"),
  v.literal("code"),
  v.literal("media"),
  v.literal("other"),
);

const DOCUMENTS = ["text/markdown", "application/pdf", "application/rtf", "text/csv", "application/msword"];
const CODE = ["application/json", "application/javascript", "application/xml", "application/x-sh", "application/toml", "application/yaml"];

type FileFilter = FilterBuilder<NamedTableInfo<DataModel, "files">>;

/** Matches on the stored MIME type, so older backups need no migration. */
function isType(f: FileFilter, type: string): Expression<boolean> {
  const mime = f.field("mime");
  // "0" sorts right after "/", so this is a prefix match.
  const starts = (prefix: string) => f.and(f.gte(mime, prefix + "/"), f.lt(mime, prefix + "0"));
  const oneOf = (list: string[]) => f.or(...list.map((m) => f.eq(mime, m)));
  const document = f.or(oneOf(DOCUMENTS), f.and(f.gte(mime, "application/vnd."), f.lt(mime, "application/vnd/")));
  if (type === "image") return starts("image");
  if (type === "document") return document;
  if (type === "media") return f.or(starts("audio"), starts("video"));
  const code = f.and(f.or(starts("text"), oneOf(CODE)), f.not(document));
  if (type === "code") return code;
  return f.not(f.or(starts("image"), starts("audio"), starts("video"), document, code));
}

export const list = query({
  args: {
    paginationOpts: paginationOptsValidator,
    deviceId: v.optional(v.id("devices")),
    kind: v.optional(fileKind),
    workspace: v.optional(v.string()),
    type: v.optional(fileType),
    search: v.optional(v.string()),
  },
  handler: async (ctx, { paginationOpts, deviceId, kind, workspace, type, search }) => {
    await requireOwner(ctx);
    const matches = (f: FileFilter) => {
      const all: Expression<boolean>[] = [];
      if (kind) all.push(f.eq(f.field("kind"), kind));
      if (workspace !== undefined) all.push(f.eq(f.field("workspace"), folderValue(workspace)));
      if (type) all.push(isType(f, type));
      return all.length ? f.and(...all) : true;
    };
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
        .filter(matches)
        .paginate(paginationOpts);
    }
    // One folder reads in path order, like a file browser. Everything else is newest first.
    if (deviceId && workspace !== undefined) {
      return await ctx.db
        .query("files")
        .withIndex("by_device_workspace_path", (q) => q.eq("deviceId", deviceId).eq("workspace", folderValue(workspace)))
        .filter(matches)
        .paginate(paginationOpts);
    }
    const newest = deviceId
      ? ctx.db.query("files").withIndex("by_device_captured", (q) => q.eq("deviceId", deviceId))
      : ctx.db.query("files").withIndex("by_captured");
    return await newest.order("desc").filter(matches).paginate(paginationOpts);
  },
});

/** The chat a project folder belongs to. Scheduled runs reuse a folder, so a real chat wins over them. */
async function folderChat(ctx: QueryCtx, deviceId: Id<"devices">, workspace: string) {
  const chats = await ctx.db
    .query("sessions")
    .withIndex("by_device_workspace", (q) => q.eq("deviceId", deviceId).eq("workspace", workspace))
    .take(20);
  const titled = chats.filter((s) => s.title).sort((a, b) => a.sourceCreatedAt - b.sourceCreatedAt);
  return titled.find((s) => !s.title!.startsWith("Scheduled:")) ?? titled[0] ?? chats[0];
}

/** Project folders with their chat, file counts and sizes. Two devices can hold the same folder after a restore. */
export const workspaces = query({
  args: { deviceId: v.optional(v.id("devices")) },
  handler: async (ctx, { deviceId }) => {
    await requireOwner(ctx);
    const rows = deviceId
      ? await ctx.db.query("files").withIndex("by_device_path", (q) => q.eq("deviceId", deviceId)).take(5000)
      : await ctx.db.query("files").take(5000);
    type Folder = { deviceId: Id<"devices">; workspace: string; files: number; bytes: number; images: number; lastSavedAt: number };
    const map = new Map<string, Folder>();
    for (const f of rows) {
      const workspace = f.workspace ?? NO_FOLDER;
      const key = `${f.deviceId}/${workspace}`;
      const e = map.get(key) ?? { deviceId: f.deviceId, workspace, files: 0, bytes: 0, images: 0, lastSavedAt: 0 };
      e.files++;
      e.bytes += f.size;
      if (f.mime?.startsWith("image/")) e.images++;
      e.lastSavedAt = Math.max(e.lastSavedAt, f.capturedAt);
      map.set(key, e);
    }
    const folders = await Promise.all(
      [...map.values()].map(async (e) => {
        const chat = e.workspace === NO_FOLDER ? undefined : await folderChat(ctx, e.deviceId, e.workspace);
        return { ...e, title: chat?.title ?? null, chatId: chat?._id ?? null };
      }),
    );
    return folders.sort((a, b) => b.bytes - a.bytes);
  },
});

/**
 * Storage URL for one file, fetched on demand so URLs never sit in the page.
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

/** One page of files with URLs, for building a zip in the browser. Leave workspace out for the whole device. */
export const zipPage = query({
  args: {
    deviceId: v.id("devices"),
    workspace: v.optional(v.string()),
    cursor: v.union(v.string(), v.null()),
  },
  returns: v.object({
    isDone: v.boolean(),
    continueCursor: v.string(),
    files: v.array(
      v.object({ path: v.string(), size: v.number(), capturedAt: v.number(), url: v.union(v.string(), v.null()) }),
    ),
  }),
  handler: async (ctx, { deviceId, workspace, cursor }) => {
    await requireOwner(ctx);
    const page = await ctx.db
      .query("files")
      .withIndex("by_device_workspace_path", (q) => {
        const device = q.eq("deviceId", deviceId);
        return workspace === undefined ? device : device.eq("workspace", folderValue(workspace));
      })
      .paginate({ cursor, numItems: 100 });
    return {
      isDone: page.isDone,
      continueCursor: page.continueCursor,
      files: await Promise.all(
        page.page.map(async (f) => ({
          path: f.path,
          size: f.size,
          capturedAt: f.capturedAt,
          url: await ctx.storage.getUrl(f.storageId),
        })),
      ),
    };
  },
});

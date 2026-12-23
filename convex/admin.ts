// Owner maintenance. Internal only: run from the CLI or dashboard, never from
// the browser or a device token.
//   npx convex run admin:purgeDevice '{"slug":"old-lapis"}'
//   npx convex run admin:deleteAccount '{"email":"someone@example.com"}'
import { ConvexError, v } from "convex/values";
import { internalMutation } from "./_generated/server";
import { components, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";

const BATCH = 200;

/**
 * Deletes everything a device backed up (chats, files and their stored bytes,
 * snapshots, connectors, tasks, runs, batch records), then the device row.
 * Works in batches and reschedules itself until done.
 */
export const purgeDevice = internalMutation({
  args: { slug: v.string() },
  returns: v.object({ deleted: v.number(), done: v.boolean() }),
  handler: async (ctx, { slug }) => {
    const device = await ctx.db
      .query("devices")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .unique();
    if (!device) throw new ConvexError(`No device with slug ${slug}`);
    const deviceId: Id<"devices"> = device._id;
    let budget = BATCH;
    let deleted = 0;

    const messages = await ctx.db
      .query("messages")
      .withIndex("by_device_source", (q) => q.eq("deviceId", deviceId))
      .take(budget);
    for (const d of messages) await ctx.db.delete(d._id);
    deleted += messages.length;
    budget -= messages.length;

    if (budget > 0) {
      const files = await ctx.db
        .query("files")
        .withIndex("by_device_path", (q) => q.eq("deviceId", deviceId))
        .take(budget);
      for (const f of files) {
        await ctx.storage.delete(f.storageId);
        await ctx.db.delete(f._id);
      }
      deleted += files.length;
      budget -= files.length;
    }

    const rest = [
      () => ctx.db.query("sessions").withIndex("by_device_external", (q) => q.eq("deviceId", deviceId)).take(budget),
      () => ctx.db.query("deviceSnapshots").withIndex("by_device_kind_time", (q) => q.eq("deviceId", deviceId)).take(budget),
      () => ctx.db.query("connectors").withIndex("by_device_provider", (q) => q.eq("deviceId", deviceId)).take(budget),
      () => ctx.db.query("scheduledTasks").withIndex("by_device_external", (q) => q.eq("deviceId", deviceId)).take(budget),
      () => ctx.db.query("taskCommands").withIndex("by_device_created", (q) => q.eq("deviceId", deviceId)).take(budget),
      () => ctx.db.query("devicePrompts").withIndex("by_device_created", (q) => q.eq("deviceId", deviceId)).take(budget),
      () => ctx.db.query("deletions").withIndex("by_device_kind_key", (q) => q.eq("deviceId", deviceId)).take(budget),
      () => ctx.db.query("runs").withIndex("by_device_started", (q) => q.eq("deviceId", deviceId)).take(budget),
      () => ctx.db.query("ingestBatches").withIndex("by_device_batch", (q) => q.eq("deviceId", deviceId)).take(budget),
    ];
    for (const load of rest) {
      if (budget <= 0) break;
      const rows = await load();
      for (const r of rows) await ctx.db.delete(r._id);
      deleted += rows.length;
      budget -= rows.length;
    }

    if (budget > 0) {
      // Nothing left that points at the device.
      await ctx.db.delete(deviceId);
      return { deleted, done: true };
    }
    await ctx.scheduler.runAfter(0, internal.admin.purgeDevice, { slug });
    return { deleted, done: false };
  },
});

/**
 * Removes a sign-in account: its username, sessions and user row. Use it to
 * let someone sign up again after a lost password, or to clean up a test user.
 */
export const deleteAccount = internalMutation({
  args: { email: v.string() },
  returns: v.boolean(),
  handler: async (ctx, { email }) => {
    const username = email.trim().toLowerCase();
    const userId = (await ctx.runQuery(components.authUsername.public.getUserIdByUsername, { username }))
      ?? (await ctx.db.query("users").withIndex("by_google_email", (q) => q.eq("googleEmail", username)).unique())?._id;
    if (!userId) return false;
    const sessions = await ctx.runQuery(components.auth.public.listSessions, { userId });
    if (sessions.length) {
      await ctx.runMutation(components.auth.public.revokeSessions, {
        sessionIds: sessions.map((s) => s.sessionId),
      });
    }
    await ctx.runMutation(components.authGoogle.provider.deleteUser, { userId });
    await ctx.runMutation(components.authUsername.public.deleteUsername, { userId });
    const id = ctx.db.normalizeId("users", userId);
    if (id) await ctx.db.delete(id);
    return true;
  },
});

/** Deletes queued task changes whose device no longer exists. Terminal only. */
export const purgeOrphanTaskCommands = internalMutation({
  args: {},
  returns: v.number(),
  handler: async (ctx) => {
    let deleted = 0;
    for (const c of await ctx.db.query("taskCommands").take(1000)) {
      if (!(await ctx.db.get(c.deviceId))) {
        await ctx.db.delete(c._id);
        deleted++;
      }
    }
    return deleted;
  },
});

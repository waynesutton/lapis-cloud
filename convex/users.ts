import { ConvexError, v } from "convex/values";
import { vGoogleProfile } from "@convex-dev/auth/methods/google/server";
import { components } from "./_generated/api";
import { internalMutation } from "./_generated/server";
import { verifiedEmail } from "./lib/google";
import { ownerAccount } from "./lib/owner";

const google = v.object({ name: v.literal("google"), profile: vGoogleProfile });
const password = v.object({ name: v.literal("usernamePassword"), profile: v.object({}) });

export const createGoogleUser = internalMutation({
  args: { method: google },
  returns: v.id("users"),
  handler: async (ctx, { method }) => {
    const email = verifiedEmail(method.profile);
    const existing = await ctx.runQuery(components.authUsername.public.getUserIdByUsername, { username: email });
    if (existing) {
      const id = ctx.db.normalizeId("users", existing);
      if (!id) throw new ConvexError("Not allowed");
      return id;
    }
    // A returning Google subject is already resolved by Convex Auth.
    const previous = await ctx.db.query("users").withIndex("by_google_email", (q) => q.eq("googleEmail", email)).unique();
    if (previous) throw new ConvexError("Not allowed");
    return await ctx.db.insert("users", { googleEmail: email });
  },
});

// Recheck the current allowlist before issuing a session for either method.
export const onSignIn = internalMutation({
  args: { method: v.union(google, password), userId: v.id("users") },
  returns: v.null(),
  handler: async (ctx, { method, userId }) => {
    const { email } = await ownerAccount(ctx, userId);
    if (method.name === "google" && verifiedEmail(method.profile) !== email) {
      throw new ConvexError("Not allowed");
    }
    return null;
  },
});

export const createUser = internalMutation({
  args: {
    method: password,
  },
  returns: v.id("users"),
  handler: async (ctx) => {
    // access.signUp checks the allowlist and writes a ticket in the same
    // transaction. No ticket means someone called the raw sign-up directly.
    const ticket = await ctx.db.query("signupTickets").first();
    if (ticket === null) throw new ConvexError("Sign-up is closed");
    await ctx.db.delete(ticket._id);
    return await ctx.db.insert("users", {});
  },
});

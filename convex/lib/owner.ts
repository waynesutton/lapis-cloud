import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";
import { components } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { isAllowedEmail } from "./allowlist";

// A password username exists only for accounts created before the Google switch.
export async function ownerAccount(ctx: QueryCtx, userId: Id<"users">) {
  const username = await ctx.runQuery(components.authUsername.public.getUsername, { userId });
  const email = username ?? (await ctx.db.query("users").withIndex("by_id", (q) => q.eq("_id", userId)).unique())?.googleEmail;
  if (!email || !isAllowedEmail(email)) throw new ConvexError("Not allowed");
  return { userId, email, hasPassword: username !== null };
}

export async function requireOwner(ctx: QueryCtx) {
  const userId = await getAuthUserId(ctx);
  if (userId === null) throw new ConvexError("Not signed in");
  return await ownerAccount(ctx, userId);
}

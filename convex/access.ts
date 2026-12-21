import { ConvexError, v } from "convex/values";
import { api } from "./_generated/api";
import { env, mutation, query } from "./_generated/server";
import { allowedEmails, isAllowedEmail, normalizeEmail } from "./lib/allowlist";
import { googleLoginEnabled } from "./lib/google";
import { requireOwner } from "./lib/owner";

const MIN_PASSWORD_LENGTH = 10;

// Knowing an approved email alone must never let someone claim it.
function setupCode() {
  const code = env.PASSWORD_SETUP_CODE;
  return env.ALLOW_PASSWORD_SIGNUP === "true" && code && code.trim().length >= 24 ? code : null;
}

/**
 * Allowlisted sign-up. Same args and result shape as Convex Auth's
 * signUpWithUsernamePassword, plus NOT_ALLOWED. The email is lowercased and
 * trimmed so it matches the ALLOWED_EMAILS entry and sign-in later.
 */
export const signUp = mutation({
  args: { username: v.string(), password: v.string(), setupCode: v.optional(v.string()) },
  returns: v.any(),
  handler: async (ctx, { username, password, setupCode: supplied }): Promise<unknown> => {
    const email = normalizeEmail(username);
    if (!supplied || supplied !== setupCode() || allowedEmails().size === 0 || !isAllowedEmail(email)) {
      // Generic on purpose: don't confirm which addresses are allowed.
      return { status: "error", userError: { error: "NOT_ALLOWED" } };
    }
    // Stricter than the library default; the PRD asks for 10+.
    if (password.length < MIN_PASSWORD_LENGTH) {
      return { status: "error", userError: { error: "PASSWORD_TOO_SHORT", minimumLength: MIN_PASSWORD_LENGTH } };
    }
    const ticketId = await ctx.db.insert("signupTickets", { email });
    let result;
    try {
      result = await ctx.runMutation(api.auth.signUpUnchecked, {
        username: email,
        password,
      });
    } catch {
      throw new ConvexError("Sign-up failed");
    } finally {
      // createUser consumes the ticket on success; clear it on every other path.
      const left = await ctx.db.get(ticketId);
      if (left) await ctx.db.delete(ticketId);
    }
    return result;
  },
});

/** The signed-in owner, or null when signed out or not allowlisted. */
export const me = query({
  args: {},
  returns: v.union(v.null(), v.object({ email: v.string(), hasPassword: v.boolean() })),
  handler: async (ctx) => {
    try {
      const { email, hasPassword } = await requireOwner(ctx);
      return { email, hasPassword };
    } catch (e) {
      if (e instanceof ConvexError) return null;
      throw e;
    }
  },
});

/**
 * Which sign-in options the sign-in screen should show. Public on purpose:
 * it reveals only whether Google login and password sign-up are turned on,
 * never which emails are allowed.
 */
export const signInOptions = query({
  args: {},
  returns: v.object({ google: v.boolean(), passwordSignUp: v.boolean() }),
  handler: async () => ({
    google: googleLoginEnabled(),
    passwordSignUp: setupCode() !== null,
  }),
});

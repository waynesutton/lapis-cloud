import { components, internal } from "./_generated/api";
import { env } from "./_generated/server";
import { setupGoogle } from "@convex-dev/auth/methods/google/server";
import { setupConvexAuth } from "@convex-dev/auth/server";
import { setupUsernamePassword } from "@convex-dev/auth/methods/username-password/server";

const auth = setupConvexAuth({ component: components.auth });
export const { signOut, refreshSession, isAuthenticated } = auth;

export const { startSignInWithGoogle, completeSignInWithGoogle } = setupGoogle(auth, {
  component: components.authGoogle,
  allowedRedirectOrigins: env.SITE_URL ? [env.SITE_URL] : [],
}).attachUserCallbacks({
  createUser: internal.users.createGoogleUser,
  onSignIn: internal.users.onSignIn,
});

// The username is the person's email. Email + password in Convex Auth needs
// Resend and link validation; username + password needs no email provider.
export const {
  // Exported only so access.signUp can call it. Called directly it fails:
  // users.createUser refuses to run without a ticket that access.signUp
  // writes inside the same transaction.
  signUpWithUsernamePassword: signUpUnchecked,
  signInWithUsernamePassword,
  changePassword,
} = setupUsernamePassword(auth, {
  component: components.authPassword,
  usernameComponent: components.authUsername,
}).attachUserCallbacks({
  createUser: internal.users.createUser,
  // The dev signup test creates its username after the callback runs.
  onSignIn: env.ALLOW_PASSWORD_SIGNUP === "true" && (env.PASSWORD_SETUP_CODE?.trim().length ?? 0) >= 24 ? undefined : internal.users.onSignIn,
});

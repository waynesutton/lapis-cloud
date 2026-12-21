import { ConvexError } from "convex/values";
import type { GoogleProfile } from "@convex-dev/auth/methods/google/server";
import { env } from "../_generated/server";
import { isAllowedEmail, normalizeEmail } from "./allowlist";

// Only called with claims validated by the Google component.
export function verifiedEmail(profile: GoogleProfile): string {
  if (!profile.emailVerified || !profile.email || !isAllowedEmail(profile.email)) {
    throw new ConvexError("Not allowed");
  }
  return normalizeEmail(profile.email);
}

/** False on a password-only fork, where both Google values are set to "off". */
export function googleLoginEnabled(): boolean {
  const id = env.AUTH_GOOGLE_CLIENT_ID?.trim() ?? "";
  const secret = env.AUTH_GOOGLE_CLIENT_SECRET?.trim() ?? "";
  return id !== "" && secret !== "" && id.toLowerCase() !== "off" && secret.toLowerCase() !== "off" && Boolean(env.SITE_URL);
}

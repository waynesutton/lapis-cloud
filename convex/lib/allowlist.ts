import { env } from "../_generated/server";

// The allowlist lives only in the ALLOWED_EMAILS deployment env var.
// Never hard-code addresses here: this repo is a public template.

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Parsed ALLOWED_EMAILS. Empty when unset, which makes every check fail closed. */
export function allowedEmails(): Set<string> {
  const raw = env.ALLOWED_EMAILS ?? "";
  return new Set(
    raw
      .split(",")
      .map(normalizeEmail)
      .filter((e: string) => e.length > 0),
  );
}

export function isAllowedEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return allowedEmails().has(normalizeEmail(email));
}

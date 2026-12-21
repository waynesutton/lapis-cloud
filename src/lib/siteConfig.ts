// Optional, per-deployment copy and links. Set these in .env.local (or the
// environment you build in) so a fork never ships someone else's links.

/** Optional external link shown on the landing page and in the sidebar. Hidden when unset. */
export const GALLERY_URL = (import.meta.env.VITE_GALLERY_URL as string | undefined)?.trim() || undefined;

/** Line under the landing page buttons. */
export const LOGIN_NOTE =
  (import.meta.env.VITE_LOGIN_NOTE as string | undefined)?.trim() || "Private backup. Only approved accounts can sign in.";

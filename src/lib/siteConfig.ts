// Optional, per-deployment copy and links. Set these in .env.local (or the
// environment you build in) so a fork never ships someone else's links.

/** Optional external link shown on the landing page and in the sidebar. Hidden when unset. */
const configured =
  (import.meta.env.VITE_GALLERY_URL as string | undefined)?.trim() || undefined;

// The original gallery has moved into Cloud docs. Keep custom links for forks.
export const GALLERY_URL =
  configured?.replace(/\/?(?:[?#].*)?$/, "") ===
  "https://bear.waynesutton.ai/p/lapisui"
    ? undefined
    : configured;

/** Line under the landing page buttons. */
export const LOGIN_NOTE =
  (import.meta.env.VITE_LOGIN_NOTE as string | undefined)?.trim() ||
  "Private backup. Only approved accounts can sign in.";

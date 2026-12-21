// The HTTP actions host for the deployment this build talks to. Derived from
// VITE_CONVEX_URL so a prod build can never show the dev URL.
export const SITE_URL = (import.meta.env.VITE_CONVEX_URL as string).replace(/\.convex\.cloud\/?$/, ".convex.site");

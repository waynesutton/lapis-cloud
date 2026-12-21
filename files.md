# Lapis Sync files

## App icon and downloads

- `index.html` sets crawler rules and share metadata for `public/lapis-sync-og.png`.
- `public/favicon.ico` and `public/apple-touch-icon.png` support browser tabs and home screens.
- `public/icons.html` offers four PNG and SVG pairs and their ZIP in `public/icons/`.

- `public/favicon.svg` is the browser and sign-in icon. `public/lapis-sync.png` is the 512 px app icon.

## Silent device check-in

- `device/checkin.py` measures the shared data volume and detects the capacity of its NVMe member. `device/backup.py` uses the same measurements for new system snapshots.
- `device/lapis-check-in.timer` and `device/lapis-check-in.service` poll for refresh requests without a chat. `scripts/copy-device.mjs` publishes them.
- `convex/schema.ts`, `convex/devices.ts` and `convex/http.ts` store one reading and one pending request per device, with separate owner and device authentication.
- `src/components/DeviceSettings.tsx` shows check-in, backup and storage details in Settings. `src/lib/format.ts` formats decimal drive sizes.
- `scripts/check-in.test.mjs` exercises the routes, auth, polling, refresh and backup isolation.

## Signed-in dashboard

- `src/components/Layout.tsx` renders the compact VT323 wordmark, chat search, desktop sidebar and phone menu.
- `src/main.tsx` loads `src/index.css` for shared styles and `src/dashboard.css` for the signed-in theme, controls, charts, tables and responsive layouts.
- `public/fonts/` contains DM Sans regular and bold with the SIL Open Font License.
- `src/pages/Overview.tsx` shows status, the reported device schedule, recent chats, storage and run history. `src/components/LapisScreen.tsx` plots the latest eight chat syncs and opens individual run details.
- `src/pages/Weekly.tsx` links activity bars to daily chats. `src/pages/SyncLog.tsx` expands detailed results for each run.
- `src/components/ui.tsx` contains shared status labels and dialogs. `src/pages/Chats.tsx`, `Connectors.tsx` and `Guide.tsx` present the chat list, device connections and setup steps.

## Public landing page

- `src/App.tsx` routes signed-out visits to `/` to the landing page. Signed-in owners still see the overview.
- `src/pages/Landing.tsx` links to sign-in and the optional `VITE_GALLERY_URL` link.
- `src/lib/siteConfig.ts` reads the optional `VITE_GALLERY_URL` and `VITE_LOGIN_NOTE`. `vite.config.ts` adds absolute share URLs when `VITE_PUBLIC_SITE_URL` is set.
- `src/pages/landing.css` positions the text around the device on desktop and above and below it on phones.
- `public/landing/` contains two generated Lapis One images, the VT323 font and its SIL Open Font License.

## Sign-in

- `convex/convex.config.ts` mounts the Google callback. `convex/auth.ts` sets the allowed return origin.
- `convex/users.ts` and `convex/lib/google.ts` validate the email and match existing accounts.
- `convex/lib/owner.ts` checks access for each protected request.
- `src/pages/Docs.tsx` renders the public setup and recovery reference inside or outside the dashboard.
- `src/pages/SignIn.tsx` shows Google login when it is configured, the password form, and account creation when registration and a private setup code are configured.
- `convex/access.ts` `signInOptions` tells the sign-in screen which options are on.
- `scripts/google-login.test.mjs` tests the access rules with local fixtures.

## Quiet sync

- `device/sync_prompt.md` filters internal chats and runs the backup. `device/device_prompt.md` sends queued results to the website.
- `src/lib/lapisChat.ts` shares the quiet instructions used by `src/pages/Guide.tsx` and `src/components/SyncSchedule.tsx`.
- `scripts/quiet-sync.test.mjs` runs both backup queries against sample chats in memory.

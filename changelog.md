# Changelog

## [Unreleased]

### Added

- Public docs on the homepage and in the dashboard. The interactive setup guide stays private.
- Device requests keep authorization headers off redirects. Restored files download as attachments.

- Password-only setup. Set `AUTH_GOOGLE_CLIENT_ID` and `AUTH_GOOGLE_CLIENT_SECRET` to `off` and the sign-in screen hides Google and shows the password form.
- A create account option on the sign-in screen while `ALLOW_PASSWORD_SIGNUP=true`. It requires a private setup code and an email in `ALLOWED_EMAILS`.
- Optional `VITE_PUBLIC_SITE_URL`, `VITE_GALLERY_URL` and `VITE_LOGIN_NOTE` for share URLs, the external link and the landing page note.

### Changed

- `SITE_URL` is optional when Google login is off.
- The landing page, sign-in screen and Settings use neutral copy. No personal names or domains ship in the template.
- The Resend note in Settings explains the free `onboarding@resend.dev` sender.

## 2026-12-20

### Added

- Settings shows the last check-in, last backup, NVMe SSD capacity and shared volume usage. Refresh device requests an early reading. An optional device timer reports sizes every 15 minutes and checks for requests every minute without starting chats or backups.

### Changed

- Overview labels cloud file storage separately from device storage. Last check-in replaces the ten-minute Offline label. Overdue backup warnings use the last successful sync.
- New system snapshots use local filesystem measurements instead of the storage command’s help text.
- Refreshed the signed-in dashboard in light and dark modes with the landing page’s pixel lettering, collapsible navigation, a chat search shortcut and a phone menu.
- Added selectable pixel bars for up to eight chat syncs and links from the weekly chart to each day’s conversations. The mobile sync log shows times, counts and expandable run details.
- Replaced the 1b mark in the browser tab and sign-in page with the Lapis device and Golden Gate Bridge.

### Added

- Added browser and Apple icons, a 1200 × 630 share card and four downloadable device icons. Existing crawler restrictions remain in place.
- A single-screen home page for signed-out visitors with login and an optional external link.
- A line under the landing page links that says who can sign in.
- Google sign-in for verified, approved accounts. Existing password access remains available. New password registration is closed by default.

### Changed

- The home page now says “Private cloud backup for Lapis One”.
- Sync and inbox checks now skip routine chat replies and send queued answers only to the website. Chat backups exclude both scheduled task threads.

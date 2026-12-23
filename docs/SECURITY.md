# Security

What protects your backup, and what you still have to do yourself.

## Who can sign in

- `ALLOWED_EMAILS` is the only list of people who can get in. It's required: a deploy fails without it, and an empty value lets nobody in.
- `requireOwner` checks the allowlist on every protected request. Removing an address blocks further access. Everyone on the list shares the same device backups.
- Google login is on when `AUTH_GOOGLE_CLIENT_ID`, `AUTH_GOOGLE_CLIENT_SECRET` and `SITE_URL` are set. Set both Google values to `off` for a password-only deployment. The sign-in screen asks `access.signInOptions` which methods are on. That query says nothing about which emails are allowed.
- Convex Auth validates Google's response. The app checks the verified email against `ALLOWED_EMAILS` on every Google sign-in. It rejects missing or unverified addresses and mismatches with the linked account.
- Google sign-in reuses an existing password account with the same email. Google-only users have no password form in Settings.
- Password registration requires `ALLOW_PASSWORD_SIGNUP=true`, an approved email and a matching private `PASSWORD_SETUP_CODE` of at least 24 characters. Use a password manager to generate it. Anyone with that code could register an unclaimed approved address. Limit the allowlist during setup and remove both settings after registration.
- The landing page and `/docs` are public. The interactive setup guide, device status and backup data require an approved account. Device API requests use separate bearer tokens.

## Configure Google login

1. In Google Auth Platform, choose External if accounts span organizations. For an app in Testing, add the approved accounts to Test users.
2. Create a Web application client. Register the deployment's `CONVEX_SITE_URL` followed by `/oauth/google/callback` as its redirect URI.
3. Set `AUTH_GOOGLE_CLIENT_ID` and `AUTH_GOOGLE_CLIENT_SECRET` in that Convex deployment. Keep both out of the client bundle. Use separate credentials for development.
4. Set `SITE_URL` to the exact frontend origin without a path. Set `ALLOWED_EMAILS` to the comma-separated list of permitted addresses. The backend checks this list even if Google lets someone else through the consent screen.
5. Deploy the backend, then the frontend. Open `/signin` on that origin and choose **Continue with Google**.

## Secrets and the repo

- Backend secrets live only on the Convex deployment, set with `npx convex env set`. That covers Google credentials, `RESEND_API_KEY` and the allowlist.
- `.gitignore` covers `.env`, `.env.local` and every `.env.*` file except the two examples. Never force-add them.
- `VITE_` variables are compiled into the public site. Never put a secret in one.
- Deploy keys (`CONVEX_DEPLOY_KEY`) give full write access. Keep them in your CI secret store, never in the repo.
- Anyone on your Convex team can read the data in the dashboard. Keep the team to people you trust.

## Device tokens

- `lps_` plus 32 random bytes, base64url. Shown once in the UI. Only the SHA-256 hash and a 12-character prefix are stored.
- One token per device. Rotate or revoke from Devices. Revoked tokens get 401 on the next request.
- A token can only call `/api/sync/*`. It can't sign in to the UI or reach Convex admin APIs.
- A token can read any device's backup through the restore routes. That's on purpose, so a new Lapis can restore an old one. Treat every token like the backup itself.
- On the device: `~/projects/lapis-sync/.env` with `chmod 600`. Scripts never print the token and redact `Authorization` headers and `lps_` strings from errors.

## What never leaves the device

`backup.py` skips these paths: `.env*`, `.ssh`, Chromium and other browser profiles, `cookies`, `Login Data`, `Local State`, keyrings, `*.pem`, `*.key`, `id_rsa*`, `secrets/`, `.git`, token files, and Lapis voice API keys. Inside chats and the text files it does upload, it replaces API keys, `Bearer` values, password and secret assignments, and private key blocks with `[REDACTED]`, and records what it changed. Run `--files --dry-run` and read the manifest before the first real upload.

Snapshots use allowlisted keys and drop secret-looking ones. Connector snapshots carry account labels and status, never OAuth tokens.

## Server-side guards

- Bodies over 2 MB get 413. Bad shapes get 422. Paths with `..`, a leading `/` or `~`, or backslashes are rejected.
- Uploaded files are measured from storage, not trusted from the client, and deleted if over the cap.
- 120 requests per minute per device.
- No endpoint runs arbitrary queries or functions.

## File downloads

The UI asks for a storage URL only when you click Download. Convex storage URLs work for anyone who has them until the file is deleted, so don't paste them anywhere.

## Coding agents

Agents connect at `/mcp` with OAuth (PKCE, rotating refresh tokens) or a token you create in Settings. Tokens are stored as hashes. Every tool is read-only and rechecks `ALLOWED_EMAILS` on each call. Tokens don't expire until you disconnect them, and MCP calls have no rate limit of their own yet.

The approval page refuses to load inside a frame and labels agent names as unverified. If you didn't start the connection, deny it. See [MCP.md](MCP.md).

Convex's command-line MCP server is separate. Use it on dev only, and never pass `--dangerously-enable-production-deployments`.

## Deleting data

- One file or chat: choose Delete on it in the dashboard. The file's bytes go at once, so its storage URL stops working. A chat's messages are cleared in the seconds after. The server keeps the file's path or the chat's ID and start date, so the next backup can't add it again. It doesn't keep the chat's title. Settings lists these and can allow them again.
- Deleting here doesn't touch the Lapis, including the chat batches it keeps in `outbox/sent/`. Exports you made earlier still hold the item too.
- One device: revoke it, then delete its rows in the dashboard. Remove in the UI only works on a device with no backed-up chats or files, so a misclick can't wipe a backup.
- Everything: `npx convex export` first if you want a copy, then delete the project in the Convex dashboard.

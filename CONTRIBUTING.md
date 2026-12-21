# Contributing

Bug fixes and small features are welcome.

## Ground rules

- Never commit a `.env` file, a device token, chat exports or anything from `outbox/`, `snapshots/`, `exports/` or `restore/`.
- Never put a real email address in code, docs or examples. The allowlist lives in the `ALLOWED_EMAILS` deployment env var.
- Every public query and mutation calls `requireOwner`. Every device write goes through an internal mutation behind `convex/http.ts`.
- Device scripts in `device/` stay Python 3 standard library only. The Lapis has no pip.

## Before you open a PR

1. `npm run typecheck`
2. `npm run build`
3. Run `npm run test:e2e` against your own dev deployment (see the README).
4. For device changes, run `python3 -m py_compile device/*.py` and the dry-run modes.

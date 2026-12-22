# Preview a restore

Check the file paths before writing anything to a new or reset Lapis. You’ll need the device scripts and a valid token for the deployment that holds the backup.

## Inspect the manifest

From the scripts directory on Lapis, list the workspaces and file counts.

```sh
python3 restore.py --list
```

Preview each destination and check for files you changed locally.

```sh
python3 restore.py --dry-run
```

## Choose what to recover

Run `python3 restore.py --files` to restore files. Review the confirmation before proceeding. The default destination is `~/projects`. Use `--target` to pick a separate directory if you need to compare copies.

Run `python3 restore.py --chats` for JSON and Markdown exports. Restored conversations stay in export files. Run `python3 restore.py --snapshots` for saved settings and scheduler data. Review these before applying changes.

## If you lost a device

Revoke its token in [Devices & tokens](/devices) and issue a new one. Each valid device token can read all backups on its deployment.

# Check a backup

A recent check-in tells you the device reached the site. The sync log tells you what it backed up.

## Find the last upload

Open [Sync log](/sync-log) on your deployment. Look for a completed chat run and compare its time with the conversation you want. On a quiet day the scheduler may only report tasks and connectors. Check [Chats](/chats) before starting another run.

## Read the storage numbers

| Reading | What it measures |
| --- | --- |
| Cloud file storage | Files copied to your Convex deployment |
| Device storage | Used and available space on the shared data volume |
| SSD capacity | Size of the installed SSD |
| Last check-in | The last time the device contacted the site |

[Device settings](/settings#device) lets you request a fresh reading if the check-in service is installed. The next poll picks up the request. This leaves your backup schedule and chat history alone. See [Pamir’s storage guide](https://docs.pamir.ai/storage) for physical drives.

## If the backup is late

Check the task on Lapis and confirm its time zone. Look for an outstanding approval or a failed step. In Settings you can enable email alerts for failed runs and five days without a sync. The deployment needs a Resend API key. The default sender can only reach the Resend account email.

[Preview a restore](/docs/restore)

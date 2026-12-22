import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { FilesEvery } from "../../convex/lib/schedule";
import { useNow } from "../lib/useNow";
import type { Device } from "./DeviceSettings";
import { ErrorBanner, Time } from "./ui";

const OPTIONS: { value: FilesEvery; label: string }[] = [
  { value: "1d", label: "Every night" },
  { value: "3d", label: "Every 3 days" },
  { value: "1w", label: "Weekly" },
];

/** On/off switch and frequency. The Lapis reads both each night before it uploads. */
export function NightlyBackup({ device }: { device: Device }) {
  const now = useNow();
  const save = useMutation(api.devices.setFileBackup);
  const lastRun = useQuery(api.runs.lastFiles, { deviceId: device._id });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<unknown>();
  const installed = device.filesCheckedAt !== undefined;
  const on = !device.filesOff;
  const every = device.filesEvery ?? "1d";

  async function change(next: { on: boolean; every: FilesEvery }) {
    setSaving(true);
    setError(undefined);
    try {
      await save({ deviceId: device._id, ...next });
    } catch (e) {
      setError(e);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="nightly" id="nightly-backup">
      <div className="nightly-head">
        <h3 id="nightly-h">Nightly file and settings backup</h3>
        {installed && (
          <button
            type="button"
            role="switch"
            aria-checked={on}
            aria-labelledby="nightly-h"
            className="switch"
            disabled={saving}
            onClick={() => change({ on: !on, every })}
          >
            <span className="switch-track" aria-hidden="true" />
            {on ? "On" : "Off"}
          </button>
        )}
      </div>
      {!installed ? (
        <p className="muted">
          Not set up on this Lapis yet. <Link to="/guide#daily-backup">Set it up in the guide</Link>
        </p>
      ) : (
        <>
          <div className="seg" role="group" aria-label="How often files and settings back up">
            {OPTIONS.map((o) => (
              <button
                key={o.value}
                type="button"
                aria-pressed={every === o.value}
                disabled={saving || !on}
                onClick={() => change({ on, every: o.value })}
              >
                {o.label}
              </button>
            ))}
          </div>
          <p className="muted" role="status">
            {on
              ? "Runs around 3:30 AM Lapis time, or when Lapis next starts. Changes apply on the next run."
              : "Files and settings won’t back up by themselves. Existing backups stay. Chats keep syncing."}{" "}
            {lastRun === undefined ? null : lastRun === null ? (
              "No file backup yet."
            ) : (
              <>
                Last file backup <Time ts={lastRun} now={now} />.
              </>
            )}
          </p>
        </>
      )}
      {!!error && <ErrorBanner error={error} />}
    </div>
  );
}

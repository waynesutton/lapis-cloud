import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { RefreshCw } from "lucide-react";
import { api } from "../../convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import { diskSize } from "../lib/format";
import { useNow } from "../lib/useNow";
import { NightlyBackup } from "./NightlyBackup";
import { InfoTip } from "./Tooltip";
import { ErrorBanner, Skeleton, Time } from "./ui";

export function DeviceSettings() {
  const devices = useQuery(api.devices.list)?.filter((device) => !device.revokedAt);
  const [params, setParams] = useSearchParams();
  const selected = params.get("device");
  const device = devices?.find((d) => d._id === selected) ?? devices?.[0];
  return (
    <section className="panel" id="device" aria-labelledby="device-h">
      <div className="panel-head">
        <h2 id="device-h">Device</h2>
        {devices && devices.length > 1 ? (
          <select
            className="select"
            aria-label="Device"
            style={{ width: "auto" }}
            value={device?._id}
            onChange={(e) => setParams({ device: e.target.value }, { replace: true })}
          >
            {devices.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name}
              </option>
            ))}
          </select>
        ) : (
          <span className="muted">{device?.name}</span>
        )}
      </div>
      {!devices ? (
        <Skeleton />
      ) : !device ? (
        <Link className="btn" to="/devices">
          Connect a device
        </Link>
      ) : (
        <DeviceReading key={device._id} device={device} />
      )}
    </section>
  );
}

export type Device = FunctionReturnType<typeof api.devices.list>[number];

function DeviceReading({ device }: { device: Device }) {
  const now = useNow();
  const request = useMutation(api.devices.requestCheckIn);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<unknown>();
  const [requestedAfter, setRequestedAfter] = useState<number>();
  const { storage, refreshRequestedAt } = device;
  const waiting = refreshRequestedAt !== undefined;
  const delayed = waiting && now - refreshRequestedAt > 2 * 60_000;

  async function refresh() {
    setSending(true);
    setError(undefined);
    setRequestedAfter(undefined);
    try {
      await request({ deviceId: device._id });
      setRequestedAfter(storage?.reportedAt ?? 0);
    } catch (e) {
      setError(e);
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <div className="device-reading">
        <div>
          <h3>Check-in</h3>
          <dl className="balance-list">
            <dt>
                  <span className="with-tip">
                    Last check-in
                    <InfoTip about="Last check-in">The last time the Lapis contacted this site, even with nothing to back up.</InfoTip>
                  </span>
                </dt>
            <dd>
              <Time ts={device.lastSeenAt} now={now} />
            </dd>
            <dt>Last chat backup</dt>
            <dd>
              <Time ts={device.lastSyncAt} now={now} />
            </dd>
          </dl>
          <button type="button" className="btn primary" onClick={refresh} disabled={sending || waiting}>
            <RefreshCw size={16} />
            {sending ? "Requesting…" : waiting ? "Refresh requested" : "Refresh device"}
          </button>
          <p className="muted" role="status">
            {delayed
              ? "Still waiting. Check the device’s network and check-in timer. The request is saved."
              : waiting
                ? "Waiting for Lapis. A connected device usually replies within a minute."
                : requestedAfter !== undefined && storage && storage.reportedAt > requestedAfter
                  ? "Storage refreshed. No backup was started."
                  : "Storage updates every 15 minutes while connected. Refreshing sends no chat and starts no backup."}
          </p>
          {!!error && <ErrorBanner error={error} onRetry={refresh} />}
        </div>
        <div>
          <h3>Device storage</h3>
          {storage ? (
            <>
              <dl className="balance-list">
                <dt>NVMe SSD capacity</dt>
                <dd>{storage.ssdBytes ? diskSize(storage.ssdBytes) : "Unavailable"}</dd>
                <dt>
                  <span className="with-tip">
                    Combined capacity
                    <InfoTip about="Combined capacity">The SSD and the built-in storage, which the Lapis joins into one volume.</InfoTip>
                  </span>
                </dt>
                <dd>{diskSize(storage.totalBytes)}</dd>
                <dt>Used</dt>
                <dd>{diskSize(storage.usedBytes)}</dd>
                <dt>
                  <span className="with-tip">
                    Reserved
                    <InfoTip about="Reserved">Space the file system keeps for itself. Files can’t use it.</InfoTip>
                  </span>
                </dt>
                <dd>{diskSize(storage.totalBytes - storage.usedBytes - storage.availableBytes)}</dd>
                <dt>Available</dt>
                <dd>{diskSize(storage.availableBytes)}</dd>
              </dl>
              <div className="storage-strip" aria-hidden="true">
                <span style={{ width: (100 * storage.usedBytes) / storage.totalBytes + "%" }} />
              </div>
              <p className="muted">
                Used and available space include internal storage. Measured <Time ts={storage.reportedAt} now={now} />.
              </p>
            </>
          ) : (
            <p className="muted">
              No reading yet.{" "}
              <Link className="small" to="/guide#storage-timer">
                Set up the check-in timer
              </Link>
            </p>
          )}
        </div>
      </div>
      <NightlyBackup device={device} />
    </>
  );
}

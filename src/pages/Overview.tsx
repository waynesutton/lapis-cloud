import { Link } from "react-router-dom";
import { ArrowRight, CircleAlert, CircleCheck, Clock, MessageSquare } from "lucide-react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { LapisScreen } from "../components/LapisScreen";
import { InfoTip } from "../components/Tooltip";
import { Empty, Note, Skeleton, StatusPill, Time } from "../components/ui";
import { diskSize, formatBytes, formatDateTime, formatNumber } from "../lib/format";
import { formatTime } from "../lib/taskSchedule";
import { isLate, isOld } from "../lib/schedule";
import { useNow } from "../lib/useNow";

export function Overview() {
  const now = useNow();
  const stats = useQuery(api.dashboard.stats);
  const devices = useQuery(api.devices.list);
  const alertSettings = useQuery(api.alerts.getSettings);
  const alertsData = useQuery(api.alerts.list, { limit: 10 });
  const dismissAlert = useMutation(api.alerts.dismiss);
  const runs = useQuery(api.runs.listRecent, { limit: 8 });
  const recent = useQuery(api.chats.list, { paginationOpts: { numItems: 6, cursor: null } });
  const active = devices?.filter((device) => !device.revokedAt);
  const primary = active?.find((device) => device.lastSyncAt === stats?.lastSyncAt) ?? active?.[0];
  const tasks = useQuery(api.device.scheduledTasks, primary ? { deviceId: primary._id } : "skip");
  const schedule = tasks?.find((task) => task.name.toLowerCase() === "lapis convex sync");
  const staleDays = alertSettings?.enabled === false ? 0 : (alertSettings?.staleDays ?? 5);
  const late = active?.some((device) => isLate(device.syncEvery, device.lastSyncAt, now, staleDays));
  const activeAlerts = (alertsData?.active ?? []) as Array<{
    _id: any;
    kind: string;
    title: string;
    detail: string;
  }>;
  const running = runs?.some((run) => run.status === "running");
  const cap = stats?.capped ? "+" : "";

  return (
    <>
      <header className="overview-head">
        <h1>Chat backup</h1>
        <Link to="/sync-log" className="btn primary">
          Sync log <ArrowRight size={16} />
        </Link>
        <div className="backup-state" role="status">
          {!stats || !devices || !runs ? (
            "Checking backup…"
          ) : stats.anyError || late ? (
            <Link to="/devices">
              <CircleAlert size={18} /> {stats.anyError ? "Sync error" : "Sync overdue"}. Check devices
            </Link>
          ) : running ? (
            <>
              <Clock size={18} /> Syncing
            </>
          ) : stats.lastSyncAt ? (
            <>
              <CircleCheck size={18} />
              <span>
                Last chat sync{" "}
                <time dateTime={new Date(stats.lastSyncAt).toISOString()}>
                  {new Date(stats.lastSyncAt).toLocaleString(undefined, {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </time>
              </span>
            </>
          ) : (
            "Waiting for your first backup"
          )}
        </div>
      </header>
      {activeAlerts.length > 0 && (
        <div className="stack" style={{ gap: 8, marginBottom: 18 }}>
          {activeAlerts.slice(0, 3).map((a) => (
            <div key={a._id} className={a.kind === "sync_failed" ? "alert row spread" : "callout row spread"} role="alert">
              <div>
                <strong>{a.title}</strong>
                <div className="small muted" style={{ marginTop: 2 }}>
                  {a.detail}
                </div>
              </div>
              <div className="row" style={{ gap: 8, flexShrink: 0 }}>
                <Link className="btn sm" to="/settings#alerts">
                  Alert settings
                </Link>
                <button className="btn sm" type="button" onClick={() => dismissAlert({ alertId: a._id })}>
                  Dismiss
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {active && !active.some((device) => device.lastSyncAt) && (
        <div className="callout row spread" style={{ marginBottom: 18 }}>
          <span>Connect your Lapis to start backing up chats.</span>
          <Link className="btn primary sm" to="/guide">
            Open the setup guide
          </Link>
        </div>
      )}
      <div className="overview-grid">
        <LapisScreen />
        <section className="panel device-card" aria-label="Backup device">
          <div className="device-photo" />
          <div className="device-info">
            {!devices ? (
              <Skeleton />
            ) : primary ? (
              <>
                <h2>
                  <Link to="/devices">{primary.name}</Link>
                </h2>
                <Link className="schedule-link" to="/tasks">
                  {!tasks
                    ? "Checking schedule…"
                    : schedule
                      ? schedule.enabled
                        ? schedule.schedule.replace(
                            / at ([01]\d:[0-5]\d|2[0-3]:[0-5]\d)$/,
                            (_, time: string) => " at " + formatTime(time),
                          )
                        : "Sync paused"
                      : "No reported sync schedule"}
                </Link>
                <dl className="balance-list">
                  <dt>Last check-in</dt>
                  <dd>
                    <Time ts={primary.lastSeenAt} now={now} />
                  </dd>
                  <dt>Storage</dt>
                  <dd>
                    <Link to={`/settings?device=${primary._id}#device`} aria-label="View device storage in Settings">
                      {primary.storage?.ssdBytes ? diskSize(primary.storage.ssdBytes) + " SSD" : "Settings"}
                    </Link>
                  </dd>
                  {active && active.length > 1 && (
                    <>
                      <dt>Devices</dt>
                      <dd>{active.length}</dd>
                    </>
                  )}
                </dl>
              </>
            ) : (
              <Link className="btn" to="/devices">
                Add a device
              </Link>
            )}
          </div>
        </section>
        <section className="panel overview-chats" aria-labelledby="chats-h">
          <div className="panel-head">
            <h2 id="chats-h">Recent chats</h2>
            <Link to="/chats" className="action-link">
              All chats <ArrowRight size={16} />
            </Link>
          </div>
          {!recent ? (
            <Skeleton />
          ) : !recent.page.length ? (
            <Empty title="No chats backed up yet">
              <Link to="/devices">Check your devices</Link>
            </Empty>
          ) : (
            recent.page.map((s) => (
              <Link key={s._id} to={`/chats/${s._id}`} className="chat-row">
                <MessageSquare size={17} />
                <span>
                  {s.title || "Untitled chat"}
                  {s.archived && <span className="muted"> (archived)</span>}
                  {s.workspace && !s.workspace.startsWith("workspace-") && <span className="workspace">{s.workspace}</span>}
                </span>
                <span className="muted">
                  {formatNumber(s.messageCount)} {s.messageCount === 1 ? "message" : "messages"}
                </span>
                <Time ts={s.lastMessageAt ?? s.sourceUpdatedAt} now={now} />
              </Link>
            ))
          )}
        </section>
        <section className="panel inventory">
          <h2>Cloud backup</h2>
          {!stats ? (
            <Skeleton />
          ) : (
            <>
              <dl className="balance-list">
                <dt>Chats</dt>
                <dd>
                  {formatNumber(stats.sessions)}
                  {cap}
                </dd>
                <dt>Messages</dt>
                <dd>
                  {formatNumber(stats.messages)}
                  {cap}
                </dd>
                <dt>Files</dt>
                <dd>
                  {formatNumber(stats.files)}
                  {cap}
                </dd>
                <dt>
                  <span className="with-tip">
                    Cloud file storage
                    <InfoTip about="Cloud file storage">Total size of your backed-up files in Convex. Chats and settings aren’t counted.</InfoTip>
                  </span>
                </dt>
                <dd>
                  {formatBytes(stats.storageBytes)}
                  {cap}
                </dd>
              </dl>
              <h3 className="backup-dates">Last backed up</h3>
              <dl className="balance-list">
                {(
                  [
                    ["Chats", stats.lastSyncAt],
                    ["Files", stats.lastFilesAt],
                    ["Settings", stats.lastSettingsAt],
                  ] as [string, number | null][]
                ).map(([label, ts]) => (
                  <div key={label} style={{ display: "contents" }}>
                    <dt>{label}</dt>
                    <dd>
                      {ts ? <Time ts={ts} now={now} /> : "Not yet"}
                      {label !== "Chats" && isOld(ts, now, stats.filesLateDays) && <span className="pill warn backup-old">OLD</span>}
                    </dd>
                  </div>
                ))}
              </dl>
              {(isOld(stats.lastFilesAt, now, stats.filesLateDays) || isOld(stats.lastSettingsAt, now, stats.filesLateDays)) && (
                <Link to="/settings#device" className="action-link">
                  Check nightly backup <ArrowRight size={16} />
                </Link>
              )}
              {stats.capped && <p className="muted">Counts include up to 5,000 chats and files.</p>}
            </>
          )}
        </section>
        <section className="panel overview-runs" aria-labelledby="runs-h">
          <div className="panel-head">
            <h2 id="runs-h">Recent runs</h2>
            <Link to="/sync-log" className="action-link">
              Sync log <ArrowRight size={16} />
            </Link>
          </div>
          {!runs ? (
            <Skeleton />
          ) : !runs.length ? (
            <Empty title="No runs yet" />
          ) : (
            runs.map((run) => (
              <div className="run-line" key={run._id}>
                <strong>{run.kind}</strong>
                <span>{run.deviceName}</span>
                <time dateTime={new Date(run.startedAt).toISOString()}>{formatDateTime(run.startedAt)}</time>
                <span>
                  {run.messages != null
                    ? formatNumber(run.messages) + (run.messages === 1 ? " message" : " messages")
                    : run.files != null
                      ? formatNumber(run.files) + (run.files === 1 ? " file" : " files")
                      : ""}
                </span>
                <StatusPill status={run.status} />
              </div>
            ))
          )}
        </section>
      </div>
      <Note>Heap stays the source of truth. Convex mirrors visible chats for backup and search.</Note>
    </>
  );
}

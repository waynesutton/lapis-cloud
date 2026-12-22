import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { formatDateTime, formatDuration, formatNumber } from "../lib/format";
import { Dialog, Empty, Skeleton, StatusPill } from "./ui";

const measures = { messages: "Messages", sessions: "Chats" } as const;
type Measure = keyof typeof measures;
const stamp = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

// Each strip is one recorded chat upload. Gaps are unknown counts, not zeroes.
export function LapisScreen() {
  const result = useQuery(api.runs.listRecent, { kind: "chats", limit: 8 });
  const [metric, setMetric] = useState<Measure>("messages");
  const [selection, setSelection] = useState<string>();
  const [details, setDetails] = useState<NonNullable<typeof result>[number]>();

  if (!result)
    return (
      <section className="panel">
        <Skeleton lines={5} />
      </section>
    );
  if (!result.length)
    return (
      <section className="panel">
        <Empty title="No chat syncs yet">
          <p>Your first upload will appear here.</p>
        </Empty>
      </section>
    );

  const runs = [...result].reverse();
  const selected = runs.find((run) => run._id === selection) ?? result[0];
  const detailRun = details && (runs.find((run) => run._id === details._id) ?? details);
  const value = selected[metric];
  const max = Math.max(1, ...runs.map((run) => run[metric] ?? 0));
  const label = measures[metric].toLowerCase();
  const repeatedDays = new Set(runs.map((run) => new Date(run.startedAt).getDate())).size < runs.length;

  return (
    <section className="panel history" aria-labelledby="history-title">
      <div className="row spread">
        <h2 id="history-title">Sync history</h2>
        <div className="seg" role="group" aria-label="Chart measure">
          {(["messages", "sessions"] as const).map((key) => (
            <button key={key} aria-pressed={key === metric} onClick={() => setMetric(key)}>
              {measures[key]}
            </button>
          ))}
        </div>
      </div>
      <div className="reading row" aria-live="polite" aria-atomic="true">
        {value == null ? (
          <span>{measures[metric]} unavailable</span>
        ) : (
          <>
            <strong>{formatNumber(value)}</strong>
            <span>{value === 1 ? label.slice(0, -1) : label}</span>
          </>
        )}
        {selected.status !== "ok" && <StatusPill status={selected.status} />}
        <time dateTime={new Date(selected.startedAt).toISOString()}>{stamp.format(selected.startedAt)}</time>
      </div>
      <div className="pixel-chart" role="group" aria-label="Chat syncs, oldest to newest">
        {runs.map((run, i) => {
          const count = run[metric];
          const description = [
            run.deviceName,
            formatDateTime(run.startedAt),
            run.status,
            count == null ? "Count unavailable" : formatNumber(count) + " " + label,
          ].join(", ");
          return (
            <button
              key={run._id}
              className="pixel-column"
              aria-pressed={selected._id === run._id}
              aria-label={description}
              data-tip={description}
              onClick={() => setSelection(run._id)}
            >
              <span className="pixel-track" aria-hidden="true">
                {count != null && <span style={{ height: (count / max) * 100 + "%" }} />}
              </span>
              <span>
                {run.status === "error"
                  ? "!"
                  : count == null
                    ? "?"
                    : repeatedDays
                      ? "#" + (i + 1)
                      : new Date(run.startedAt).getDate()}
              </span>
            </button>
          );
        })}
      </div>
      <div className="row spread">
        <span className="muted">
          Last {runs.length} chat {runs.length === 1 ? "sync" : "syncs"}
        </span>
        <button
          className="action-link"
          onClick={() => {
            setSelection(selected._id);
            setDetails(selected);
          }}
        >
          Run details <ChevronRight size={16} />
        </button>
      </div>
      {detailRun && (
        <Dialog
          title="Chat backup"
          onClose={() => setDetails(undefined)}
          actions={
            <>
              <button className="btn" onClick={() => setDetails(undefined)}>
                Close
              </button>
              <Link className="btn primary" to="/sync-log">
                Sync log
              </Link>
            </>
          }
        >
          <dl className="kv">
            <dt>Device</dt>
            <dd>{detailRun.deviceName}</dd>
            <dt>Started</dt>
            <dd>{formatDateTime(detailRun.startedAt)}</dd>
            <dt>Status</dt>
            <dd>
              <StatusPill status={detailRun.status} />
            </dd>
            <dt>Messages</dt>
            <dd>{detailRun.messages == null ? "Unavailable" : formatNumber(detailRun.messages)}</dd>
            <dt>Chats</dt>
            <dd>{detailRun.sessions == null ? "Unavailable" : formatNumber(detailRun.sessions)}</dd>
            {detailRun.finishedAt != null && (
              <>
                <dt>Duration</dt>
                <dd>{formatDuration(detailRun.finishedAt - detailRun.startedAt)}</dd>
              </>
            )}
          </dl>
          {detailRun.error && <p className="alert">{detailRun.error}</p>}
        </Dialog>
      )}
    </section>
  );
}

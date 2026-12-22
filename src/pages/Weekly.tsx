import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { api } from "../../convex/_generated/api";
import {
  CopyButton,
  Empty,
  LapisMessage,
  Note,
  PageHead,
  Pill,
  Skeleton,
  Stat,
  Time,
  errorText,
} from "../components/ui";
import { Markdown } from "../components/Markdown";
import { APPLY_MESSAGE } from "../lib/lapisChat";
import { DAY_SHORT, dateKey, formatTime, weekdayIndex } from "../lib/taskSchedule";
import { formatNumber } from "../lib/format";
import { useNow } from "../lib/useNow";
import { useDevicePicker } from "./Device";

/** Monday 00:00 of the week `offset` weeks from this one, in the browser's time zone. */
function weekStart(offset: number): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - weekdayIndex(now) + offset * 7);
}

const shortDate = (d: Date) => d.toLocaleDateString(undefined, { month: "short", day: "numeric" });

export function Weekly() {
  const now = useNow();
  const { devices, deviceId, picker } = useDevicePicker();
  const [offset, setOffset] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startDate = weekStart(offset);
  const endDate = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + 7);
  const lastDay = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate() - 1);
  const start = startDate.getTime();
  const end = endDate.getTime();
  const weekKey = dateKey(startDate);
  const label = `${shortDate(startDate)} to ${shortDate(lastDay)}, ${lastDay.getFullYear()}`;

  const data = useQuery(api.digest.week, deviceId ? { start, end, deviceId } : "skip");
  const summary = useQuery(api.digest.summary, deviceId ? { deviceId, weekKey } : "skip");
  const request = useMutation(api.digest.request);
  const cancel = useMutation(api.prompts.cancel);

  if (devices && devices.length === 0) {
    return (
      <>
        <PageHead eyebrow="Backup" title="Weekly summary" />
        <Empty title="No device yet">
          Add your Lapis on <Link to="/devices">Devices</Link> first.
        </Empty>
      </>
    );
  }

  const chats = data?.chats ?? [];
  // One bucket per day, Monday first, by when the chat was last active.
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
    const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
    return { date: d, chats: chats.filter((c) => c.updatedAt >= d.getTime() && c.updatedAt < next.getTime()) };
  });
  const max = Math.max(1, ...days.map((d) => d.chats.length));
  const busiest = days.reduce((a, b) => (b.chats.length > a.chats.length ? b : a), days[0]);
  const started = chats.filter((c) => !c.carriedOver).length;
  const messages = chats.reduce((n, c) => n + c.messageCount, 0);
  const workspaces = new Map<string, number>();
  // Most folders are one chat each with an id for a name, which says nothing here.
  for (const c of chats) if (c.workspace && !c.workspace.startsWith("workspace-")) workspaces.set(c.workspace, (workspaces.get(c.workspace) ?? 0) + 1);
  const today = dateKey(new Date(now));

  async function ask() {
    if (!deviceId) return;
    setError(null);
    setBusy(true);
    try {
      await request({ deviceId, weekKey, start, end, label });
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHead
        eyebrow="Backup"
        title="Weekly summary"
        sub="What you and your Lapis worked on each week, from your backed-up chats."
        actions={picker}
      />

      <div className="stack">
        <section className="panel" aria-labelledby="days-h">
          <div className="panel-head">
            <h2 id="days-h">Chats by day</h2>
            <div className="week-nav">
              <button className="icon-btn" onClick={() => setOffset(offset - 1)} aria-label="Previous week" data-tip="Previous week">
                <ChevronLeft size={18} />
              </button>
              <div className="week-label" aria-live="polite">
                <strong>
                  {offset === 0 ? "This week" : offset === -1 ? "Last week" : `Week of ${shortDate(startDate)}`}
                </strong>
                <span className="muted">{label}</span>
              </div>
              <button
                className="icon-btn"
                onClick={() => setOffset(offset + 1)}
                disabled={offset >= 0}
                aria-label="Next week"
                data-tip="Next week"
              >
                <ChevronRight size={18} />
              </button>
              {offset !== 0 && (
                <button className="btn sm" onClick={() => setOffset(0)}>
                  This week
                </button>
              )}
            </div>
          </div>
          {!data ? (
            <Skeleton lines={5} />
          ) : (
            <div className="week-bars">
              {days.map((d, i) => (
                <a
                  key={i}
                  href={d.chats.length ? "#day-" + dateKey(d.date) : undefined}
                  aria-label={DAY_SHORT[i] + ", " + d.chats.length + (d.chats.length === 1 ? " chat" : " chats")}
                  className="week-bar"
                  data-today={dateKey(d.date) === today}
                >
                  <span className="week-column">
                    <span className="week-bar-n">{d.chats.length}</span>
                    <span className="week-bar-fill" style={{ height: `${(d.chats.length / max) * 100}%` }} />
                  </span>
                  <span className="week-bar-day">{DAY_SHORT[i]}</span>
                  <span className="week-bar-date">{d.date.getDate()}</span>
                </a>
              ))}
            </div>
          )}
          <p className="muted">Grouped by the last activity in each chat.</p>
          {workspaces.size > 0 && (
            <div className="row" style={{ gap: 6, marginTop: 14 }}>
              <span className="small muted">Workspaces:</span>
              {[...workspaces.entries()]
                .sort((a, b) => b[1] - a[1])
                .slice(0, 8)
                .map(([w, n]) => (
                  <Pill key={w}>
                    {w} {n}
                  </Pill>
                ))}
            </div>
          )}
        </section>
        <div className="week-layout">
          <section className="panel" aria-labelledby="sum-h">
            <div className="panel-head">
              <h2 id="sum-h">Weekly recap</h2>
              {summary?.status === "done" && summary.reply && <CopyButton text={summary.reply} />}
            </div>
            {summary === undefined || !data ? (
              <Skeleton lines={4} />
            ) : summary?.status === "done" && summary.reply ? (
              <>
                <Markdown text={summary.reply} />
                <div className="row" style={{ gap: 10, marginTop: 14 }}>
                  <span className="small muted">
                    Written <Time ts={summary.doneAt} now={now} />
                  </span>
                  <button className="btn sm" onClick={ask} disabled={busy}>
                    Write it again
                  </button>
                </div>
              </>
            ) : summary?.status === "pending" ? (
              <div className="stack" style={{ gap: 12 }}>
                <div className="row spread">
                  <span>
                    <Pill tone="warn">WAITING</Pill> Asked <Time ts={summary.createdAt} now={now} />. The Lapis writes
                    it on its next check.
                  </span>
                  <button
                    className="btn sm"
                    onClick={() => cancel({ promptId: summary._id }).catch((e) => setError(errorText(e)))}
                  >
                    Cancel
                  </button>
                </div>
                <LapisMessage message={APPLY_MESSAGE} label="Copy message to write it now" />
              </div>
            ) : (
              <div className="stack" style={{ gap: 12 }}>
                {summary?.status === "failed" && (
                  <p style={{ margin: 0 }}>
                    <Pill tone="err">FAILED</Pill> <span className="small">{summary.reply}</span>
                  </p>
                )}
                <p className="muted" style={{ margin: 0 }}>
                  {chats.length === 0
                    ? "No chats were backed up for this week, so there's nothing to summarize."
                    : "Summarize this week’s chats, decisions and open questions."}
                </p>
                {chats.length > 0 && (
                  <div className="row" style={{ gap: 12 }}>
                    <button className="btn primary" onClick={ask} disabled={busy || !deviceId}>
                      {summary?.status === "failed" ? "Try again" : "Ask Lapis to summarize"}
                    </button>
                    <span className="small muted">The request goes to Send to Lapis. The recap will appear here.</span>
                  </div>
                )}
              </div>
            )}
            {error && (
              <p className="small" style={{ color: "var(--err)", margin: "10px 0 0" }}>
                {error}
              </p>
            )}
          </section>
          <section className="panel week-stats">
            <h2>Week in numbers</h2>
            <Stat label="Chats active" value={data ? formatNumber(chats.length) + (data.capped ? "+" : "") : "…"} />
            <Stat
              label="Started this week"
              value={data ? formatNumber(started) : "…"}
              hint={data && chats.length > started ? `${chats.length - started} carried over` : undefined}
            />
            <Stat
              label="Messages in them"
              value={data ? formatNumber(messages) : "…"}
              hint="whole chats, not only this week"
            />
            <Stat
              label="Busiest day"
              value={
                !data
                  ? "…"
                  : busiest.chats.length
                    ? busiest.date.toLocaleDateString(undefined, { weekday: "long" })
                    : "n/a"
              }
              hint={
                data && busiest.chats.length
                  ? `${busiest.chats.length} chat${busiest.chats.length === 1 ? "" : "s"}`
                  : undefined
              }
            />
          </section>
        </div>
        <section className="panel" aria-labelledby="chats-h">
          <div className="panel-head">
            <h2 id="chats-h">Chats this week</h2>
            <span className="small muted">{data ? `${chats.length}${data.capped ? "+" : ""}` : ""}</span>
          </div>
          {!data ? (
            <Skeleton lines={5} />
          ) : chats.length === 0 ? (
            <p className="muted" style={{ margin: 0 }}>
              Nothing backed up for this week.{offset === 0 ? " Chats show up here after the next sync." : ""}
            </p>
          ) : (
            [...days]
              .reverse()
              .filter((d) => d.chats.length > 0)
              .map((d) => (
                <div key={dateKey(d.date)} id={"day-" + dateKey(d.date)} className="week-day" tabIndex={-1}>
                  <h3>{d.date.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</h3>
                  <div className="list">
                    {d.chats.map((c) => (
                      <Link key={c._id} to={`/chats/${c._id}`} className="list-item">
                        <div className="row spread">
                          <span className="title-line">{c.title ?? "Untitled chat"}</span>
                          <span className="small muted" style={{ whiteSpace: "nowrap" }}>
                            {formatTime(
                              `${new Date(c.updatedAt).getHours()}:${String(new Date(c.updatedAt).getMinutes()).padStart(2, "0")}`,
                            )}{" "}
                            · {c.messageCount} msg
                          </span>
                        </div>
                        {c.opener && <div className="small muted week-opener">{c.opener}</div>}
                        {c.carriedOver && (
                          <div style={{ marginTop: 4 }}>
                            <Pill>CONTINUED FROM EARLIER</Pill>
                          </div>
                        )}
                      </Link>
                    ))}
                  </div>
                </div>
              ))
          )}
          {data?.capped && (
            <p className="small muted" style={{ margin: "10px 0 0" }}>
              Showing the 200 most recent chats of this week.
            </p>
          )}
        </section>
        <Note>
          The counts come straight from your backup. The written summary comes from your Lapis, using its own model, so
          no AI key is stored in this app. It can only be as current as your last chat sync.
        </Note>
      </div>
    </>
  );
}

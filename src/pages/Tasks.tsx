import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { CalendarDays, List, Plus } from "lucide-react";
import { api } from "../../convex/_generated/api";
import type { Doc, Id } from "../../convex/_generated/dataModel";
import { ConfirmDialog, Dialog, Empty, LapisMessage, Note, PageHead, Pill, Skeleton, Time, errorText } from "../components/ui";
import { DateTimePicker, MonthCalendar, TimePicker } from "../components/Calendar";
import { InfoTip } from "../components/Tooltip";
import {
  DAY_NAMES,
  DAY_SHORT,
  buildSchedule,
  dateKey,
  formatRun,
  formatTime,
  nextRuns,
  parseSchedule,
  runTimeOn,
  type Sched,
} from "../lib/taskSchedule";
import { useNow } from "../lib/useNow";
import { APPLY_MESSAGE } from "../lib/lapisChat";
import { useDevicePicker } from "./Device";


const OP_LABEL: Record<Doc<"taskCommands">["op"], string> = {
  create: "Create",
  update: "Change",
  pause: "Pause",
  resume: "Turn on",
  delete: "Delete",
};

type Mode = "once" | "daily" | "weekdays" | "weekly" | "interval" | "custom";

const MODES: { id: Mode; label: string }[] = [
  { id: "once", label: "One time" },
  { id: "daily", label: "Every day" },
  { id: "weekdays", label: "Weekdays" },
  { id: "weekly", label: "Weekly" },
  { id: "interval", label: "Every few hours" },
  { id: "custom", label: "Custom" },
];

const INTERVALS = [
  { minutes: 15, label: "15 minutes" },
  { minutes: 30, label: "30 minutes" },
  { minutes: 60, label: "1 hour" },
  { minutes: 120, label: "2 hours" },
  { minutes: 240, label: "4 hours" },
  { minutes: 360, label: "6 hours" },
  { minutes: 720, label: "12 hours" },
];

function modeOf(s: Sched | null): Mode {
  if (!s) return "custom";
  if (s.kind === "interval") return "interval";
  if (s.kind === "once") return "once";
  if (s.days.length === 7) return "daily";
  if (s.days.length === 5 && s.days.every((d, i) => d === i)) return "weekdays";
  return "weekly";
}

function TaskForm({
  deviceId,
  task,
  startDate,
  onClose,
}: {
  deviceId: Id<"devices">;
  task?: Doc<"scheduledTasks">;
  /** Opens on "One time" with this day picked. */
  startDate?: string;
  onClose: () => void;
}) {
  const queue = useMutation(api.tasks.queue);
  const parsed = task ? parseSchedule(task.schedule) : null;
  const [name, setName] = useState(task?.name ?? "");
  const [message, setMessage] = useState(task?.message ?? "");
  const [mode, setMode] = useState<Mode>(task ? modeOf(parsed) : startDate ? "once" : "daily");
  const [time, setTime] = useState(parsed && parsed.kind !== "interval" ? parsed.time : "09:00");
  const [days, setDays] = useState<number[]>(parsed?.kind === "days" && modeOf(parsed) === "weekly" ? parsed.days : [0]);
  const [date, setDate] = useState(parsed?.kind === "once" ? parsed.date : (startDate ?? ""));
  const [minutes, setMinutes] = useState(parsed?.kind === "interval" ? parsed.minutes : 60);
  const [custom, setCustom] = useState(task?.schedule ?? "");
  const [notify, setNotify] = useState(false);
  // When editing, only send notify if the user changed it.
  const [notifyTouched, setNotifyTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const sched: Sched | null =
    mode === "once"
      ? { kind: "once", date, time }
      : mode === "daily"
        ? { kind: "days", days: [0, 1, 2, 3, 4, 5, 6], time }
        : mode === "weekdays"
          ? { kind: "days", days: [0, 1, 2, 3, 4], time }
          : mode === "weekly"
            ? { kind: "days", days: [...days].sort((a, b) => a - b), time }
            : mode === "interval"
              ? { kind: "interval", minutes }
              : parseSchedule(custom);
  const schedule = mode === "custom" ? custom.trim() : sched ? buildSchedule(sched) : "";
  const now = new Date();
  const upcoming = sched && schedule ? nextRuns(sched, now, 3) : [];
  const intervalOptions = INTERVALS.some((i) => i.minutes === minutes) ? INTERVALS : [...INTERVALS, { minutes, label: `${minutes} minutes` }];

  async function save() {
    setError(null);
    setBusy(true);
    try {
      if (task) {
        // "Every Monday at 09:00" and "every Monday at 09:00" are the same schedule.
        const before = parsed ? buildSchedule(parsed) : task.schedule.trim();
        const changed = schedule.toLowerCase() !== before.toLowerCase();
        await queue({
          deviceId,
          op: "update",
          externalId: task.externalId,
          name: name.trim() !== task.name ? name : undefined,
          message: message.trim() !== task.message ? message : undefined,
          schedule: changed ? schedule : undefined,
          tz: changed ? tz : undefined,
          notify: notifyTouched ? notify : undefined,
        });
      } else {
        await queue({ deviceId, op: "create", name, message, schedule, tz, notify });
      }
      onClose();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      title={task ? `Change ${task.name}` : "New scheduled task"}
      onClose={onClose}
      actions={
        <>
          <button className="btn" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button className="btn primary" onClick={save} disabled={busy || !name.trim() || !message.trim() || !schedule}>
            {task ? "Save change" : "Add task"}
          </button>
        </>
      }
    >
      <div className="stack" style={{ gap: 16 }}>
        <div className="field">
          <label htmlFor="t-name">Name</label>
          <input id="t-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Morning inbox review" />
        </div>
        <div className="field">
          <label htmlFor="t-msg">What should the Lapis do?</label>
          <textarea
            id="t-msg"
            className="textarea"
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Review my inbox and list anything that needs a reply today."
          />
        </div>

        <div className="field">
          <div className="field-label" id="t-when">
            When
          </div>
          <div className="chips" role="group" aria-labelledby="t-when">
            {MODES.map((m) => (
              <button type="button" key={m.id} className="chip" aria-pressed={mode === m.id} onClick={() => setMode(m.id)}>
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {mode === "once" && <DateTimePicker date={date} time={time} onDate={setDate} onTime={setTime} idPrefix="t-once" />}

        {mode === "weekly" && (
          <div className="field">
            <div className="field-label" id="t-days">
              On these days
            </div>
            <div className="chips" role="group" aria-labelledby="t-days">
              {DAY_SHORT.map((d, i) => (
                <button
                  type="button"
                  key={d}
                  className="chip day"
                  aria-pressed={days.includes(i)}
                  aria-label={DAY_NAMES[i]}
                  onClick={() => setDays(days.includes(i) ? days.filter((x) => x !== i) : [...days, i])}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        )}

        {(mode === "daily" || mode === "weekdays" || mode === "weekly") && (
          <div className="field">
            <div className="field-label">At</div>
            <TimePicker value={time} onChange={setTime} idPrefix="t-time" />
          </div>
        )}

        {mode === "interval" && (
          <div className="field">
            <label htmlFor="t-every">Run every</label>
            <select id="t-every" className="select" style={{ maxWidth: 220 }} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
              {intervalOptions.map((i) => (
                <option key={i.minutes} value={i.minutes}>
                  {i.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {mode === "custom" && (
          <div className="field">
            <label htmlFor="t-custom">Schedule in plain words</label>
            <input
              id="t-custom"
              className="input"
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              placeholder="the first Monday of every month at 10:00"
            />
            <span className="small muted">The Lapis reads this as written. Use it for anything the other options can't say.</span>
          </div>
        )}

        <div className="when-preview" aria-live="polite">
          {schedule ? (
            <>
              <div>
                Runs <strong>{schedule}</strong> <span className="muted">({tz})</span>
              </div>
              {upcoming.length > 0 && <div className="small muted">Next: {upcoming.map((d) => formatRun(d, now)).join(" · ")}</div>}
            </>
          ) : (
            <span className="muted">{mode === "once" ? "Pick a day on the calendar." : mode === "weekly" ? "Pick at least one day." : "Type a schedule."}</span>
          )}
        </div>

        <label className="check small">
          <input
            type="checkbox"
            checked={notify}
            onChange={(e) => {
              setNotify(e.target.checked);
              setNotifyTouched(true);
            }}
          />
          Notify me when it runs{task && !notifyTouched ? " (leave unticked to keep the current setting)" : ""}
        </label>
        <p className="small muted" style={{ margin: 0 }}>
          The Lapis adds this the next time it checks in. Until then it shows as waiting.
        </p>
        {error && (
          <p className="small" style={{ color: "var(--err)", margin: 0 }}>
            {error}
          </p>
        )}
      </div>
    </Dialog>
  );
}

function summary(c: Doc<"taskCommands">, names: Map<string, string>) {
  const target = c.name ?? (c.externalId ? names.get(c.externalId) ?? c.externalId : "");
  const bits = [c.schedule && `runs ${c.schedule}`, c.notify !== undefined && (c.notify ? "notify on" : "notify off")].filter(Boolean);
  return `${target}${bits.length ? ` (${bits.join(", ")})` : ""}`;
}

function NextRun({ schedule, enabled, now }: { schedule: string; enabled: boolean; now: Date }) {
  const sched = parseSchedule(schedule);
  const next = sched && enabled ? nextRuns(sched, now, 1)[0] : null;
  if (!next) return null;
  return <div className="small muted">Next: {formatRun(next, now)}</div>;
}

export function Tasks() {
  const now = useNow();
  const { devices, deviceId, picker } = useDevicePicker();
  const data = useQuery(api.tasks.list, deviceId ? { deviceId } : "skip");
  const queue = useMutation(api.tasks.queue);
  const cancel = useMutation(api.tasks.cancel);
  const [form, setForm] = useState<{ task?: Doc<"scheduledTasks">; startDate?: string } | null>(null);
  const [view, setView] = useState<"list" | "calendar">("list");
  const [month, setMonth] = useState(() => new Date());
  const [day, setDay] = useState(() => dateKey(new Date()));
  const [confirmDelete, setConfirmDelete] = useState<Doc<"scheduledTasks"> | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (devices && devices.length === 0) {
    return (
      <>
        <PageHead eyebrow="Device" title="Scheduled tasks" />
        <Empty title="No device yet">
          Add your Lapis on <Link to="/devices">Devices</Link> first.
        </Empty>
      </>
    );
  }

  // Oldest first: the order the Lapis applies them.
  const pending = data?.commands.filter((c) => c.status === "pending").reverse() ?? [];
  const history = data?.commands.filter((c) => c.status !== "pending").slice(0, 20) ?? [];
  const pendingFor = new Map<string, Doc<"taskCommands">[]>();
  for (const c of pending) if (c.externalId) pendingFor.set(c.externalId, [...(pendingFor.get(c.externalId) ?? []), c]);
  const names = new Map((data?.tasks ?? []).map((t) => [t.externalId, t.name] as const));

  const today = new Date(now);
  const parsedTasks = (data?.tasks ?? []).map((t) => ({ task: t, sched: parseSchedule(t.schedule) }));
  const allDay = parsedTasks.filter((p) => p.sched?.kind === "interval");
  const offCalendar = parsedTasks.filter((p) => !p.sched);
  /** Tasks that run on a calendar day, earliest first. */
  const runsOn = (d: Date) =>
    parsedTasks
      .flatMap((p) => {
        const time = p.sched ? runTimeOn(p.sched, d) : null;
        return time ? [{ task: p.task, time }] : [];
      })
      .sort((a, b) => a.time.localeCompare(b.time));
  const dayDate = new Date(`${day}T00:00`);
  const dayRuns = runsOn(dayDate);

  async function act(op: "pause" | "resume", task: Doc<"scheduledTasks">) {
    setError(null);
    try {
      await queue({ deviceId: deviceId!, op, externalId: task.externalId });
    } catch (e) {
      setError(errorText(e));
    }
  }

  return (
    <>
      <PageHead
        eyebrow="Device"
        title="Scheduled tasks"
        sub="See, add, change, pause and delete the Lapis's scheduled tasks. Changes wait here until the Lapis applies them."
        actions={
          <>
            {picker}
            <button className="btn primary" disabled={!deviceId} onClick={() => setForm({})}>
              <Plus size={14} aria-hidden="true" /> New task
            </button>
          </>
        }
      />

      <div className="stack">
        {error && <Note>{error}</Note>}

        {pending.length > 0 && (
          <section className="panel" aria-labelledby="pending-h">
            <div className="panel-head">
              <h2 id="pending-h">Waiting for the Lapis</h2>
              <span className="small muted">{pending.length}</span>
            </div>
            <ul className="stack" style={{ gap: 8, listStyle: "none", padding: 0, margin: "0 0 14px" }}>
              {pending.map((c) => (
                <li key={c._id} className="row" style={{ gap: 10, justifyContent: "space-between" }}>
                  <span>
                    <Pill tone="warn">{OP_LABEL[c.op].toUpperCase()}</Pill> {summary(c, names)}
                  </span>
                  <button className="btn sm" onClick={() => cancel({ commandId: c._id }).catch((e) => setError(errorText(e)))}>
                    Cancel
                  </button>
                </li>
              ))}
            </ul>
            <p className="small muted" style={{ marginTop: 0 }}>
              The Lapis applies these on its next chat sync. To apply them now:
            </p>
            <LapisMessage message={APPLY_MESSAGE} />
          </section>
        )}

        <section className="panel" aria-labelledby="tasks-h">
          <div className="panel-head">
            <h2 id="tasks-h">On the Lapis</h2>
            <div className="row" style={{ gap: 12 }}>
              <span className="small muted">
                {data?.reportedAt ? (
                  <>
                    list from <Time ts={data.reportedAt} now={now} />
                  </>
                ) : (
                  "not reported yet"
                )}
              </span>
              <div className="seg" role="group" aria-label="View">
                <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")}>
                  <List size={13} aria-hidden="true" /> List
                </button>
                <button type="button" aria-pressed={view === "calendar"} onClick={() => setView("calendar")}>
                  <CalendarDays size={13} aria-hidden="true" /> Calendar
                </button>
              </div>
            </div>
          </div>
          {!data ? (
            <Skeleton lines={4} />
          ) : data.tasks.length === 0 ? (
            <div className="stack" style={{ gap: 10 }}>
              <p className="muted" style={{ margin: 0 }}>
                {data.reportedAt
                  ? "The Lapis has no scheduled tasks."
                  : "The Lapis hasn't sent its task list yet. To send it now:"}
              </p>
              {!data.reportedAt && <LapisMessage message={APPLY_MESSAGE} />}
            </div>
          ) : view === "calendar" ? (
            <div className="stack" style={{ gap: 14 }}>
              <MonthCalendar
                size="lg"
                month={month}
                onMonthChange={setMonth}
                selected={day}
                onSelect={(key) => setDay(key)}
                dayLabel={(d) => {
                  const n = runsOn(d).length;
                  return n ? `${n} task${n === 1 ? "" : "s"}` : "";
                }}
                renderDay={(d) => {
                  const runs = runsOn(d);
                  if (!runs.length) return null;
                  return (
                    <span className="cal-events">
                      {runs.slice(0, 2).map((r) => (
                        <span key={r.task._id} className="cal-event" data-off={!r.task.enabled}>
                          <span className="cal-event-time">{formatTime(r.time).replace(":00", "")}</span> {r.task.name}
                        </span>
                      ))}
                      {runs.length > 2 && <span className="cal-more">+{runs.length - 2} more</span>}
                      <span className="cal-dots" aria-hidden="true">
                        {runs.slice(0, 3).map((r) => (
                          <i key={r.task._id} data-off={!r.task.enabled} />
                        ))}
                      </span>
                    </span>
                  );
                }}
              />

              <div className="day-panel">
                <div className="row spread">
                  <h3>{dayDate.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</h3>
                  {day >= dateKey(today) && (
                    <button className="btn sm" onClick={() => setForm({ startDate: day })}>
                      <Plus size={13} aria-hidden="true" /> New task on this day
                    </button>
                  )}
                </div>
                {dayRuns.length === 0 ? (
                  <p className="small muted" style={{ margin: "8px 0 0" }}>
                    Nothing runs at a set time on this day.
                  </p>
                ) : (
                  <ul className="day-runs">
                    {dayRuns.map((r) => (
                      <li key={r.task._id}>
                        <span className="day-time">{formatTime(r.time)}</span>
                        <span className="day-name">
                          {r.task.name} {!r.task.enabled && <Pill>PAUSED</Pill>}
                        </span>
                        <button className="btn sm" onClick={() => setForm({ task: r.task })}>
                          Edit
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {allDay.length > 0 && (
                <p className="small muted" style={{ margin: 0 }}>
                  Runs all day, every day: {allDay.map((p) => `${p.task.name} (${p.task.schedule})`).join(", ")}.
                </p>
              )}
              {offCalendar.length > 0 && (
                <p className="small muted" style={{ margin: 0 }}>
                  Not on the calendar, because the site can't read the schedule:{" "}
                  {offCalendar.map((p) => `${p.task.name} (${p.task.schedule})`).join(", ")}. They still run on the Lapis.
                </p>
              )}
              <p className="small muted" style={{ margin: 0 }}>
                Times are in each task's own time zone. Paused tasks are shown faded and don't run.
              </p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Task</th>
                    <th>Runs</th>
                    <th>Status</th>
                    <th>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.tasks.map((t) => {
                    const waiting = pendingFor.get(t.externalId) ?? [];
                    return (
                      <tr key={t._id}>
                        <td data-label="Task" style={{ maxWidth: 420 }}>
                          <div className="title-line">{t.name}</div>
                          <div className="small muted" style={{ marginTop: 2, whiteSpace: "pre-wrap" }}>
                            {t.message.length > 220 ? t.message.slice(0, 220) + "…" : t.message}
                          </div>
                        </td>
                        <td data-label="Runs">
                          {t.schedule}
                          {t.tz && <div className="small muted">{t.tz}</div>}
                          <NextRun schedule={t.schedule} enabled={t.enabled} now={today} />
                        </td>
                        <td data-label="Status">
                          <div className="row" style={{ gap: 6 }}>
                            {t.enabled ? <Pill tone="ok">ON</Pill> : <Pill>PAUSED</Pill>}
                            {waiting.length > 0 && (
                              <span className="with-tip">
                                <Pill tone="warn">CHANGE WAITING</Pill>
                                <InfoTip about="waiting changes">Saved here. The Lapis applies it on its next check.</InfoTip>
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          <div className="row" style={{ gap: 6, justifyContent: "flex-end" }}>
                            <button className="btn sm" onClick={() => setForm({ task: t })}>
                              Edit
                            </button>
                            <button className="btn sm" onClick={() => act(t.enabled ? "pause" : "resume", t)}>
                              {t.enabled ? "Pause" : "Turn on"}
                            </button>
                            <button className="btn sm danger" onClick={() => setConfirmDelete(t)}>
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {history.length > 0 && (
          <section className="panel" aria-labelledby="hist-h">
            <div className="panel-head">
              <h2 id="hist-h">Recent changes</h2>
            </div>
            <ul className="stack" style={{ gap: 8, listStyle: "none", padding: 0, margin: 0 }}>
              {history.map((c) => (
                <li key={c._id} className="row" style={{ gap: 10, justifyContent: "space-between" }}>
                  <span>
                    {c.status === "applied" ? <Pill tone="ok">DONE</Pill> : c.status === "failed" ? <Pill tone="err">FAILED</Pill> : <Pill>CANCELED</Pill>}{" "}
                    {OP_LABEL[c.op]} {summary(c, names)}
                    {c.error && <span className="small" style={{ color: "var(--err)" }}> {c.error}</span>}
                  </span>
                  <span className="small muted">
                    <Time ts={c.doneAt ?? c.createdAt} now={now} />
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <Note>
          The Lapis agent applies queued changes during a <Link to="/guide#step-8">chat sync</Link> or when you send the
          message shown with pending changes. Refreshing storage in Settings leaves the queue untouched.
        </Note>
      </div>

      {form && deviceId && <TaskForm deviceId={deviceId} task={form.task} startDate={form.startDate} onClose={() => setForm(null)} />}
      {confirmDelete && deviceId && (
        <ConfirmDialog
          title={`Delete ${confirmDelete.name}?`}
          body="The Lapis deletes this task the next time it applies changes. You can cancel before then."
          confirmLabel="Queue delete"
          danger
          onConfirm={async () => {
            await queue({ deviceId, op: "delete", externalId: confirmDelete.externalId });
          }}
          onClose={() => setConfirmDelete(null)}
        />
      )}
    </>
  );
}

import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { Send as SendIcon } from "lucide-react";
import { api } from "../../convex/_generated/api";
import { CodeBlock, CopyButton, Empty, LapisMessage, Note, PageHead, Pill, Skeleton, Time, errorText } from "../components/ui";
import { APPLY_MESSAGE } from "../lib/lapisChat";
import { useNow } from "../lib/useNow";
import { useDevicePicker } from "./Device";

const MAX_TEXT = 10_000;
const CHECK_TASK_NAME = "Lapis Sync inbox";

export function Send() {
  const now = useNow();
  const { devices, deviceId, picker } = useDevicePicker();
  const prompts = useQuery(api.prompts.list, deviceId ? { deviceId } : "skip");
  const taskData = useQuery(api.tasks.list, deviceId ? { deviceId } : "skip");
  const send = useMutation(api.prompts.send);
  const cancel = useMutation(api.prompts.cancel);
  const remove = useMutation(api.prompts.remove);
  const queueTask = useMutation(api.tasks.queue);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (devices && devices.length === 0) {
    return (
      <>
        <PageHead eyebrow="Device" title="Send to Lapis" />
        <Empty title="No device yet">
          Add your Lapis on <Link to="/devices">Devices</Link> first.
        </Empty>
      </>
    );
  }

  const pending = prompts?.filter((p) => p.status === "pending") ?? [];
  const finished = prompts?.filter((p) => p.status !== "pending") ?? [];
  // A frequent check task makes prompts run without pasting anything on the Lapis.
  const hasCheckTask =
    !!taskData?.tasks.some((t) => t.name === CHECK_TASK_NAME) ||
    !!taskData?.commands.some((c) => c.status === "pending" && c.op === "create" && c.name === CHECK_TASK_NAME);

  async function submit() {
    if (!deviceId) return;
    setError(null);
    setBusy(true);
    try {
      await send({ deviceId, text });
      setText("");
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  async function addCheckTask() {
    if (!deviceId) return;
    setError(null);
    try {
      await queueTask({
        deviceId,
        op: "create",
        name: CHECK_TASK_NAME,
        schedule: "every 30 minutes",
        message: APPLY_MESSAGE,
        tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
        notify: false,
      });
    } catch (e) {
      setError(errorText(e));
    }
  }

  return (
    <>
      <PageHead
        eyebrow="Device"
        title="Send to Lapis"
        sub="Type a prompt here and your Lapis runs it on its next check. The answer shows up on this page."
        actions={picker}
      />

      <div className="stack">
        <section className="panel" aria-labelledby="send-h">
          <div className="panel-head">
            <h2 id="send-h">New prompt</h2>
            <span className="small muted">
              {text.length}/{MAX_TEXT}
            </span>
          </div>
          <form
            className="stack"
            style={{ gap: 12 }}
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            <label className="sr-only" htmlFor="send-text">
              Prompt for the Lapis
            </label>
            <textarea
              id="send-text"
              className="textarea"
              rows={4}
              maxLength={MAX_TEXT}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && text.trim()) void submit();
              }}
              placeholder="What's on my calendar tomorrow? List anything I need to prepare."
            />
            <div className="row" style={{ gap: 10, justifyContent: "space-between" }}>
              <span className="small muted">Cmd+Enter to send</span>
              <button className="btn primary" type="submit" disabled={busy || !text.trim() || !deviceId}>
                <SendIcon size={14} aria-hidden="true" /> Send to Lapis
              </button>
            </div>
            {error && (
              <p className="small" style={{ color: "var(--err)", margin: 0 }}>
                {error}
              </p>
            )}
          </form>
        </section>

        {pending.length > 0 && (
          <section className="panel" aria-labelledby="wait-h">
            <div className="panel-head">
              <h2 id="wait-h">Waiting for the Lapis</h2>
              <span className="small muted">{pending.length}</span>
            </div>
            <ul className="stack" style={{ gap: 10, listStyle: "none", padding: 0, margin: "0 0 14px" }}>
              {[...pending].reverse().map((p) => (
                <li key={p._id} className="row" style={{ gap: 10, justifyContent: "space-between", alignItems: "flex-start" }}>
                  <span style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                    <Pill tone="warn">WAITING</Pill> {p.weekKey ? `Weekly summary for the week of ${p.weekKey}` : p.text}
                  </span>
                  <button className="btn sm" onClick={() => cancel({ promptId: p._id }).catch((e) => setError(errorText(e)))}>
                    Cancel
                  </button>
                </li>
              ))}
            </ul>
            <p className="small muted" style={{ marginTop: 0 }}>
              The Lapis runs these on its next check. To run them now:
            </p>
            <LapisMessage message={APPLY_MESSAGE} />
          </section>
        )}

        <section className="panel" aria-labelledby="ans-h">
          <div className="panel-head">
            <h2 id="ans-h">Answers</h2>
            <span className="small muted">{finished.length}</span>
          </div>
          {!prompts ? (
            <Skeleton lines={4} />
          ) : finished.length === 0 ? (
            <p className="muted" style={{ margin: 0 }}>
              No answers yet. Send a prompt above.
            </p>
          ) : (
            finished.map((p) => (
              <article key={p._id} className="msg">
                <div className="msg-head">
                  {p.status === "done" ? <Pill tone="ok">DONE</Pill> : p.status === "failed" ? <Pill tone="err">FAILED</Pill> : <Pill>CANCELED</Pill>}
                  <span className="small muted">
                    <Time ts={p.doneAt ?? p.createdAt} now={now} />
                  </span>
                  <span style={{ flex: 1 }} />
                  {p.reply && <CopyButton text={p.reply} />}
                  <button className="btn sm" onClick={() => remove({ promptId: p._id }).catch((e) => setError(errorText(e)))}>
                    Delete
                  </button>
                </div>
                <div className="small muted" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", marginBottom: 8 }}>
                  {p.weekKey ? (
                    <>
                      Weekly summary for the week of {p.weekKey}. It also shows on <Link to="/weekly">Weekly summary</Link>.
                    </>
                  ) : (
                    <>You asked: {p.text}</>
                  )}
                </div>
                {p.reply && <div className="msg-body">{p.reply}</div>}
              </article>
            ))
          )}
        </section>

        <section className="panel" aria-labelledby="often-h">
          <div className="panel-head">
            <h2 id="often-h">How fast prompts run</h2>
          </div>
          <p style={{ marginTop: 0 }}>
            The Lapis only sees a prompt when it checks in: on every chat sync (<Link to="/guide#step-8">step 8</Link> sets how often), or
            right away when you paste this into a new Lapis chat:
          </p>
          <div style={{ marginBottom: 14 }}>
            <CodeBlock code={APPLY_MESSAGE} />
          </div>
          {hasCheckTask ? (
            <p className="muted" style={{ margin: 0 }}>
              A <strong>{CHECK_TASK_NAME}</strong> task checks every 30 minutes. Change or pause it on{" "}
              <Link to="/tasks">Scheduled tasks</Link>.
            </p>
          ) : (
            <div className="row" style={{ gap: 12, flexWrap: "wrap" }}>
              <button className="btn" disabled={!deviceId} onClick={addCheckTask}>
                Check for prompts every 30 minutes
              </button>
              <span className="small muted">
                Adds a scheduled task named {CHECK_TASK_NAME}. Each check starts a short chat on the Lapis, even with nothing waiting.
              </span>
            </div>
          )}
        </section>

        <Note>
          Answers are stored in your Convex backup so you can read them here. The Lapis runs a prompt with the same tools and accounts
          it uses in a normal chat.
        </Note>
      </div>
    </>
  );
}

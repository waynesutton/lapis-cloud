import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import { ConvexError } from "convex/values";
import { formatDateTime, relativeTime } from "../lib/format";

export function PageHead({ eyebrow, title, sub, actions }: { eyebrow?: string; title: string; sub?: ReactNode; actions?: ReactNode }) {
  useEffect(() => {
    document.title = `${title} | Lapis Cloud`;
    return () => {
      document.title = "Lapis Cloud";
    };
  }, [title]);
  return (
    <header className="page-head">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {sub && <p className="sub">{sub}</p>}
      </div>
      {actions && <div className="row">{actions}</div>}
    </header>
  );
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="stat">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {hint && <div className="stat-hint">{hint}</div>}
    </div>
  );
}

export function Pill({ tone, children }: { tone?: "ok" | "err" | "warn" | "acc" | "solid"; children: ReactNode }) {
  return <span className={`pill ${tone ?? ""}`}>{children}</span>;
}

export function StatusPill({ status }: { status: string }) {
  const tone = status === "ok" ? "ok" : status === "error" ? "err" : status === "running" ? "acc" : undefined;
  const label = status === "ok" ? "Saved" : status === "error" ? "Failed" : status === "running" ? "Running" : status;
  return <Pill tone={tone}>{label}</Pill>;
}

export function Note({ children }: { children: ReactNode }) {
  return <div className="note">{children}</div>;
}

export function Time({ ts, now, absolute }: { ts?: number | null; now?: number; absolute?: boolean }) {
  if (!ts) return <span className="muted">never</span>;
  return (
    <time dateTime={new Date(ts).toISOString()} data-tip={absolute ? undefined : formatDateTime(ts)}>
      {absolute ? formatDateTime(ts) : relativeTime(ts, now)}
    </time>
  );
}

export function Skeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="stack" aria-busy="true" aria-label="Loading">
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className="skeleton" style={{ width: `${90 - i * 12}%` }} />
      ))}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      {children}
    </div>
  );
}

export function errorText(e: unknown): string {
  if (e instanceof ConvexError) return typeof e.data === "string" ? e.data : JSON.stringify(e.data);
  if (e instanceof Error) return e.message.replace(/^\[CONVEX[^\]]*\]\s*/, "").split("\n")[0];
  return "Something went wrong";
}

export function ErrorBanner({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div className="alert" role="alert">
      <span>{errorText(error)}</span>
      {onRetry && (
        <button className="btn sm" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn sm"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
      aria-label={label}
    >
      {done ? <Check size={14} /> : <Copy size={14} />}
      {done ? "Copied" : label}
    </button>
  );
}

export function CodeBlock({ code }: { code: string }) {
  return (
    <div className="codeblock">
      <div className="copy">
        <CopyButton text={code} />
      </div>
      <pre>{code}</pre>
    </div>
  );
}

/** Modal with focus trap, Esc to close and focus restore. */
export function Dialog({
  title,
  onClose,
  children,
  actions,
  wide,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  actions?: ReactNode;
  /** For file previews and long lists. */
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const closeOnEscape = useEffectEvent(onClose);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const el = ref.current!;
    const focusables = () =>
      Array.from(el.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')).filter(
        (n) => !n.hasAttribute("disabled"),
      );
    (focusables()[0] ?? el).focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeOnEscape();
      if (e.key !== "Tab") return;
      const f = focusables();
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      prev?.focus();
    };
  }, []);
  return (
    <div className="dialog-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={wide ? "dialog wide" : "dialog"} role="dialog" aria-modal="true" aria-labelledby="dialog-title" ref={ref} tabIndex={-1}>
        <h2 id="dialog-title">{title}</h2>
        {children}
        {actions && <div className="dialog-actions">{actions}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  title,
  body,
  confirmLabel,
  danger,
  onConfirm,
  onClose,
}: {
  title: string;
  body: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  return (
    <Dialog
      title={title}
      onClose={onClose}
      actions={
        <>
          <button className="btn" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button
            className={`btn ${danger ? "primary" : "primary"}`}
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError(null);
              try {
                await onConfirm();
                onClose();
              } catch (e) {
                setError(e);
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Working…" : confirmLabel}
          </button>
        </>
      }
    >
      <div className="stack">
        <div>{body}</div>
        {error != null && <ErrorBanner error={error} />}
      </div>
    </Dialog>
  );
}

/**
 * The device check message as one Copy button, with the text tucked away.
 * The message is long, so showing it in full pushed the page's real content down.
 */
export function LapisMessage({ message, label = "Copy message for the Lapis" }: { message: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="lapis-msg">
      <div className="row" style={{ gap: 10 }}>
        <button
          type="button"
          className="btn primary"
          onClick={async () => {
            await navigator.clipboard.writeText(message);
            setDone(true);
            setTimeout(() => setDone(false), 1800);
          }}
        >
          {done ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
          {done ? "Copied. Paste it in a new Lapis chat" : label}
        </button>
        <span className="small muted">Then open the Lapis app, start a new chat, paste and send.</span>
      </div>
      <details>
        <summary className="small">See the message</summary>
        <div className="codeblock" style={{ marginTop: 8 }}>
          <pre>{message}</pre>
        </div>
      </details>
    </div>
  );
}

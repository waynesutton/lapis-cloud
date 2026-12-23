import { useEffect, useRef, useState } from "react";
import { useConvex } from "convex/react";
import { ChevronLeft, ChevronRight, Download, Trash2 } from "lucide-react";
import type { Doc } from "../../convex/_generated/dataModel";
import { fetchFile, fileInfo, mediaUrl, previewAs, releaseUrl, saveBlob, type PreviewAs } from "../lib/files";
import { formatBytes, formatDateTime } from "../lib/format";
import { Markdown } from "./Markdown";
import { CopyButton, Dialog, ErrorBanner, Skeleton } from "./ui";

export type FileRow = Doc<"files">;

// Small pictures only: the thumbnail is the real file, shown small.
const THUMB_LIMIT = 3 * 1024 * 1024;
const THUMB_CACHE = 200;
// Keyed by contents, so scrolling back or reopening a folder downloads nothing.
const thumbs = new Map<string, string>();

function rememberThumb(sha: string, url: string) {
  thumbs.set(sha, url);
  if (thumbs.size <= THUMB_CACHE) return;
  const [oldest, oldUrl] = thumbs.entries().next().value!;
  thumbs.delete(oldest);
  releaseUrl(oldUrl);
}

/** A picture for images, or a tile with the file's ending for everything else. */
export function FileTile({ file }: { file: FileRow }) {
  const convex = useConvex();
  const ref = useRef<HTMLSpanElement>(null);
  const { ext, look } = fileInfo(file.name, file.mime);
  const wantsPicture = look === "image" && file.size > 0 && file.size <= THUMB_LIMIT;
  const [url, setUrl] = useState(() => (wantsPicture ? thumbs.get(file.sha256) : undefined));

  useEffect(() => {
    if (!wantsPicture || url) return;
    const abort = new AbortController();
    const seen = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        try {
          const made = await mediaUrl(await fetchFile(convex, file._id, abort.signal), file.name, file.mime);
          if (thumbs.has(file.sha256)) releaseUrl(made);
          else rememberThumb(file.sha256, made);
          if (!abort.signal.aborted) setUrl(thumbs.get(file.sha256));
        } catch {
          // The tile already says what kind of file this is.
        }
      },
      { rootMargin: "200px" },
    );
    seen.observe(ref.current!);
    return () => {
      abort.abort();
      seen.disconnect();
    };
  }, [convex, file._id, file.sha256, file.name, file.mime, wantsPicture, url]);

  return (
    <span ref={ref} className="file-tile" data-look={look} aria-hidden="true">
      {url ? <img src={url} alt="" width={40} height={40} onError={() => setUrl(undefined)} /> : ext.slice(0, 5) || "file"}
    </span>
  );
}

type Loaded = { as: PreviewAs; blob: Blob; url?: string; text?: string };

/** Looks inside one file without downloading it. HTML shows as source and never runs. */
export function FilePreview({
  file,
  folder,
  onClose,
  onDelete,
  onPrevious,
  onNext,
}: {
  file: FileRow;
  folder: string;
  onClose: () => void;
  onDelete: () => void;
  onPrevious?: () => void;
  onNext?: () => void;
}) {
  const convex = useConvex();
  const [loaded, setLoaded] = useState<Loaded>();
  const [error, setError] = useState<unknown>();
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [source, setSource] = useState(false);
  const as = previewAs(file.name, file.mime, file.size);
  const { label } = fileInfo(file.name, file.mime);

  useEffect(() => {
    if (!as) return;
    const abort = new AbortController();
    let made: string | undefined;
    (async () => {
      try {
        const blob = await fetchFile(convex, file._id, abort.signal);
        const next: Loaded = { as, blob };
        if (as === "text" || as === "markdown") next.text = await blob.text();
        else next.url = made = await mediaUrl(blob, file.name, file.mime);
        if (abort.signal.aborted) return void (made && releaseUrl(made));
        setLoaded(next);
      } catch (e) {
        if (!abort.signal.aborted) setError(e);
      }
    })();
    return () => {
      abort.abort();
      if (made) releaseUrl(made);
    };
  }, [convex, file._id, file.name, file.mime, as, attempt]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Arrows scrub inside a player.
      if (e.metaKey || e.ctrlKey || e.altKey || e.target instanceof HTMLMediaElement) return;
      if (e.key === "ArrowLeft") onPrevious?.();
      if (e.key === "ArrowRight") onNext?.();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onPrevious, onNext]);

  async function save() {
    setSaving(true);
    setError(undefined);
    try {
      saveBlob(loaded?.blob ?? (await fetchFile(convex, file._id)), file.name);
    } catch (e) {
      setError(e);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      title={file.name}
      wide
      onClose={onClose}
      actions={
        <>
          <span className="preview-nav">
            <button className="icon-btn" onClick={onPrevious} disabled={!onPrevious} aria-label="Previous file" data-tip="Previous file (left arrow)">
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <button className="icon-btn" onClick={onNext} disabled={!onNext} aria-label="Next file" data-tip="Next file (right arrow)">
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </span>
          {loaded?.text !== undefined && <CopyButton text={loaded.text} />}
          <button className="btn danger" onClick={onDelete}>
            <Trash2 size={16} aria-hidden="true" /> Delete…
          </button>
          <button className="btn" onClick={onClose}>
            Close
          </button>
          <button className="btn primary" onClick={save} disabled={saving}>
            <Download size={16} aria-hidden="true" /> {saving ? "Downloading…" : "Download"}
          </button>
        </>
      }
    >
      <p className="preview-path" translate="no">
        {folder}
      </p>
      <div className="meta preview-meta">
        <span>{label}</span>
        <span>{formatBytes(file.size)}</span>
        <span>Saved {formatDateTime(file.capturedAt)}</span>
      </div>
      {as === "markdown" && (
        <div className="seg preview-as" role="group" aria-label="Show as">
          <button type="button" aria-pressed={!source} onClick={() => setSource(false)}>
            Formatted
          </button>
          <button type="button" aria-pressed={source} onClick={() => setSource(true)}>
            Source
          </button>
        </div>
      )}
      <div className="preview-body" tabIndex={0} role="group" aria-label={`Preview of ${file.name}`}>
        {error != null ? (
          <ErrorBanner
            error={error}
            onRetry={() => {
              setError(undefined);
              setAttempt(attempt + 1);
            }}
          />
        ) : !as ? (
          <p className="muted">
            {file.size > 1024 * 1024 && file.mime?.startsWith("text/")
              ? "This file is too long to show here. Download it to read it."
              : "This kind of file has no preview. Download it to open it."}
          </p>
        ) : !loaded ? (
          <Skeleton lines={5} />
        ) : loaded.as === "image" ? (
          <img src={loaded.url} alt={file.name} />
        ) : loaded.as === "audio" ? (
          <audio src={loaded.url} controls aria-label={file.name} />
        ) : loaded.as === "video" ? (
          <video src={loaded.url} controls playsInline aria-label={file.name} />
        ) : !loaded.text ? (
          <p className="muted">This file is empty.</p>
        ) : loaded.as === "markdown" && !source ? (
          <Markdown text={loaded.text} />
        ) : (
          <pre translate="no">{loaded.text}</pre>
        )}
      </div>
    </Dialog>
  );
}

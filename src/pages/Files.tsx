import { useState } from "react";
import { Link } from "react-router-dom";
import { useConvex, usePaginatedQuery, useQuery } from "convex/react";
import { Download } from "lucide-react";
import type { Id } from "../../convex/_generated/dataModel";
import { api } from "../../convex/_generated/api";
import { Empty, ErrorBanner, PageHead, Pill, Skeleton, StatusPill, Time } from "../components/ui";
import { formatBytes } from "../lib/format";
import { useDebounced, useNow } from "../lib/useNow";

const KINDS = ["workspace", "artifact", "output", "config", "export"] as const;
type Kind = (typeof KINDS)[number];

export function Files() {
  const now = useNow();
  const convex = useConvex();
  const devices = useQuery(api.devices.list);
  const [deviceId, setDeviceId] = useState<Id<"devices"> | "">("");
  const [kind, setKind] = useState<Kind | "">("");
  const [workspace, setWorkspace] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const q = useDebounced(search.trim(), 300);
  const [dlError, setDlError] = useState<unknown>(null);

  const workspaces = useQuery(api.files.workspaces, { deviceId: deviceId || undefined });
  const runs = useQuery(api.runs.listRecent, { kind: "files", limit: 5 });
  const lastRun = runs?.[0];
  const { results, status, loadMore } = usePaginatedQuery(
    api.files.list,
    {
      deviceId: deviceId || undefined,
      kind: kind || undefined,
      workspace: workspace === null ? undefined : workspace === "(none)" ? undefined : workspace,
      search: q || undefined,
    },
    { initialNumItems: 50 },
  );

  async function download(fileId: Id<"files">, name: string) {
    setDlError(null);
    try {
      // Fetch the URL only on click so it never sits in the page.
      const url = await convex.query(api.files.downloadUrl, { fileId });
      if (!url) throw new Error("File bytes are missing from storage");
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.rel = "noopener";
      a.click();
    } catch (e) {
      setDlError(e);
    }
  }

  return (
    <>
      <PageHead eyebrow="Backup" title="Files" sub="Workspace files and outputs uploaded by backup.py, after redaction." />

      <div className="grid two" style={{ marginBottom: 16 }}>
        <section className="panel" aria-labelledby="ws-h">
          <div className="panel-head">
            <h2 id="ws-h">Workspaces</h2>
            {workspace !== null && (
              <button className="btn sm" onClick={() => setWorkspace(null)}>
                Show all
              </button>
            )}
          </div>
          {!workspaces ? (
            <Skeleton />
          ) : workspaces.length === 0 ? (
            <p className="muted">No files backed up yet.</p>
          ) : (
            <div className="table-wrap" style={{ maxHeight: 260, overflowY: "auto" }}>
              <table>
                <thead>
                  <tr>
                    <th>Workspace</th>
                    <th className="num">Files</th>
                    <th className="num">Size</th>
                  </tr>
                </thead>
                <tbody>
                  {workspaces.map((w) => (
                    <tr key={w.workspace}>
                      <td data-label="Workspace">
                        <button
                          className="btn ghost sm"
                          aria-pressed={workspace === w.workspace}
                          onClick={() => setWorkspace(w.workspace)}
                          disabled={!deviceId}
                          title={deviceId ? undefined : "Pick a device to browse by workspace"}
                        >
                          {w.workspace}
                        </button>
                      </td>
                      <td data-label="Files" className="num">{w.files}</td>
                      <td data-label="Size" className="num">{formatBytes(w.bytes)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="panel" aria-labelledby="run-h">
          <div className="panel-head">
            <h2 id="run-h">Last file backup</h2>
            {lastRun && <StatusPill status={lastRun.status} />}
          </div>
          {!runs ? (
            <Skeleton />
          ) : !lastRun ? (
            <p className="muted">
              No file backup yet. On the Lapis run <code>backup.py --files --dry-run</code>, review the manifest, then{" "}
              <code>--files --yes</code>.
            </p>
          ) : (
            <div className="stack" style={{ gap: 10 }}>
              <div className="meta" style={{ marginTop: 0 }}>
                <Time ts={lastRun.startedAt} now={now} />
                <span>{lastRun.deviceName}</span>
                <span>{lastRun.files ?? 0} files</span>
                <span>{formatBytes(lastRun.bytes)}</span>
                <span>{lastRun.skippedCount ?? 0} skipped</span>
              </div>
              {lastRun.error && <div className="alert">{lastRun.error}</div>}
              {lastRun.skipped && lastRun.skipped.length > 0 && (
                <details>
                  <summary className="small">Skipped manifest ({lastRun.skippedCount ?? lastRun.skipped.length})</summary>
                  <div className="table-wrap" style={{ maxHeight: 200, overflowY: "auto", marginTop: 8 }}>
                    <table>
                      <tbody>
                        {lastRun.skipped.map((s) => (
                          <tr key={s.path}>
                            <td className="mono">{s.path}</td>
                            <td className="muted">{s.reason}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              )}
            </div>
          )}
        </section>
      </div>

      <div className="toolbar" role="search">
        <label className="sr-only" htmlFor="file-search">
          Search file paths
        </label>
        <input id="file-search" className="input" type="search" placeholder="Search paths" value={search} onChange={(e) => setSearch(e.target.value)} />
        <label className="sr-only" htmlFor="file-device">
          Device
        </label>
        <select
          id="file-device"
          className="select"
          value={deviceId}
          onChange={(e) => {
            setDeviceId(e.target.value as Id<"devices"> | "");
            setWorkspace(null);
          }}
        >
          <option value="">All devices</option>
          {devices?.map((d) => (
            <option key={d._id} value={d._id}>
              {d.name}
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor="file-kind">
          Kind
        </label>
        <select id="file-kind" className="select" value={kind} onChange={(e) => setKind(e.target.value as Kind | "")}>
          <option value="">All kinds</option>
          {KINDS.map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
        {workspace && <Pill tone="acc">{workspace}</Pill>}
      </div>

      {dlError != null && <ErrorBanner error={dlError} />}

      <section className="panel" aria-label="Files">
        {status === "LoadingFirstPage" ? (
          <Skeleton lines={6} />
        ) : results.length === 0 ? (
          <Empty title={q ? `No paths match “${q}”` : "No files"}>
            {!q && (
              <p>
                Files appear after <code>backup.py --files --yes</code> runs on a device. See <Link to="/settings">Settings</Link> for the
                restore checklist.
              </p>
            )}
          </Empty>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Path</th>
                  <th>Kind</th>
                  <th className="num">Size</th>
                  <th>Captured</th>
                  <th>
                    <span className="sr-only">Download</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {results.map((f) => (
                  <tr key={f._id}>
                    <td data-label="Path" className="mono" style={{ wordBreak: "break-all" }}>
                      {f.path}
                    </td>
                    <td data-label="Kind">
                      <Pill>{f.kind}</Pill>
                    </td>
                    <td data-label="Size" className="num">{formatBytes(f.size)}</td>
                    <td data-label="Captured">
                      <Time ts={f.capturedAt} now={now} />
                    </td>
                    <td>
                      <button className="icon-btn" onClick={() => download(f._id, f.name)} aria-label={`Download ${f.name}`}>
                        <Download size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {status === "CanLoadMore" && (
          <button className="btn" style={{ marginTop: 12 }} onClick={() => loadMore(50)}>
            Load more
          </button>
        )}
      </section>
    </>
  );
}

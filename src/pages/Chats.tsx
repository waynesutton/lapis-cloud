import { useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { usePaginatedQuery, useQuery } from "convex/react";
import type { Id } from "../../convex/_generated/dataModel";
import { api } from "../../convex/_generated/api";
import { Empty, PageHead, Pill, Skeleton, Time } from "../components/ui";
import { useDebounced, useNow } from "../lib/useNow";

type ArchivedFilter = "all" | "active" | "archived";

export function Chats() {
  const now = useNow();
  const deletedChat = (useLocation().state as { deletedChat?: boolean } | null)?.deletedChat;
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get("q") ?? "");
  const q = useDebounced(search.trim(), 300);
  const deviceId = (params.get("device") || undefined) as Id<"devices"> | undefined;
  const archived = (params.get("archived") as ArchivedFilter) || "all";
  const devices = useQuery(api.devices.list);
  const deviceNames = new Map(devices?.map((d) => [d._id, d.name]));

  const { results, status, loadMore } = usePaginatedQuery(
    api.chats.list,
    {
      deviceId,
      search: q || undefined,
      archived: archived === "all" ? undefined : archived === "archived",
    },
    { initialNumItems: 20 },
  );
  const snippets = useQuery(api.chats.firstMessages, results.length ? { sessionIds: results.map((r) => r._id) } : "skip");
  const hits = useQuery(api.chats.searchMessages, q ? { search: q, deviceId } : "skip");

  function setParam(key: string, value: string | undefined) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  return (
    <>
      <PageHead eyebrow="Backup" title="Chats" sub="Visible Lapis Heap chats mirrored to Convex. Search titles and message text." />
      {deletedChat && (
        <div className="zip-status" role="status">
          <span>
            Deleted the chat from the backup. <Link to="/settings#deleted">See deleted items</Link>
          </span>
        </div>
      )}
      <div className="toolbar" role="search">
        <label className="sr-only" htmlFor="chat-search">
          Search chats
        </label>
        <input
          id="chat-search"
          className="input"
          type="search"
          placeholder="Search titles and messages"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setParam("q", e.target.value.trim() || undefined);
          }}
        />
        <label className="sr-only" htmlFor="chat-device">
          Device
        </label>
        <select id="chat-device" className="select" value={deviceId ?? ""} onChange={(e) => setParam("device", e.target.value || undefined)}>
          <option value="">All devices</option>
          {devices?.map((d) => (
            <option key={d._id} value={d._id}>
              {d.name}
            </option>
          ))}
        </select>
        <div className="seg" role="group" aria-label="Archived filter">
          {(["all", "active", "archived"] as const).map((a) => (
            <button key={a} type="button" aria-pressed={archived === a} onClick={() => setParam("archived", a === "all" ? undefined : a)}>
              {a[0].toUpperCase() + a.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {q && (
        <section className="panel" aria-labelledby="hits-h" style={{ marginBottom: 16 }}>
          <div className="panel-head">
            <h2 id="hits-h">Message matches</h2>
            {hits && <span className="small muted">{hits.length === 30 ? "Top 30" : hits.length}</span>}
          </div>
          {!hits ? (
            <Skeleton lines={2} />
          ) : hits.length === 0 ? (
            <p className="muted">No messages match “{q}”.</p>
          ) : (
            <div className="list">
              {hits.map((h) => (
                <Link key={h._id} className="list-item" to={`/chats/${h.sessionId}#seq-${h.seq}`}>
                  <div className="title-line">{h.sessionTitle || "Untitled chat"}</div>
                  <div className="snippet">{h.snippet}</div>
                  <div className="meta">
                    <span>{h.role === "user" ? "YOU" : "ASSISTANT"}</span>
                    <span>#{h.seq}</span>
                    <Time ts={h.sourceCreatedAt} now={now} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {q && <h2 style={{ margin: "4px 0 12px" }}>Title matches</h2>}
      {status === "LoadingFirstPage" ? (
        <div className="panel">
          <Skeleton lines={5} />
        </div>
      ) : results.length === 0 ? (
        <div className="panel">
          {q ? (
            <Empty title={`No chat titles match “${q}”`} />
          ) : (
            <Empty title="No chats yet">
              <ol>
                <li>
                  Add your Lapis on <Link to="/devices">Devices</Link> and save its token.
                </li>
                <li>Copy device/ to ~/projects/lapis-sync/scripts/ on the Lapis.</li>
                <li>Run the sync prompt in a Lapis chat to backfill from the start.</li>
              </ol>
            </Empty>
          )}
        </div>
      ) : (
        <div className="panel chat-index">
          {results.map((s) => (
            <Link key={s._id} to={`/chats/${s._id}`} className="card-link">
              <div className="row spread">
                <div className="title-line" style={{ flex: 1, minWidth: 0 }}>
                  {s.title || "Untitled chat"}
                </div>
                <div className="row">
                  {s.archived && <Pill>ARCHIVED</Pill>}
                  {devices && devices.length > 1 && <Pill>{deviceNames.get(s.deviceId) ?? "device"}</Pill>}
                </div>
              </div>
              {snippets?.[s._id] && <div className="snippet">{snippets[s._id]}</div>}
              <div className="meta">
                {s.workspace && !s.workspace.startsWith("workspace-") && <span>{s.workspace}</span>}
                <span>{s.messageCount} msgs</span>
                <Time ts={s.lastMessageAt ?? s.sourceUpdatedAt} now={now} />
              </div>
            </Link>
          ))}
          {status === "CanLoadMore" && (
            <button className="btn" onClick={() => loadMore(20)}>
              Load more
            </button>
          )}
          {status === "LoadingMore" && <Skeleton lines={2} />}
        </div>
      )}
    </>
  );
}

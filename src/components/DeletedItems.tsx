import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useMutation, usePaginatedQuery } from "convex/react";
import type { Id } from "../../convex/_generated/dataModel";
import { api } from "../../convex/_generated/api";
import { formatDateTime } from "../lib/format";
import { useNow } from "../lib/useNow";
import { ErrorBanner, Skeleton, Time } from "./ui";

/** Files and chats deleted from the backup, each with a way to let it back in. */
export function DeletedItems() {
  const now = useNow();
  const { results, status, loadMore } = usePaginatedQuery(api.deletions.list, {}, { initialNumItems: 10 });
  const allow = useMutation(api.deletions.allow);
  const [busy, setBusy] = useState<Id<"deletions"> | null>(null);
  const [error, setError] = useState<unknown>(null);
  const { hash } = useLocation();
  const loaded = status !== "LoadingFirstPage";
  useEffect(() => {
    if (loaded && hash === "#deleted") document.getElementById("deleted")?.scrollIntoView();
  }, [loaded, hash]);

  return (
    <section className="panel" id="deleted" aria-labelledby="deleted-h">
      <div className="panel-head">
        <h2 id="deleted-h">Deleted from the backup</h2>
      </div>
      {!loaded ? (
        <Skeleton lines={2} />
      ) : results.length === 0 ? (
        <p className="muted">Nothing yet. Files and chats you delete are listed here, and new backups leave them out.</p>
      ) : (
        <>
          <p>
            New backups leave these out. Allow a file and the next file backup saves it again, if it’s still on your Lapis. Allow a
            chat and only its new messages are saved.
          </p>
          {error != null && <ErrorBanner error={error} />}
          <ul className="deleted-list">
            {results.map((d) => {
              const name =
                d.kind === "file" ? d.key : `Chat started ${d.chatStartedAt ? formatDateTime(d.chatStartedAt) : "on an unknown date"}`;
              return (
                <li key={d._id}>
                  <span className="deleted-name">
                    <span translate={d.kind === "file" ? "no" : undefined}>{name}</span>
                    <span className="muted">
                      Deleted <Time ts={d.deletedAt} now={now} />
                    </span>
                  </span>
                  <button
                    className="btn sm"
                    disabled={busy !== null}
                    aria-label={`Allow in backups again: ${name}`}
                    onClick={async () => {
                      setBusy(d._id);
                      setError(null);
                      try {
                        await allow({ deletionId: d._id });
                      } catch (e) {
                        setError(e);
                      } finally {
                        setBusy(null);
                      }
                    }}
                  >
                    {busy === d._id ? "Allowing…" : "Allow again"}
                  </button>
                </li>
              );
            })}
          </ul>
          {status === "CanLoadMore" && (
            <button className="btn" onClick={() => loadMore(25)}>
              Load more
            </button>
          )}
        </>
      )}
    </section>
  );
}

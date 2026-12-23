import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { ArrowLeft, Trash2 } from "lucide-react";
import type { Id } from "../../convex/_generated/dataModel";
import { api } from "../../convex/_generated/api";
import { ConfirmDialog, CopyButton, Empty, PageHead, Pill, Skeleton, Time } from "../components/ui";
import { QueryBoundary } from "../components/QueryBoundary";
import { InfoTip } from "../components/Tooltip";
import { formatDateTime } from "../lib/format";
import { useNow } from "../lib/useNow";

export function ChatDetail() {
  const { id } = useParams();
  return (
    <QueryBoundary key={id}>
      <ChatDetailInner id={id!} />
    </QueryBoundary>
  );
}

function ChatDetailInner({ id }: { id: string }) {
  const now = useNow();
  const location = useLocation();
  const navigate = useNavigate();
  const deleteChat = useMutation(api.deletions.deleteChat);
  const [asking, setAsking] = useState(false);
  // Held while deleting. The live query would report "Chat not found" the moment the delete lands.
  const [held, setHeld] = useState<FunctionReturnType<typeof api.chats.get> | null>(null);
  const live = useQuery(api.chats.get, held ? "skip" : { sessionId: id });
  const session = held ?? live;
  const { results, status, loadMore } = usePaginatedQuery(
    api.chats.messages,
    session ? { sessionId: session._id as Id<"sessions"> } : "skip",
    { initialNumItems: 50 },
  );

  // Jump to a search hit (#seq-N) once it has loaded.
  useEffect(() => {
    if (!location.hash) return;
    const el = document.getElementById(location.hash.slice(1));
    if (el) el.scrollIntoView({ block: "center" });
  }, [location.hash, results.length]);

  if (session === undefined) {
    return (
      <div className="panel">
        <Skeleton lines={6} />
      </div>
    );
  }

  return (
    <>
      <Link to="/chats" className="row small" style={{ marginBottom: 14, display: "inline-flex" }}>
        <ArrowLeft size={14} /> All chats
      </Link>
      <PageHead
        eyebrow={session.deviceName}
        title={session.title || "Untitled chat"}
        actions={
          <>
            {session.archived && <Pill>ARCHIVED</Pill>}
            <CopyButton text={results.map((m) => `${m.role === "user" ? "YOU" : "ASSISTANT"}:\n${m.text}`).join("\n\n")} label="Copy loaded transcript" />
            <button className="btn sm danger" onClick={() => setAsking(true)}>
              <Trash2 size={14} aria-hidden="true" /> Delete…
            </button>
          </>
        }
      />
      <section className="panel" aria-label="Chat details" style={{ marginBottom: 16 }}>
        <dl className="kv">
          <dt>
                  <span className="with-tip">
                    Session id
                    <InfoTip about="Session id">The Lapis’s own name for this chat. Useful when you ask the Lapis about it.</InfoTip>
                  </span>
                </dt>
          <dd className="row">
            <code>{session.externalId}</code>
            <CopyButton text={session.externalId} label="Copy id" />
          </dd>
          {session.cwd && (
            <>
              <dt>
                <span className="with-tip">
                  Project folder
                  <InfoTip about="the project folder">Where the Lapis kept this chat’s files.</InfoTip>
                </span>
              </dt>
              <dd>
                <code>{session.cwd}</code>
                {session.workspace?.startsWith("workspace-") && (
                  <Link className="chat-files" to={`/files?folder=${encodeURIComponent(session.workspace)}&device=${session.deviceId}`}>
                    See its files
                  </Link>
                )}
              </dd>
            </>
          )}
          <dt>Created</dt>
          <dd>{formatDateTime(session.sourceCreatedAt)}</dd>
          <dt>Updated</dt>
          <dd>
            <Time ts={session.lastMessageAt ?? session.sourceUpdatedAt} now={now} />
          </dd>
          <dt>Messages</dt>
          <dd>{session.messageCount}</dd>
        </dl>
      </section>

      <section className="panel" aria-label="Transcript">
        {status === "LoadingFirstPage" ? (
          <Skeleton lines={6} />
        ) : results.length === 0 ? (
          <Empty title="No messages in this chat yet" />
        ) : (
          <div>
            {results.map((m) => (
              <article key={m._id} className="msg" id={`seq-${m.seq}`}>
                <div className="msg-head">
                  <span className={`role ${m.role}`}>{m.role === "user" ? "YOU" : "ASSISTANT"}</span>
                  <span className="meta" style={{ margin: 0 }}>
                    <span>#{m.seq}</span>
                    <time dateTime={new Date(m.sourceCreatedAt).toISOString()}>{formatDateTime(m.sourceCreatedAt)}</time>
                    {m.truncated && (
                      <span className="with-tip">
                        shortened
                        <InfoTip about="shortened messages">This message was too long to store in full. The Lapis has all of it.</InfoTip>
                      </span>
                    )}
                  </span>
                  <span style={{ marginLeft: "auto" }}>
                    <CopyButton text={m.text} />
                  </span>
                </div>
                <div className="msg-body">{m.text}</div>
              </article>
            ))}
          </div>
        )}
        {status === "CanLoadMore" && (
          <button className="btn" style={{ marginTop: 12 }} onClick={() => loadMore(100)}>
            Load more messages
          </button>
        )}
        {status === "LoadingMore" && <Skeleton lines={2} />}
      </section>
      {asking && (
        <ConfirmDialog
          title="Delete this chat?"
          danger
          confirmLabel="Delete from backup"
          body={
            <div className="confirm-words">
              <p>
                This deletes the saved copy of “{session.title || "Untitled chat"}” and{" "}
                {session.messageCount === 1 ? "its 1 message" : `its ${session.messageCount.toLocaleString()} messages`} for good.
              </p>
              <p>Your Lapis keeps its own chat, and the chat’s files stay in Files. New backups leave the chat out until you allow it again in Settings.</p>
            </div>
          }
          onConfirm={async () => {
            setHeld(session);
            try {
              await deleteChat({ sessionId: session._id });
            } catch (e) {
              setHeld(null);
              throw e;
            }
            navigate("/chats", { replace: true, state: { deletedChat: true } });
          }}
          onClose={() => setAsking(false)}
        />
      )}
    </>
  );
}

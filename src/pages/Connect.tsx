import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAction, useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { ErrorBanner, Skeleton } from "../components/ui";

/** Where an agent sends its owner to approve or deny access. See convex/mcp.ts. */
export function Connect({ email }: { email: string }) {
  const [params] = useSearchParams();
  const requestId = params.get("request");
  // Static hosting can't send frame-ancestors, so refuse to approve in a frame.
  const framed = window.top !== window.self;
  return (
    <div className="auth-wrap">
      <div className="auth-card stack">
        <div className="brand" style={{ padding: 0 }}>
          <img className="logo" src="/favicon.svg" alt="" />
          <div className="brand-name">Lapis Cloud</div>
        </div>
        {framed ? (
          <p>Open this page directly to review the request.</p>
        ) : requestId ? (
          <Review key={requestId} requestId={requestId} email={email} />
        ) : (
          <EnterCode />
        )}
      </div>
    </div>
  );
}

function EnterCode() {
  const find = useMutation(api.mcp.findAuthRequest);
  const [, setParams] = useSearchParams();
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  return (
    <>
      <h1>Connect an agent</h1>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setPending(true);
          setError(null);
          try {
            const request = await find({ userCode: code });
            if (request) setParams({ request });
            else setError(new Error("No request matches that code. Check it, or start again from your agent."));
          } catch (e) {
            setError(e);
          } finally {
            setPending(false);
          }
        }}
      >
        <div className="field">
          <label htmlFor="agent-code">Code from your agent</label>
          <input id="agent-code" className="input" autoComplete="off" spellCheck={false} placeholder="BCDF-GHJK" value={code} onChange={(e) => setCode(e.target.value)} required disabled={pending} />
        </div>
        {error != null && <ErrorBanner error={error} />}
        <button className="btn primary" type="submit" disabled={pending || !code.trim()}>
          {pending ? "Checking…" : "Continue"}
        </button>
      </form>
    </>
  );
}

function Review({ requestId, email }: { requestId: string; email: string }) {
  const request = useQuery(api.mcp.getAuthRequest, { requestId });
  const authorize = useAction(api.mcp.authorize);
  const [matches, setMatches] = useState(false);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState<"approved" | "denied" | null>(null);
  const [error, setError] = useState<unknown>(null);

  if (done) {
    return (
      <>
        <h1>{done === "approved" ? "Agent connected" : "Request denied"}</h1>
        <p className="muted">
          {done === "approved" ? "Go back to your agent to continue. You can disconnect it in Settings." : "The agent has no access. You can close this page."}
        </p>
      </>
    );
  }
  if (request === undefined) return <Skeleton lines={3} />;
  if (request === null || request.status !== "pending") {
    return (
      <>
        <h1>Request expired</h1>
        <p className="muted">Start again from your agent.</p>
        <Link className="btn" to="/settings#agents">Open Settings</Link>
      </>
    );
  }

  const device = request.kind === "device";
  const target = request.redirectUri ? new URL(request.redirectUri) : null;
  const local = target !== null && ["localhost", "127.0.0.1", "[::1]"].includes(target.hostname);

  async function decide(approve: boolean) {
    setPending(true);
    setError(null);
    try {
      const { redirectUrl } = await authorize({ requestId, approve, ...(approve && device ? { userCode: request?.userCode } : {}) });
      if (redirectUrl) window.location.assign(redirectUrl);
      else setDone(approve ? "approved" : "denied");
    } catch (e) {
      setError(e);
      setPending(false);
    }
  }

  return (
    <>
      <h1>Let this agent read your backup?</h1>
      <dl className="kv">
        <dt>Agent</dt>
        <dd>{request.clientName || "Unnamed"} (name not verified)</dd>
        {target && (
          <>
            <dt>Returns to</dt>
            <dd title={request.redirectUri}>{target.host || target.protocol}</dd>
          </>
        )}
        <dt>Account</dt>
        <dd>{email}</dd>
      </dl>
      <div>
        <p>It will be able to:</p>
        <ul className="agent-scopes">
          {request.scopes.map((s) => (
            <li key={s.name}>{s.description}</li>
          ))}
        </ul>
        <p className="muted small">It can’t change or delete anything, or send anything to your Lapis.</p>
      </div>
      {local && <p className="note">This sends access to an app on this computer. Allow it only if you just started connecting one.</p>}
      {device && (
        <div className="note stack">
          <div className="agent-code">{request.userCode}</div>
          <label className="check">
            <input type="checkbox" checked={matches} onChange={(e) => setMatches(e.target.checked)} disabled={pending} /> My agent shows this same code
          </label>
          <span className="small">If someone else sent you this link, deny it.</span>
        </div>
      )}
      {error != null && <ErrorBanner error={error} />}
      <div className="row">
        <button className="btn primary" onClick={() => void decide(true)} disabled={pending || (device && !matches)}>
          Allow
        </button>
        <button className="btn" onClick={() => void decide(false)} disabled={pending}>
          Deny
        </button>
      </div>
    </>
  );
}

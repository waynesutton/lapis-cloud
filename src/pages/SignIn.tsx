import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { useOauth, useSignInWithGoogle } from "@convex-dev/auth/methods/google/react";
import { useSignInWithUsernamePassword } from "@convex-dev/auth/methods/username-password/react";
import { api } from "../../convex/_generated/api";
import { ThemeToggle } from "../components/Layout";

function signInMessage(error: string, extra: Record<string, unknown>): string {
  switch (error) {
    case "USER_NOT_FOUND":
    case "INVALID_CREDENTIALS":
      return "Email or password is incorrect.";
    case "RATE_LIMITED":
      return `Too many attempts. Try again in ${Math.ceil(Number(extra.retryAfterMs ?? 0) / 1000)} seconds.`;
    case "PASSWORD_TOO_SHORT":
    case "PASSWORD_TOO_LONG":
    case "PASSWORD_HAS_SURROUNDING_WHITESPACE":
      return "Email or password is incorrect.";
    default:
      return "Something went wrong. Please try again.";
  }
}

function signUpMessage(error: string, extra: Record<string, unknown>): string {
  switch (error) {
    case "NOT_ALLOWED":
      return "Check your email and setup code, or ask the owner if registration is open.";
    case "USERNAME_HAS_INVALID_CHARACTERS":
    case "USERNAME_TOO_LONG":
    case "USERNAME_TOO_SHORT":
      return "Enter a valid email address.";
    case "PASSWORD_TOO_SHORT":
      return `Use at least ${Number(extra.minimumLength ?? 10)} characters.`;
    case "PASSWORD_TOO_COMMON":
      return "That password is too common.";
    case "USERNAME_TAKEN":
      return "An account with this email already exists. Sign in instead.";
    default:
      return "Couldn’t create the account. Please try again.";
  }
}

export function SignIn() {
  const { signIn: googleSignIn } = useSignInWithGoogle(api.auth);
  const { flowError } = useOauth();
  const { signIn, pending: signingIn } = useSignInWithUsernamePassword(api.auth);
  const options = useQuery(api.access.signInOptions);
  const signUp = useMutation(api.access.signUp);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [creating, setCreating] = useState(false);
  const [googlePending, setGooglePending] = useState(false);
  const [email, setEmail] = useState("");
  const [setupCode, setSetupCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const pending = signingIn || googlePending || creating;
  const google = options?.google ?? false;
  const canSignUp = options?.passwordSignUp ?? false;
  const creatingAccount = mode === "signup" && canSignUp;

  // An agent waiting for approval sends people here with ?request=.
  const connecting = window.location.pathname === "/connect";
  const returnPath = connecting ? "/connect" + window.location.search : "/signin";

  async function startGoogle() {
    setError(null);
    setGooglePending(true);
    try {
      const result = await googleSignIn({ redirectTo: window.location.origin + returnPath });
      if (result.status === "redirect") return;
      setError("Couldn’t start Google sign-in. Please try again.");
    } finally {
      setGooglePending(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const username = email.trim().toLowerCase();
    if (creatingAccount) {
      setCreating(true);
      try {
        const created = (await signUp({ username, password, setupCode })) as
          | { status: "complete" }
          | { status: "error"; userError: { error: string } & Record<string, unknown> };
        if (created.status !== "complete") {
          const { error: code, ...extra } = created.userError;
          setError(signUpMessage(code, extra));
          return;
        }
      } catch {
        setError(signUpMessage("", {}));
        return;
      } finally {
        setCreating(false);
      }
    }
    const result = await signIn({ username, password });
    if (result.status === "complete") return;
    const { error: code, ...extra } = result.userError;
    setError(signInMessage(code, extra));
  }

  const passwordForm = (
    <form onSubmit={submit}>
      <div className="field">
        <label htmlFor="username">Email</label>
        <input className="input" id="username" name="username" type="email" autoComplete="username"
          value={email} onChange={(e) => setEmail(e.target.value)} required disabled={pending} />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input className="input" id="password" name="password" type="password"
          autoComplete={creatingAccount ? "new-password" : "current-password"} minLength={creatingAccount ? 10 : undefined}
          value={password} onChange={(e) => setPassword(e.target.value)} required disabled={pending} />
      </div>
      {creatingAccount && (
        <div className="field">
          <label htmlFor="setup-code">Private setup code</label>
          <input className="input" id="setup-code" type="password" autoComplete="off"
            value={setupCode} onChange={(e) => setSetupCode(e.target.value)} required disabled={pending} />
        </div>
      )}
      <button className={google && !creatingAccount ? "btn" : "btn primary"} type="submit" disabled={pending || !email || !password}>
        {creating ? "Creating account…" : signingIn ? "Signing in…" : creatingAccount ? "Create account" : "Sign in"}
      </button>
    </form>
  );

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="row spread">
          <div className="brand" style={{ padding: 0 }}>
            <img className="logo" src="/favicon.svg" alt="" />
            <div className="brand-name">Lapis Cloud</div>
          </div>
          <ThemeToggle />
        </div>
        <h1 style={{ marginTop: 22, fontSize: 22 }}>{creatingAccount ? "Create your account" : "Sign in"}</h1>
        <p className="sub">
          {creatingAccount
            ? "Use an email on this deployment's allowlist."
            : connecting
              ? "Sign in to review an agent asking to read your backup."
              : "Private backup. Only approved accounts can sign in."}
        </p>
        {google && !creatingAccount && (
          <button type="button" className="btn primary google-login" onClick={startGoogle} disabled={pending}>
            {googlePending ? "Opening Google…" : "Continue with Google"}
          </button>
        )}
        {flowError && !error && (
          <p className="alert" role="alert">
            {flowError.error === "ACCESS_DENIED"
              ? "Google sign-in was cancelled."
              : "Couldn’t sign in. Try again with an approved Google account."}
          </p>
        )}
        {options !== undefined &&
          (google && !creatingAccount ? (
            <details className="password-login">
              <summary>Use a password</summary>
              {passwordForm}
            </details>
          ) : (
            passwordForm
          ))}
        {canSignUp && (
          <p className="sub" style={{ marginTop: 14 }}>
            <button
              type="button"
              className="btn ghost"
              onClick={() => {
                setError(null);
                setMode(creatingAccount ? "signin" : "signup");
              }}
              disabled={pending}
            >
              {creatingAccount ? "Have an account? Sign in" : "First time here? Create an account"}
            </button>
          </p>
        )}
        {error && <p className="alert" role="alert">{error}</p>}
      </div>
    </div>
  );
}

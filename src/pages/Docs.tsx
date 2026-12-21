import { Link } from "react-router-dom";

export function Docs({ signedIn = false }: { signedIn?: boolean }) {
  const article = (
    <article className="docs">
      <header>
        <h1>Lapis Sync docs</h1>
        <p>Back up chats, workspace files and settings from your Lapis One to your own Convex account.</p>
        <Link className="btn primary" to={signedIn ? "/guide" : "/signin"}>
          {signedIn ? "Open setup guide" : "Log in to set up a device"}
        </Link>
      </header>
      <section>
        <h2>Host your own copy</h2>
        <p>Already have an account? Skip to connecting your Lapis.</p>
        <ol>
          <li>Fork Lapis Sync, clone your fork and run <code>npm ci</code> in the project folder.</li>
          <li>Run <code>npx convex dev --once --configure new --dev-deployment cloud --project lapis-sync</code>. If Convex asks for missing settings, add them in the <a href="https://dashboard.convex.dev/">Convex dashboard</a> before retrying.</li>
          <li>Set <code>ALLOWED_EMAILS</code> to your email on the deployment. Everyone you add shares access to all backups.</li>
          <li>Choose a sign-in method below. Run <code>npx convex dev --once</code>, then <code>npm run upload:dev</code>. Open the site URL it prints.</li>
        </ol>
        <details>
          <summary>Google sign-in</summary>
          <p>Create a web OAuth client in Google Cloud. Add <code>/oauth/google/callback</code> to the end of your Convex site URL for the redirect URI. Set <code>AUTH_GOOGLE_CLIENT_ID</code> and <code>AUTH_GOOGLE_CLIENT_SECRET</code> in Convex. Set <code>SITE_URL</code> to the origin you sign in from, without a trailing slash.</p>
        </details>
        <details>
          <summary>Password sign-in</summary>
          <p>Set both Google credentials to <code>off</code>. In Convex, set <code>PASSWORD_SETUP_CODE</code> to a random value of at least 24 characters from your password manager. Set <code>ALLOW_PASSWORD_SIGNUP</code> to <code>true</code>.</p>
          <p>Create your account with the approved email, setup code and a separate password. Remove both setup variables immediately afterward. Keep registration closed during normal use.</p>
        </details>
      </section>
      <section>
        <h2>Connect your Lapis</h2>
        <p>After login, open Setup guide. Add your device in Devices &amp; tokens. Save the token when it appears. The guide walks you through installing the scripts, reviewing uploads and choosing a schedule.</p>
        <p>Check Sync log for a completed run, then open Chats and Files to confirm what arrived. A disk check-in alone doesn’t confirm a backup.</p>
      </section>
      <section>
        <h2>Protect and restore your backup</h2>
        <p>A device token can restore backups from every device on this deployment. If you lose one, revoke it in Devices &amp; tokens and replace it on your Lapis. Keep secrets out of Git and frontend settings.</p>
        <p>From the scripts folder on your Lapis, run <code>python3 restore.py --list</code> to check the backup and <code>python3 restore.py --dry-run</code> to preview file changes. Chats restore as export files.</p>
        <p>In Settings, turn on alerts for failed syncs and five days without a sync. Email delivery also needs <code>RESEND_API_KEY</code> in Convex. The default sender can only reach your Resend account email.</p>
      </section>
    </article>
  );
  return signedIn ? article : (
    <main className="docs-public">
      <Link to="/">← Lapis Sync</Link>
      {article}
    </main>
  );
}

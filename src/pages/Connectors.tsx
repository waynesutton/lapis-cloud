import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { CodeBlock, Note, PageHead, Pill, Skeleton, Time } from "../components/ui";
import { InfoTip } from "../components/Tooltip";
import { APPLY_MESSAGE } from "../lib/lapisChat";
import { useNow } from "../lib/useNow";
import { useDevicePicker } from "./Device";

const PROVIDERS = [
  { id: "google", name: "Google", hint: "Not reported yet. Send the message below from the Lapis." },
  { id: "github", name: "GitHub", hint: "Not reported yet. Send the message below from the Lapis." },
  { id: "notion", name: "Notion", hint: "Not reported yet. Send the message below from the Lapis." },
] as const;

export function Connectors() {
  const now = useNow();
  const { deviceId, picker } = useDevicePicker();
  const rows = useQuery(api.device.connectors, deviceId ? { deviceId } : "skip");

  return (
    <>
      <PageHead
        eyebrow="Device"
        title="Connectors"
        sub="Which accounts the Lapis is connected to. Inventory only: OAuth tokens never leave the device."
        actions={picker}
      />
      {!rows && deviceId ? (
        <div className="panel">
          <Skeleton lines={4} />
        </div>
      ) : (
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 280px), 1fr))" }}>
          {PROVIDERS.map((p) => {
            const c = rows?.find((r) => r.provider === p.id);
            return (
              <section key={p.id} className="panel" style={{ margin: 0 }} aria-labelledby={`c-${p.id}`}>
                <div className="panel-head">
                  <h2 id={`c-${p.id}`}>{p.name}</h2>
                  {!c ? <Pill>NOT REPORTED</Pill> : c.connected ? <Pill tone="ok">CONNECTED</Pill> : <Pill tone="warn">DISCONNECTED</Pill>}
                </div>
                {c ? (
                  <dl className="kv">
                    <dt>Account</dt>
                    <dd>{c.accountLabel || "n/a"}</dd>
                    <dt>
                      <span className="with-tip">
                        Services
                        <InfoTip about="services">What the Lapis can reach through this account.</InfoTip>
                      </span>
                    </dt>
                    <dd>{c.services.length ? c.services.join(", ") : "none"}</dd>
                    <dt>Status</dt>
                    <dd>{c.status || "n/a"}</dd>
                    <dt>Checked</dt>
                    <dd>
                      <Time ts={c.lastCheckedAt} now={now} />
                    </dd>
                  </dl>
                ) : (
                  <p className="muted small">{p.hint}</p>
                )}
              </section>
            );
          })}
        </div>
      )}
      <div style={{ marginTop: 16 }}>
        <div className="stack" style={{ gap: 12 }}>
          <Note>
            This page shows what the Lapis reports. You sign in and out of connectors in the Lapis app; tokens never leave the device. To
            refresh it now, start a new chat in the Lapis app, paste this, and send it. It also runs on every chat sync.
          </Note>
          <CodeBlock code={APPLY_MESSAGE} />
          <Note>After a device reset, sign back in to each connector in the Lapis app. This page is your checklist.</Note>
        </div>
      </div>
    </>
  );
}

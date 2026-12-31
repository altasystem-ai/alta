// The restart after a power cut, a section of Settings › This Mac. Optional: no todo, no badge. It shows what the
// server reads of the four settings (GET /api/restart, server/lib/restart.mjs), turns on the only one an app may
// change (itself at login, POST /api/restart/app) and opens System Settings at the others (`mac.open-pane`), where
// macOS asks for the password itself. Below it, whether macOS installs its new versions by itself (`mac.updates`), behind
// its plan card, in a drawer. Read again each time the window is back in front.
import { useCallback, useEffect, useState } from "react";
import { RunDrawer } from "./RunDrawer";
import type { Lang } from "../i18n/strings";
import type { Session } from "../journey/session";
import { restartWords as t } from "./strings-restart";

export const RESTART_KEYS = ["power", "filevault", "autologin", "app"] as const;
type RestartKey = (typeof RESTART_KEYS)[number];
export type Restart = { supported: false } | { supported: true; example?: boolean; ready: boolean; settings: Record<RestartKey, string>; updates: { versions: string; security: string } };
type Word = Parameters<typeof t>[1];

const WANTED: Record<RestartKey, string> = { power: "on", filevault: "off", autologin: "on", app: "on" };
const PANE: Record<RestartKey, string> = { power: "energy", filevault: "filevault", autologin: "users", app: "login-items" };

/** What a row says of its setting, and whether it is as wanted. */
export function restartRow(settings: Record<RestartKey, string>, key: RestartKey): { ok: boolean; word: Word } {
  const state = settings[key];
  if (key === "autologin" && state === "off" && settings.filevault !== "off") return { ok: false, word: "autologin.waits" };
  const word = `${key}.${state}`;
  return { ok: state === WANTED[key], word: (word in t.tables.en ? word : "unknown") as Word };
}

export async function readRestart(token: string | undefined, on?: boolean, f: typeof fetch = fetch): Promise<Restart | undefined> {
  try {
    const headers = { "X-Alta-Token": token ?? "", "Content-Type": "application/json" };
    const r = await (on === undefined ? f("/api/restart", { headers }) : f("/api/restart/app", { method: "POST", headers, body: JSON.stringify({ on }) }));
    return r.ok ? ((await r.json()) as Restart) : undefined;
  } catch { return undefined; }
}

export function RestartSection({ lang, session }: { lang: Lang; session: Session }) {
  const [state, setState] = useState<Restart | "failed">();
  const [said, setSaid] = useState<"refused" | "notOpened">();
  const [busy, setBusy] = useState(false);
  const [updating, setUpdating] = useState<"auto" | "held">();
  const { token, client } = session;
  const read = useCallback(() => { void readRestart(token).then(s => setState(s ?? "failed")); }, [token]);
  useEffect(() => {
    if (!token) return;
    read();
    window.addEventListener("focus", read);
    return () => window.removeEventListener("focus", read);
  }, [token, read]);
  if (!token || (state && state !== "failed" && !state.supported)) return null;
  const turn = async (on: boolean) => {
    setBusy(true); setSaid(undefined);
    const s = await readRestart(token, on);
    if (s) setState(s); else setSaid("refused");
    setBusy(false);
  };
  const open = async (key: RestartKey) => {
    setSaid(undefined);
    try { if ((await client.direct({ executor: "mac.open-pane", args: { pane: PANE[key] } })).state !== "ok") setSaid("notOpened"); } catch { setSaid("notOpened"); }
  };
  const updates = state && state !== "failed" && state.supported ? state.updates : undefined;
  const example = !!state && state !== "failed" && state.supported && !!state.example;
  const settings = state && state !== "failed" && state.supported ? state.settings : undefined;
  const ready = !!state && state !== "failed" && state.supported && state.ready;
  const rows = settings ? RESTART_KEYS.map(key => ({ key, ...restartRow(settings, key) })) : [];
  const action = (key: RestartKey, ok: boolean) => {
    const now = settings![key];
    if (now === "absent") return undefined;
    if (key === "app" && (now === "on" || now === "off"))
      return <button type="button" className="system-link" disabled={example || busy} data-part="restart-app" onClick={() => void turn(!ok)}>{t(lang, ok ? "turnOff" : "turnOn")}</button>;
    return <button type="button" className="system-link" disabled={example} data-part={`restart-open-${key}`} aria-label={t(lang, "openLabel", { title: t(lang, key) })} onClick={() => void open(key)}>{t(lang, "open")}</button>;
  };
  return (
    <>
    <section className="system-section" aria-labelledby="machine-restart" data-part="restart">
      <h2 className="system-sec" id="machine-restart">{t(lang, "title")}</h2>
      <p className="system-quiet">{t(lang, "lead")}</p>
      {state === "failed" ? (
        <p className="notice" role="alert">{t(lang, "failed")} <button type="button" className="system-link" onClick={read}>{t(lang, "again")}</button></p>
      ) : !settings ? <p className="system-quiet system-note">{t(lang, "loading")}</p> : (
        <>
          <p className="system-restart-sum" role="status" data-ready={ready ? "" : undefined}>
            {ready ? t(lang, "ready") : t(lang, "left", { n: rows.filter(r => r.ok).length })}
          </p>
          <dl className="system-kv">
            {rows.map(({ key, ok, word }) => (
              <div className="system-kv-row" key={key} data-setting={key}>
                <dt>{t(lang, key)}</dt>
                <dd><span className="system-dot" data-ok={ok ? "" : undefined} aria-hidden="true" />{t(lang, word)}</dd>
                <dd className="system-kv-act">{action(key, ok)}</dd>
              </div>
            ))}
          </dl>
          {said && <p className="notice" role="alert">{t(lang, said)}</p>}
          <p className="system-restart-risk">{t(lang, "risk")}</p>
          <p className="system-quiet system-note">{t(lang, example ? "example" : "note")}</p>
        </>
      )}
    </section>
    {updates && (
      <section className="system-section" aria-labelledby="machine-updates" data-part="updates">
        <h2 className="system-sec" id="machine-updates">{t(lang, "updates")}</h2>
        <p className="system-quiet">{t(lang, "updatesLead")}</p>
        <dl className="system-kv">
          {(["versions", "security"] as const).map(k => (
            <div className="system-kv-row" key={k} data-setting={k}>
              <dt>{t(lang, k)}</dt>
              <dd><span className="system-dot" data-ok={updates[k] === "held" || updates[k] === "on" ? "" : undefined} aria-hidden="true" />{t(lang, `${k}.${updates[k]}` as Word)}</dd>
              <dd className="system-kv-act">{k === "versions" && (["held", "auto"] as const).filter(v => v !== updates.versions).map(v => (
                <button key={v} type="button" className="system-link" disabled={example} data-part={`updates-${v}`} onClick={() => setUpdating(v)}>{t(lang, v === "held" ? "hold" : "release")}</button>
              ))}</dd>
            </div>
          ))}
        </dl>
      </section>
    )}
    {updating && <RunDrawer name="updates" run={{ executor: "mac.updates", args: { versions: updating } }} title={t(lang, "updates")} crumb={t(lang, "crumb")} close={t(lang, "close")} lang={lang} client={client} onClose={() => { setUpdating(undefined); read(); }} />}
    </>
  );
}

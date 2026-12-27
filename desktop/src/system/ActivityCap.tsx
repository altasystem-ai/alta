// The cap of messages to the agents, a section of Settings › This Mac (alta-activity-0.1 §2): `[activity]` of
// system.toml as GET /api/activity/cap says it, written with POST /api/activity/cap (the server checks it and keeps the
// rest of the file). The demo shows the defaults and changes nothing.
import { useEffect, useState } from "react";
import { AltaError, type ActivityCap as Cap, type ActivitySource } from "@altasystem/ui-core";
import { activityDemo } from "@altasystem/ui-core/testing";
import type { Lang } from "../i18n/strings";
import type { Session } from "../journey/session";
import { liveActivity } from "../spaces/activity-source";
import { t } from "./strings-activity-cap";
import "../spaces/activity.css";

const MAX = 10000;

export function ActivityCap({ lang, session, source }: { lang: Lang; session: Session; source?: ActivitySource }) {
  const src = source ?? (session.demo ? activityDemo() : liveActivity());
  const demo = src.mode() === "demo";
  const [cap, setCap] = useState<Cap>();
  const [failed, setFailed] = useState<string>();
  const [tries, setTries] = useState(0);
  const [problems, setProblems] = useState<string[]>([]);
  const [draft, setDraft] = useState<{ perAgent: string; perSpace: string }>({ perAgent: "", perSpace: "" });
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<{ ok: boolean; text: string }>();
  useEffect(() => {
    let gone = false;
    setFailed(undefined);
    src.cap().then(r => { if (gone) return; setCap(r.cap); setProblems(r.problems); setDraft({ perAgent: String(r.cap.perAgent), perSpace: String(r.cap.perSpace) }); }, e => { if (!gone) setFailed(e instanceof AltaError ? e.code : String(e)); });
    return () => { gone = true; };
  }, [session, tries]);
  const n = (s: string) => (/^\d+$/.test(s.trim()) ? Number(s.trim()) : NaN);
  const valid = [draft.perAgent, draft.perSpace].every(s => { const v = n(s); return Number.isInteger(v) && v >= 0 && v <= MAX; });
  const changed = !!cap && (n(draft.perAgent) !== cap.perAgent || n(draft.perSpace) !== cap.perSpace);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setSaid(undefined);
    try {
      const r = await src.setCap({ perAgent: n(draft.perAgent), perSpace: n(draft.perSpace) });
      setCap(r.cap); setProblems([]); setSaid({ ok: true, text: t(lang, "saved") });
    } catch (err) {
      const a = err instanceof AltaError ? err : undefined;
      setSaid({ ok: false, text: t(lang, "refused", { error: a ? [a.code, ...(a.problems ?? [])].join(" · ") : String(err) }) });
    } finally { setBusy(false); }
  };
  return (
    <section className="system-section" aria-labelledby="machine-activity-cap" data-part="activity-cap">
      <h2 className="system-sec" id="machine-activity-cap">{t(lang, "title")}</h2>
      {failed !== undefined ? (
        <>
          <p className="notice" role="alert" data-part="failed">{t(lang, "failed", { error: failed })}</p>
          <p><button type="button" className="system-link" onClick={() => setTries(x => x + 1)}>{t(lang, "again")}</button></p>
        </>
      ) : !cap ? <p className="system-quiet">{t(lang, "loading")}</p> : (
        <form onSubmit={save}>
          <dl className="system-kv">
            {(["perAgent", "perSpace"] as const).map(k => (
              <div className="system-kv-row" key={k}>
                <dt><label htmlFor={`activity-cap-${k}`}>{t(lang, k)}</label></dt>
                <dd>
                  <input id={`activity-cap-${k}`} className="activity-cap-input" type="number" min={0} max={MAX} step={1} inputMode="numeric"
                    value={draft[k]} disabled={demo || busy} data-part={k} onChange={e => setDraft(d => ({ ...d, [k]: e.target.value }))} />
                  {" "}{t(lang, "unit")}
                </dd>
                <dd className="system-kv-act">
                  {k === "perSpace" && <button type="submit" className="system-link" disabled={demo || busy || !valid || !changed} data-part="save">{busy ? t(lang, "saving") : t(lang, "save")}</button>}
                </dd>
              </div>
            ))}
          </dl>
        </form>
      )}
      {problems.length > 0 && <p className="notice" role="alert" data-part="problems">{t(lang, "problems", { problems: problems.join("; ") })}</p>}
      {said && <p className={said.ok ? "notice spaces-done" : "notice"} role={said.ok ? "status" : "alert"} data-part={said.ok ? "saved" : "refused"}>{said.text}</p>}
      <p className="system-quiet system-note">{demo ? t(lang, "example") : t(lang, "note")}</p>
    </section>
  );
}

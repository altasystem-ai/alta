// One automation (`#automations/id/<id>`): what it does and when, its settings, the instruction its agent gets, its
// next times and its runs, the newest first. It is turned on or paused, run now, changed and removed from here; an
// automation a chart made is paused and run only (it is changed in its chart).
import { useEffect, useState } from "react";
import { nextTimes, type AutomationOne as One, type AutomationsSource } from "@altasystem/ui-core";
import { automationsHash, sessionsHash, spacesHash } from "../chrome/pages";
import { textIn, type Lang } from "../i18n/strings";
import { Avatar } from "../sessions/parts";
import { Last, Runs, Switch } from "./parts";
import { AUTOMATIONS_CHANGED, AUTOMATIONS_POLL_MS, automationsChanged, refusedWords } from "./source";
import { momentWords, t, whenWords } from "./strings";
import "./automations.css";

export function AutomationOne({ lang, source, id }: { lang: Lang; source: AutomationsSource; id: string }) {
  const [one, setOne] = useState<One>();
  const [error, setError] = useState<unknown>();
  const [refused, setRefused] = useState<unknown>();
  const [done, setDone] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    let gone = false;
    const read = () => { setNow(Date.now()); source.get(id).then(r => { if (!gone) { setOne(r); setError(undefined); } }, e => { if (!gone) setError(e); }); };
    read();
    const tm = setInterval(read, AUTOMATIONS_POLL_MS);
    addEventListener(AUTOMATIONS_CHANGED, read);
    return () => { gone = true; clearInterval(tm); removeEventListener(AUTOMATIONS_CHANGED, read); };
  }, [source, id]);
  const back = <p className="eyebrow"><a className="spaces-back" href={automationsHash()}>{t(lang, "back")}</a></p>;
  if (!one) {
    return (
      <main className="main" id="automations" data-view="one">
        <div className="automations-page">
          {back}
          {error !== undefined ? <p className="notice" role="alert" data-part="missing">{t(lang, "missing")}</p> : <p className="lead" aria-busy="true">{t(lang, "reading")}</p>}
        </div>
      </main>
    );
  }
  const { automation: a, zone } = one;
  const send = (what: () => Promise<unknown>, said?: string, then?: () => void) => {
    setBusy(true); setRefused(undefined); setDone(undefined);
    what().then(() => { if (said) setDone(said); automationsChanged(); then?.(); }, setRefused).finally(() => setBusy(false));
  };
  const next = nextTimes(a, now, zone);
  return (
    <main className="main" id="automations" data-view="one">
      <div className="automations-page">
        {back}
        <header className="automation-head" data-automation={a.id} data-state={a.state}>
          <div>
            <h1>{a.title}</h1>
            <p className="automation-sub">{whenWords(a.when, lang, zone)}{!a.mine ? <span className="automation-tag">{a.chart ? t(lang, "chart", { chart: a.chart }) : t(lang, "system")}</span> : null}</p>
            {a.paused && <p className="automation-sub" data-part="paused">{t(lang, `paused.${a.paused}` as const)}</p>}
          </div>
          <div className="automation-acts">
            <span className="automation-state"><Switch row={a} lang={lang} source={source} onRefused={setRefused} /><span>{t(lang, a.state === "on" ? "state.on" : a.state === "off" ? "state.off" : "state.unknown")}</span></span>
            {a.mine && <a className="spaces-button" data-part="change" href={automationsHash({ view: "one", id: a.id, change: true })}>{t(lang, "one.change")}</a>}
            <button type="button" className="spaces-button spaces-primary" data-part="run" disabled={busy || a.running} onClick={() => send(() => source.run(a.id), t(lang, "one.started"))}>{t(lang, "one.run")}</button>
          </div>
        </header>
        {!a.mine && <p className="automation-note" data-part="chart-note">{a.chart ? t(lang, "chart.note", { chart: a.chart }) : t(lang, "system.note")}</p>}
        {done && <p className="notice spaces-done" role="status" data-part="done">{done}</p>}
        {refused !== undefined && <p className="notice" role="alert" data-part="refused">{refusedWords(refused, lang)}</p>}
        <div className="automation-grid">
          <div className="automation-col">
            <section aria-label={t(lang, "one.settings")} data-part="settings">
              <h2 className="sessions-group-title">{t(lang, "one.settings")}</h2>
              <dl className="spaces-rows">
                <div><dt>{t(lang, "one.when")}</dt><dd>{whenWords(a.when, lang, zone)}</dd></div>
                <div><dt>{t(lang, "one.agent")}</dt><dd className="automations-agent"><Avatar name={textIn(a.agent.title, lang)} size={18} /><span>{textIn(a.agent.title, lang)}</span></dd></div>
                <div><dt>{t(lang, "one.project")}</dt><dd data-part="project">{a.project ? <a className="link" href={spacesHash({ view: "project", space: a.space, project: a.project.id, tab: "automations" })}>{a.project.title}</a> : <span className="spaces-muted">{t(lang, "no.project")}</span>}</dd></div>
                {a.deliver !== undefined && <div><dt>{t(lang, "one.result")}</dt><dd>{t(lang, a.deliver ? "one.result.sent" : "one.result.kept")}</dd></div>}
              </dl>
            </section>
            <section aria-label={t(lang, "one.text")} data-part="text">
              <h2 className="sessions-group-title">{t(lang, "one.text")}</h2>
              {one.text ? <p className="automation-text">{one.text}</p> : <p className="spaces-muted">{t(lang, "one.text.none")}</p>}
            </section>
            <section aria-label={t(lang, "one.next")} data-part="next">
              <h2 className="sessions-group-title">{t(lang, "one.next")}</h2>
              {next.length ? <ol className="automation-next">{next.map(x => <li key={x}>{momentWords(x, now, lang, zone)}</li>)}</ol>
                : <p className="spaces-muted">{a.state === "on" && a.next ? momentWords(a.next, now, lang, zone) : t(lang, a.state === "on" ? "no.next" : "state.off")}</p>}
            </section>
            {a.mine && (
              <section className="automation-remove">
                {!removing ? <button type="button" className="spaces-link" data-part="remove" onClick={() => setRemoving(true)}>{t(lang, "one.remove")}</button> : (
                  <div className="notice" role="group" aria-label={t(lang, "one.remove")}>
                    <p>{t(lang, "one.removeSure")}</p>
                    <div className="spaces-form-acts">
                      <button type="button" className="spaces-button spaces-danger" data-part="remove-yes" disabled={busy} onClick={() => send(() => source.remove(a.id), undefined, () => { location.hash = automationsHash(); })}>{t(lang, "one.removeYes")}</button>
                      <button type="button" className="spaces-button" onClick={() => setRemoving(false)}>{t(lang, "form.cancel")}</button>
                    </div>
                  </div>
                )}
              </section>
            )}
          </div>
          <aside className="automation-col automation-side">
            <dl className="automation-stats">
              <div><dt>{t(lang, "one.nextOne")}</dt><dd data-part="next-one">{a.state === "on" && a.next ? momentWords(a.next, now, lang, zone) : t(lang, a.state === "on" ? "no.next" : "state.off")}</dd></div>
              <div><dt>{t(lang, "one.last")}</dt><dd><Last row={a} lang={lang} now={now} zone={zone} /></dd></div>
            </dl>
            <section aria-label={t(lang, "one.history")} data-part="history">
              <h2 className="sessions-group-title">{t(lang, "one.history")}</h2>
              <Runs runs={one.runs} lang={lang} now={now} zone={zone} sessionHref={s => sessionsHash({ view: "session", id: s, space: a.space })} />
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}

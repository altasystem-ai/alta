// Settings › Notifications (#system/notifications): the mode of now, the modes, the week, the channels; under it, the messages
// and why each alerted or not (…/messages), the form of a mode (…/mode/<id>, …/new) and of the week (…/week). Everything
// shown is the server's view (alta-alerts-0.1 §6); a form writes the whole file, which the server checks.
import { useState } from "react";
import type { SystemDocument } from "@altasystem/ui-core";
import type { Alerts } from "@alta/core/alerts/modes";
import { ANSWERS } from "@alta/core/alerts/words";
import { systemHash } from "../chrome/pages";
import { textIn, type Lang } from "../i18n/strings";
import { ModeForm } from "./ModeForm";
import { PICK_MODE } from "./ModePicker";
import { Refused, show, useAlerts, type AlertsSource, type AlertsView } from "./source";
import { t } from "./strings";
import { WeekBars, WeekForm } from "./Week";
import { clock, interruptKey, ruleWords, whenOf } from "./words";
import "./alerts.css";

const at = (...tail: string[]) => systemHash({ view: "notifications", ...(tail.length ? { tail } : {}) });
export interface FormProps { lang: Lang; view: AlertsView; demo: boolean; /** Writes the file; what the server refused, or nothing. */ save(file: Alerts): Promise<string | undefined>; back(): void }

export function NotificationsPage({ lang, source, tail, doc }: { lang: Lang; source: AlertsSource; tail?: string[]; doc?: SystemDocument }) {
  const { view, failed, reload } = useAlerts(source, lang);
  if (!view) return failed ? <><p className="system-error" role="alert">{t(lang, "failed")}</p><button type="button" className="system-button" onClick={reload}>{t(lang, "again")}</button></> : <p className="system-quiet" role="status">{t(lang, "loading")}</p>;
  const back = () => { location.hash = at(); };
  const form: FormProps = { lang, view, demo: source.demo, back, save: async file => {
    try { show(await source.write(file)); back(); return undefined; } catch (e) { return e instanceof Refused ? e.message : String(e); }
  } };
  const mode = tail?.[0] === "mode" ? view.file.modes.find(m => m.id === tail[1]) : undefined;
  const body = tail?.[0] === "messages" ? <Messages lang={lang} source={source} view={view} reload={reload} />
    : tail?.[0] === "week" ? <WeekForm {...form} /> : tail?.[0] === "new" || mode ? <ModeForm key={mode?.id ?? "new"} {...form} mode={mode} />
      : <Overview lang={lang} view={view} demo={source.demo} doc={doc} />;
  return (
    <>
      {body !== null && tail && <p className="system-back"><a href={at()}>← {t(lang, "back")}</a></p>}
      {view.problems.length > 0 && <p className="notice" role="alert">{t(lang, "broken", { problems: view.problems.join("; ") })}</p>}
      {!view.channel && <p className="notice" role="note">{t(lang, "noChannel")}</p>}
      {view.judge?.ok === false && <p className="notice" role="alert" data-part="no-judge">{t(lang, "noJudge", { error: view.judge.error ?? "" })}</p>}
      {source.demo && <p className="system-quiet system-note">{t(lang, "example")}</p>}
      {body}
    </>
  );
}

const Brand: Record<string, string> = { "telegram-bot": "Telegram", ntfy: "ntfy" };

function Overview({ lang, view, demo, doc }: { lang: Lang; view: AlertsView; demo: boolean; doc?: SystemDocument }) {
  const quiet = view.messages.filter(m => m.alert !== "now").length;
  const channels = (doc?.connections ?? []).filter(c => c.kind === "channel" && c.status === "connected");
  return (
    <>
      <h1>{t(lang, "title")}</h1>
      <p className="lead">{t(lang, "lead")}</p>
      <div className="nm-now" data-part="now">
        <div>
          <h2>{view.now.title}</h2>
          <p>{[...(view.now.until ? [t(lang, "until", { when: whenOf(view.now.until, view, lang) })] : []), view.nextBrief ? t(lang, "nextBrief", { when: whenOf(view.nextBrief, view, lang) }) : t(lang, "noBrief")].join(" ")}</p>
          <p>{quiet ? <a className="system-link" href={at("messages")}>{quiet === 1 ? t(lang, "count.one") : t(lang, "count.many", { n: quiet })}</a> : t(lang, "count.none")}</p>
        </div>
        {(demo || doc?.setup.done) && <button type="button" className="sys-primary" onMouseDown={e => e.stopPropagation()} onClick={() => dispatchEvent(new Event(PICK_MODE))}>{t(lang, "change")}</button>}
      </div>
      <section className="system-section" aria-labelledby="nm-modes">
        <div className="nm-head"><h2 className="system-sec" id="nm-modes">{t(lang, "modes")}</h2><a className="nm-chip" data-add="" href={at("new")}>+ {t(lang, "new")}</a></div>
        <div className="nm-cards">
          {view.file.modes.map(m => (
            <a className="nm-card" key={m.id} href={at("mode", m.id)} data-on={m.id === view.now.mode || undefined} data-mode={m.id}>
              <b>{m.title}</b>
              <dl>
                <div><dt>{t(lang, "briefs")}</dt><dd>{m.briefs.join(", ") || t(lang, "briefs.none")}</dd></div>
                <div><dt>{t(lang, "interrupts")}</dt><dd>{(typeof m.interrupt === "object" && m.interrupt.words) || t(lang, interruptKey(m))}</dd></div>
              </dl>
              <span>{t(lang, "edit")}</span>
            </a>
          ))}
        </div>
      </section>
      <div className="system-columns">
        <section className="system-section" aria-labelledby="nm-week"><h2 className="system-sec" id="nm-week">{t(lang, "week")}</h2><WeekBars lang={lang} file={view.file} /><p className="nm-week-edit"><a className="system-link" href={at("week")}>{t(lang, "week.edit")}</a></p></section>
        <section className="system-section" aria-labelledby="nm-channels">
          <h2 className="system-sec" id="nm-channels">{t(lang, "channels")}</h2>
          <dl className="system-kv">
            <div className="system-kv-row"><dt>{t(lang, "alertsTo")}</dt><dd>{view.channel ? Brand[view.channel] ?? view.channel : t(lang, "none.channel")}</dd></div>
            {channels.map(c => <div className="system-kv-row" key={c.id}><dt>{textIn(c.title, lang)}</dt><dd>{t(lang, view.silent.some(s => c.id === `provider/${s}`) ? "silent" : "loud")}</dd></div>)}
          </dl>
        </section>
      </div>
    </>
  );
}

function Messages({ lang, source, view, reload }: { lang: Lang; source: AlertsSource; view: AlertsView; reload(): void }) {
  const [said, setSaid] = useState<string>(), [busy, setBusy] = useState(false);
  const act = async (f: () => Promise<string>) => { setBusy(true); setSaid(undefined); try { setSaid(await f()); } catch (e) { setSaid(t(lang, "refused", { problems: e instanceof Refused ? e.message : String(e) })); } finally { setBusy(false); } };
  const titleOf = (id?: string) => view.file.modes.find(m => m.id === id)?.title ?? "";
  const groups = [
    { id: "asked", title: t(lang, "group.asked"), rows: view.messages.filter(m => m.alert === "asked") },
    { id: "now", title: t(lang, "group.now"), rows: view.messages.filter(m => m.alert === "now") },
    { id: "brief", title: view.nextBrief ? t(lang, "group.next", { when: whenOf(view.nextBrief, view, lang) }) : t(lang, "group.nextNone"), rows: view.messages.filter(m => m.alert === "brief" && !m.briefed) },
    { id: "new", title: t(lang, "group.new"), rows: view.messages.filter(m => m.alert === "new") },
    { id: "read", title: t(lang, "group.read"), rows: view.messages.filter(m => m.alert === "read") },
    { id: "given", title: t(lang, "group.given"), rows: view.messages.filter(m => m.briefed) },
  ].filter(g => g.rows.length);
  return (
    <>
      <div className="system-head">
        <div><h1>{view.lastBrief ? t(lang, "messages.since", { when: whenOf(view.lastBrief, view, lang) }) : t(lang, "messages.today")}</h1><p className="lead">{t(lang, "messages.lead")}</p></div>
        <div className="sys-actions"><button type="button" className="sys-secondary" disabled={busy || source.demo || !view.waiting} onClick={() => void act(async () => { const r = await source.brief(); reload(); return t(lang, r.sent ? "messages.sent" : "messages.notSent"); })}>{t(lang, "messages.brief")}</button></div>
      </div>
      {said && <p className="notice" role="status">{said}</p>}
      {!groups.length && <p className="system-quiet">{t(lang, "messages.empty")}</p>}
      {groups.map(g => (
        <section className="nm-group" key={g.id} data-group={g.id} aria-labelledby={`nm-g-${g.id}`}>
          <h2 className="sessions-group-title" id={`nm-g-${g.id}`}>{g.title}<span> {g.rows.length}</span></h2>
          <ul>{g.rows.map(m => (
            <li className="nm-item" key={m.id}>
              <time dateTime={m.at}>{clock(m.at, view.tz, lang)}</time>
              <span><b>{m.title}</b><small>{m.who}{m.channel ? ` · ${m.channel[0].toUpperCase()}${m.channel.slice(1)}` : ""}</small></span>
              <span className="nm-why">{m.alert === "asked" && m.until ? t(lang, "why.asked", { by: m.tried?.at(-1)?.by ?? "", when: whenOf(m.until, view, lang) }) : t(lang, `why.${m.why ?? "new"}`, m.rule ? { rule: ruleWords(m.rule, lang) } : {})}{m.tried?.map(x => { const did = x.did ?? (x.answer && ANSWERS[x.answer][lang]); return did && <small key={x.by}>{t(lang, "did", { by: x.by, did })}</small>; })}</span>
              {m.alert !== "new" && m.alert !== "asked" && m.why !== "mode-all" ? <button type="button" className="system-link" disabled={busy || source.demo} onClick={() => void act(async () => { show(await source.correct(m.id, m.alert !== "now")); return t(lang, "act.done", { mode: titleOf(m.mode) }); })}>{t(lang, m.alert === "now" ? "act.stop" : "act.alert")}</button> : <span />}
            </li>
          ))}</ul>
        </section>
      ))}
    </>
  );
}

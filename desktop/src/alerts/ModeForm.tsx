// The form of one mode (…/mode/<id>, …/new): its name, the hours of its briefs, what may interrupt (everything, nothing, or
// the owner's words and exact rules), and beside it a day in this mode. The server checks what is written.
import { useId, useState, type FormEvent } from "react";
import { SOURCES, type Mode, type Rule, type Source } from "@alta/core/alerts/modes";
import type { FormProps } from "./NotificationsPage";
import { t } from "./strings";
import { textIn } from "../i18n/strings";
import { idFor, interruptKey, namesMode, ruleWords } from "./words";

export function ModeForm({ lang, view, demo, save, back, mode }: FormProps & { mode?: Mode }) {
  const c = typeof mode?.interrupt === "object" ? mode.interrupt : undefined, id = useId();
  const [title, setTitle] = useState(mode?.title ?? ""), [briefs, setBriefs] = useState(mode?.briefs ?? ["08:00"]);
  const [kind, setKind] = useState(mode ? interruptKey(mode) : "some"), [words, setWords] = useState(c?.words ?? "");
  const [rules, setRules] = useState({ always: c?.always ?? [], never: c?.never ?? [] });
  const [agent, setAgent] = useState(mode?.before?.agent ?? ""), [minutes, setMinutes] = useState(mode?.before?.minutes ?? 15);
  const [refused, setRefused] = useState<string>(), [busy, setBusy] = useState(false);
  const send = async (file: Parameters<FormProps["save"]>[0]) => { setBusy(true); setRefused(await save(file)); setBusy(false); };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next: Mode = { id: mode?.id ?? idFor(title, view.file), title: title.trim(), briefs,
      interrupt: kind !== "some" ? kind : { ...(words.trim() ? { words: words.trim() } : {}), ...(rules.always.length ? { always: rules.always } : {}), ...(rules.never.length ? { never: rules.never } : {}) },
      ...(kind === "some" && words.trim() && agent ? { before: { agent, minutes } } : {}) };
    void send({ ...view.file, modes: mode ? view.file.modes.map(m => (m.id === mode.id ? next : m)) : [...view.file.modes, next] });
  };
  const used = !!mode && namesMode(view.file, mode.id);
  const remove = () => { if (mode) { const { now, ...rest } = view.file; void send({ ...rest, ...(now && now.mode !== mode.id ? { now } : {}), modes: rest.modes.filter(m => m.id !== mode.id) }); } };
  return (
    <form onSubmit={submit} data-part="mode-form">
      <div className="system-head">
        <div><h1>{mode?.title ?? t(lang, "newTitle")}</h1><p className="lead">{t(lang, "form.lead")}</p></div>
        <div className="sys-actions"><button type="button" className="sys-secondary" onClick={back}>{t(lang, "cancel")}</button><button type="submit" className="sys-primary" disabled={busy || demo || !title.trim()}>{t(lang, "save")}</button></div>
      </div>
      {refused && <p className="notice" role="alert">{t(lang, "refused", { problems: refused })}</p>}
      <div className="nm-form">
        <div>
          <section><label className="nm-label" htmlFor={`${id}-t`}>{t(lang, "name")}</label><input id={`${id}-t`} className="nm-field" maxLength={60} value={title} onChange={e => setTitle(e.target.value)} /></section>
          <section>
            <h2>{t(lang, "form.briefs")}</h2><p>{t(lang, "form.briefsLead")}</p>
            <div className="nm-chips">
              {briefs.map(h => <button key={h} type="button" className="nm-chip" aria-label={t(lang, "form.removeHour", { hour: h })} onClick={() => setBriefs(b => b.filter(x => x !== h))}>{h}<span aria-hidden="true">×</span></button>)}
              <AddHour lang={lang} add={h => setBriefs(b => [...new Set([...b, h])].sort())} />
            </div>
          </section>
          <section>
            <h2>{t(lang, "form.interrupt")}</h2><p>{t(lang, "form.interruptLead")}</p>
            <div className="sys-choices">{(["all", "some", "none"] as const).map(k => (
              <label className="sys-choice" key={k} data-on={kind === k || undefined}><input type="radio" name={`${id}-i`} checked={kind === k} onChange={() => setKind(k)} /><span className="sys-choice-words"><span className="sys-choice-name">{t(lang, k)}</span><small>{t(lang, `form.${k}`)}</small></span></label>
            ))}</div>
            {kind === "some" && <>
              <label className="nm-label" htmlFor={`${id}-w`}>{t(lang, "form.words")}</label>
              <textarea id={`${id}-w`} className="nm-field" rows={3} maxLength={1000} value={words} onChange={e => setWords(e.target.value)} />
              <p className="nm-label nm-rules-title">{t(lang, "form.rules")}</p>
              <dl className="nm-rules">{(["always", "never"] as const).flatMap(k => rules[k].map((r, i) => (
                <div className="nm-rule" key={`${k}-${JSON.stringify(r)}`}><dt>{t(lang, k)}</dt><dd>{ruleWords(r, lang)}</dd><dd><button type="button" className="system-link" onClick={() => setRules(x => ({ ...x, [k]: x[k].filter((_, j) => j !== i) }))}>{t(lang, "remove")}</button></dd></div>
              )))}</dl>
              <AddRule lang={lang} add={(k, r) => setRules(x => ({ ...x, [k]: [...x[k], r] }))} />
            </>}
          </section>
          {kind === "some" && (view.agents.length > 0 || agent) && <section data-part="before">
            <h2>{t(lang, "form.before")}</h2><p>{t(lang, "form.beforeLead")}</p>
            <div className="nm-slot">
              <label>{t(lang, "before.who")}<select className="nm-field" value={agent} onChange={e => setAgent(e.target.value)}>
                <option value="">{t(lang, "before.nobody")}</option>
                {view.agents.map(a => <option key={a.id} value={a.id}>{textIn(a.title, lang)}</option>)}
                {agent && !view.agents.some(a => a.id === agent) && <option value={agent}>{agent}</option>}
              </select></label>
              {agent && <label>{t(lang, "before.time")}<select className="nm-field" value={minutes} onChange={e => setMinutes(Number(e.target.value))}>{[...new Set([5, 15, 30, 60, minutes])].sort((a, b) => a - b).map(n => <option key={n} value={n}>{t(lang, "before.minutes", { n })}</option>)}</select></label>}
            </div>
            {agent && !words.trim() && <p className="nm-note">{t(lang, "before.words")}</p>}
          </section>}
          {mode && <section><button type="button" className="system-link" disabled={busy || demo || used} onClick={remove}>{t(lang, "removeMode")}</button>{used && <p className="nm-note">{t(lang, "used")}</p>}</section>}
        </div>
        <aside className="nm-day" aria-labelledby={`${id}-d`}>
          <h2 id={`${id}-d`}>{t(lang, "dayTitle")}</h2>
          <ol>
            {!briefs.length && <li data-quiet=""><span /><span>{t(lang, `day.${kind}`)}</span></li>}
            {briefs.map(h => [
              <li key={h}><time>{h}</time><span><b>{t(lang, "day.brief")}</b><br />{t(lang, "day.briefText")}</span></li>,
              <li key={`${h}+`} data-quiet=""><span /><span>{t(lang, `day.${kind}`)}</span></li>,
            ])}
          </ol>
        </aside>
      </div>
    </form>
  );
}

function AddHour({ lang, add }: { lang: FormProps["lang"]; add(hour: string): void }) {
  const [hour, setHour] = useState<string>();
  if (hour === undefined) return <button type="button" className="nm-chip" data-add="" onClick={() => setHour("12:00")}>+ {t(lang, "form.addHour")}</button>;
  return <span className="nm-add"><input className="nm-field" type="time" aria-label={t(lang, "form.hour")} value={hour} onChange={e => setHour(e.target.value)} /><button type="button" className="nm-chip" disabled={!hour} onClick={() => { add(hour); setHour(undefined); }}>{t(lang, "form.addHour")}</button></span>;
}

function AddRule({ lang, add }: { lang: FormProps["lang"]; add(k: "always" | "never", r: Rule): void }) {
  const [open, setOpen] = useState(false), [kind, setKind] = useState<"always" | "never">("always");
  const [source, setSource] = useState(""), [from, setFrom] = useState(""), [contains, setContains] = useState("");
  if (!open) return <button type="button" className="system-link" onClick={() => setOpen(true)}>{t(lang, "form.addRule")}</button>;
  const rule: Rule = { ...(source ? { source: source as Source } : {}), ...(from.trim() ? { from: from.trim() } : {}), ...(contains.trim() ? { contains: contains.trim() } : {}) };
  return (
    <div className="nm-new-rule" role="group" aria-label={t(lang, "form.addRule")}>
      <div className="nm-chips">{(["always", "never"] as const).map(k => <button key={k} type="button" className="nm-chip" aria-pressed={kind === k} onClick={() => setKind(k)}>{t(lang, k)}</button>)}</div>
      <label>{t(lang, "rule.what")}<select className="nm-field" value={source} onChange={e => setSource(e.target.value)}><option value="">{t(lang, "rule.any")}</option>{SOURCES.map(s => <option key={s} value={s}>{t(lang, `source.${s}`)}</option>)}</select></label>
      <label>{t(lang, "rule.from")}<input className="nm-field" maxLength={120} value={from} onChange={e => setFrom(e.target.value)} /></label>
      <label>{t(lang, "rule.contains")}<input className="nm-field" maxLength={120} value={contains} onChange={e => setContains(e.target.value)} /></label>
      <button type="button" className="nm-chip" disabled={!Object.keys(rule).length} onClick={() => { add(kind, rule); setOpen(false); setSource(""); setFrom(""); setContains(""); }}>{t(lang, "form.addRule")}</button>
    </div>
  );
}

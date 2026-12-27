// The form of one mode (…/mode/<id>, …/new): its name, the hours of its briefs, what may interrupt (everything, nothing, or
// the owner's words and exact rules), and beside it a day in this mode. The server checks what is written.
import { useId, useState, type FormEvent } from "react";
import { MAX_BEFORE, SOURCES, type Before, type Mode, type Person, type Rule, type Source } from "@alta/core/alerts/modes";
import type { FormProps } from "./NotificationsPage";
import { t } from "./strings";
import { textIn } from "../i18n/strings";
import { freeId, idFor, interruptKey, namesMode, ruleWords, withPeople } from "./words";

export function ModeForm({ lang, view, demo, save, back, mode }: FormProps & { mode?: Mode }) {
  const c = typeof mode?.interrupt === "object" ? mode.interrupt : undefined, id = useId();
  const [title, setTitle] = useState(mode?.title ?? ""), [briefs, setBriefs] = useState(mode?.briefs ?? ["08:00"]);
  const [kind, setKind] = useState(mode ? interruptKey(mode) : "some"), [words, setWords] = useState(c?.words ?? "");
  const [rules, setRules] = useState({ always: c?.always ?? [], never: c?.never ?? [] });
  const [before, setBefore] = useState<Before[]>(mode?.before ?? []), [people, setPeople] = useState<Person[]>(view.file.people ?? []);
  const [refused, setRefused] = useState<string>(), [busy, setBusy] = useState(false);
  const send = async (file: Parameters<FormProps["save"]>[0]) => { setBusy(true); setRefused(await save(file)); setBusy(false); };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next: Mode = { id: mode?.id ?? idFor(title, view.file), title: title.trim(), briefs,
      interrupt: kind !== "some" ? kind : { ...(words.trim() ? { words: words.trim() } : {}), ...(rules.always.length ? { always: rules.always } : {}), ...(rules.never.length ? { never: rules.never } : {}) },
      ...(kind === "some" && words.trim() && before.length ? { before } : {}) };
    void send(withPeople({ ...view.file, modes: mode ? view.file.modes.map(m => (m.id === mode.id ? next : m)) : [...view.file.modes, next] }, people));
  };
  const used = !!mode && namesMode(view.file, mode.id);
  const remove = () => { if (mode) { const { now, ...rest } = view.file; void send(withPeople({ ...rest, ...(now && now.mode !== mode.id ? { now } : {}), modes: rest.modes.filter(m => m.id !== mode.id) }, people)); } };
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
          {kind === "some" && (view.agents.length > 0 || view.places.length > 0 || before.length > 0) && <section data-part="before">
            <h2>{t(lang, "form.before")}</h2><p>{t(lang, "form.beforeLead")}</p>
            <Steps lang={lang} view={view} before={before} setBefore={setBefore} people={people} setPeople={setPeople} />
            {before.length > 0 && !words.trim() && <p className="nm-note">{t(lang, "before.words")}</p>}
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

const keyOf = (b: Before) => ("agent" in b ? `agent:${b.agent}` : `person:${b.person}`);
const NEW = "new";
/** Who takes it first, one after the other: agents, and people with where they are asked and what may be passed on to them. */
function Steps({ lang, view, before, setBefore, people, setPeople }: Pick<FormProps, "lang" | "view"> & { before: Before[]; setBefore(b: Before[]): void; people: Person[]; setPeople(p: Person[]): void }) {
  const taken = new Set(before.map(keyOf)), free = view.agents.find(a => !taken.has(`agent:${a.id}`));
  const put = (i: number, b: Before) => setBefore(before.map((x, j) => (j === i ? b : x)));
  /** The step for a choice of the list; a new person comes with it. */
  const chosen = (value: string, minutes: number): Before => {
    if (value !== NEW) return value.startsWith("agent:") ? { agent: value.slice(6), minutes } : { person: value.slice(7), minutes };
    const p: Person = { id: freeId("person", people.map(x => x.id)), name: "", channel: "telegram", to: view.places[0]!.to, share: "" };
    setPeople([...people, p]);
    return { person: p.id, minutes };
  };
  const edit = (p: Person, more: Partial<Person>) => setPeople(people.map(x => (x.id === p.id ? { ...x, ...more } : x)));
  return (
    <>
      {before.map((b, i) => {
        const p = "person" in b ? people.find(x => x.id === b.person) : undefined, open = (key: string) => key === keyOf(b) || !taken.has(key);
        const agents = [...view.agents.map(a => ({ key: `agent:${a.id}`, name: textIn(a.title, lang) })), ...("agent" in b && !view.agents.some(a => a.id === b.agent) ? [{ key: keyOf(b), name: b.agent }] : [])].filter(o => open(o.key));
        const named = people.map(x => ({ key: `person:${x.id}`, name: x.name || t(lang, "before.new") })).filter(o => open(o.key));
        const places = p && !view.places.some(x => x.to === p.to) ? [...view.places, { to: p.to, title: undefined }] : view.places;
        return (
          <div className="nm-step" key={i} data-step={i}>
            <div className="nm-slot">
              <label>{t(lang, i ? "before.then" : "before.who")}<select className="nm-field" value={keyOf(b)} onChange={e => put(i, chosen(e.target.value, b.minutes))}>
                {agents.length > 0 && <optgroup label={t(lang, "before.agents")}>{agents.map(o => <option key={o.key} value={o.key}>{o.name}</option>)}</optgroup>}
                {(named.length > 0 || view.places.length > 0) && <optgroup label={t(lang, "before.people")}>{named.map(o => <option key={o.key} value={o.key}>{o.name}</option>)}{view.places.length > 0 && !(p && !p.name) && <option value={NEW}>{t(lang, "before.add")}</option>}</optgroup>}
              </select></label>
              <label>{t(lang, "before.time")}<select className="nm-field" value={b.minutes} onChange={e => put(i, { ...b, minutes: Number(e.target.value) })}>{[...new Set([5, 15, 30, 60, b.minutes])].sort((x, y) => x - y).map(n => <option key={n} value={n}>{t(lang, "before.minutes", { n })}</option>)}</select></label>
              <button type="button" className="system-link" onClick={() => setBefore(before.filter((_, j) => j !== i))}>{t(lang, "remove")}</button>
            </div>
            {p && <div className="nm-person">
              <label>{t(lang, "person.name")}<input className="nm-field" required maxLength={60} value={p.name} onChange={e => edit(p, { name: e.target.value })} /></label>
              <label>{t(lang, "person.where")}<select className="nm-field" value={p.to} onChange={e => edit(p, { to: e.target.value })}>{places.map(x => <option key={x.to} value={x.to}>{x.title ?? t(lang, "person.group", { id: x.to })}</option>)}</select></label>
              <p className="nm-note">{t(lang, "person.whereNote")}</p>
              <label>{t(lang, "person.share")}<textarea className="nm-field" required rows={2} maxLength={1000} value={p.share} onChange={e => edit(p, { share: e.target.value })} /></label>
              <p className="nm-note">{t(lang, "person.shareNote")}</p>
            </div>}
          </div>
        );
      })}
      {before.length < MAX_BEFORE && (free || view.places.length > 0) && <button type="button" className="nm-chip" data-add="" onClick={() => setBefore([...before, chosen(free ? `agent:${free.id}` : NEW, 15)])}>+ {t(lang, before.length ? "before.addNext" : "before.addFirst")}</button>}
      {!view.places.length && <p className="nm-note">{t(lang, "before.noPlace")}</p>}
    </>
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

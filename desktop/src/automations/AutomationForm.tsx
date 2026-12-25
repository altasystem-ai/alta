// The form of an automation: a new one (`#automations/new`, `?project=<project>` in that project) or a change
// (`#automations/id/<id>/change`). What to do, when (the plain cases by name, any other as five cron fields), the
// agent, the project, where the result goes, a name. The times are those of the machine, or of the zone the automation
// was set in: the zone is said, and the server keeps it with the schedule. The words go to the owner's own server, which gives them to the agent program.
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  MAX_AUTOMATION_TEXT, MAX_AUTOMATION_TITLE, WEEKDAYS, agentKey, cronOk, dayIn, isWeekdays, minutesIn, shapeOf, whenOfShape, zoneInstant,
  type AutomationsSource, type SessionAgent, type SystemSpace, type When, type WhenShape,
} from "@altasystem/ui-core";
import { automationsHash, spacesHash } from "../chrome/pages";
import { textIn, type Lang } from "../i18n/strings";
import { automationsChanged, refusedWords } from "./source";
import { dayName, t, whenWords } from "./strings";
import "./automations.css";

export const KINDS = ["hourly", "daily", "weekdays", "weekly", "once", "cron"] as const;
export type Kind = (typeof KINDS)[number];
/** What the form holds of a time. `tz`: the zone the automation was set in, when it is another than the machine's. */
export interface WhenFields { kind: Kind; time: string; minute: number; days: number[]; date: string; cron: string; tz?: string }
export const FRESH: WhenFields = { kind: "daily", time: "08:00", minute: 0, days: [1], date: "", cron: "0 8 * * 1-5" };
const pad = (n: number) => String(n).padStart(2, "0");

/** The fields of a `when` an automation has: the plain cases by name, the others as written. */
export function fieldsOf(when: When | undefined, zone: string): WhenFields {
  if (!when) return FRESH;
  const tz = "tz" in when && when.tz && when.tz !== zone ? { tz: when.tz } : {};
  return { ...plainOf(when, zone), ...tz };
}
/** The zone the times of the fields are said in: the one the automation was set in, else the machine's; a date is the machine's. */
export const zoneOf = (f: WhenFields, zone: string): string => (f.kind === "once" ? zone : f.tz ?? zone);
function plainOf(when: When, zone: string): WhenFields {
  const s = shapeOf(when);
  if (s.kind === "hourly" && s.from === undefined) return { ...FRESH, kind: "hourly", minute: s.minute };
  if (s.kind === "daily") return { ...FRESH, kind: !s.days ? "daily" : isWeekdays(s.days) ? "weekdays" : "weekly", time: `${pad(s.hour)}:${pad(s.minute)}`, days: s.days ?? FRESH.days };
  if (s.kind === "once") { const m = minutesIn(s.at, zone); return { ...FRESH, kind: "once", date: dayIn(s.at, zone), time: `${pad(Math.floor(m / 60))}:${pad(m % 60)}` }; }
  return { ...FRESH, kind: "cron", cron: "cron" in when ? when.cron : "every" in when ? `@${when.every}` : "" };
}
/** The `when` the fields say, in their zone (`zoneOf`), or the key of what is wrong with them. */
export function whenOfFields(f: WhenFields, zone: string, now: number): { when: When } | { problem: "form.cron.bad" | "form.once.bad" | "form.days.bad" } {
  const [h, m] = f.time.split(":").map(Number) as [number, number];
  const timeOk = Number.isInteger(h) && Number.isInteger(m) && h >= 0 && h < 24 && m >= 0 && m < 60;
  let s: WhenShape;
  if (f.kind === "hourly") s = { kind: "hourly", minute: Math.min(59, Math.max(0, Math.round(f.minute) || 0)) };
  else if (f.kind === "once") {
    const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(f.date);
    if (!d || !timeOk) return { problem: "form.once.bad" };
    const at = zoneInstant(Number(d[1]), Number(d[2]), Number(d[3]), h, m, zone);
    if (!(at > now)) return { problem: "form.once.bad" };
    s = { kind: "once", at: new Date(at).toISOString() };
  } else if (f.kind === "cron") {
    // An interval a runtime keeps as such is written `@30m` here.
    const every = /^@([1-9]\d{0,3})(m|h|d)$/.exec(f.cron.trim());
    if (every) return { when: { every: `${every[1]}${every[2]}` } };
    if (!cronOk(f.cron)) return { problem: "form.cron.bad" };
    s = { kind: "cron", cron: f.cron.trim().replace(/\s+/g, " ") };
  } else {
    if (!timeOk) return { problem: "form.once.bad" };
    if (f.kind === "weekly" && f.days.length === 0) return { problem: "form.days.bad" };
    s = { kind: "daily", hour: h, minute: m, ...(f.kind === "weekdays" ? { days: [...WEEKDAYS] } : f.kind === "weekly" ? { days: f.days } : {}) };
  }
  return { when: whenOfShape(s, zoneOf(f, zone)) };
}

/** The name of an automation left without one: the first words of its instruction. */
export const nameOf = (text: string): string => {
  const line = text.replace(/\s+/g, " ").trim();
  return line.length <= 60 ? line : `${line.slice(0, 57).replace(/\s+\S*$/, "")}…`;
};

/** Who may do the automations of a workspace, and its projects. */
export interface AutomationPlaces { agents: readonly SessionAgent[]; projects: readonly { id: string; title: string }[] }

/** The agents a form offers: those of the workspace, and first the automation's own when it is no longer among them, so
 *  that saving another change never gives the work to someone else. */
export const agentsFor = (agents: readonly SessionAgent[], own?: SessionAgent): SessionAgent[] =>
  own && !agents.some(a => agentKey(a) === agentKey(own)) ? [own, ...agents] : [...agents];

export function AutomationForm({ lang, source, space, placesOf, project, id }: {
  lang: Lang; source: AutomationsSource; space: SystemSpace; placesOf(space: string): AutomationPlaces;
  /** A new automation: the project it starts in. */
  project?: string;
  /** A change: the automation changed. */
  id?: string;
}) {
  const [zone, setZone] = useState<string>();
  const [error, setError] = useState<unknown>();
  const [text, setText] = useState("");
  const [name, setName] = useState("");
  const [f, setF] = useState<WhenFields>(FRESH);
  const [agent, setAgent] = useState("");
  const [own, setOwn] = useState<{ space: string; agent: SessionAgent }>();
  const [place, setPlace] = useState(project ?? "");
  const [deliver, setDeliver] = useState(true);
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<unknown>();
  const [problem, setProblem] = useState<string>();
  const [title, setTitle] = useState<string>();
  // What the form starts from: the machine's zone, and, for a change, the automation as it is.
  useEffect(() => {
    let gone = false;
    if (id) {
      source.get(id).then(one => {
        if (gone) return;
        const a = one.automation;
        setZone(one.zone); setTitle(a.title); setName(a.title); setText(one.text ?? ""); setF(fieldsOf(a.when, one.zone));
        setOwn({ space: a.space, agent: a.agent }); setAgent(agentKey(a.agent)); setPlace(a.project?.id ?? ""); setDeliver(a.deliver !== false);
      }, e => { if (!gone) setError(e); });
    } else source.list(space.id).then(r => { if (!gone) setZone(r.zone); }, e => { if (!gone) setError(e); });
    return () => { gone = true; };
  }, [source, space.id, id]);
  const { agents, projects } = useMemo(() => {
    const p = placesOf(own?.space ?? space.id);
    return { agents: agentsFor(p.agents, own?.agent), projects: p.projects };
  }, [placesOf, own, space.id]);
  const who = useMemo(() => agents.map(a => ({ key: agentKey(a), a })), [agents]);
  const agentAt = who.some(x => x.key === agent) ? agent : who[0]?.key ?? "";
  const back = id ? automationsHash({ view: "one", id }) : project ? spacesHash({ view: "project", space: space.id, project, tab: "automations" }) : automationsHash();
  const said = zone ? whenOfFields(f, zone, Date.now()) : undefined;
  const set = (x: Partial<WhenFields>) => { setProblem(undefined); setF(v => ({ ...v, ...x })); };
  const submit = (run: boolean) => async (e: FormEvent) => {
    e.preventDefault();
    if (!zone) return;
    const w = whenOfFields(f, zone, Date.now());
    if ("problem" in w) { setProblem(t(lang, w.problem)); return; }
    const picked = who.find(x => x.key === agentAt)?.a;
    if (!picked || !text.trim()) return;
    const given = { title: (name.trim() || nameOf(text)).slice(0, MAX_AUTOMATION_TITLE), when: w.when, text: text.trim(), deliver, agent: { chart: picked.chart, agent: picked.agent }, project: place || null };
    setBusy(true); setRefused(undefined);
    try {
      const row = id ? await source.change(id, given) : await source.create({ ...given, space: space.id });
      if (run) await source.run(row.id);
      automationsChanged();
      location.hash = automationsHash({ view: "one", id: row.id });
    } catch (err) { setRefused(err); } finally { setBusy(false); }
  };
  return (
    <main className="main" id="automations" data-view={id ? "change" : "new"}>
      <div className="automations-page automation-form-page">
        <p className="eyebrow"><a className="spaces-back" href={back}>{t(lang, "back")}</a></p>
        <h1>{id ? t(lang, "form.change", { title: title ?? "" }) : t(lang, "form.new")}</h1>
        {error !== undefined && <p className="notice" role="alert" data-part="missing">{id ? t(lang, "missing") : t(lang, "failed", { error: refusedWords(error, lang) })}</p>}
        {who.length === 0 && (!id || own) && <p className="notice" role="alert" data-part="no-agent">{t(lang, "form.noAgent")}</p>}
        {!zone && error === undefined && <p className="lead" aria-busy="true">{t(lang, "reading")}</p>}
        {zone && who.length > 0 && (
          <form className="spaces-form automation-form" onSubmit={submit(false)} data-part="form">
            <label className="spaces-field">
              <span className="spaces-label">{t(lang, "form.text")}</span>
              <textarea name="text" value={text} maxLength={MAX_AUTOMATION_TEXT} rows={5} required onChange={e => setText(e.target.value)} />
              <span className="spaces-hint">{t(lang, "form.text.hint")}</span>
            </label>
            <fieldset className="spaces-field">
              <legend className="spaces-label">{t(lang, "form.when")}</legend>
              <div className="sessions-agents" role="group" data-part="kinds">
                {KINDS.map(k => <button key={k} type="button" data-kind={k} aria-pressed={f.kind === k} onClick={() => set({ kind: k })}>{t(lang, `form.kind.${k}` as const)}</button>)}
              </div>
              <div className="automation-when">
                {f.kind === "hourly" && <label><span>{t(lang, "form.minute")}</span><input name="minute" type="number" min={0} max={59} value={f.minute} onChange={e => set({ minute: Number(e.target.value) })} /></label>}
                {f.kind === "weekly" && (
                  <div className="automation-days" role="group" aria-label={t(lang, "form.days")} data-part="days">
                    {[1, 2, 3, 4, 5, 6, 0].map(d => (
                      <button key={d} type="button" data-day={d} aria-pressed={f.days.includes(d)} onClick={() => set({ days: f.days.includes(d) ? f.days.filter(x => x !== d) : [...f.days, d] })}>{dayName(d, lang, "short")}</button>
                    ))}
                  </div>
                )}
                {f.kind === "once" && <label><span>{t(lang, "form.date")}</span><input name="date" type="date" value={f.date} min={dayIn(Date.now(), zone)} onChange={e => set({ date: e.target.value })} required /></label>}
                {(f.kind === "daily" || f.kind === "weekdays" || f.kind === "weekly" || f.kind === "once") && <label><span>{t(lang, "form.time")}</span><input name="time" type="time" value={f.time} onChange={e => set({ time: e.target.value })} required /></label>}
                {f.kind === "cron" && <label className="automation-cron"><span>{t(lang, "form.cron")}</span><input name="cron" type="text" value={f.cron} autoComplete="off" spellCheck={false} onChange={e => set({ cron: e.target.value })} required /></label>}
              </div>
              {said && "when" in said && <span className="spaces-hint" data-part="says">{t(lang, "form.says", { when: whenWords(said.when, lang, zoneOf(f, zone)) })} {t(lang, "form.zone", { zone: zoneOf(f, zone) })}</span>}
              {problem && <p className="spaces-refused" role="alert" data-part="problem">{problem}</p>}
            </fieldset>
            <label className="spaces-field">
              <span className="spaces-label">{t(lang, "form.agent")}</span>
              <select name="agent" value={agentAt} onChange={e => setAgent(e.target.value)}>
                {who.map(x => <option key={x.key} value={x.key}>{textIn(x.a.title, lang)}</option>)}
              </select>
            </label>
            {projects.length > 0 && (
              <label className="spaces-field">
                <span className="spaces-label">{t(lang, "form.project")}</span>
                <select name="project" value={projects.some(p => p.id === place) ? place : ""} onChange={e => setPlace(e.target.value)}>
                  <option value="">{t(lang, "no.project")}</option>
                  {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
                </select>
                <span className="spaces-hint">{t(lang, "form.project.hint")}</span>
              </label>
            )}
            <label className="automation-check">
              <input name="deliver" type="checkbox" checked={deliver} onChange={e => setDeliver(e.target.checked)} />
              <span>{t(lang, "form.deliver")}</span>
            </label>
            <label className="spaces-field">
              <span className="spaces-label">{t(lang, "form.name")}</span>
              <input name="title" type="text" value={name} maxLength={MAX_AUTOMATION_TITLE} autoComplete="off" placeholder={nameOf(text)} onChange={e => setName(e.target.value)} />
              <span className="spaces-hint">{t(lang, "form.name.hint")}</span>
            </label>
            {refused !== undefined && <p className="spaces-refused" role="alert" data-part="refused">{refusedWords(refused, lang)}</p>}
            <div className="spaces-form-acts">
              <button type="submit" className="spaces-button spaces-primary" data-part="submit" disabled={busy}>{busy ? t(lang, "form.sending") : t(lang, id ? "form.save" : "form.create")}</button>
              {!id && <button type="button" className="spaces-button" data-part="submit-run" disabled={busy} onClick={submit(true)}>{t(lang, "form.createRun")}</button>}
              <a className="spaces-link" href={back}>{t(lang, "form.cancel")}</a>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}

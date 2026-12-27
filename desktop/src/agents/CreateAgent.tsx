// Making an agent by talking (`#spaces/<space>/create[/<draft>]`): the conversation with the machine's main agent, and
// beside it the draft as Alta keeps it, which fills in while it is made, with the button that creates the agent. The
// server says what the draft holds (GET /api/agents/drafts/<id>); nothing is worked out here.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { textOf, type AgentDraftView } from "@altasystem/ui-core";
import { sessionsHash, spacesHash } from "../chrome/pages";
import type { Lang } from "../i18n/strings";
import type { Session } from "../journey/session";
import { SessionView } from "../sessions/SessionView";
import { Icon } from "../sessions/parts";
import { sessionsSourceOf } from "../sessions/source";
import { Frame } from "../spaces/frame";
import type { SpaceProps } from "../spaces/props";
import "../sessions/sessions.css";
import { Books } from "./Books";
import { drafts } from "./source";
import { t } from "./strings";
import "./agents.css";

/** How often the draft is read while it can change. */
const EVERY_MS = 2500;

export function CreateAgent({ lang, space, session, draft: id, go, refresh, example }: SpaceProps & { session: Session; draft?: string }) {
  const [d, setD] = useState<AgentDraftView>();
  const [error, setError] = useState<unknown>();
  const [tries, setTries] = useState(0);
  const started = useRef(-1);
  // Without a draft in the address, one conversation opens, then its address takes the place of this one.
  useEffect(() => {
    if (id || example || started.current === tries) return;
    started.current = tries;
    setError(undefined);
    drafts.start(space.id).then(x => location.replace(spacesHash({ view: "create", space: space.id, draft: x.id })), setError);
  }, [id, example, tries, space.id]);
  const read = useCallback(() => (id ? drafts.read(id).then(x => { setD(x); setError(undefined); }, setError) : Promise.resolve()), [id]);
  const still = d?.state === "created" || d?.state === "stopped";
  useEffect(() => {
    if (!id) return;
    void read();
    if (still) { refresh(); return; }
    const every = setInterval(() => void read(), EVERY_MS);
    return () => clearInterval(every);
    // `refresh` is made again at each drawing of the shell: it is called once, when the state settles.
  }, [id, still, read]); // eslint-disable-line react-hooks/exhaustive-deps

  const team = spacesHash({ view: "space", space: space.id, tab: "team" });
  const back = <a className="session-back" href={team}><Icon name="back" size={12} /> {t(lang, "back")}</a>;
  if (!d?.session) {
    const e = error as { reason?: string; status?: number; message?: string } | undefined;
    return (
      <Frame id="agent-create" wide={false}>
        {back}
        <h1>{t(lang, "title")}</h1>
        {e ? <>
          <p className="notice" role="alert">{e.reason === "NoSessions" ? t(lang, "failed.NoSessions") : e.status === 403 ? t(lang, "failed.off") : t(lang, "failed", { error: e.message ?? "" })}</p>
          <p className="agent-acts">{!id && <button type="button" className="spaces-button" onClick={() => setTries(n => n + 1)}>{t(lang, "again")}</button>}
            <a className="link" href={spacesHash({ view: "add", space: space.id })}>{t(lang, "catalog")}</a></p>
        </> : <p className="lead" aria-busy="true">{t(lang, "starting")}</p>}
      </Frame>
    );
  }
  return <SessionView key={d.session} lang={lang} source={sessionsSourceOf(session)} id={d.session}
    made={{ back, title: d.draft ? t(lang, "title.named", { name: d.draft.name }) : t(lang, "title"), aside: <DraftPanel lang={lang} d={d} onChange={setD} go={go} /> }} />;
}

function Row({ label, children }: { label: string; children?: ReactNode }) {
  return <div className="agent-row" data-empty={children ? undefined : true}><dt>{label}</dt><dd>{children ?? <i aria-hidden="true" />}</dd></div>;
}
const list = (words: string[], lang: Lang) => new Intl.ListFormat(lang, { type: "conjunction" }).format(words);
/** An hour as a clock of the language says it. */
const hour = (at: string, lang: Lang) => new Date(`2026-01-01T${at}:00`).toLocaleTimeString(lang, { hour: "numeric", minute: "2-digit" });

export function DraftPanel({ lang, d, onChange, go }: { lang: Lang; d: AgentDraftView; onChange(d: AgentDraftView): void; go(hash: string): void }) {
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<string>();
  const [open, setOpen] = useState<number>();
  const x = d.draft, done = d.state === "created", said = (v: unknown) => textOf(v as never, lang);
  const create = async () => {
    setBusy(true); setRefused(undefined);
    try { onChange(await drafts.create(d.id)); } catch (e) { setRefused((e as Error).message); }
    setBusy(false);
  };
  const alta = d.skills.filter(s => s.origin === "alta"), others = d.skills.filter(s => s.origin !== "alta");
  const channel = !!x?.tasks?.length && x.deliver !== "alta";
  return (
    <aside className="agent-panel" aria-label={t(lang, done ? "panel.done" : "panel")} data-state={d.state}>
      <div className="agent-panel-scroll">
        <p className="eyebrow">{t(lang, done ? "panel.done" : "panel")}</p>
        <header className="agent-id">
          <span className="agent-emoji" aria-hidden="true" data-empty={!x?.emoji || undefined}>{x?.emoji ?? "?"}</span>
          <div><b>{x?.name ?? t(lang, "panel.new")}</b><small>{!x ? t(lang, "panel.empty") : x.from ? t(lang, "panel.from", { agent: said(x.from.title), version: x.from.version }) : t(lang, "panel.fresh")}</small></div>
        </header>
        <dl className="agent-rows">
          <Row label={t(lang, "row.role")}>{x?.role}</Row>
          <Row label={t(lang, "row.tasks")}>{x && (x.tasks?.length ? <ul>{x.tasks.map((k, i) => <li key={i} title={k.do}>{k.days
            ? t(lang, "tasks.days", { title: k.title, days: list(k.days.map(y => t(lang, `day.${y}` as "day.monday")), lang), at: hour(k.at, lang) })
            : t(lang, "tasks.daily", { title: k.title, at: hour(k.at, lang) })}</li>)}</ul> : t(lang, "tasks.none"))}</Row>
          <Row label={t(lang, "row.skills")}>{x && (d.skills.length ? <ul>
            {alta.length > 0 && <li data-origin="alta">{alta.map(s => said(s.title)).join(", ")}<small>{t(lang, "skills.alta")}</small></li>}
            {others.map((s, i) => (
              <li key={i} data-origin={s.origin}>{s.person ? t(lang, "books.of", { subject: said(s.title), person: s.person }) : said(s.title)}
                <small>{s.origin === "public" ? t(lang, s.files?.length === 1 ? "skills.publicOne" : "skills.public", { by: s.by ?? "", version: s.version ?? "", n: s.files?.length ?? 0 }) : t(lang, `skills.${s.origin}` as "skills.written")}
                  {s.page && <> <a className="link" href={s.page} target="_blank" rel="noreferrer">{t(lang, "skills.read")}</a></>}
                  {s.text && <> <button type="button" className="session-head-act" aria-expanded={open === i} onClick={() => setOpen(open === i ? undefined : i)}>{t(lang, "skills.read")}</button></>}</small>
                {open === i && <pre>{s.text}</pre>}
              </li>
            ))}
          </ul> : t(lang, "skills.none"))}</Row>
          <Row label={t(lang, "row.memory")}>{x && t(lang, "memory")}</Row>
          <Row label={t(lang, "row.access")}>{x && <ul>
            <li>{t(lang, "can.answer")}</li>{channel && <li>{t(lang, "can.channel")}</li>}
            {x.can?.map(c => <li key={c}>{t(lang, `can.${c}` as const)}</li>)}<li>{t(lang, "can.not")}</li>
          </ul>}</Row>
        </dl>
        {d.skills.filter(s => s.origin === "sources").map(s => <Books key={String(s.title)} lang={lang} draft={d} skill={s} onChange={onChange} />)}
        {d.looked.length > 0 && !done && <ul className="agent-looked" data-part="looked">{d.looked.filter(l => l.what !== "skills").slice(-4).map(l => (
          <li key={l.at}>{l.what === "agents" ? t(lang, "looked.agents", { n: l.n }) : t(lang, "looked.public", { words: l.words ?? "", from: l.from ?? "", n: l.n })}</li>))}</ul>}
      </div>
      <footer className="agent-panel-foot">
        {done ? <>
          <p role="status">{t(lang, "created", { name: x!.name })}</p>
          <div className="agent-acts">
            <button type="button" className="spaces-button spaces-primary" onClick={() => go(sessionsHash({ view: "new", space: d.space, agent: d.chart }))}>{t(lang, "try")}</button>
            <a className="spaces-button" href={spacesHash({ view: "instance", space: d.space, chart: d.chart! })}>{t(lang, "page")}</a>
          </div>
        </> : d.state === "stopped" ? <>
          <p role="status">{t(lang, "stopped")}</p>
          <a className="spaces-button spaces-primary" href={spacesHash({ view: "instance", space: d.space, chart: d.chart! })}>{t(lang, "stopped.go")}</a>
        </> : d.state === "creating" ? <p role="status" aria-busy="true"><b>{t(lang, "creating")}</b> {t(lang, "creating.note")}</p>
          : <>
            {d.silent && <p role="status">{t(lang, "silent")}{d.why && <> {t(lang, "silent.why", { error: d.why })}</>}</p>}
            {(refused || d.error) && <p className="spaces-refused" role="alert">{t(lang, "error", { error: refused ?? d.error ?? "" })}</p>}
            {x && <button type="button" className="spaces-button spaces-primary" data-part="create" disabled={busy} onClick={() => void create()}>{t(lang, "create")}</button>}
            <p className="agent-panel-note">{t(lang, "note")}</p>
          </>}
      </footer>
    </aside>
  );
}

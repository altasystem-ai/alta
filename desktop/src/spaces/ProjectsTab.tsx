// The projects of a space (`#spaces/<space>/projects`, RFC 0029, RFC 0042), as cards: for each one what its sessions
// share (instructions, context files, its folder: GET /api/spaces/<space>/projects, the owner's page only), the
// agents that work on it, its sessions as the server marks them (GET /api/sessions), and the state of its project
// instances from the machine's document (`spaces[].projects`, `releases[].project`: never a path); and "New project" (POST /api/spaces/<space>/projects { id, title, path }: the id proposed from the title with
// the grammar of a space id, the server's refusals ProjectPathTaken and ProjectPathRefused said in words). The page of
// one project is ProjectPage.tsx. Words: strings-projects.ts.
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AltaError, PROJECT_REFUSALS, agentKey, projectIdFrom, spaceAgents, statusWord,
  type Project, type ProjectRefusal, type ProjectRow, type SessionAgent, type SessionRow, type SessionsSource, type SpacesSource,
} from "@altasystem/ui-core";
import { sessionsHash, spacesHash } from "../chrome/pages";
import { textIn, type Lang } from "../i18n/strings";
import type { Session } from "../journey/session";
import { StateMark } from "../sessions/parts";
import { SESSIONS_CHANGED, sessionsSourceOf } from "../sessions/source";
import { Frame } from "./frame";
import { filesWords } from "./ProjectOverview";
import "../sessions/sessions.css";
import { t } from "./strings-projects";
import { Panel, refusalOf, useSend } from "./SpacesPage";
import type { SpaceProps } from "./props";
import "./projects.css";

/** The server's refusal of a project: in words for ProjectPathTaken and ProjectPathRefused, as written otherwise. */
export function projectRefusal(e: unknown, lang: Lang): string {
  const err = e instanceof AltaError ? e : undefined;
  const word = [err?.reason, err?.code].find((w): w is ProjectRefusal => (PROJECT_REFUSALS as readonly unknown[]).includes(w));
  return word ? t(lang, `refused.${word}`) : refusalOf(e, lang);
}
export function ProjectRefused({ lang, e }: { lang: Lang; e: unknown }) {
  if (e === undefined) return null;
  const reason = e instanceof AltaError ? e.reason ?? e.code : undefined;
  return <p className="spaces-refused" role="alert" data-part="refused" data-reason={reason}>{projectRefusal(e, lang)}</p>;
}

/** The projects of a space with their folder (GET /api/spaces/<space>/projects): for the owner's page only. Undefined
 *  while reading; `null` when the server does not give them (a demo server, an older server). */
export function useProjectFolders(source: SpacesSource, space: string, again = 0): Project[] | null | undefined {
  const [list, setList] = useState<Project[] | null>();
  useEffect(() => {
    let gone = false;
    source.projects(space).then(l => { if (!gone) setList(l); }, () => { if (!gone) setList(null); });
    return () => { gone = true; };
  }, [source, space, again]);
  return list;
}

/** A folder as a card shows it: the owner's home as `~`. */
export const shortPath = (path: string): string => path.replace(/^\/(?:Users|home)\/[^/]+(?=\/|$)/, "~");

/** The sessions of the workspace, by project: read once for every card, again when one changed. */
function useSessionsByProject(source: SessionsSource, space: string): Map<string, SessionRow[]> | null | undefined {
  const [by, setBy] = useState<Map<string, SessionRow[]> | null>();
  useEffect(() => {
    let gone = false;
    const read = () => source.list(space, { n: 200 }).then(p => {
      if (gone) return;
      const m = new Map<string, SessionRow[]>();
      for (const r of p.sessions) if (r.project) m.set(r.project.id, [...(m.get(r.project.id) ?? []), r]);
      setBy(p.support === "none" ? null : m);
    }, () => { if (!gone) setBy(null); });
    read();
    addEventListener(SESSIONS_CHANGED, read);
    return () => { gone = true; removeEventListener(SESSIONS_CHANGED, read); };
  }, [source, space]);
  return by;
}

export function ProjectsTab({ lang, source, space, example, refresh, session }: SpaceProps & { session: Session }) {
  const [adding, setAdding] = useState(false);
  const [done, setDone] = useState<{ title: string; id: string }>();
  const folders = useProjectFolders(source, space.id, done ? 1 : 0);
  const sessions = useMemo(() => sessionsSourceOf(session), [session]);
  const bySession = useSessionsByProject(sessions, space.id);
  const agents = useMemo(() => spaceAgents(space), [space]);
  const add = () => { setDone(undefined); setAdding(true); };
  return (
    <Frame id="space">
      <section className="space-projects" aria-labelledby="projects-title">
        <p className="eyebrow">{space.title}</p>
        <div className="space-projects-head">
          <div>
            <h1 id="projects-title">{t(lang, "tab.title")}</h1>
            <p className="lead">{t(lang, "tab.lead")}</p>
          </div>
          <button type="button" className="spaces-button spaces-primary" data-part="add-project" onClick={add} disabled={example}>{t(lang, "tab.add")}</button>
        </div>
        {example && <p className="notice" role="note">{t(lang, "tab.example")}</p>}
        {done && (
          <p className="notice spaces-done" role="status">
            {t(lang, "add.done", { title: done.title })} <a className="link link-strong" href={spacesHash({ view: "project", space: space.id, project: done.id })}>{t(lang, "row.open")}</a>
          </p>
        )}
        {adding && (
          <AddProject lang={lang} source={source} space={space.id} taken={space.projects.map(p => p.id)} onCancel={() => setAdding(false)}
            onDone={p => { setAdding(false); setDone({ title: p.title, id: p.id }); refresh(); }} />
        )}
        {space.projects.length === 0 && !adding && <p className="space-projects-empty" data-part="empty">{t(lang, "tab.empty")}</p>}
        <ul className="space-projects-list">
          {space.projects.map(p => (
            <li key={p.id} data-project={p.id}>
              <ProjectCard lang={lang} space={space.id} project={p} folder={folders?.find(f => f.id === p.id)} sessions={bySession === null ? null : bySession?.get(p.id) ?? (bySession ? [] : undefined)} agents={agents} />
            </li>
          ))}
          {!adding && !example && (
            <li data-part="new-card">
              <button type="button" className="space-projects-new" onClick={add}>
                <span className="spaces-card-title">{t(lang, "tab.add")}</span>
                <span>{t(lang, "card.newHint")}</span>
              </button>
            </li>
          )}
        </ul>
      </section>
    </Frame>
  );
}

/** One project: what its sessions share, who works on it, its sessions as the server marks them, what is installed. */
function ProjectCard({ lang, space, project: p, folder, sessions, agents }: {
  lang: Lang; space: string; project: ProjectRow; folder?: Project; sessions: SessionRow[] | null | undefined; agents: readonly SessionAgent[];
}) {
  const href = spacesHash({ view: "project", space, project: p.id });
  const c = folder?.context;
  const names = (c?.agents ?? []).map(k => agents.find(a => agentKey(a) === k)).filter((a): a is SessionAgent => !!a).map(a => textIn(a.title, lang));
  const waiting = sessions?.filter(r => r.state === "waiting").length ?? 0;
  const running = sessions?.filter(r => r.state === "running").length ?? 0;
  return (
    <article className="spaces-card" aria-labelledby={`project-${p.id}`}>
      <header className="spaces-card-head">
        <h2 id={`project-${p.id}`} className="spaces-card-title"><a href={href}>{p.title}</a></h2>
        <span className="spaces-card-id">{t(lang, "row.id", { id: p.id })}</span>
      </header>
      <dl className="spaces-rows">
        <div><dt>{t(lang, "card.context")}</dt><dd data-part="context">
          {folder ? (
            <>
              {c?.instructions ? <span>{t(lang, "card.instructions")}</span> : null}
              {c?.files?.length ? <span>{filesWords(c.files.length, lang)}</span> : null}
              <code className="space-project-path" data-part="path">{shortPath(folder.path)}</code>
              {!c?.instructions && <span className="spaces-muted">{t(lang, "card.noInstructions")}</span>}
            </>
          ) : <span className="spaces-muted">{t(lang, "row.notRead")}</span>}
        </dd></div>
        <div><dt>{t(lang, "card.agents")}</dt><dd data-part="agents">{names.length ? names.join(", ") : <span className="spaces-muted">{t(lang, "card.noAgents")}</span>}</dd></div>
        <div><dt>{t(lang, "card.sessions")}</dt><dd data-part="sessions">
          {sessions === undefined ? "…" : sessions === null ? <span className="spaces-muted">{t(lang, "row.notRead")}</span>
            : sessions.length === 0 ? <span className="spaces-muted">{t(lang, "card.noSessions")}</span>
            : (
              <>
                {waiting > 0 && <span><StateMark state="waiting" /> {t(lang, "card.waiting", { n: waiting })}</span>}
                {running > 0 && <span><StateMark state="running" /> {t(lang, "card.running", { n: running })}</span>}
                <span className={waiting || running ? "spaces-muted" : undefined}>{sessions.length === 1 ? t(lang, "card.count.one") : t(lang, "card.count", { n: sessions.length })}</span>
              </>
            )}
        </dd></div>
        <div><dt>{t(lang, "row.installed")}</dt><dd data-part="instances">
          {p.instances.length ? p.instances.map(i => (
            <span key={i.chart} className="spaces-member" data-chart={i.chart}>
              <span className="spaces-dot" data-health={i.health} aria-hidden="true" />{i.chart} <span className="spaces-muted">· {statusWord("health", i.health, lang)}</span>
            </span>
          )) : <span className="spaces-muted">{t(lang, "row.nothing")}</span>}
        </dd></div>
      </dl>
      <footer className="spaces-card-acts">
        <a className="link link-strong" href={href}>{t(lang, "row.open")}</a>
        <a className="link" data-part="new-session" href={sessionsHash({ view: "new", space, project: p.id })}>{t(lang, "card.new")}</a>
      </footer>
    </article>
  );
}

function AddProject({ lang, source, space, taken, onCancel, onDone }: { lang: Lang; source: SpacesSource; space: string; taken: string[]; onCancel(): void; onDone(p: Project): void }) {
  const [title, setTitle] = useState("");
  const [id, setId] = useState("");
  const [idTouched, setIdTouched] = useState(false);
  const [path, setPath] = useState("");
  const shownId = idTouched ? id : projectIdFrom(title, taken);
  const { busy, refused, send } = useSend();
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const made = await send(() => source.addProject(space, { id: shownId, title: title.trim(), path: path.trim() }));
    if (made) onDone(made);
  };
  return (
    <Panel title={t(lang, "add.title")} label={t(lang, "add.title")} lead={<p className="spaces-panel-lead">{t(lang, "add.lead")}</p>}>
      <form className="spaces-form" onSubmit={submit} data-part="add-project-form">
        <label className="spaces-field">
          <span className="spaces-label">{t(lang, "add.name")}</span>
          <input name="title" type="text" value={title} maxLength={120} autoComplete="off" onChange={e => setTitle(e.target.value)} required />
          <span className="spaces-hint">{t(lang, "add.nameHint")}</span>
        </label>
        <label className="spaces-field">
          <span className="spaces-label">{t(lang, "add.id")}</span>
          <input name="id" type="text" value={shownId} maxLength={64} autoComplete="off" spellCheck={false} onChange={e => { setIdTouched(true); setId(e.target.value); }} required />
          <span className="spaces-hint">{t(lang, "add.idHint")}</span>
        </label>
        <label className="spaces-field">
          <span className="spaces-label">{t(lang, "add.path")}</span>
          <input name="path" type="text" className="space-projects-path" value={path} maxLength={1024} autoComplete="off" spellCheck={false} onChange={e => setPath(e.target.value)} required />
          <span className="spaces-hint">{t(lang, "add.pathHint")}</span>
        </label>
        <ProjectRefused lang={lang} e={refused} />
        <div className="spaces-form-acts">
          <button type="submit" className="spaces-button spaces-primary" disabled={busy}>{busy ? t(lang, "act.sending") : t(lang, "add.submit")}</button>
          <button type="button" className="spaces-button" onClick={onCancel}>{t(lang, "act.cancel")}</button>
        </div>
      </form>
    </Panel>
  );
}

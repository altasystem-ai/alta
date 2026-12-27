// The sessions of the workspace shown (`#sessions`): a filter by agent and by project, then the sessions the server
// holds open (each with the mark of its state), today's, yesterday's and the earlier ones. A row whose folder is a git
// repository shows its branch and its counts. The rows, their states and their order are the server's
// (GET /api/sessions); `next` reads the page after. A runtime without session verbs: one plain line.
import { useEffect, useRef, useState } from "react";
import { agentKey, agentsOf, fullDate, sessionGroups, type SessionAgent, type SessionRow, type SessionsPage, type SessionsSource } from "@altasystem/ui-core";
import { sessionsHash } from "../chrome/pages";
import { textIn, type Lang } from "../i18n/strings";
import { refusedWords } from "./NewSession";
import { Avatar, Icon, Pick, StateMark } from "./parts";
import { SESSIONS_CHANGED, SESSIONS_POLL_MS } from "./source";
import { activityWords, t } from "./strings";

/** The rows of one page of the list. */
export const LIST_N = 50;

/** `fix/cart-vat · +42 −7`. */
export const gitWords = (g: NonNullable<SessionRow["git"]>): string => `${g.branch} · +${g.added} −${g.removed}`;

export function SessionsList({ lang, source, space, agents, projects, inProject }: {
  lang: Lang; source: SessionsSource; space: { id: string; title: string }; agents: readonly SessionAgent[]; projects: readonly { id: string; title: string }[];
  /** The list of one project, inside that project's page: its sessions only, no page of its own, no project to pick. */
  inProject?: string;
}) {
  const [agent, setAgent] = useState<string>();
  const [project, setProject] = useState<string | undefined>(inProject);
  const [page, setPage] = useState<SessionsPage>();
  /** Every agent a row named, so that a filter stays offered once it is on. */
  const [seen, setSeen] = useState<SessionAgent[]>([]);
  const [error, setError] = useState<unknown>();
  const [more, setMore] = useState(false);
  /** Later pages are shown: the list stays as read (reading its head again would drop them). */
  const extended = useRef(false);
  /** The list shown now (its space and its filters): a page asked for another one is dropped when it comes. */
  const asked = useRef(0);
  const shown = agentsOf([...agents, ...seen]);
  const filter = shown.find(a => agentKey(a) === agent);
  useEffect(() => {
    let gone = false;
    extended.current = false;
    asked.current++;
    setMore(false);
    const q = { ...(filter ? { agent: { chart: filter.chart, agent: filter.agent } } : {}), ...(project ? { project } : {}), n: LIST_N };
    const read = () => {
      if (extended.current) return;
      source.list(space.id, q).then(p => { if (!gone && !extended.current) { setPage(p); setSeen(s => agentsOf(s, p.sessions)); setError(undefined); } }, e => { if (!gone) setError(e); });
    };
    setPage(undefined);
    read();
    const tm = setInterval(read, SESSIONS_POLL_MS);
    addEventListener(SESSIONS_CHANGED, read);
    return () => { gone = true; clearInterval(tm); removeEventListener(SESSIONS_CHANGED, read); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, space.id, agent, project]);
  const readMore = async () => {
    if (!page?.next || more) return;
    setMore(true); extended.current = true;
    const mine = asked.current;
    try {
      const p = await source.list(space.id, { ...(filter ? { agent: { chart: filter.chart, agent: filter.agent } } : {}), ...(project ? { project } : {}), n: LIST_N, cursor: page.next });
      if (mine !== asked.current) return;
      setPage({ sessions: [...page.sessions, ...p.sessions], support: p.support, ...(p.next ? { next: p.next } : {}) });
      setSeen(s => agentsOf(s, p.sessions));
    } catch (e) { if (mine === asked.current) setError(e); } finally { if (mine === asked.current) setMore(false); }
  };
  const now = Date.now();
  const groups = page ? sessionGroups(page.sessions, now) : undefined;
  const picked = projects.find(p => p.id === project);
  const row = (r: SessionRow) => {
    const name = textIn(r.agent.title, lang);
    return (
      <li key={r.id}>
        <a className="sessions-row" href={sessionsHash({ view: "session", id: r.id, space: r.space })} data-session={r.id} data-state={r.state}>
          <span className="sessions-subject">
            <span className="sessions-mark">{r.state && <StateMark state={r.state} label={t(lang, `state.${r.state}` as const)} />}</span>
            <span className="sessions-words">
              <span className="sessions-title">{r.title || t(lang, "untitled")}</span>
              {r.git && <span className="sessions-git" data-part="git">{gitWords(r.git)}</span>}
            </span>
          </span>
          <span className="sessions-agent"><Avatar name={name} /><span>{name}</span></span>
          <span className="sessions-project">{r.project?.title ?? "—"}</span>
          <span className="sessions-when" title={fullDate(r.at, lang)}>{r.state === "running" ? t(lang, "when.now") : activityWords(r.at, now, lang)}</span>
        </a>
      </li>
    );
  };
  const head = (
    <div className="sessions-cols" aria-hidden="true">
      <span>{t(lang, "col.subject")}</span><span>{t(lang, "col.agent")}</span><span>{t(lang, "col.project")}</span><span>{t(lang, "col.activity")}</span>
    </div>
  );
  const GROUPS = ["open", "today", "yesterday", "earlier"] as const;
  /** The columns are named once, over the first group. */
  const first = groups && GROUPS.find(g => groups[g].length > 0);
  const Box = inProject ? "section" : "main";
  return (
    <Box className={inProject ? "project-sessions" : "main"} id={inProject ? undefined : "sessions"} data-view="list" aria-label={inProject ? t(lang, "title") : undefined}>
      <div className={inProject ? undefined : "sessions-page"}>
        {!inProject && <header className="sessions-head">
          <div>
            <p className="eyebrow">{space.title}</p>
            <h1>{t(lang, "title")}</h1>
          </div>
          {page?.support !== "none" && <a className="session-pick" data-part="side" href={sessionsHash({ view: "side", space: space.id, ids: [] })}><Icon name="tiles" /><span>{t(lang, "side")}</span></a>}
        </header>}
        {page?.support === "none" ? <p className="lead" data-part="none">{t(lang, "list.none")}</p> : (
          <>
            <div className="sessions-filters">
              <div className="sessions-agents" role="group" aria-label={t(lang, "list.agents")}>
                <button type="button" aria-pressed={!filter} onClick={() => setAgent(undefined)}>{t(lang, "list.allAgents")}</button>
                {shown.map(a => <button key={agentKey(a)} type="button" data-agent={agentKey(a)} aria-pressed={filter === a} onClick={() => setAgent(agentKey(a))}>{textIn(a.title, lang)}</button>)}
              </div>
              <span className="session-grow" />
              {projects.length > 0 && (
                <>
                  <span className="sessions-filter-label" aria-hidden="true">{t(lang, "project.label")}</span>
                  <Pick part="project" label={t(lang, "project.pick", { name: picked?.title ?? t(lang, "list.allProjects") })} value={project ?? ""} onPick={id => setProject(id || undefined)}
                    options={[{ id: "", label: t(lang, "list.allProjects") }, ...projects.map(p => ({ id: p.id, label: p.title }))]}>
                    <span>{picked?.title ?? t(lang, "list.allProjects")}</span><Icon name="down" size={12} />
                  </Pick>
                </>
              )}
            </div>
            {error !== undefined && <p className="notice" role="alert">{t(lang, "list.failed", { error: refusedWords(error, lang) })}</p>}
            {!page && error === undefined && <p className="lead" aria-busy="true">{t(lang, "list.loading")}</p>}
            {groups && !first && <p className="lead" data-part="empty">{t(lang, filter || (project && !inProject) ? "list.emptyFiltered" : "list.empty")}</p>}
            {groups && GROUPS.map(g => groups[g].length > 0 && (
              <section key={g} className="sessions-group" data-group={g} aria-labelledby={`sessions-${g}`}>
                <h2 className="sessions-group-title" id={`sessions-${g}`}>{t(lang, `group.${g}` as const)} <span>{groups[g].length}</span></h2>
                {g === first && head}
                <ul className="sessions-rows" data-head={g === first ? "" : undefined}>{groups[g].map(row)}</ul>
              </section>
            ))}
            {page?.next && <p className="sessions-more"><button type="button" className="session-button" data-part="more" disabled={more} onClick={() => void readMore()}>{t(lang, "list.more")}</button></p>}
          </>
        )}
      </div>
    </Box>
  );
}

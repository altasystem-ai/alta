// The overview of one project (`#spaces/<space>/projects/<project>`, RFC 0042): a summary of what its sessions share,
// one field that starts a session in the project (POST /api/sessions with `project`: the server gives the agent the
// project's context with that first turn), and the project's sessions as the server lists them: those that wait for
// an answer, those that run, the last ones. Nothing is computed here: the rows and their states are the server's.
import { useEffect, useMemo, useRef, useState } from "react";
import {
  SESSION_TEXT_MAX, agentKey, fullDate, sessionGroups,
  type ProjectContext, type ProjectRow, type SessionAgent, type SessionRow, type SessionsPage, type SessionsSource, type SpaceRow, type SpacesSource,
} from "@altasystem/ui-core";
import { sessionsHash, spacesHash } from "../chrome/pages";
import { textIn, type Lang } from "../i18n/strings";
import { refusedWords } from "../sessions/NewSession";
import { Avatar, Icon, Pick, StateMark } from "../sessions/parts";
import { SESSIONS_CHANGED, SESSIONS_POLL_MS, sessionsChanged } from "../sessions/source";
import { activityWords, t as sessionWords } from "../sessions/strings";
import { Starting } from "../sessions/Working";
import { t } from "./strings-projects";

/** How many of the last sessions the overview shows. */
export const RECENT_N = 5;

/** The sessions of one project, newest first, read again as the lists of sessions are; undefined while reading, null when they cannot be read. */
export function useProjectSessions(source: SessionsSource, space: string, project: string): SessionsPage | null | undefined {
  const [page, setPage] = useState<SessionsPage | null>();
  useEffect(() => {
    let gone = false;
    const read = () => source.list(space, { project, n: 50 }).then(p => { if (!gone) setPage(p); }, () => { if (!gone) setPage(null); });
    read();
    const tm = setInterval(read, SESSIONS_POLL_MS);
    addEventListener(SESSIONS_CHANGED, read);
    return () => { gone = true; clearInterval(tm); removeEventListener(SESSIONS_CHANGED, read); };
  }, [source, space, project]);
  return page;
}

/** A project's context, read once and again after `again` changes; null when the server does not give it. */
export function useProjectContext(source: SpacesSource, space: string, project: string, again = 0): { context: ProjectContext | null | undefined; error?: unknown } {
  const [state, setState] = useState<{ context: ProjectContext | null | undefined; error?: unknown }>({ context: undefined });
  useEffect(() => {
    let gone = false;
    source.projectContext(space, project).then(c => { if (!gone) setState({ context: c }); }, e => { if (!gone) setState({ context: null, error: e }); });
    return () => { gone = true; };
  }, [source, space, project, again]);
  return state;
}

/** The agents a session of the project is offered: those the context names first, in its order, then the others. */
export function projectAgents(agents: readonly SessionAgent[], named: readonly string[] = []): SessionAgent[] {
  const first = named.map(k => agents.find(a => agentKey(a) === k)).filter((a): a is SessionAgent => !!a);
  return [...first, ...agents.filter(a => !first.includes(a))];
}

/** `3 files`, `1 file`. */
export const filesWords = (n: number, lang: Lang) => (n === 1 ? t(lang, "card.files.one") : t(lang, "card.files", { n }));

export function ProjectOverview({ lang, source, sessions, space, project, agents, rows }: {
  lang: Lang; source: SpacesSource; sessions: SessionsSource; space: SpaceRow; project: ProjectRow; agents: readonly SessionAgent[]; rows: SessionsPage | null | undefined;
}) {
  const { context } = useProjectContext(source, space.id, project.id);
  const offered = useMemo(() => projectAgents(agents, context?.agents), [agents, context]);
  const [agentAt, setAgentAt] = useState<string>();
  const [text, setText] = useState("");
  /** When the words went; undefined while nothing is being sent. */
  const [asked, setAsked] = useState<string>();
  const busy = asked !== undefined;
  const [refused, setRefused] = useState<string>();
  const field = useRef<HTMLTextAreaElement>(null);
  /** The person who went elsewhere meanwhile is not pulled back to the session that starts. */
  const here = useRef(true);
  useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);
  const agent = offered.find(a => agentKey(a) === agentAt) ?? offered[0];
  const name = agent ? textIn(agent.title, lang) : "";
  const has = !!context && (!!context.instructions || context.files.length > 0);
  const send = async () => {
    const words = text.trim();
    if (!agent || !words || busy) return;
    if (words.length > SESSION_TEXT_MAX) { setRefused(sessionWords(lang, "tooLong", { max: SESSION_TEXT_MAX })); return; }
    setAsked(new Date().toISOString()); setRefused(undefined);
    try {
      const row = await sessions.start({ space: space.id, agent: { chart: agent.chart, agent: agent.agent }, project: project.id, text: words });
      sessionsChanged();
      if (here.current) location.hash = sessionsHash({ view: "session", id: row.id, space: row.space });
    } catch (e) { setRefused(refusedWords(e, lang)); setAsked(undefined); }
  };
  const now = Date.now();
  const groups = rows ? sessionGroups(rows.sessions, now) : undefined;
  const waiting = groups?.open.filter(r => r.state === "waiting") ?? [];
  const running = groups?.open.filter(r => r.state === "running") ?? [];
  const recent = groups ? [...groups.today, ...groups.yesterday, ...groups.earlier].slice(0, RECENT_N) : [];
  const contextHref = spacesHash({ view: "project", space: space.id, project: project.id, tab: "context" });
  const row = (r: SessionRow) => (
    <li key={r.id}>
      <a className="project-session" href={sessionsHash({ view: "session", id: r.id, space: r.space })} data-session={r.id} data-state={r.state}>
        <StateMark state={r.state} label={r.state ? sessionWords(lang, `state.${r.state}` as const) : undefined} />
        <span className="project-session-words">
          <span className="project-session-title">{r.title || sessionWords(lang, "untitled")}</span>
          <span className="project-session-by">{textIn(r.agent.title, lang)}{r.git ? ` · ${r.git.branch}` : ""}</span>
        </span>
        <span className="project-session-when" title={fullDate(r.at, lang)}>{r.state === "running" ? sessionWords(lang, "when.now") : activityWords(r.at, now, lang)}</span>
      </a>
    </li>
  );
  const group = (id: "waiting" | "running" | "recent", list: SessionRow[]) => list.length > 0 && (
    <section className="project-group" data-group={id} aria-labelledby={`project-${id}`}>
      <h2 className="sessions-group-title" id={`project-${id}`}>{t(lang, `over.${id}` as const)} <span>{list.length}</span></h2>
      <ul className="project-sessions-rows">{list.map(row)}</ul>
    </section>
  );
  return (
    <div className="project-overview" data-part="overview">
      <div className="project-overview-main">
        <section className="project-summary" data-part="context-summary" aria-label={t(lang, "over.context")}>
          <h2 className="threads-section">{t(lang, "over.context")}</h2>
          {context === undefined ? <p aria-busy="true">{t(lang, "ctx.reading")}</p>
            : !has ? <p className="spaces-muted">{t(lang, "over.contextNone")}</p>
            : (
              <>
                {context!.instructions && <p className="project-summary-text">{context!.instructions}</p>}
                {context!.files.length > 0 && <p className="project-summary-files">{filesWords(context!.files.length, lang)} <span className="spaces-muted">· {context!.files.map(f => f.path.split("/").pop()).join(", ")}</span></p>}
              </>
            )}
          <p><a className="link link-strong" href={contextHref}>{t(lang, "over.contextOpen")} →</a></p>
        </section>
        <form className="session-new-box project-composer" data-part="composer" onSubmit={e => { e.preventDefault(); void send(); }}>
          <textarea ref={field} className="session-field session-new-field" rows={2} placeholder={agent ? t(lang, "over.field", { name }) : t(lang, "over.noAgent")} aria-label={agent ? t(lang, "over.field", { name }) : t(lang, "over.noAgent")}
            value={text} disabled={!agent} readOnly={busy} onChange={e => setText(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); } }} />
          <div className="session-composer-row">
            {agent && (
              <Pick part="agent" up label={t(lang, "over.agent", { name })} value={agentKey(agent)} onPick={setAgentAt}
                options={offered.map(a => ({ id: agentKey(a), label: <><Avatar name={textIn(a.title, lang)} size={20} /><span>{textIn(a.title, lang)}</span></> }))}>
                <Avatar name={name} size={18} /><span>{name}</span>{offered.length > 1 && <Icon name="down" size={12} />}
              </Pick>
            )}
            <span className="session-grow" />
            {agent && has && <span className="project-composer-note" data-part="given">{t(lang, "over.given", { name })}</span>}
            <button type="submit" className="session-send" aria-label={busy ? sessionWords(lang, "sending") : sessionWords(lang, "send")} title={sessionWords(lang, "send")} disabled={!agent || !text.trim() || busy}><Icon name="send" size={16} /></button>
          </div>
        </form>
        {asked !== undefined && <Starting lang={lang} name={name} at={asked} />}
        {refused && <p className="session-refused" role="alert" data-part="refused">{refused}</p>}
      </div>
      <aside className="project-overview-side" data-part="project-sessions" aria-label={t(lang, "tabs.sessions")}>
        {rows === undefined ? <p className="spaces-muted" aria-busy="true">{t(lang, "over.reading")}</p>
          : rows === null ? <p className="spaces-muted" role="alert">{t(lang, "over.unread")}</p>
          : rows.support === "none" ? <p className="spaces-muted" data-part="none">{sessionWords(lang, "list.none")}</p>
          : rows.sessions.length === 0 ? <p className="spaces-muted" data-part="empty">{t(lang, "over.none")}</p>
          : (
            <>
              {group("waiting", waiting)}
              {group("running", running)}
              {group("recent", recent)}
              <p className="project-all"><a className="link" data-part="all" href={spacesHash({ view: "project", space: space.id, project: project.id, tab: "sessions" })}>{t(lang, "over.all")} · {rows.sessions.length}{rows.next ? "+" : ""} →</a></p>
            </>
          )}
      </aside>
    </div>
  );
}

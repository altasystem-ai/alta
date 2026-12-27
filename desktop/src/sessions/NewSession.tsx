// A new session (`#sessions/new`): the agent it starts with (the agents of the workspace shown, as the machine's
// document names them), one field, the project it starts in, four suggestions. Sending calls POST /api/sessions and
// opens the session it made. The same field, compact, is at the top of Home (SessionStart with `compact`: the agent is
// picked in the field's own row).
import { useEffect, useRef, useState } from "react";
import { AltaError, SESSION_TEXT_MAX, agentKey, type SessionAgent, type SessionsSource } from "@altasystem/ui-core";
import { sessionsHash, spacesHash } from "../chrome/pages";
import { textIn, type Lang } from "../i18n/strings";
import { Avatar, Icon, Pick } from "./parts";
import { sessionsChanged } from "./source";
import { t, type SessionsKey } from "./strings";
import { Starting } from "./Working";

/** What the server said when it refused or failed, as written. */
export function refusedWords(e: unknown, lang: Lang): string {
  const err = e instanceof AltaError ? e : undefined;
  return t(lang, "refused", { error: err ? [err.code, ...(err.problems ?? [])].join(" · ") : String(e) });
}

const SUGGESTIONS: SessionsKey[] = ["suggest.morning", "suggest.article", "suggest.orders", "suggest.site"];

export interface SessionStartProps {
  lang: Lang; source: SessionsSource; space: { id: string; title: string }; agents: readonly SessionAgent[];
  projects: readonly { id: string; title: string }[];
  /** The project the address names. */
  project?: string;
  /** The chart whose agent the address names. */
  agent?: string;
}

export function NewSession(p: SessionStartProps) {
  return (
    <main className="main session-new" id="sessions" data-view="new" aria-label={t(p.lang, "new.title")}>
      <h1 className="session-sr">{t(p.lang, "new.title")}</h1>
      <SessionStart {...p} />
    </main>
  );
}

/** The agent, the field, the project and the suggestions of a new session. */
export function SessionStart({ lang, source, space, agents, projects, project, agent: named, compact }: SessionStartProps & { compact?: boolean }) {
  const [agentAt, setAgentAt] = useState<string>();
  const [projectAt, setProjectAt] = useState<string | undefined>(() => (projects.some(p => p.id === project) ? project : undefined));
  const [text, setText] = useState("");
  /** When the words went; undefined while nothing is being sent. */
  const [asked, setAsked] = useState<string>();
  const busy = asked !== undefined;
  const [refused, setRefused] = useState<string>();
  const field = useRef<HTMLTextAreaElement>(null);
  /** The person who went elsewhere meanwhile is not pulled back to the session that starts. */
  const here = useRef(true);
  useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);
  const agent = agents.find(a => (agentAt ? agentKey(a) === agentAt : a.chart === named)) ?? agents[0];
  const picked = projects.find(p => p.id === projectAt);
  const name = agent ? textIn(agent.title, lang) : "";
  const send = async () => {
    const words = text.trim();
    if (!agent || !words || busy) return;
    if (words.length > SESSION_TEXT_MAX) { setRefused(t(lang, "tooLong", { max: SESSION_TEXT_MAX })); return; }
    setAsked(new Date().toISOString()); setRefused(undefined);
    try {
      const row = await source.start({ space: space.id, agent: { chart: agent.chart, agent: agent.agent }, ...(picked ? { project: picked.id } : {}), text: words });
      sessionsChanged();
      if (here.current) location.hash = sessionsHash({ view: "session", id: row.id, space: row.space });
    } catch (e) { setRefused(refusedWords(e, lang)); setAsked(undefined); }
  };
  const agentOptions = agents.map(a => ({ id: agentKey(a), label: <><Avatar name={textIn(a.title, lang)} size={20} /><span>{textIn(a.title, lang)}</span></> }));
  const placeholder = compact && agent ? t(lang, "home.placeholder", { name }) : t(lang, "new.placeholder");
  return (
    <>
      {!agent ? (
        <p className="session-new-none" data-part="no-agent">{t(lang, "new.noAgent")} <a className="link" href={spacesHash({ view: "add", space: space.id })}>{t(lang, "new.addAgent")}</a></p>
      ) : !compact && (
        <Pick className="session-new-agent" part="agent" label={t(lang, "new.agent", { name })} value={agentKey(agent)} onPick={setAgentAt} options={agentOptions}>
          <Avatar name={name} size={64} />
          <span className="session-new-name">{name}{agents.length > 1 && <Icon name="down" size={16} />}</span>
        </Pick>
      )}
      <form className="session-new-box" data-compact={compact ? "" : undefined} onSubmit={e => { e.preventDefault(); void send(); }}>
        <textarea ref={field} className="session-field session-new-field" rows={2} autoFocus placeholder={placeholder} aria-label={placeholder}
          value={text} disabled={!agent} readOnly={busy} onChange={e => setText(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); } }} />
        <div className="session-composer-row">
          {compact && agent && (
            <Pick part="agent" label={t(lang, "new.agent", { name })} value={agentKey(agent)} onPick={setAgentAt} options={agentOptions}>
              <Avatar name={name} size={18} /><span>{name}</span><Icon name="down" size={12} />
            </Pick>
          )}
          <Pick part="project" label={t(lang, "project.pick", { name: picked?.title ?? t(lang, "project.none") })} value={picked?.id ?? ""} onPick={id => setProjectAt(id || undefined)}
            options={[{ id: "", label: t(lang, "project.none") }, ...projects.map(p => ({ id: p.id, label: p.title }))]}>
            <Icon name="folder" /><span>{picked?.title ?? t(lang, "project.none")}</span><Icon name="down" size={12} />
          </Pick>
          <span className="session-grow" />
          <button type="submit" className="session-send" aria-label={busy ? t(lang, "sending") : t(lang, "send")} title={t(lang, "send")} disabled={!agent || !text.trim() || busy}><Icon name="send" size={16} /></button>
        </div>
      </form>
      {asked !== undefined && <Starting lang={lang} name={name} at={asked} />}
      {refused && <p className="session-refused" role="alert" data-part="refused">{refused}</p>}
      <div className="session-new-suggest" data-compact={compact ? "" : undefined} role="group" aria-label={t(lang, "new.suggestions")}>
        {SUGGESTIONS.map(k => (
          <button key={k} type="button" disabled={!agent || busy} onClick={() => { setText(t(lang, k)); field.current?.focus(); }}>{t(lang, k)}</button>
        ))}
      </div>
    </>
  );
}

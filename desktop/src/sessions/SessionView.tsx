// One session (`#sessions/id/<id>`): its conversation (the owner's words, the agent's as markdown drawn safely, the
// steps it took folded with their status), followed live through the stream of GET …/events (a piece of text is
// appended as it comes; a lost stream opens again by itself, and the session is then read again), the card of what
// the agent asks with the answers it takes, and the field to write to it: sent at once, or queued by the server
// while a turn runs. A turn that runs can be stopped. On its right, the panel of what the session makes (SessionPanel.tsx),
// which can be folded. Nothing here computes a state: the session's state, its items
// and what it asks are the server's.
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { fullDate, sessionParts, stepsStatus, writtenPaths, type SessionItem, type SessionPart, type SessionsSource } from "@altasystem/ui-core";
import { sessionsHash } from "../chrome/pages";
import { textIn, type Lang } from "../i18n/strings";
import { AskCard } from "./AskCard";
import { Markdown } from "./Markdown";
import { refusedWords } from "./NewSession";
import { sessionsChanged } from "./source";
import { SessionPanel, panelFolded, foldPanel } from "./SessionPanel";
import { useSession } from "./live";
import { Avatar, Icon, Pick } from "./parts";
import { failedWords, t, timeWords } from "./strings";
import { Working } from "./Working";

type Step = Extract<SessionItem, { kind: "step" }>;

/** The parts of a session by who speaks: the owner's words alone, what the agent said and did until the next ones. */
type Turn = { by: "owner"; part: Extract<SessionPart, { kind: "owner" }> } | { by: "agent"; id: string; parts: Exclude<SessionPart, { kind: "owner" }>[] };
function turnsOf(parts: readonly SessionPart[]): Turn[] {
  const out: Turn[] = [];
  for (const p of parts) {
    const last = out.at(-1);
    if (p.kind === "owner") out.push({ by: "owner", part: p });
    else if (last?.by === "agent") last.parts.push(p);
    else out.push({ by: "agent", id: p.kind === "steps" ? p.id : p.item.id, parts: [p] });
  }
  return out;
}

export function Steps({ lang, steps }: { lang: Lang; steps: Step[] }) {
  const [open, setOpen] = useState(false);
  const status = stepsStatus(steps);
  const last = [...steps].reverse().find(x => x.status === "running") ?? steps.at(-1)!;
  return (
    <div className="session-steps" data-status={status} data-part="steps">
      <button type="button" className="session-steps-fold" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <Icon name={open ? "down" : "right"} size={12} />
        <span>{steps.length === 1 ? t(lang, "steps.one") : t(lang, "steps.many", { n: steps.length })} · {last.title}</span>
        {status !== "done" && <span className="session-step-status" data-status={status}>{t(lang, `step.${status}` as const)}</span>}
      </button>
      {open && (
        <ol className="session-steps-list">
          {steps.map(s => (
            <li key={s.id} data-status={s.status} data-tool={s.tool}>
              <span className="session-step-mark" data-status={s.status} role="img" aria-label={t(lang, `step.${s.status}` as const)} />
              <span className="session-step-words">
                <span>{s.title}</span>
                {s.paths?.length ? <span className="session-step-paths">{s.paths.join(" · ")}</span> : null}
              </span>
              {s.status !== "done" && <span className="session-step-status" data-status={s.status}>{t(lang, `step.${s.status}` as const)}</span>}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** A long text of the asking side (an automation's instruction with its frame) shows its first lines; the rest on request. */
const LONG_WORDS = 600;
export function OwnerWords({ lang, text }: { lang: Lang; text: string }) {
  const [all, setAll] = useState(false);
  if (text.length <= LONG_WORDS) return <p className="session-bubble">{text}</p>;
  return (
    <p className="session-bubble" data-long={all ? "open" : "folded"}>
      {all ? text : `${text.slice(0, LONG_WORDS).trimEnd()}…`}{" "}
      <button type="button" className="session-head-act" data-part="words-more" aria-expanded={all} onClick={() => setAll(!all)}>{t(lang, all ? "words.less" : "words.more")}</button>
    </p>
  );
}

/** `made`: a page that opens the conversation for a purpose gives its way back, and what stands beside it (`aside`); the steps of the agent are left out: what they make is beside. */
export function SessionView({ lang, source, id, made: within }: { lang: Lang; source: SessionsSource; id: string; made?: { back: ReactNode; title: string; aside: ReactNode } }) {
  const { live, missing, error, lost, sent, turns, busy, refused, send: sendText, answer, stop, setMode } = useSession(source, id, lang);
  const [text, setText] = useState("");
  const [folded, setFolded] = useState(panelFolded);
  const fold = (f: boolean) => { foldPanel(f); setFolded(f); };
  // The owner's own title, and closing: both are the server's to do; the page only asks.
  const [naming, setNaming] = useState<string>();
  const [headError, setHeadError] = useState<unknown>();
  const rename = async () => {
    if (naming === undefined || !naming.trim()) return;
    try { await source.rename(id, naming); setNaming(undefined); setHeadError(undefined); sessionsChanged(); } catch (e) { setHeadError(e); }
  };
  const closeIt = async (space: string) => {
    try { await source.close(id); sessionsChanged(); location.hash = sessionsHash({ view: "list", space }); } catch (e) { setHeadError(e); }
  };

  // The conversation stays at its end while it grows, unless the reader went up.
  const talk = useRef<HTMLDivElement>(null);
  const atEnd = useRef(true);
  useLayoutEffect(() => { const el = talk.current; if (el && atEnd.current) el.scrollTop = el.scrollHeight; });

  const back = within?.back ?? <a className="session-back" href={sessionsHash({ view: "list", ...(live ? { space: live.session.space } : {}) })}><Icon name="back" size={12} /> {t(lang, "back")}</a>;
  if (!live) {
    return (
      <main className="main session" id="sessions" data-view="session">
        <section className="session-main">
          <header className="session-head">{back}</header>
          <div className="session-talk">
            {missing ? <p className="notice" role="alert" data-part="missing">{t(lang, "one.missing")}</p>
              : error !== undefined ? <p className="notice" role="alert">{t(lang, "one.failed", { error: refusedWords(error, lang) })}</p>
              : <p className="lead" aria-busy="true">{t(lang, "one.loading")}</p>}
          </div>
        </section>
      </main>
    );
  }
  const s = live.session;
  const name = textIn(s.agent.title, lang);
  const running = s.state === "running";
  const send = async () => {
    const words = text;
    if (!words.trim() || busy === "send") return;
    setText(""); atEnd.current = true;
    // Refused: the words come back, before what was typed meanwhile.
    if (!(await sendText(words))) setText(t => (t.trim() ? `${words}\n\n${t}` : words));
  };
  // The panel of what the session makes: there when it has a plan, a folder under git, or files it wrote.
  const made = !within && (!!live.plan?.length || !!s.git || writtenPaths(live.items).length > 0);
  const mode = live.modes?.available.find(m => m.id === live.modes!.current);
  return (
    <main className="main session" id="sessions" data-view="session" data-session={s.id} data-state={s.state}>
      <section className="session-main">
        <header className="session-head">
          {back}
          {made && folded && <button type="button" className="session-fold" data-part="panel-show" aria-expanded="false" onClick={() => fold(false)}><Icon name="panel" /> {t(lang, "panel.show")}</button>}
          {naming === undefined ? <h1 className="session-title">{within?.title ?? (s.title || t(lang, "untitled"))}</h1> : (
            <form className="session-rename" data-part="rename" onSubmit={e => { e.preventDefault(); void rename(); }}>
              <input className="session-rename-field" autoFocus maxLength={200} aria-label={t(lang, "rename.field")} value={naming} onChange={e => setNaming(e.target.value)}
                onKeyDown={e => { if (e.key === "Escape") setNaming(undefined); }} />
              <button type="submit" className="session-head-act" disabled={!naming.trim()}>{t(lang, "rename.save")}</button>
              <button type="button" className="session-head-act" onClick={() => setNaming(undefined)}>{t(lang, "rename.cancel")}</button>
            </form>
          )}
          {headError !== undefined && <p className="session-refused" role="alert" data-part="head-error">{refusedWords(headError, lang)}</p>}
          <p className="session-meta">
            {s.state && <span className="session-chip" data-state={s.state} data-part="state">{t(lang, `state.${s.state}` as const)}</span>}
            <span className="session-agent"><Avatar name={name} size={20} /><span>{name}</span></span>
            {s.project && <span className="session-fact"><Icon name="folder" />{s.project.title}</span>}
            {s.git && <span className="session-fact session-mono" title={t(lang, "one.branch", { branch: s.git.branch })}><Icon name="branch" />{s.git.branch}</span>}
            {!within && naming === undefined && <button type="button" className="session-head-act" data-part="rename-open" onClick={() => setNaming(s.title)}>{t(lang, "rename")}</button>}
            {!within && <button type="button" className="session-head-act" data-part="close" title={t(lang, "close.title")} onClick={() => void closeIt(s.space)}>{t(lang, "close")}</button>}
          </p>
        </header>
        <div className="session-talk" ref={talk} role="log" aria-label={t(lang, "one.talk")} aria-live="polite"
          onScroll={e => { const el = e.currentTarget; atEnd.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48; }}>
          <div className="session-column">
            {turnsOf(sessionParts(within ? live.items.filter(i => i.kind !== "step") : live.items)).map(turn => turn.by === "owner" ? (
              <div key={turn.part.item.id} className="session-owner" data-item={turn.part.item.id}>
                <OwnerWords lang={lang} text={turn.part.item.text} />
                <time dateTime={turn.part.item.at} title={fullDate(turn.part.item.at, lang)}>{timeWords(new Date(turn.part.item.at), lang)}</time>
              </div>
            ) : (
              <div key={turn.id} className="session-agent-turn">
                <Avatar name={name} size={26} />
                <div className="session-agent-parts">
                  {turn.parts.map(p => p.kind === "steps" ? <Steps key={p.id} lang={lang} steps={p.steps} />
                    : p.item.text ? <div key={p.item.id} data-item={p.item.id} data-part="agent-text"><Markdown text={p.item.text} /></div> : null)}
                </div>
              </div>
            ))}
            {running && <Working lang={lang} items={live.items} name={name} />}
            {live.ask && <AskCard lang={lang} ask={live.ask} name={name} busy={busy === "answer"} onAnswer={o => void answer(live.ask!, o)} />}
            {sent.map((words, i) => (
              <div key={i} className="session-owner" data-part="sent">
                <p className="session-bubble">{words}</p>
                <span>{running ? t(lang, "queued") : t(lang, "sending")}</span>
              </div>
            ))}
            {live.failed && <p className="session-refused" role="alert" data-part="turn-error">{failedWords(live.failed, lang)}</p>}
          </div>
        </div>
        <div className="session-foot">
          <div className="session-column">
            {lost && <p className="session-lost" role="status" data-part="lost">{t(lang, "stream.lost")}</p>}
            {refused && <p className="session-refused" role="alert" data-part="refused">{refused}</p>}
            <form className="session-composer" onSubmit={e => { e.preventDefault(); void send(); }}>
              <textarea className="session-field" rows={1} placeholder={t(lang, "reply", { name })} aria-label={t(lang, "reply", { name })} value={text} onChange={e => setText(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); } }} />
              <div className="session-composer-row">
                <span className="session-pick session-pick-fixed" data-part="agent"><Avatar name={name} size={18} /><span>{name}</span></span>
                {s.project && <span className="session-pick session-pick-fixed" data-part="project"><Icon name="folder" /><span>{s.project.title}</span></span>}
                {live.modes && mode && (
                  <Pick up part="mode" label={t(lang, "mode.pick", { mode: mode.title })} value={mode.id} options={live.modes.available.map(m => ({ id: m.id, label: m.title }))}
                    onPick={m => { if (m !== mode.id) void setMode(m); }}>
                    <span>{t(lang, "mode", { mode: mode.title })}</span><Icon name="down" size={12} />
                  </Pick>
                )}
                <span className="session-grow" />
                {running && <span className="session-hint">{t(lang, "hint.running")}</span>}
                {running && <button type="button" className="session-stop" data-part="stop" aria-label={t(lang, "stop")} title={t(lang, "stop")} disabled={busy === "stop"} onClick={() => void stop()}><Icon name="stop" size={16} /></button>}
                <button type="submit" className="session-send" aria-label={t(lang, "send")} title={t(lang, "send")} disabled={!text.trim()}><Icon name="send" size={16} /></button>
              </div>
            </form>
          </div>
        </div>
      </section>
      {made && !folded && <SessionPanel lang={lang} source={source} live={live} turns={turns} onFold={() => fold(true)} />}
      {within?.aside}
    </main>
  );
}

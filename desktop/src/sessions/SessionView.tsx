// One session (`#sessions/id/<id>`): its conversation (the owner's words, the agent's as markdown drawn safely, the
// steps it took folded with their status), followed live through the stream of GET …/events (a piece of text is
// appended as it comes; a lost stream opens again by itself, and the session is then read again), the card of what
// the agent asks with the answers it takes, and the field to write to it: sent at once, or queued by the server
// while a turn runs. A turn that runs can be stopped. Nothing here computes a state: the session's state, its items
// and what it asks are the server's.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  SESSION_TEXT_MAX, fullDate, sentLeft, sessionCatchUp, sessionLive, sessionParts, sessionReduce, stepsStatus,
  type SessionAsk, type SessionEvent, type SessionItem, type SessionLive, type SessionPart, type SessionsSource,
} from "@altasystem/ui-core";
import { sessionsHash } from "../chrome/pages";
import { textIn, type Lang } from "../i18n/strings";
import { Markdown, MarkdownLine } from "./Markdown";
import { refusedWords } from "./NewSession";
import { Avatar, Icon, Pick } from "./parts";
import { sessionsChanged } from "./source";
import { t, timeWords } from "./strings";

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

/** The answers of an ask, each with the words of its button: the page's own for its kind, the runtime's when two share a kind. */
function askButtons(ask: SessionAsk, lang: Lang) {
  return ask.options.map(o => ({ ...o, words: ask.options.filter(x => x.kind === o.kind).length > 1 ? o.label : t(lang, `ask.${o.kind}` as const) }));
}

function Steps({ lang, steps }: { lang: Lang; steps: Step[] }) {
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

export function SessionView({ lang, source, id }: { lang: Lang; source: SessionsSource; id: string }) {
  const [live, setLive] = useState<SessionLive>();
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState<unknown>();
  const [lost, setLost] = useState(false);
  /** The texts sent that no item of the session shows yet. */
  const [sent, setSent] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState<"send" | "answer" | "stop" | "mode">();
  const [refused, setRefused] = useState<string>();

  useEffect(() => {
    let gone = false, reads = 0, wasLost = false;
    /** What the stream sends while the session is read: applied over the reading when it comes. */
    let during: SessionEvent[] | null = [];
    const read = () => {
      const mine = ++reads;
      during ??= [];
      source.read(id).then(v => {
        if (gone || mine !== reads) return;
        setLive(sessionCatchUp(sessionLive(v), during ?? [])); during = null; setError(undefined); setMissing(false);
      }, e => {
        if (gone || mine !== reads) return;
        during = null;
        if ((e as { status?: number }).status === 404) setMissing(true); else setError(e);
      });
    };
    read();
    const close = source.events(id, {
      // Open again after a loss: what was read is behind.
      open: () => { if (gone) return; if (wasLost) read(); wasLost = false; setLost(false); },
      lost: () => { if (!gone) { wasLost = true; setLost(true); } },
      event: e => {
        if (gone) return;
        if (during) during.push(e); else setLive(s => (s ? sessionReduce(s, e) : s));
        if (e.event === "item") setSent(s => sentLeft(s, e.item));
        if (e.event === "state" || e.event === "ask") sessionsChanged();
        // A turn ended: the session as the server keeps it, whatever the stream missed.
        if (e.event === "state" && e.state === null) read();
      },
    });
    return () => { gone = true; close(); };
  }, [source, id]);

  // The conversation stays at its end while it grows, unless the reader went up.
  const talk = useRef<HTMLDivElement>(null);
  const atEnd = useRef(true);
  useLayoutEffect(() => { const el = talk.current; if (el && atEnd.current) el.scrollTop = el.scrollHeight; });

  const back = <a className="session-back" href={sessionsHash({ view: "list", ...(live ? { space: live.session.space } : {}) })}><Icon name="back" size={12} /> {t(lang, "back")}</a>;
  if (!live) {
    return (
      <main className="main session" id="sessions" data-view="session">
        <header className="session-head">{back}</header>
        <div className="session-talk">
          {missing ? <p className="notice" role="alert" data-part="missing">{t(lang, "one.missing")}</p>
            : error !== undefined ? <p className="notice" role="alert">{t(lang, "one.failed", { error: refusedWords(error, lang) })}</p>
            : <p className="lead" aria-busy="true">{t(lang, "one.loading")}</p>}
        </div>
      </main>
    );
  }
  const s = live.session;
  const name = textIn(s.agent.title, lang);
  const running = s.state === "running";
  const act = async (kind: NonNullable<typeof busy>, f: () => Promise<unknown>) => {
    setBusy(kind); setRefused(undefined);
    try { await f(); return true; } catch (e) { setRefused(refusedWords(e, lang)); return false; } finally { setBusy(undefined); }
  };
  const send = async () => {
    const words = text.trim();
    if (!words || busy === "send") return;
    if (words.length > SESSION_TEXT_MAX) { setRefused(t(lang, "tooLong", { max: SESSION_TEXT_MAX })); return; }
    setText(""); setSent(x => [...x, words]); atEnd.current = true;
    if (!(await act("send", () => source.send(id, words)))) { setSent(x => { const i = x.lastIndexOf(words); return i < 0 ? x : [...x.slice(0, i), ...x.slice(i + 1)]; }); setText(words); }
  };
  const answer = (ask: SessionAsk, option: string) => act("answer", () => source.answer(id, ask.id, option));
  const mode = live.modes?.available.find(m => m.id === live.modes!.current);
  return (
    <main className="main session" id="sessions" data-view="session" data-session={s.id} data-state={s.state}>
      <section className="session-main">
        <header className="session-head">
          {back}
          <h1 className="session-title">{s.title || t(lang, "untitled")}</h1>
          <p className="session-meta">
            {s.state && <span className="session-chip" data-state={s.state} data-part="state">{t(lang, `state.${s.state}` as const)}</span>}
            <span className="session-agent"><Avatar name={name} size={20} /><span>{name}</span></span>
            {s.project && <span className="session-fact"><Icon name="folder" />{s.project.title}</span>}
            {s.git && <span className="session-fact session-mono" title={t(lang, "one.branch", { branch: s.git.branch })}><Icon name="branch" />{s.git.branch}</span>}
          </p>
        </header>
        <div className="session-talk" ref={talk} role="log" aria-label={t(lang, "one.talk")} aria-live="polite"
          onScroll={e => { const el = e.currentTarget; atEnd.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48; }}>
          <div className="session-column">
            {turnsOf(sessionParts(live.items)).map(turn => turn.by === "owner" ? (
              <div key={turn.part.item.id} className="session-owner" data-item={turn.part.item.id}>
                <p className="session-bubble">{turn.part.item.text}</p>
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
            {live.ask && (
              <section className="session-ask" data-part="ask" data-ask={live.ask.id} aria-label={t(lang, "ask.label", { name })}>
                <p className="session-ask-title"><MarkdownLine text={live.ask.title} /></p>
                <div className="session-ask-options">
                  {askButtons(live.ask, lang).map(o => (
                    <button key={o.id} type="button" className="session-button" data-kind={o.kind} data-option={o.id} title={o.label} disabled={busy === "answer"} onClick={() => void answer(live.ask!, o.id)}>{o.words}</button>
                  ))}
                </div>
              </section>
            )}
            {sent.map((words, i) => (
              <div key={i} className="session-owner" data-part="sent">
                <p className="session-bubble">{words}</p>
                <span>{running ? t(lang, "queued") : t(lang, "sending")}</span>
              </div>
            ))}
            {live.error && <p className="session-refused" role="alert" data-part="turn-error">{t(lang, "turn.error", { error: live.error })}</p>}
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
                    onPick={m => { if (m !== mode.id) void act("mode", () => source.setMode(id, m).then(modes => setLive(x => (x ? { ...x, modes } : x)))); }}>
                    <span>{t(lang, "mode", { mode: mode.title })}</span><Icon name="down" size={12} />
                  </Pick>
                )}
                <span className="session-grow" />
                {running && <span className="session-hint">{t(lang, "hint.running")}</span>}
                {running && <button type="button" className="session-stop" data-part="stop" aria-label={t(lang, "stop")} title={t(lang, "stop")} disabled={busy === "stop"} onClick={() => void act("stop", () => source.stop(id))}><Icon name="stop" size={16} /></button>}
                <button type="submit" className="session-send" aria-label={t(lang, "send")} title={t(lang, "send")} disabled={!text.trim()}><Icon name="send" size={16} /></button>
              </div>
            </form>
          </div>
        </div>
      </section>
    </main>
  );
}

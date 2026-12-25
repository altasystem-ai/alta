// Sessions side by side (`#sessions/side?space=<space>&ids=<id>,<id>`): up to four sessions as live tiles, two by two.
// Each tile follows its session as the page of a session does (live.ts): its last words, the mark of its state, what
// the agent asks, answered in place, and a field to write to it; its title opens the whole session. The tiles are the
// ones the address names; when it names none, the sessions the server holds open (those that wait first), which the
// address then names. A tile is added from the sessions of the workspace shown and taken out; both rewrite the address.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  SIDE_MAX, openTiles, sessionTail, tilesOf, tilesWith, tilesWithout,
  type SessionRow, type SessionsSource,
} from "@altasystem/ui-core";
import { sessionsHash } from "../chrome/pages";
import { textIn, type Lang } from "../i18n/strings";
import { AskCard } from "./AskCard";
import { Markdown } from "./Markdown";
import { refusedWords } from "./NewSession";
import { gitWords } from "./SessionsList";
import { Steps } from "./SessionView";
import { useSession } from "./live";
import { Avatar, Icon, Pick, StateMark } from "./parts";
import { useSessionRows } from "./source";
import { failedWords, t } from "./strings";
import { Working } from "./Working";

function Tile({ lang, source, id, onRemove }: { lang: Lang; source: SessionsSource; id: string; onRemove?: () => void }) {
  const { live, missing, error, lost, sent, busy, refused, send, answer } = useSession(source, id, lang);
  const [text, setText] = useState("");
  const body = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { const el = body.current; if (el) el.scrollTop = el.scrollHeight; });
  if (!live) {
    return (
      <article className="session-tile" data-session={id}>
        <div className="session-tile-body">
          {missing ? <p className="notice" role="alert" data-part="missing">{t(lang, "one.missing")}</p>
            : error !== undefined ? <p className="notice" role="alert">{t(lang, "one.failed", { error: refusedWords(error, lang) })}</p>
            : <p className="lead" aria-busy="true">{t(lang, "one.loading")}</p>}
        </div>
        {onRemove && (missing || error !== undefined) && <div className="session-tile-foot"><button type="button" className="session-button" onClick={onRemove}>{t(lang, "side.remove", { title: id })}</button></div>}
      </article>
    );
  }
  const s = live.session, name = textIn(s.agent.title, lang), title = s.title || t(lang, "untitled");
  const running = s.state === "running";
  const submit = async () => {
    const words = text;
    if (!words.trim() || busy === "send") return;
    setText("");
    // Refused: the words come back, before what was typed meanwhile.
    if (!(await send(words))) setText(t => (t.trim() ? `${words}\n\n${t}` : words));
  };
  const hint = running ? t(lang, "hint.running") : t(lang, "reply", { name });
  return (
    <article className="session-tile" data-session={s.id} data-state={s.state} aria-label={t(lang, "side.tile", { title })}>
      <header className="session-tile-head">
        <div className="session-tile-title">
          <StateMark state={s.state} />
          <h2><a href={sessionsHash({ view: "session", id: s.id, space: s.space })} title={t(lang, "side.open", { title })}>{title}</a></h2>
          {s.state && <span className="session-chip" data-state={s.state} data-part="state">{t(lang, `state.${s.state}` as const)}</span>}
          {onRemove && <button type="button" className="session-tile-remove" data-part="remove" aria-label={t(lang, "side.remove", { title })} title={t(lang, "side.remove", { title })} onClick={onRemove}><Icon name="close" size={12} /></button>}
        </div>
        <p className="session-meta">
          <span className="session-agent"><Avatar name={name} size={18} /><span>{name}</span></span>
          {s.project && <span className="session-fact"><Icon name="folder" />{s.project.title}</span>}
          {s.git && <span className="session-fact session-mono" data-part="git">{gitWords(s.git)}</span>}
        </p>
      </header>
      <div className="session-tile-body" ref={body} role="log" aria-label={t(lang, "one.talk")} aria-live="polite">
        {sessionTail(live.items).map(p => p.kind === "owner" ? <p key={p.item.id} className="session-bubble session-tile-owner">{p.item.text}</p>
          : p.kind === "steps" ? <Steps key={p.id} lang={lang} steps={p.steps} />
          : p.item.text ? <div key={p.item.id} data-part="agent-text"><Markdown text={p.item.text} /></div> : null)}
        {running && <Working lang={lang} items={live.items} name={name} />}
        {live.ask && <AskCard lang={lang} ask={live.ask} name={name} busy={busy === "answer"} onAnswer={o => void answer(live.ask!, o)} />}
        {sent.map((words, i) => <p key={i} className="session-bubble session-tile-owner" data-part="sent">{words}</p>)}
        {live.failed && <p className="session-refused" role="alert" data-part="turn-error">{failedWords(live.failed, lang)}</p>}
        {lost && <p className="session-lost" role="status" data-part="lost">{t(lang, "stream.lost")}</p>}
        {refused && <p className="session-refused" role="alert" data-part="refused">{refused}</p>}
      </div>
      <form className="session-tile-foot" onSubmit={e => { e.preventDefault(); void submit(); }}>
        <textarea className="session-field" rows={1} placeholder={hint} aria-label={hint} value={text} onChange={e => setText(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void submit(); } }} />
        <button type="submit" className="session-send" aria-label={t(lang, "send")} title={t(lang, "send")} disabled={!text.trim()}><Icon name="send" size={16} /></button>
      </form>
    </article>
  );
}

export function SideBySide({ lang, source, space, ids }: { lang: Lang; source: SessionsSource; space: { id: string; title: string }; /** The sessions the address names. */ ids: readonly string[] }) {
  const rows = useSessionRows(source, space.id);
  const named = tilesOf(ids);
  const tiles = named.length ? named : rows ? openTiles(rows) : undefined;
  const go = (next: string[]) => { location.hash = sessionsHash({ view: "side", space: space.id, ids: next }); };
  // The address names no tile: it takes the sessions held open now, so that a tile stays when its turn ends.
  const first = named.length || !tiles?.length ? undefined : sessionsHash({ view: "side", space: space.id, ids: tiles });
  useEffect(() => { if (first) location.replace(`${location.pathname}${location.search}${first}`); }, [first]);
  const shown = (tiles ?? []).map(id => rows?.find(r => r.id === id)).filter((r): r is SessionRow => !!r);
  const waiting = shown.filter(r => r.state === "waiting").length, running = shown.filter(r => r.state === "running").length;
  const others = (rows ?? []).filter(r => !tiles?.includes(r.id));
  const n = tiles?.length ?? 0;
  return (
    <main className="main session-side" id="sessions" data-view="side">
      <header className="session-side-head">
        <div>
          <a className="session-back" href={sessionsHash({ view: "list", space: space.id })}><Icon name="back" size={12} /> {t(lang, "back")}</a>
          <h1 className="session-title">{n === 1 ? t(lang, "side.title.one") : n > 1 ? t(lang, "side.title.many", { n }) : t(lang, "side")}</h1>
        </div>
        <span className="session-grow" />
        {(waiting > 0 || running > 0) && (
          <p className="session-side-count" data-part="count">
            {[waiting === 1 ? t(lang, "side.waiting.one") : waiting > 1 ? t(lang, "side.waiting", { n: waiting }) : "", running > 0 ? t(lang, "side.running", { n: running }) : ""].filter(Boolean).join(" · ")}
          </p>
        )}
        {tiles && n < SIDE_MAX && others.length > 0 && (
          <Pick part="add" label={t(lang, "side.add")} onPick={id => go(tilesWith(tiles, id))}
            options={others.map(r => ({ id: r.id, label: <><StateMark state={r.state} /><span>{r.title || t(lang, "untitled")}</span></> }))}>
            <Icon name="plus" /><span>{t(lang, "side.add")}</span>
          </Pick>
        )}
      </header>
      {!tiles ? <p className="lead session-side-note" aria-busy="true">{t(lang, "list.loading")}</p>
        : n === 0 ? <p className="lead session-side-note" data-part="none">{t(lang, "side.none")}</p> : (
          <div className="session-tiles" data-tiles={n}>
            {tiles.map(id => <Tile key={id} lang={lang} source={source} id={id} onRemove={n > 1 ? () => go(tilesWithout(tiles, id)) : undefined} />)}
          </div>
        )}
    </main>
  );
}

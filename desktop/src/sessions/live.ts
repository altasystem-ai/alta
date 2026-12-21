// One session followed live, for the page of a session and for a tile of sessions side by side: read once
// (GET /api/sessions/<id>), then the stream of GET …/events applied as it comes (a piece of text is appended; a lost
// stream opens again by itself, and the session is then read again). Sending and answering are the routes' calls;
// what was sent stays shown until an item of the session shows it. Nothing here computes a state.
import { useCallback, useEffect, useState } from "react";
import {
  SESSION_TEXT_MAX, sentLeft, sessionCatchUp, sessionLive, sessionReduce,
  type SessionAsk, type SessionEvent, type SessionLive, type SessionModes, type SessionsSource,
} from "@altasystem/ui-core";
import type { Lang } from "../i18n/strings";
import { refusedWords } from "./NewSession";
import { sessionsChanged } from "./source";
import { t } from "./strings";

export type SessionAct = "send" | "answer" | "stop" | "mode";
export interface SessionFollowed {
  live?: SessionLive;
  /** The runtime no longer has the session. */
  missing: boolean;
  /** Why it could not be read. */
  error?: unknown;
  /** The stream is lost; it opens again by itself. */
  lost: boolean;
  /** The texts sent that no item of the session shows yet. */
  sent: string[];
  /** How many turns ended since the session was opened here: what it made may have changed. */
  turns: number;
  busy?: SessionAct;
  /** What the server said when it refused the last call. */
  refused?: string;
  /** Sends `text`; false when nothing was sent (empty, too long, refused: `refused` says why). */
  send(text: string): Promise<boolean>;
  answer(ask: SessionAsk, option: string): Promise<boolean>;
  stop(): Promise<boolean>;
  setMode(mode: string): Promise<boolean>;
}

export function useSession(source: SessionsSource, id: string, lang: Lang): SessionFollowed {
  const [live, setLive] = useState<SessionLive>();
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState<unknown>();
  const [lost, setLost] = useState(false);
  const [sent, setSent] = useState<string[]>([]);
  const [turns, setTurns] = useState(0);
  const [busy, setBusy] = useState<SessionAct>();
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
        if (e.event === "state" && e.state === null) { setTurns(n => n + 1); read(); }
      },
    });
    return () => { gone = true; close(); };
  }, [source, id]);

  const act = useCallback(async (kind: SessionAct, f: () => Promise<unknown>) => {
    setBusy(kind); setRefused(undefined);
    try { await f(); return true; } catch (e) { setRefused(refusedWords(e, lang)); return false; } finally { setBusy(undefined); }
  }, [lang]);
  const send = async (text: string) => {
    const words = text.trim();
    if (!words || busy === "send") return false;
    if (words.length > SESSION_TEXT_MAX) { setRefused(t(lang, "tooLong", { max: SESSION_TEXT_MAX })); return false; }
    setSent(x => [...x, words]);
    const ok = await act("send", () => source.send(id, words));
    if (!ok) setSent(x => { const i = x.lastIndexOf(words); return i < 0 ? x : [...x.slice(0, i), ...x.slice(i + 1)]; });
    return ok;
  };
  return {
    live, missing, error, lost, sent, turns, busy, refused, send,
    answer: (ask, option) => act("answer", () => source.answer(id, ask.id, option)),
    stop: () => act("stop", () => source.stop(id)),
    setMode: mode => act("mode", () => source.setMode(id, mode).then((modes: SessionModes) => setLive(x => (x ? { ...x, modes } : x)))),
  };
}

/** The answers of an ask, each with the words of its button: the page's own for its kind, the runtime's when two share a kind. */
export function askButtons(ask: SessionAsk, lang: Lang) {
  return ask.options.map(o => ({ ...o, words: ask.options.filter(x => x.kind === o.kind).length > 1 ? o.label : t(lang, `ask.${o.kind}` as const) }));
}

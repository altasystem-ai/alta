// Where the pages of sessions read from: the owner's server (its routes, with the token this tab keeps), or, without
// a server (the page opened alone), the UI library's demo: the example space's sessions, kept in memory, whose
// answers are played. One source per session of the page.
import { useEffect, useState } from "react";
import { sessionsSource, type SessionRow, type SessionsSource } from "@altasystem/ui-core";
import { sessionsDemo } from "@altasystem/ui-core/testing";
import { takeToken, type Session } from "../journey/session";

const sources = new WeakMap<Session, SessionsSource>();

export function sessionsSourceOf(session: Session): SessionsSource {
  let s = sources.get(session);
  if (!s) {
    s = session.demo ? sessionsDemo({ lang: () => (document.documentElement.lang === "fr" ? "fr" : "en") }) : sessionsSource({ token: () => takeToken() });
    sources.set(session, s);
  }
  return s;
}

/** Sent on window when a session started, changed state or got an answer: the lists read again. */
export const SESSIONS_CHANGED = "alta-os:sessions-changed";
export const sessionsChanged = () => dispatchEvent(new Event(SESSIONS_CHANGED));

/** How often the menu reads the sessions again. */
export const SESSIONS_POLL_MS = 20_000;
/** How many rows the menu reads: the sessions the server holds open are among the newest. */
export const MENU_READ = 50;

/** The newest sessions of a space, read again every SESSIONS_POLL_MS, on each change of page and when one changed;
 *  undefined while they are not read (no space, or the server does not answer them). */
export function useSessionRows(source: SessionsSource, space: string | undefined, every = SESSIONS_POLL_MS): SessionRow[] | undefined {
  const [rows, setRows] = useState<{ space: string; rows: SessionRow[] }>();
  useEffect(() => {
    if (space === undefined) return;
    let gone = false;
    const read = () => source.list(space, { n: MENU_READ }).then(p => { if (!gone) setRows({ space, rows: p.sessions }); }, () => { if (!gone) setRows(undefined); });
    read();
    const t = setInterval(read, every);
    addEventListener("hashchange", read);
    addEventListener(SESSIONS_CHANGED, read);
    return () => { gone = true; clearInterval(t); removeEventListener("hashchange", read); removeEventListener(SESSIONS_CHANGED, read); };
  }, [source, space, every]);
  return rows && rows.space === space ? rows.rows : undefined;
}

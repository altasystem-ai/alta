// Where the pages of spaces read from: the owner's server (its routes, which a server started with --demo answers from
// the demo content), or, without a server (the page opened alone), the UI library's demo source over the same files.
import { useEffect, useState } from "react";
import { spacesSource, type Decisions, type SpacesSource } from "@altasystem/ui-core";
import { spacesDemo } from "@altasystem/ui-core/testing";
import type { Session } from "../journey/session";

export function spacesSourceOf(session: Session): SpacesSource {
  return session.demo ? spacesDemo({ lang: () => (document.documentElement.lang === "fr" ? "fr" : "en") }) : spacesSource({ token: session.token });
}

/** How often the left bar reads the queue again: it is built at most a minute apart. */
export const WAITING_POLL_MS = 60_000;

/** The queue of decisions, all spaces, read again a minute apart and on each change of page; null without a queue. */
export function useWaiting(source: SpacesSource, every = WAITING_POLL_MS): Decisions | null | undefined {
  const [n, setN] = useState<Decisions | null>();
  useEffect(() => {
    let gone = false;
    const read = () => source.decisions().then(q => { if (!gone) setN(q); }, () => { if (!gone) setN(null); });
    read();
    const t = setInterval(read, every);
    const on = () => read();
    addEventListener("hashchange", on);
    return () => { gone = true; clearInterval(t); removeEventListener("hashchange", on); };
  }, [source, every]);
  return n;
}

// Where the pages of automations read from: the owner's server (its routes, with the token this tab keeps), or,
// without a server (the page opened alone), the UI library's demo: the example space's automations, kept in memory,
// where what is done is played. One source per session of the page.
import { useEffect, useState } from "react";
import { AltaError, automationsSource, type AutomationRow, type AutomationsSource } from "@altasystem/ui-core";
import { automationsDemo } from "@altasystem/ui-core/testing";
import type { Lang } from "../i18n/strings";
import { takeToken, type Session } from "../journey/session";
import { t } from "./strings";

const sources = new WeakMap<Session, AutomationsSource>();

export function automationsSourceOf(session: Session): AutomationsSource {
  let s = sources.get(session);
  if (!s) {
    s = session.demo ? automationsDemo() : automationsSource({ token: () => takeToken() });
    sources.set(session, s);
  }
  return s;
}

/** Sent on window when an automation was made, changed, run or removed: the lists read again. */
export const AUTOMATIONS_CHANGED = "alta-os:automations-changed";
export const automationsChanged = () => dispatchEvent(new Event(AUTOMATIONS_CHANGED));
/** How often a list reads the automations again. */
export const AUTOMATIONS_POLL_MS = 30_000;

/** The automations of a space, read again every AUTOMATIONS_POLL_MS and when one changed; undefined while not read. */
export function useAutomationRows(source: AutomationsSource, space: string | undefined, every = AUTOMATIONS_POLL_MS): AutomationRow[] | undefined {
  const [rows, setRows] = useState<{ space: string; rows: AutomationRow[] }>();
  useEffect(() => {
    if (space === undefined) return;
    let gone = false;
    const read = () => source.list(space).then(p => { if (!gone) setRows({ space, rows: p.automations }); }, () => { if (!gone) setRows(undefined); });
    read();
    const tm = setInterval(read, every);
    addEventListener(AUTOMATIONS_CHANGED, read);
    return () => { gone = true; clearInterval(tm); removeEventListener(AUTOMATIONS_CHANGED, read); };
  }, [source, space, every]);
  return rows && rows.space === space ? rows.rows : undefined;
}

/** Why the server did not do what was asked, in words. */
export function refusedWords(e: unknown, lang: Lang): string {
  if (e instanceof AltaError && e.status === 403) return t(lang, "refused.off");
  return t(lang, "refused", { error: e instanceof AltaError ? [e.code, ...(e.problems ?? [])].join(". ") : String((e as Error)?.message ?? e) });
}

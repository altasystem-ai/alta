// The machine's document (alta.system/1, GET /api/system) as Alta OS's page reads it: once for the whole window, so the
// left bar (Setup while the first install is not finished, System's count of todos) and System's pages read the same
// document. Nothing here computes a state: the menu reads `setup` and `todo` as the document says them.
//
// The demo reads the demo machine's document (it is set up). A server whose route is not there yet answers the demo
// too (liveOrDemo); a machine the route has not read yet (a 404 with its reason) has no document: Setup only. A server
// that does not answer at all: the menu cannot know, and shows every page.
import { useCallback, useEffect, useMemo, useState } from "react";
import { AltaError, checkSystem, liveOrDemo, systemSource, titledSpaces, type SystemDocument, type SystemSource } from "@altasystem/ui-core";
import { systemDemo } from "@altasystem/ui-core/testing";
import type { Lang } from "../i18n/strings";
import type { Session } from "../journey/session";

/** The document as the page knows it: not read yet, unreadable (the server did not answer), read with none for this machine, or read. */
export type SystemDoc =
  | { state: "loading" }
  | { state: "error"; error: string }
  | { state: "unread" }
  | { state: "ready"; doc: SystemDocument; demo: boolean };

/** How often the window reads the document again (the guard writes it every 5 minutes, a run when it ends). */
export const SYSTEM_POLL_MS = 20_000;

/** Where the window reads the document and the catalog: the demo's, or the server's (the demo while it has no route). */
export function systemSourceOf(session: Session, said?: (mode: "live" | "demo") => void): SystemSource {
  return session.demo ? systemDemo() : liveOrDemo(systemSource({ token: session.token }), systemDemo(), said);
}

/** What the menu shows: only Setup while the first install is not finished (or the document is not read yet). */
export const setupOnly = (d: SystemDoc): boolean => d.state === "unread" || (d.state === "ready" && !d.doc.setup.done);

/** The document with its workspaces titled in the page's language (a title the owner wrote stays as written). */
export const titled = (doc: SystemDocument, lang: Lang): SystemDocument => ({ ...doc, spaces: titledSpaces(doc.spaces ?? [], lang) });

/** The document of the window, read now, then every SYSTEM_POLL_MS and when the window comes back to the front. */
export function useSystemDoc(source: SystemSource, lang: Lang): { doc: SystemDoc; reload(): void } {
  const [doc, setDoc] = useState<SystemDoc>({ state: "loading" });
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick(n => n + 1), []);
  useEffect(() => {
    let gone = false;
    // The last document read stays; with none, why it is not read is said.
    const failed = (error: string) => setDoc(was => (was.state === "loading" || was.state === "error" ? { state: "error", error } : was));
    source.system().then(d => {
      if (gone) return;
      if (d === null) { setDoc({ state: "unread" }); return; }
      const wrong = checkSystem(d);
      if (wrong.length) failed(wrong[0]!);   // a document the standard refuses is not read
      else setDoc({ state: "ready", doc: d, demo: source.mode?.() === "demo" });
    }, e => { if (!gone) failed(e instanceof AltaError ? e.code : String(e)); });
    return () => { gone = true; };
  }, [source, tick]);
  useEffect(() => {
    const t = setInterval(reload, SYSTEM_POLL_MS);
    const back = () => { if (document.visibilityState === "visible") reload(); };
    document.addEventListener("visibilitychange", back);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", back); };
  }, [reload]);
  return useMemo(() => ({ doc: doc.state === "ready" ? { ...doc, doc: titled(doc.doc, lang) } : doc, reload }), [doc, lang, reload]);
}

// Where the alert modes are read and written: the owner's server (/api/alerts, alta-alerts-0.1 §6, with the token this tab
// keeps), or, in the demo, content/demo/alerts.demo.json, which changes nothing. The menu, Home and the page Notifications
// share one reading (`useAlerts`): a change made in one shows in the others at once.
import { useCallback, useEffect, useSyncExternalStore } from "react";
import type { Alerts } from "@alta/core/alerts/modes";
import { demoView, type AlertsDemo, type AlertsView } from "@alta/core/alerts/view";
import demo from "../../../content/demo/alerts.demo.json";
import type { Lang } from "../i18n/strings";
import { takeToken, type Session } from "../journey/session";

export type { AlertsView };
/** What the server refused, in its own words. */
export class Refused extends Error { constructor(readonly problems: string[]) { super(problems.join("; ")); } }

export interface AlertsSource {
  demo: boolean;
  read(lang: Lang): Promise<AlertsView>;
  choose(mode: string | null, until?: string): Promise<AlertsView>;
  write(file: Alerts): Promise<AlertsView>;
  correct(id: string, alert: boolean): Promise<AlertsView>;
  brief(): Promise<{ count: number; sent: boolean }>;
}

const off = () => Promise.reject(new Refused(["demo"]));
const demoSource: AlertsSource = { demo: true, read: async lang => demoView(demo as unknown as AlertsDemo, lang), choose: off, write: off, correct: off, brief: off };

export function liveAlerts(token: () => string | undefined = takeToken, f: typeof fetch = (...a) => fetch(...a)): AlertsSource {
  const ask = async (path: string, body?: object) => {
    const r = await f(`/api/alerts${path}`, { ...(body ? { method: "POST", body: JSON.stringify(body) } : {}), headers: { "X-Alta-Token": token() ?? "", "Content-Type": "application/json" } });
    const said = await r.json().catch(() => ({}));
    if (!r.ok) throw new Refused(Array.isArray(said.problems) ? said.problems : [String(said.error ?? r.status)]);
    return said;
  };
  return {
    demo: false,
    read: lang => ask(`?lang=${lang}`), choose: (mode, until) => ask("/mode", { mode, ...(until ? { until } : {}) }), write: file => ask("", { file }),
    correct: (id, alert) => ask("/rule", { id, alert }), brief: () => ask("/brief", {}),
  };
}
const sources = new WeakMap<Session, AlertsSource>();
export function alertsSourceOf(session: Session): AlertsSource {
  let s = sources.get(session);
  if (!s) sources.set(session, s = session.demo ? demoSource : liveAlerts());
  return s;
}

/** What was read last, for every part of the window that shows it. */
const heard = new Set<() => void>();
let snapshot: { view?: AlertsView; failed: boolean } = { failed: false };
export function show(view?: AlertsView, failed = false) {
  snapshot = { view: view ?? snapshot.view, failed };
  for (const f of heard) f();
}
const subscribe = (f: () => void) => { heard.add(f); return () => { heard.delete(f); }; };
export const ALERTS_POLL_MS = 20_000;

/** One reading at a time for the whole window: the first part that shows the view starts it, the last one to go ends it. */
let polling: { source: AlertsSource; lang: Lang; parts: number; timer: ReturnType<typeof setInterval> } | undefined;
function poll(source: AlertsSource, lang: Lang, read: () => void): () => void {
  if (polling?.source !== source || polling.lang !== lang) {
    clearInterval(polling?.timer);
    polling = { source, lang, parts: 0, timer: setInterval(read, ALERTS_POLL_MS) };
    read();
  }
  const mine = polling;
  mine.parts++;
  return () => { if (--mine.parts === 0) { clearInterval(mine.timer); if (polling === mine) polling = undefined; } };
}

/** The view, read again every 20 seconds while a part of the window shows it, and on `reload`. */
export function useAlerts(source: AlertsSource, lang: Lang): { view?: AlertsView; failed: boolean; reload(): void } {
  const read = () => snapshot, now = useSyncExternalStore(subscribe, read, read);
  const reload = useCallback(() => { source.read(lang).then(v => show(v), () => show(undefined, true)); }, [source, lang]);
  useEffect(() => poll(source, lang, reload), [source, lang, reload]);
  return { ...now, reload };
}

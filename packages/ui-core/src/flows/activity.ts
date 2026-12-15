// The activity of a space and the cap of messages to its agents, over the owner's server (alta-activity-0.1 §5): the
// document is the engine's (GET /api/activity), the cap its `[activity]` table (GET and POST /api/activity/cap). A page
// shows them and counts nothing; the functions below only name an agent and move a day.
//
//   activitySource({ token })   the owner's server; activityDemo() (testing/) without one.
import type { Activity, AgentActivity, CapSettings } from "../../../../core/activity/activity";
import { EVENTS } from "../../../../core/events/events";
import { callerOver, fetchTransport, type ClientOptions, type Transport } from "../client";
import type { Text } from "../model";
import type { InstanceRow } from "./spaces";

export type { Activity, AgentActivity, ChartActivity, RecentEvent } from "../../../../core/activity/activity";
export type ActivityCap = Required<CapSettings>;

/** The routes of the activity. */
export interface ActivitySource {
  /** `GET /api/activity?space=&day=`: the document of a space on a day of the owner (absent: today). */
  activity(space: string, day?: string): Promise<Activity>;
  /** `GET /api/activity/cap`: the cap as written, and the problems of a wrong table. */
  cap(): Promise<{ cap: ActivityCap; problems: string[] }>;
  /** `POST /api/activity/cap`: writes the cap (403 in a demo, 400 with its problems). */
  setCap(cap: Partial<ActivityCap>): Promise<{ cap: ActivityCap }>;
  mode(): "live" | "demo";
}

const enc = encodeURIComponent;

export function activitySource(o: ClientOptions = {}): ActivitySource {
  const token = () => (typeof o.token === "function" ? o.token() : o.token) ?? "";
  return activitySourceOver(fetchTransport(o), { token });
}

/** The same over any transport. A refusal is an AltaError: the server's `error` as written. */
export function activitySourceOver(transport: Transport, o: { token?: () => string } = {}): ActivitySource {
  const call = callerOver(transport, o);
  return {
    activity: (space, day) => call<Activity>("GET", `/api/activity?space=${enc(space)}${day ? `&day=${enc(day)}` : ""}`),
    cap: () => call<{ cap: ActivityCap; problems: string[] }>("GET", "/api/activity/cap"),
    setCap: cap => call<{ cap: ActivityCap }>("POST", "/api/activity/cap", cap),
    mode: () => "live",
  };
}

/** An agent of the document by its name in the space's instances (`<chart>/<agent>`), else its id. */
export function agentTitle(instances: readonly InstanceRow[], key: string): { name: Text | string; chart?: string } {
  const i = key.indexOf("/");
  if (i < 0) return { name: key };
  const chart = key.slice(0, i), agent = key.slice(i + 1);
  const a = instances.find(x => x.chart === chart)?.agents.find(x => x.id === agent);
  return { name: a?.title ?? agent, chart };
}

/** The day before or after a day (YYYY-MM-DD), by the calendar. */
export function dayShift(day: string, by: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + by);
  return d.toISOString().slice(0, 10);
}

/** How full an agent's day is against its cap, 0 to 1 (a cap of 0: full). */
export const capShare = (a: Pick<AgentActivity, "messages">, perAgent: number): number => (perAgent <= 0 ? 1 : Math.min(1, a.messages / perAgent));

/** The title of an event of the catalog in a language (alta-event-0.1 §2), else its name. */
export const eventTitle = (name: string, lang: "en" | "fr"): string => EVENTS[name]?.title[lang] ?? name;

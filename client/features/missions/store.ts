// The client's view of the missions: the list from the server (GET /api/missions), the details of the missions that
// came back (text and answer, fetched once: they never change), and the flight of each orb on the map.
// A mission's result reaches the quests (S.missions) only when its orb has landed home, so the step ticks when the
// player sees the agent come back. A mission that came back while the page was closed lands at once.

import { missionsByKey, type Mission, type MissionAgent, type MissionState } from "../../../core/missions/missions";
import type { App } from "../../app/registry";

export type Listed = Mission & { chars?: number; hasReply?: boolean; dropped?: boolean };
export interface Detail extends Listed { text?: string; reply?: string }

/** How long the orb travels one way, in ms (the timer always shows the real time elapsed). */
export const TRAVEL_MS = 2400;
/** How long the landing ring shows. */
export const LAND_MS = 1400;

export interface Flight { id: string; agent: MissionAgent; target?: string; leftAt: number; arrivedAt: number; backSeenAt?: number; landedAt?: number; ok?: boolean }

export const M = {
  list: [] as Listed[],
  rev: -1,
  estimates: {} as Record<string, number | null>,
  details: new Map<string, Detail>(),
  flights: new Map<string, Flight>(),
  /** Text typed in a form, by step key or panel, kept across redraws. */
  drafts: new Map<string, string>(),
  /** The agent chosen in a form, by step key or panel. */
  chosen: new Map<string, MissionAgent>(),
  loaded: false,
  sending: new Set<string>(),
};

const READ = "world.missions.read";
const readSet = (): Set<string> => { try { return new Set(JSON.parse(localStorage.getItem(READ) ?? "[]")); } catch { return new Set(); } };
export const isRead = (id: string) => readSet().has(id);
export function markRead(id: string) { const s = readSet(); s.add(id); localStorage.setItem(READ, JSON.stringify([...s].slice(-200))); }

export const outNow = () => M.list.filter(m => m.state === "out");
export const busy = (agent: string) => M.list.some(m => m.agent === agent && m.state === "out");
export const latestFor = (key: string) => [...M.list].filter(m => m.key === key).sort((a, b) => b.sentAt.localeCompare(a.sentAt))[0];
export const flightOf = (id: string) => M.flights.get(id);
/** A mission whose orb has not landed yet counts as out for the interface. */
export const landed = (m: Listed) => m.state !== "out" && !!M.flights.get(m.id)?.landedAt;
export const shownState = (m: Listed): MissionState => (m.state === "out" || !landed(m) ? "out" : m.state);

export function clock(ms: number) {
  const s = Math.max(0, Math.round(ms / 1000));
  return s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** The step proofs, as the quests read them. Archived missions still prove their step (archive only hides). */
export function proofs(): Record<string, MissionState> {
  return missionsByKey(M.list.map(m => ({ ...m, archived: false, state: shownState(m) })));
}

/** Follows the list: new missions take off, missions that came back start home. Returns true when something changed. */
function track(list: Listed[], first: boolean) {
  const now = Date.now();
  for (const m of list) {
    let f = M.flights.get(m.id);
    if (!f) {
      const sent = Math.min(now, Date.parse(m.sentAt) || now);
      // Seen for the first time: a mission sent long ago is already there; one that came back before this page lands at once.
      const leftAt = first || m.state !== "out" ? sent : Math.max(sent, now - 200);
      f = { id: m.id, agent: m.agent, target: m.target, leftAt, arrivedAt: leftAt + TRAVEL_MS };
      if (m.state !== "out" && first) { f.backSeenAt = now; f.landedAt = now - LAND_MS; f.ok = m.state === "ok"; }
      M.flights.set(m.id, f);
    }
    if (m.state !== "out" && f.backSeenAt === undefined) { f.backSeenAt = Math.max(now, f.arrivedAt); f.ok = m.state === "ok"; }
  }
}

/** Lands the orbs whose return is over. Returns the missions that just landed. */
export function landNow(): Flight[] {
  const now = Date.now(), out: Flight[] = [];
  for (const f of M.flights.values()) if (f.backSeenAt !== undefined && !f.landedAt && now >= f.backSeenAt + TRAVEL_MS) { f.landedAt = now; out.push(f); }
  return out;
}

export async function refreshList(app: App): Promise<boolean> {
  try {
    const r = await app.api.call("/api/missions");
    const first = !M.loaded;
    M.loaded = true;
    if (r.rev === M.rev && !first) return false;
    M.rev = r.rev; M.list = r.missions ?? []; M.estimates = r.estimates ?? {};
    track(M.list, first);
    return true;
  } catch { M.loaded = true; return false; }
}

export async function detail(app: App, id: string): Promise<Detail | null> {
  const have = M.details.get(id);
  if (have && have.state !== "out") return have;
  try { const d = await app.api.call(`/api/missions/${encodeURIComponent(id)}`); if (d.state !== "out") M.details.set(id, d); return d; } catch { return null; }
}

export async function send(app: App, body: { agent: MissionAgent; text: string; quest?: string; step?: string; key?: string; target?: string }): Promise<Listed> {
  const m: Listed = await app.api.call("/api/missions", { method: "POST", body: JSON.stringify(body) });
  M.list = [...M.list.filter(x => x.id !== m.id), m];
  const now = Date.now();
  M.flights.set(m.id, { id: m.id, agent: m.agent, target: m.target, leftAt: now, arrivedAt: now + TRAVEL_MS });
  app.bus.emit("mission:sent", { id: m.id, agent: m.agent, key: m.key });
  return m;
}

export async function archive(app: App, id: string) {
  const m: Listed = await app.api.call(`/api/missions/${encodeURIComponent(id)}/archive`, { method: "POST", body: "{}" });
  M.list = M.list.map(x => (x.id === id ? { ...x, archived: true } : x));
  return m;
}

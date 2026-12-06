// Missions (PLAN-V2 §3.3, lot M): an agent sent with written instructions, out on the map, back with its answer.
// The timer shows the real time elapsed (and an estimate drawn from past durations), never an artificial wait.
// These are the shared types and the request validator; the server side (server/missions/) and the client feature
// (client/features/missions/) belong to lot M. The text travels by stdin to `openclaw agent` (executor agent.message).

export const MISSION_AGENTS = ["daemon", "architect", "operator", "reviewer", "guardian"] as const;
export type MissionAgent = (typeof MISSION_AGENTS)[number];
export type MissionState = "out" | "ok" | "failed";

/** POST /api/missions */
export interface MissionRequest { agent: MissionAgent; text: string; quest?: string; step?: string; target?: string }

export interface Mission {
  id: string;
  agent: MissionAgent;
  state: MissionState;
  quest?: string;
  step?: string;
  /** The step key ("uid/step" or "uid@period/step") this mission proves, when sent from a step. */
  key?: string;
  target?: string;
  sentAt: string;
  backAt?: string;
  durationMs?: number;
  /** The agent's answer, at most MAX_REPLY characters. */
  reply?: string;
  error?: string;
  archived?: boolean;
}

export const MAX_TEXT = 4000;
export const MAX_REPLY = 8000;
/** How long the server waits for an agent before the mission fails. */
export const MISSION_TIMEOUT_MS = 10 * 60 * 1000;

/** The server names the main agent "main". */
export const agentArg = (a: MissionAgent) => (a === "daemon" ? "main" : a);

/** Problems of a mission request (empty = it can be sent). */
export function checkMissionRequest(r: unknown): string[] {
  const o = r as MissionRequest;
  const p: string[] = [];
  if (!o || typeof o !== "object") return ["not an object"];
  if (!MISSION_AGENTS.includes(o.agent)) p.push("unknown agent");
  if (typeof o.text !== "string" || !o.text.trim()) p.push("text needed");
  else if (o.text.length > MAX_TEXT) p.push(`text longer than ${MAX_TEXT}`);
  if (o.quest !== undefined && !/^[a-z0-9_][a-z0-9.\-_]{0,79}$/.test(o.quest)) p.push("quest malformed");
  if (o.step !== undefined && !/^[a-z0-9][a-z0-9-]{0,79}$/.test(o.step)) p.push("step malformed");
  if (o.target !== undefined && !/^[a-z-]+:[^\s]{1,120}$/.test(o.target)) p.push("target must be an entity id");
  return p;
}

/** An estimate of the next mission's duration: the median of the last ones by this agent, or null. */
export function estimate(past: Mission[], agent: MissionAgent): number | null {
  const d = past.filter(m => m.agent === agent && m.state === "ok" && typeof m.durationMs === "number").slice(-9).map(m => m.durationMs!).sort((a, b) => a - b);
  return d.length ? d[Math.floor(d.length / 2)] : null;
}

/** Missions by step key, as evaluate() reads them (Context.missions): the latest one wins. */
export function missionsByKey(list: Mission[]): Record<string, MissionState> {
  const out: Record<string, MissionState> = {};
  for (const m of [...list].sort((a, b) => a.sentAt.localeCompare(b.sentAt))) if (m.key && !m.archived) out[m.key] = m.state;
  return out;
}

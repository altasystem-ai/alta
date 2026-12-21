// What a runtime tells Alta as it happens, and the caps Alta gives it (alta.runtime/0.1, docs/standards/
// alta-runtime-0.1.md §3.7, RFC 0048): the closed list of facts of the verb `events` (`runtimeEvent` reads one, null for
// anything else) and the input of `limits.set`. What the engine makes of them: core/activity/runtime.ts.
//
// Pure: no disk, no clock, no network.

import { OBJECT_NAME } from "./observe";

/** How a turn failed: an account's limit, a sign-in that ended, anything else. */
export const TURN_REASONS = ["limit", "signed-out", "error"] as const;
export type TurnReason = (typeof TURN_REASONS)[number];

interface Base { seq: number; at: string; agent: string }
export type RuntimeEvent =
  | Base & { name: "turn.failed"; reason: TurnReason; ms?: number }
  | Base & { name: "approval.asked" | "approval.closed"; approval: string; session?: string }
  | Omit<Base, "agent"> & { name: "automation.ended"; automation: string; agent?: string; status: "done" | "failed" | "skipped"; ms?: number }
  | Base & { name: "skill.changed"; skill: string; removed?: true }
  | Base & { name: "agent.messaged"; from: string }
  | Base & { name: "agent.capped"; from: string; over: "agent" | "space"; cap: number; used: number };

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const word = (x: unknown): string | undefined => (typeof x === "string" && OBJECT_NAME.test(x) ? x : undefined);
const whole = (x: unknown): number | undefined => (Number.isSafeInteger(x) && (x as number) >= 0 ? x as number : undefined);
const opt = <K extends string, V>(k: K, v: V | undefined) => (v === undefined ? {} : { [k]: v }) as { [P in K]?: V };

/** A fact of a runtime, its known fields only; null when it is not one of the closed list. */
export function runtimeEvent(x: unknown): RuntimeEvent | null {
  if (!isObj(x)) return null;
  const seq = whole(x.seq), at = typeof x.at === "string" && Number.isFinite(Date.parse(x.at)) ? new Date(x.at).toISOString() : undefined;
  const agent = word(x.agent), ms = whole(x.ms);
  if (seq === undefined || !at) return null;
  if (x.name === "automation.ended") {
    const automation = word(x.automation);
    return automation && (x.status === "done" || x.status === "failed" || x.status === "skipped")
      ? { name: x.name, seq, at, automation, status: x.status, ...opt("agent", agent), ...opt("ms", ms) } : null;
  }
  if (!agent) return null;
  if (x.name === "turn.failed") return (TURN_REASONS as readonly unknown[]).includes(x.reason) ? { name: x.name, seq, at, agent, reason: x.reason as TurnReason, ...opt("ms", ms) } : null;
  if (x.name === "approval.asked" || x.name === "approval.closed") {
    const approval = word(x.approval);
    return approval ? { name: x.name, seq, at, agent, approval, ...opt("session", typeof x.session === "string" && x.session.length <= 300 ? x.session : undefined) } : null;
  }
  if (x.name === "skill.changed") {
    const skill = word(x.skill);
    return skill ? { name: x.name, seq, at, agent, skill, ...(x.removed === true ? { removed: true as const } : {}) } : null;
  }
  const from = word(x.from);
  if (!from) return null;
  if (x.name === "agent.messaged") return { name: x.name, seq, at, agent, from };
  const cap = whole(x.cap), used = whole(x.used);
  if (x.name === "agent.capped" && cap !== undefined && used !== undefined && (x.over === "agent" || x.over === "space")) return { name: x.name, seq, at, agent, from, over: x.over, cap, used };
  return null;
}

/** The input of `limits.set`: the plugin adds to `used` the messages it saw after the fact `seq`. */
export interface RuntimeLimits {
  day: string; tz: string; perAgent: number; perSpace: number;
  /** The space of each agent the engine installed; any other agent is the owner's own, in `rest`. */
  spaces: Record<string, string>;
  rest: string;
  used: { agents: Record<string, number>; spaces: Record<string, number> };
  seq: number;
}

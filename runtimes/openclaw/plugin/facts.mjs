// What the plugin writes down of OpenClaw's own events: facts only (who, how it ended, how long), never the words of a
// conversation, a tool's arguments, an error's text or a person's address. Pure: an event in, a fact or null out.
// The facts are the adapter's answer to the verb `events` (alta-runtime-0.1 §3.7).

import { agentOfKey } from "./cap.mjs";

const LIMIT = new Set(["billing", "rate_limit"]);
const SIGNED_OUT = new Set(["auth", "auth_permanent"]);
const ms = (from, to) => (Number.isFinite(from) && Number.isFinite(to) && to >= from ? Math.round(to - from) : undefined);

/** A run of an agent that ended badly, once it is settled (after OpenClaw's own retries and fallbacks). */
export function turnFact(e) {
  const d = e?.data;
  if (e?.stream !== "lifecycle" || d?.phase !== "error" || d.executionSettled !== true || d.aborted === true) return null;
  const agent = e.agentId ?? agentOfKey(e.sessionKey);
  if (!agent) return null;
  const why = d.errorObservation?.failoverReason;
  return { name: "turn.failed", agent, reason: LIMIT.has(why) ? "limit" : SIGNED_OUT.has(why) ? "signed-out" : "error", ms: ms(d.startedAt, d.endedAt) };
}

/** A run that waits for the owner's yes before a command, or no longer does. */
export function approvalFact(e) {
  const d = e?.data;
  if (e?.stream !== "lifecycle" || (d?.phase !== "waiting-approval" && d?.phase !== "approval-resolved")) return null;
  const agent = e.agentId ?? agentOfKey(e.sessionKey);
  if (!agent || typeof d.approvalId !== "string") return null;
  return { name: d.phase === "waiting-approval" ? "approval.asked" : "approval.closed", agent, approval: d.approvalId, session: e.sessionKey };
}

/** A skill an agent wrote, changed or took away on its own (OpenClaw's Skill Workshop): its name, never its text. */
export function skillFact(e) {
  if (e?.source !== "workshop" && !(e?.source === "plugin" && e.pluginId === "skill-workshop")) return null;
  const of = (e.after ?? e.before)?.skillDir, m = /[\\/]agents[\\/]([a-z0-9][a-z0-9_-]{0,63})[\\/]agent[\\/]workshop-skills[\\/]([a-z0-9][a-z0-9-]{0,62})[\\/]?$/.exec(String(of ?? ""));
  return m ? { name: "skill.changed", agent: m[1], skill: m[2], ...(e.action === "removed" ? { removed: true } : {}) } : null;
}

/** A run of an automation that ended. Its name is its declaration key, else its id, as in the adapter's list. */
export function automationFact(e) {
  if (e?.action !== "finished" || !e.jobId) return null;
  const agent = e.agentId ?? e.job?.agentId ?? agentOfKey(e.sessionKey);
  return { name: "automation.ended", automation: e.job?.declarationKey ?? e.jobId, agent: agent ?? undefined,
    status: e.status === "ok" ? "done" : e.status === "skipped" ? "skipped" : "failed", ms: Number.isFinite(e.durationMs) ? Math.round(e.durationMs) : undefined };
}

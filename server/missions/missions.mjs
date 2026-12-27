// Missions (PLAN-V2 §3.3, lot M): an agent sent with written instructions, out on the map, back with its answer.
//
//   send({agent, text, quest?, step?, key?, target?})   the owner clicked "Send" under the shown text: that click is the
//                         agreement, so the plan and the run of the executor agent.message happen at once (like
//                         /api/ask). The text goes to the runtime (verb `send`) on stdin, never in argv (server/exec/).
//   list(), get(id), archive(id)
//
// Rules (decision P15): one mission at a time per agent (409), three agents out at most (409); the 50 latest answers
// are kept in Alta's folder, 0600 (store.mjs). A mission still out when the server stops is failed at the next
// start: the agent's session cannot be followed again, and the step must not stay "on its way" forever.
// Each agent has its own run engine (server/runs/engine.mjs, one run at a time per engine): the engine's lock is
// the "one per agent" rule, and its capability check, journal (no text) and cancel are the same as every run.
// Mirrors the types and the request check of core/missions/missions.ts (tests compare them).

import { randomBytes } from "node:crypto";
import { join } from "node:path";
import { turnedOff } from "../lib/caps.mjs";
import { createEngine } from "../runs/engine.mjs";
import { createStore } from "./store.mjs";
import { emit } from "../events/emit.mjs";
import { holdBack } from "../activity/activity.mjs";

export const MISSION_AGENTS = ["daemon", "architect", "operator", "reviewer", "guardian"];
export const MAX_TEXT = 4000;
export const MAX_REPLY = 8000;
export const MISSION_TIMEOUT_MS = 10 * 60 * 1000;
export const MAX_OUT = 3;
export const agentArg = a => (a === "daemon" ? "main" : a);

const QUEST = /^[a-z0-9_][a-z0-9.\-_]{0,79}$/;
const STEP = /^[a-z0-9][a-z0-9-]{0,79}$/;
const TARGET = /^[a-z-]+:[^\s]{1,120}$/;
// A step key as the save writes it: "uid/step" or "uid@period/step".
const KEY = /^[a-z0-9_][a-z0-9.\-_]{0,79}(@[a-z0-9-]{1,24})?\/[a-z0-9][a-z0-9-]{0,79}$/;

/** Problems of a mission request (empty = it can be sent). Same rules as core checkMissionRequest, plus `key`. */
export function checkRequest(o) {
  if (!o || typeof o !== "object" || Array.isArray(o)) return ["not an object"];
  const p = [];
  if (!MISSION_AGENTS.includes(o.agent)) p.push("unknown agent");
  if (typeof o.text !== "string" || !o.text.trim()) p.push("text needed");
  else if (o.text.length > MAX_TEXT) p.push(`text longer than ${MAX_TEXT}`);
  if (o.quest !== undefined && (typeof o.quest !== "string" || !QUEST.test(o.quest))) p.push("quest malformed");
  if (o.step !== undefined && (typeof o.step !== "string" || !STEP.test(o.step))) p.push("step malformed");
  if (o.target !== undefined && (typeof o.target !== "string" || !TARGET.test(o.target))) p.push("target must be an entity id");
  if (o.key !== undefined && (typeof o.key !== "string" || !KEY.test(o.key))) p.push("key malformed");
  return p;
}

const err = (status, error, extra = {}) => Object.assign(new Error(error), { status, body: { error, ...extra } });

/** The median of the last durations of this agent's missions that came back, or null. */
export function estimate(list, agent) {
  const d = list.filter(m => m.agent === agent && m.state === "ok" && typeof m.durationMs === "number").slice(-9).map(m => m.durationMs).sort((a, b) => a - b);
  return d.length ? d[Math.floor(d.length / 2)] : null;
}

/** A mission without its text and answer (the list), or whole (one mission). */
const brief = m => { const { text, reply, ...rest } = m; return { ...rest, chars: text?.length, hasReply: typeof reply === "string" }; };

/**
 * env: { caps, host, dir (Alta's folder), journal?, timeoutMs?, pollMs?, now?, events? (false: say no event) }.
 * Returns { send, list, get, archive, idle }.
 */
export function createMissions(env) {
  const now = () => (env.now ? env.now() : Date.now());
  const timeoutMs = env.timeoutMs ?? MISSION_TIMEOUT_MS;
  const pollMs = env.pollMs ?? 150;
  const store = createStore(join(env.dir, "missions", "missions.json"));
  const engines = new Map(MISSION_AGENTS.map(a => [a, createEngine({ caps: env.caps, host: env.host, journal: env.journal, now: env.now })]));
  const running = new Set();
  let rev = 0;

  // Missions still out from a previous run of the server: failed, said plainly.
  for (const m of store.all()) if (m.state === "out") store.put({ ...m, state: "failed", error: "Alta stopped during the mission", backAt: new Date(now()).toISOString() });

  const out = () => store.all().filter(m => m.state === "out");

  async function finish(m, patch) {
    const backAt = now();
    const done = { ...m, ...patch, backAt: new Date(backAt).toISOString(), durationMs: Math.max(0, backAt - Date.parse(m.sentAt)) };
    // The event says who and how long, never the words (alta-event-0.1). It is written before the mission reads as
    // back: whoever sees the mission's end finds its event in the journal.
    const who = { agent: agentArg(m.agent), via: "mission", mission: m.id, ms: done.durationMs };
    if (env.events !== false) {
      if (done.state === "ok") emit("agent.answered", who, { source: "missions", id: `mission-${m.id}.answered` });
      else emit("agent.failed", { ...who, error: String(done.error ?? "").slice(0, 300) }, { source: "missions", id: `mission-${m.id}.failed` });
    }
    await store.put(done);
    rev++;
    return done;
  }

  async function follow(m, engine, runId) {
    const p = (async () => {
      const deadline = now() + timeoutMs;
      for (;;) {
        await new Promise(r => setTimeout(r, pollMs));
        const r = engine.get(runId);
        if (!r) return finish(m, { state: "failed", error: "the agent did not answer" });
        if (r.state === "ok") return finish(m, { state: "ok", reply: String(r.result?.reply ?? "").slice(0, MAX_REPLY) });
        if (r.state === "failed") return finish(m, { state: "failed", error: String(r.result?.error ?? "the agent did not answer").slice(0, 300) });
        if (r.state === "cancelled") return finish(m, { state: "failed", error: "the agent did not come back in time" });
        if (now() > deadline) { try { engine.cancel(runId); } catch { /* the run already ended */ } }
      }
    })();
    running.add(p);
    try { await p; } finally { running.delete(p); }
  }

  async function send(b) {
    const problems = checkRequest(b);
    if (problems.length) throw err(400, "bad request", { problems });
    if (!env.caps.ask) { const { error, ...rest } = turnedOff("ask"); throw err(403, error, rest); }
    const busy = out();
    if (busy.some(m => m.agent === b.agent)) throw err(409, "this agent is already on a mission", { agent: b.agent });
    if (busy.length >= MAX_OUT) throw err(409, `${MAX_OUT} agents are already on a mission`);
    // The cap of messages of the day (alta-activity-0.1 §3), counted before this mission's `agent.asked` is said.
    const held = env.events !== false ? holdBack({ agent: agentArg(b.agent), via: "mission" }) : null;
    if (held) throw err(429, held.error.en, { reason: "Capped" });
    const engine = engines.get(b.agent);
    const { planId } = await engine.plan("agent.message", { agent: agentArg(b.agent), text: b.text.trim() });
    const m = {
      id: randomBytes(9).toString("base64url"), agent: b.agent, state: "out", sentAt: new Date(now()).toISOString(), text: b.text.trim(),
      ...(b.quest ? { quest: b.quest } : {}), ...(b.step ? { step: b.step } : {}), ...(b.key ? { key: b.key } : {}), ...(b.target ? { target: b.target } : {}),
    };
    await store.put(m);
    rev++;
    if (env.events !== false) emit("agent.asked", { agent: agentArg(m.agent), via: "mission", mission: m.id }, { source: "missions", id: `mission-${m.id}.asked` });
    let r;
    try { r = await engine.run(planId, { agree: true, executor: "agent.message" }); }
    catch (e) { await finish(m, { state: "failed", error: String(e?.body?.error ?? e?.message ?? "not sent").slice(0, 300) }); throw e; }
    follow(m, engine, r.id);
    return brief(m);
  }

  const visible = () => store.all();
  return {
    send,
    rev: () => rev,
    list() {
      const all = visible();
      return {
        rev, missions: all.map(brief), limits: { perAgent: 1, total: MAX_OUT },
        estimates: Object.fromEntries(MISSION_AGENTS.map(a => [a, estimate(all, a)])),
      };
    },
    get(id) {
      const m = store.get(String(id));
      if (!m) return null;
      const { text, reply, ...rest } = m;
      return { ...rest, ...(text !== undefined ? { text } : {}), ...(reply !== undefined ? { reply } : {}), estimate: estimate(visible(), m.agent) };
    },
    async archive(id) {
      const m = store.get(String(id));
      if (!m) throw err(404, "unknown mission");
      if (m.state === "out") throw err(409, "the agent is still on its way");
      if (!m.archived) { await store.put({ ...m, archived: true }); rev++; }
      return brief({ ...m, archived: true });
    },
    /** Resolves when no mission is followed any more (tests). */
    idle: () => Promise.all([...running]),
  };
}

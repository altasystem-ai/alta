// What a chart says of its agents' threads (alta-chart-0.1 §9, `agents[].threads`; RFC 0023): whom each agent may open
// a thread with, who may open one with it, the work it takes, and the limits of the threads it opens. Both sides name
// each other or no thread opens (`mayTalk`, core/threads/thread.ts). This file holds the rules `alta lint` gives on the
// field (`chart.threads`, `chart.threads-tool`, `chart.threads-outward`), the widening of a new version, and the
// agents the risk level names. Pure: no disk, no network.

import { CHART_ID } from "./catalog";
import { isPeerRole, isThreadTimeout, ENGINE_LIMITS, TASK_NAME, TASK_RESULTS, THREAD_AGENT, THREAD_LIMITS, limitsOf, threadDurationS, type AgentThreads, type Peer } from "../threads/thread";
import { MCP_TOOL, netTools } from "../runtimes/tools";

export const THREADS_KEYS = ["$comment", "open", "answer", "tasks", "limits"] as const;
export const PEER_KEYS = ["$comment", "role", "chart", "agent"] as const;
export const TASK_KEYS = ["$comment", "name", "title", "summary", "result", "timeout"] as const;
export const LIMITS_KEYS = ["$comment", "turns", "perDay", "timeout"] as const;
/** The Alta tools of the column Peer (alta-runtime §6). */
export const THREAD_OPEN = "thread.open";
export const THREAD_READ = "thread.read";
/** The MCP names an author may write by mistake for the two Alta tools (`chart.tool`). */
export const THREAD_MCP_NAMES: Readonly<Record<string, string>> = { "mcp.alta.thread_open": THREAD_OPEN, "mcp.alta.thread_read": THREAD_READ };

type Loose = Record<string, unknown>;
const isObj = (x: unknown): x is Loose => !!x && typeof x === "object" && !Array.isArray(x);
const bothLangs = (t: unknown) => isObj(t) && typeof t.en === "string" && !!t.en.trim() && typeof t.fr === "string" && !!t.fr.trim();
const strings = (x: unknown): string[] => (Array.isArray(x) ? x.filter((s): s is string => typeof s === "string") : []);

/**
 * Does RFC 0020 install this chart in a space: kinds agent and team by default, a module that says `space.scope:
 * "space"`; never a system, runtime, package or skill chart, nor one that lists services or hooks.
 */
export function installsInSpace(c: { kind?: unknown; space?: unknown; services?: unknown; hooks?: unknown }): boolean {
  if (["system", "runtime", "package", "skill", "content"].includes(String(c?.kind))) return false;
  if ((Array.isArray(c?.services) && c.services.length) || (isObj(c?.hooks) && Object.keys(c.hooks).length)) return false;
  const scope = isObj(c?.space) ? c.space.scope : undefined;
  if (scope === "machine") return false;
  if (scope === "space") return true;
  return c?.kind === "agent" || c?.kind === "team";
}

/** A peer in one line, as the consent and the widening name it: `role:lead`, `chart:<id>`, `chart:<id>/<agent>`. */
export const peerKey = (p: Peer) => (p?.role !== undefined ? `role:${p.role}` : p?.agent !== undefined ? `chart:${p.chart}/${p.agent}` : `chart:${p?.chart}`);

/** An agent's `threads`, or undefined. */
export const threadsOf = (a: unknown): AgentThreads | undefined => (isObj(a) && isObj(a.threads) ? (a.threads as AgentThreads) : undefined);
/** The tools an agent allows, those it denies taken away. */
const allowedOf = (a: unknown): string[] => {
  const t = isObj(a) && isObj(a.permissions) && isObj(a.permissions.tools) ? a.permissions.tools : {};
  const deny = strings(t.deny);
  return strings(t.allow).filter(x => !deny.includes(x));
};
/** The tools of an agent that act outside: the column Net, and an MCP tool (Alta's own server excepted). */
export function outwardTools(a: unknown): string[] {
  const net = netTools();
  return allowedOf(a).filter(t => net.includes(t) || (MCP_TOOL.test(t) && MCP_TOOL.exec(t)![1] !== "alta"));
}
/** The agents of a chart that answer threads and may act outside (`chart.threads-outward`, `risk.threads-outward`). */
export function outwardAnswerers(c: { agents?: unknown }): string[] {
  return (Array.isArray(c?.agents) ? c.agents : []).filter(a => (threadsOf(a)?.answer ?? []).length > 0 && outwardTools(a).length > 0).map(a => String((a as Loose).id));
}

export interface ThreadsProblem { rule: string; field: string; msg: string; level?: "warning" }

/** Problems of the agents' `threads` of a chart (`chart.threads`, `chart.threads-tool`, `chart.threads-outward`, `chart.unknown-key`). */
export function threadsProblems(c: { id?: unknown; kind?: unknown; space?: unknown; services?: unknown; hooks?: unknown; agents?: unknown }): ThreadsProblem[] {
  const out: ThreadsProblem[] = [];
  const say = (rule: string, field: string, msg: string) => out.push({ rule, field, msg });
  const warn = (rule: string, field: string, msg: string) => out.push({ rule, field, msg, level: "warning" });
  const keys = (o: unknown, allowed: readonly string[], field: string) => {
    if (isObj(o)) for (const k of Object.keys(o)) if (!allowed.includes(k)) say("chart.unknown-key", `${field}.${k}`, `unknown key ${k}; this object accepts ${allowed.filter(x => x !== "$comment").join(", ")}`);
  };
  const agents = Array.isArray(c?.agents) ? c.agents : [];
  const taskNames = new Set<string>();
  const inSpace = installsInSpace(c);
  agents.forEach((a, i) => {
    const at = `agents[${i}]`;
    const allowed = allowedOf(a);
    const t = isObj(a) ? a.threads : undefined;
    const declared = t !== undefined;
    if (declared) {
      if (!inSpace) say("chart.threads", `${at}.threads`, "a thread joins agents of one space: only a chart installed in a space (an agent or a team chart, or `space.scope: \"space\"`) declares threads");
      if (!isObj(t) || !["open", "answer", "tasks", "limits"].some(k => k in t)) { say("chart.threads", `${at}.threads`, "an object with open, answer, tasks or limits"); }
      else {
        keys(t, THREADS_KEYS, `${at}.threads`);
        for (const side of ["open", "answer"] as const) {
          const list = t[side];
          if (list === undefined) continue;
          if (!Array.isArray(list) || !list.length || list.length > ENGINE_LIMITS.peers) { say("chart.threads", `${at}.threads.${side}`, `a list of 1 to ${ENGINE_LIMITS.peers} peers`); continue; }
          const seen = new Set<string>();
          list.forEach((p, j) => {
            const pf = `${at}.threads.${side}[${j}]`;
            if (!isObj(p)) { say("chart.threads", pf, "a peer: { role }, { chart } or { chart, agent }"); return; }
            keys(p, PEER_KEYS, pf);
            const forms = ["role", "chart"].filter(k => p[k] !== undefined);
            if (forms.length !== 1) { say("chart.threads", pf, "a peer has one form: { role }, { chart } or { chart, agent }"); return; }
            if (p.agent !== undefined && p.chart === undefined) { say("chart.threads", `${pf}.agent`, "agent goes with chart: { chart, agent }"); return; }
            if (p.role !== undefined && !isPeerRole(p.role)) say("chart.threads", `${pf}.role`, "member, lead, or a role word of the space (lower-case letters, digits and dashes)");
            if (p.chart !== undefined) {
              if (typeof p.chart !== "string" || !CHART_ID.test(p.chart)) say("chart.threads", `${pf}.chart`, "a chart id");
              else if (p.chart === c?.id) say("chart.threads", `${pf}.chart`, "a thread joins agents of two charts: this chart's own agents talk inside it");
            }
            if (p.agent !== undefined && (typeof p.agent !== "string" || !THREAD_AGENT.test(p.agent))) say("chart.threads", `${pf}.agent`, "an agent id");
            const k = peerKey(p as Peer);
            if (seen.has(k)) say("chart.threads", pf, `${k} is listed twice`);
            seen.add(k);
          });
        }
        if (t.tasks !== undefined) {
          if (t.answer === undefined) say("chart.threads", `${at}.threads.tasks`, "tasks are the work an agent takes from the agents it answers: write answer too");
          if (!Array.isArray(t.tasks) || !t.tasks.length || t.tasks.length > ENGINE_LIMITS.tasks) say("chart.threads", `${at}.threads.tasks`, `a list of 1 to ${ENGINE_LIMITS.tasks} tasks`);
          else t.tasks.forEach((x, j) => {
            const tf = `${at}.threads.tasks[${j}]`;
            if (!isObj(x)) { say("chart.threads", tf, "a task: { name, title, result }"); return; }
            keys(x, TASK_KEYS, tf);
            if (typeof x.name !== "string" || !TASK_NAME.test(x.name)) say("chart.threads", `${tf}.name`, "one or two lower-case words joined by a dot, such as post.draft");
            else if (taskNames.has(x.name)) say("chart.threads", `${tf}.name`, `${x.name} is used twice in the chart`);
            else taskNames.add(x.name);
            if (!bothLangs(x.title)) say("chart.texts", `${tf}.title`, "a title in English and French");
            if (x.summary !== undefined && !bothLangs(x.summary)) say("chart.texts", `${tf}.summary`, "a summary in English and French");
            if (!(TASK_RESULTS as readonly unknown[]).includes(x.result)) say("chart.threads", `${tf}.result`, "note (a note of 500 characters) or files (files in the thread's result folder)");
            if (x.timeout !== undefined && !isThreadTimeout(x.timeout)) say("chart.threads", `${tf}.timeout`, "a duration of 90s to 48h, such as \"2h\"");
          });
        }
        if (t.limits !== undefined) {
          const l = t.limits;
          if (!isObj(l)) say("chart.threads", `${at}.threads.limits`, "{ turns?, perDay?, timeout? }");
          else {
            keys(l, LIMITS_KEYS, `${at}.threads.limits`);
            if (t.open === undefined) say("chart.threads", `${at}.threads.limits`, "limits are those of the threads the agent opens: write open too");
            const T = THREAD_LIMITS;
            if (l.turns !== undefined && !(Number.isInteger(l.turns) && (l.turns as number) >= T.turns.min && (l.turns as number) <= T.turns.max)) say("chart.threads", `${at}.threads.limits.turns`, `a whole number from ${T.turns.min} to ${T.turns.max} (default ${T.turns.default})`);
            if (l.perDay !== undefined && !(Number.isInteger(l.perDay) && (l.perDay as number) >= T.perDay.min && (l.perDay as number) <= T.perDay.max)) say("chart.threads", `${at}.threads.limits.perDay`, `a whole number from ${T.perDay.min} to ${T.perDay.max} (default ${T.perDay.default})`);
            if (l.timeout !== undefined && !isThreadTimeout(l.timeout)) say("chart.threads", `${at}.threads.limits.timeout`, `a duration of 90s to 48h (default ${T.timeout.default})`);
          }
        }
      }
    }
    // The tools of the column Peer go with the field, and only with it.
    const th = isObj(t) ? t : {};
    const opens = Array.isArray(th.open) && th.open.length > 0, answers = Array.isArray(th.answer) && th.answer.length > 0;
    if (allowed.includes(THREAD_OPEN) && !opens) say("chart.threads-tool", `${at}.permissions.tools.allow`, "thread.open is allowed but threads.open names no peer: declare whom the agent may ask, or take the tool away");
    if (opens && !allowed.includes(THREAD_OPEN)) say("chart.threads-tool", `${at}.threads.open`, "threads.open needs the tool thread.open in permissions.tools.allow: without it the agent cannot open a thread");
    if (allowed.includes(THREAD_READ) && !opens && !answers) say("chart.threads-tool", `${at}.permissions.tools.allow`, "thread.read is allowed to an agent that neither opens nor answers threads");
    if (answers) {
      const outward = outwardTools(a);
      if (outward.length) warn("chart.threads-outward", `${at}.threads.answer`, `the agent answers threads and may act outside (${outward.join(", ")}): another chart's words reach a tool that acts outside`);
    }
  });
  return out;
}

/**
 * What a new version adds to the threads the owner agreed to (§8, widening): a peer an agent may open a thread with
 * or that may open one with it, a task, or a higher limit (the defaults count when none is written).
 */
export function threadsWidenings(old: { agents?: unknown }, next: { agents?: unknown }): string[] {
  const out: string[] = [];
  const byId = (c: { agents?: unknown }) => new Map((Array.isArray(c?.agents) ? c.agents : []).filter(isObj).map(a => [String(a.id), threadsOf(a)]));
  const was = byId(old);
  for (const [id, t] of byId(next)) {
    if (!t) continue;
    const o = was.get(id);
    const keysOf = (x: AgentThreads | undefined, side: "open" | "answer") => (Array.isArray(x?.[side]) ? x![side]!.filter(isObj).map(peerKey) : []);
    for (const side of ["open", "answer"] as const) for (const k of keysOf(t, side)) if (!keysOf(o, side).includes(k)) out.push(`thread ${side} ${id}:${k}`);
    const tasks = (x: AgentThreads | undefined) => (Array.isArray(x?.tasks) ? x!.tasks!.filter(isObj).map(k => String(k.name)) : []);
    for (const k of tasks(t)) if (!tasks(o).includes(k)) out.push(`thread task ${id}:${k}`);
    if (keysOf(t, "open").length) {
      const a = limitsOf(o), b = limitsOf(t);
      if (b.turns > a.turns) out.push(`thread limit ${id}:turns ${b.turns}`);
      if (b.perDay > a.perDay) out.push(`thread limit ${id}:perDay ${b.perDay}`);
      if ((threadDurationS(b.timeout) ?? 0) > (threadDurationS(a.timeout) ?? 0)) out.push(`thread limit ${id}:timeout ${b.timeout}`);
    }
  }
  return out;
}

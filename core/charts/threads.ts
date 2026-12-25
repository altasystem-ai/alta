// What a chart says of its agents' threads (alta-chart-extensions-0.2 §9, `agents[].threads`; RFC 0023): whom each agent may open
// a thread with, who may open one with it, the work it takes, and the limits of the threads it opens. Both sides name
// each other or no thread opens (`mayTalk`, core/threads/thread.ts). This file holds the rules `alta lint` gives on the
// field (`chart.threads`, `chart.threads-tool`, `chart.threads-outward`), the widening of a new version, and the
// agents the risk level names. Pure: no disk, no network.

import { CHART_ID } from "./catalog";
import { isPeerRole, isThreadTimeout, ENGINE_LIMITS, TASK_NAME, TASK_RESULTS, THREAD_AGENT, THREAD_LIMITS, limitsOf, peerMatches, threadDurationS, type AgentThreads, type Peer } from "../threads/thread";
import { MCP_TOOL, netTools } from "../runtimes/tools";
import { chartScope } from "../spaces/spaces";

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
  const inSpace = chartScope(c) === "space";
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
    if (opens && !allowed.includes(THREAD_OPEN)) say("chart.threads-tool", `${at}.threads.open`, "threads.open needs the tool thread.open among the tools of the agent: without it the agent cannot open a thread");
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

// ---------------------------------------------------------------- the consent (RFC 0023 §9)

type Words = { en: string; fr: string };
/** An agent of the space a chart's threads reach now (another instance of the space), as the consent names it. */
export interface ThreadsPeer { chart: string; agent: string; role?: string; name?: Words; threads?: AgentThreads }
/** What the consent of a chart's threads knows of the space it installs in. */
export interface ThreadsConsentOptions {
  /** The agents of the other instances of the space now: the consent names those each peer reaches. */
  peers?: readonly ThreadsPeer[];
  /** The titles of the charts a peer names, when they are installed or known. */
  chartTitles?: Readonly<Record<string, Words>>;
  /** The runtime has no MCP: an agent answers threads but opens none (alta-runtime §6, rule 3). */
  noMcp?: boolean;
}

const wordsOf = (x: unknown, id: string): Words => (bothLangs(x) ? { en: (x as Words).en, fr: (x as Words).fr } : { en: id, fr: id });
/** A peer in words: whom it names in the space. */
function peerWords(p: Peer, titles: Readonly<Record<string, Words>>): Words {
  if (p.role === "member") return { en: "the members of the space", fr: "les membres de l'espace" };
  if (p.role === "lead") return { en: "the lead agent of the space", fr: "l'agent responsable de l'espace" };
  if (p.role !== undefined) return { en: `the agent with the role ${p.role} in the space`, fr: `l'agent qui a le rôle ${p.role} dans l'espace` };
  const t = titles[String(p.chart)] ?? { en: String(p.chart), fr: String(p.chart) };
  return p.agent !== undefined
    ? { en: `the agent ${p.agent} of ${t.en} in the space`, fr: `l'agent ${p.agent} de ${t.fr} dans l'espace` }
    : { en: `the agents of ${t.en} in the space`, fr: `les agents de ${t.fr} dans l'espace` };
}
/** Whom a list of peers reaches, in words, with the agents of the space it reaches now in brackets. */
function peersLine(list: readonly Peer[], chartId: string, o: ThreadsConsentOptions): Words {
  const titles = o.chartTitles ?? {};
  const parts = list.filter(isObj).map(p => {
    const w = peerWords(p, titles);
    const now = (o.peers ?? []).filter(x => x.chart !== chartId && peerMatches(p, x)).map(x => wordsOf(x.name, x.agent));
    return now.length ? { en: `${w.en} (${now.map(n => n.en).join(", ")})`, fr: `${w.fr} (${now.map(n => n.fr).join(", ")})` } : w;
  });
  return { en: parts.map(p => p.en).join(", "), fr: parts.map(p => p.fr).join(", ") };
}

/**
 * The lines of the consent for the threads of a chart's agents (RFC 0023 §9, "How it is shown"): per agent that
 * declares `threads`, whom it may ask, who may ask it, the work it takes and how many threads it opens, with the agents
 * of the space each list reaches now. Empty when no agent declares threads.
 */
export function threadsConsentLines(c: { id?: unknown; agents?: unknown }, o: ThreadsConsentOptions = {}): { en: string[]; fr: string[] } {
  const en: string[] = [], fr: string[] = [];
  const chartId = String(c?.id ?? "");
  for (const a of Array.isArray(c?.agents) ? c.agents : []) {
    const t = threadsOf(a);
    if (!t || !isObj(a)) continue;
    const name = wordsOf(a.name, String(a.id));
    const e: string[] = [], f: string[] = [];
    const open = Array.isArray(t.open) ? t.open : [], answer = Array.isArray(t.answer) ? t.answer : [];
    if (open.length) { const w = peersLine(open, chartId, o); e.push(`Can ask for work from: ${w.en}.`); f.push(`Peut demander du travail à : ${w.fr}.`); }
    if (answer.length) { const w = peersLine(answer, chartId, o); e.push(`Can be asked by: ${w.en}.`); f.push(`Peut recevoir des demandes de : ${w.fr}.`); }
    const tasks = (Array.isArray(t.tasks) ? t.tasks : []).filter(isObj).map(k => wordsOf(k.title, String(k.name)));
    if (tasks.length) { e.push(`Takes this work: ${tasks.map(k => k.en).join(", ")}.`); f.push(`Accepte ce travail : ${tasks.map(k => k.fr).join(", ")}.`); }
    if (open.length) {
      const l = limitsOf(t);
      e.push(`Can open up to ${l.perDay} threads a day, ${l.turns} turns each.`);
      f.push(`Peut ouvrir jusqu'à ${l.perDay} échanges par jour, ${l.turns} tours chacun.`);
      if (o.noMcp) { e.push("Opens no thread on this runtime: it has no MCP."); f.push("N'ouvre aucun échange sur ce runtime : il n'a pas de MCP."); }
    }
    en.push(`${name.en}:`, ...e.map(x => `- ${x}`));
    fr.push(`${name.fr} :`, ...f.map(x => `- ${x}`));
  }
  return { en, fr };
}

/**
 * What `alta template` prints for each agent that holds a role in its space (`space.roles`) and declares no threads: a
 * `threads` block commented out, for the author to copy into the agent's entry (alta-thread-0.1 §1). The lead hands
 * work to the members and answers them; another role answers the lead, may ask it, and takes one task.
 */
export function threadsTemplate(c: { agents?: unknown; space?: unknown }): string[] {
  const roles = isObj(c?.space) && isObj(c.space.roles) ? (c.space.roles as Record<string, unknown>) : {};
  const out: string[] = [];
  for (const [role, id] of Object.entries(roles)) {
    const a = (Array.isArray(c?.agents) ? c.agents : []).find(x => isObj(x) && x.id === id);
    if (!isObj(a) || threadsOf(a)) continue;
    const block = role === "lead"
      ? `"threads": { "open": [{ "role": "member" }], "answer": [{ "role": "member" }] }`
      : `"threads": { "answer": [{ "role": "lead" }], "open": [{ "role": "lead" }], "tasks": [{ "name": "${role}.work", "title": { "en": "…", "fr": "…" }, "result": "note" }] }`;
    out.push(`threads of ${id} (${role}): none declared; to let it talk to the other agents of its space, add to its entry, with thread.open and thread.read in its tools:`,
      `//   ${block}`);
  }
  return out;
}

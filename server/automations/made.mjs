// The automations a step makes itself, for the executors automation.enable and automation.disable
// (server/exec/automation-toggle.mjs) when their step names a chart: no part of that chart creates the agent, so the
// step makes the automation, on, in the runtime's scheduler, and takes it away with the instance. They are those of a
// project instance (RFC 0047; its agent the holder of a role) and those a chart gives the machine's main agent.
//
//   enable    the verb automation.write with the chart's owner label: made, or written again as the chart has it (its
//             agent the one it names now, its text the chart's message, after the project's context), then on
//   disable   the verb automation.remove with the same label: the automation is gone, its past sessions stay
//
// Every argument is filled by the install plan: `key` is the automation's name in the runtime (`<key>`,
// `<space>--<key>` or `<space>--<project>--<key>`), `chart`, `space` and `project` the instance. A project is named by
// its title on the card, never by its path. Proof: the check `automation { key, enabled }`.

import { answers, boundRuntime, call } from "../runtimes/index.mjs";
import { chartOwner, madeAutomation } from "../runtimes/render-input.mjs";
import { isPaused } from "./paused.mjs";
import { projectText } from "./store.mjs";
import { projectOf } from "../spaces/store.mjs";
import { projectScope } from "../spaces/paths.mjs";

const say = (en, fr) => ({ en, fr });
const ARGS = ["key", "chart", "space", "project"];
const VERBS = ["automation.list", "automation.write", "automation.remove", "automation.set"];
const spaceOf = a => a.space ?? "default";
/** Where the instance is: its space (absent: as the chart is installed), or its project's scope. */
const scopeOf = a => (a.project === undefined ? a.space : projectScope(spaceOf(a), a.project));
const runtimeOf = a => boundRuntime(a.chart, scopeOf(a));
/** The project's title, or null for an automation of the main agent. */
const titleOf = a => (a.project === undefined ? null : projectOf(spaceOf(a), a.project)?.title ?? a.project);
const LACKS = say("Not possible: the agents' runtime on this machine does not let Alta make automations.", "Pas possible : le runtime des agents sur cette machine ne permet pas à Alta de créer des automatisations.");

function validate(a) {
  const p = Object.keys(a ?? {}).filter(k => !ARGS.includes(k)).map(k => `unknown argument ${k}`);
  const prefix = a?.project !== undefined ? `${spaceOf(a)}--${a.project}--` : a?.space !== undefined ? `${a.space}--` : "";
  if (typeof a?.key !== "string" || !a.key.startsWith(prefix)) p.push("key: the runtime name of an automation of the instance");
  if (typeof a?.chart !== "string") p.push("chart: the chart that declares the automation");
  if (a?.project !== undefined && !projectOf(spaceOf(a), a.project)) p.push(`project: no project ${a?.project} in the space ${spaceOf(a)}`);
  return p;
}

/** A verb of the runtime that answers `{ error }` when it fails, as `{ ok, … }`. */
async function ask(a, verb, input, ctx = {}) {
  try {
    const r = await call(runtimeOf(a), verb, input, "apply", ctx);
    return typeof r?.error === "string" ? { ok: false, error: r.error } : { ok: true, ...r };
  } catch (e) { return { ok: false, error: String(e?.message ?? e).slice(0, 300) }; }
}

/** The automation in the runtime: { found?: { state, … } }, or { error }. */
async function seen(a, ctx) {
  const r = await ask(a, "automation.list", {}, ctx);
  return r.ok ? { found: (r.automations ?? []).find(x => x?.key === a.key) } : { error: r.error };
}

async function probe(a) {
  const rt = runtimeOf(a);
  if (!rt || !VERBS.every(v => answers(rt, v))) return { lacks: true };
  const s = await seen(a);
  return s.error ? { error: s.error } : { there: !!s.found, ...(s.found ? { state: s.found.state, title: s.found.title } : {}) };
}

const blockedOf = (p, d) => (p?.lacks ? LACKS : p?.error || d?.error ? say(`Not possible: ${p?.error ?? d.error}.`, `Pas possible : ${p?.error ?? d.error}.`) : null);
const WRITES = [say("the runtime's automations", "les automatisations du runtime")];

/** @param {any} a @param {import("../exec/proc.mjs").RunCtx} [ctx] */
async function remove(a, { signal, log } = {}) {
  const owner = chartOwner(a.chart, scopeOf(a));
  if (!owner) return { ok: false, error: `the chart ${a.chart} is not installed${a.project === undefined ? "" : ` in the project ${a.project}`}` };
  const r = await ask(a, "automation.remove", { key: a.key, owner }, { signal });
  log?.(r.ok ? "automation removed" : "automation not removed");
  return r.ok ? { ok: true } : r;
}

/** @param {any} a @param {import("../exec/proc.mjs").RunCtx} [ctx] */
async function write(a, { signal, log } = {}) {
  const d = madeAutomation(a), project = a.project === undefined ? null : projectOf(spaceOf(a), a.project);
  if (d.error || (a.project !== undefined && !project)) return { ok: false, error: d.error ?? `no project ${a.project} in ${spaceOf(a)}` };
  const before = await seen(a, { signal });
  if (before.error) return { ok: false, error: before.error };
  const w = await ask(a, "automation.write", { key: a.key, owner: d.owner, agent: d.agent, title: d.title, when: d.when, text: project ? projectText(project, d.text) : d.text, deliver: false }, { signal });
  if (!w.ok) return w;
  log?.(before.found ? "automation written again" : "automation made");
  const was = before.found?.state;
  // One the owner turned off is written, and stays off (paused.mjs): made again, it comes on.
  const paused = isPaused(a.key);
  if (paused && !before.found) {
    const off = await ask(a, "automation.set", { chart: a.chart, agent: d.agent, owner: d.owner, key: a.key, state: "off" }, { signal });
    if (!off.ok) return off;
  }
  // One that was there keeps its state when it is written: it is turned on, as the step says.
  if (!paused && before.found && was !== "on") {
    const on = await ask(a, "automation.set", { chart: a.chart, agent: d.agent, owner: d.owner, key: a.key, state: "on" }, { signal });
    if (!on.ok) return on;
  }
  return { ok: true, made: !before.found, ...(was ? { was } : {}) };
}

export const madeEnable = {
  validate, probe,
  plan(a, p) {
    const d = madeAutomation(a), t = titleOf(a), name = d.title ?? a.key;
    const blocked = blockedOf(p, d);
    return {
      summary: t ? `Make the automation ${name} in the project ${t}` : `Make the automation ${name} of the main agent`,
      title: t ? say(`Turn on in ${t}: ${name}`, `Activer dans ${t} : ${name}`) : say(`Turn on: ${name}`, `Activer : ${name}`),
      body: !t ? say("The main agent runs it on its schedule.", "L'agent principal la lance à son horaire.") : say(
        `The agent ${d.agent ?? ""} runs it on its schedule, in the folder of ${t}, with the project's context.`,
        `L'agent ${d.agent ?? ""} la lance à son horaire, dans le dossier de ${t}, avec le contexte du projet.`),
      command: "", writes: WRITES, reversible: true,
      ...(p?.there ? { already: say("It is already there: it is written again as the chart has it, and turned on.", "Elle est déjà là : elle est réécrite comme le chart la donne, et activée.") } : {}),
      undo: { how: "auto", text: say("Undoing removes it, or puts back the state it had.", "Annuler la retire, ou remet l'état qu'elle avait.") },
      ...(blocked ? { blocked } : {}),
    };
  },
  run: write,
  async verify(a) { return { ok: (await seen(a)).found?.state === (isPaused(a.key) ? "off" : "on") }; },
  /** @param {any} a @param {any} [ctx] */
  async undo(a, { result, signal, log } = {}) {
    if (!result?.ok) return { ok: false, error: "nothing to undo" };
    if (result.made) return remove(a, { signal, log });
    if (result.was !== "off") return { ok: true };
    return ask(a, "automation.set", { chart: a.chart, key: a.key, state: "off" }, { signal });
  },
};

export const madeDisable = {
  validate, probe,
  plan(a, p) {
    const t = titleOf(a), name = p?.title ?? a.key;
    const blocked = blockedOf(p);
    return {
      summary: t ? `Remove the automation ${name} of the project ${t}` : `Remove the automation ${name} of the main agent`,
      title: t ? say(`Remove from ${t}: ${name}`, `Retirer de ${t} : ${name}`) : say(`Remove: ${name}`, `Retirer : ${name}`),
      body: say("The runtime stops running it and forgets it. The sessions of its past runs stay.", "Le runtime arrête de la lancer et l'oublie. Les sessions de ses lancements passés restent."),
      command: "", writes: WRITES, reversible: true,
      ...(p && !p.lacks && !p.error && !p.there ? { note: say("It is not there: nothing to do.", "Elle n'est pas là : rien à faire.") } : {}),
      undo: { how: "auto", text: say("Undoing makes it again, as the chart has it.", "Annuler la recrée, comme le chart la donne.") },
      ...(blocked ? { blocked } : {}),
    };
  },
  run: remove,
  async verify(a) { const s = await seen(a); return { ok: !s.error && !s.found }; },
  /** @param {any} a @param {any} [ctx] */
  undo: (a, { signal, log } = {}) => write(a, { signal, log }),
};

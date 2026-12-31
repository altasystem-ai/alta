// The one run engine (PLAN-V2 §1.2 point 8): plan (read only) → agreement → run. Setup, store and quest actions all
// register executors here (server/runs/registry.mjs, files in server/exec/).
//
//   plan(id, args)        capability, then support (409 before any probe), then the arguments (plain values only;
//                         a secret argument or a value that looks like a credential: 400 secret-in-args; the table's
//                         rules, core/runs/inputs.ts paramProblems; then the executor's own validate, which every
//                         executor must have), probe, plan card; returns a planId valid 5 minutes, for these
//                         arguments only, usable once. The card gains `undo` and, when the program is not installed,
//                         `missing` (what installs it, from the table's `installs`).
//   planStep(step, …)     the same from a quest step: the step's inputs and answers become the arguments through the
//                         core's own resolveArgs (core/runs/inputs.ts), on this host's system.
//   run(planId, agree)    the agreement must be explicit (with the secrets typed in the card, if any); a run starts
//                         only when no run going holds a target it needs (Locks, below); a structured journal (no argument values: an instruction to an agent may be private;
//                         a failed run's `error`, one cleaned line, and its `fails`, every line that failed);
//                         cancel through an AbortSignal; live `progress` for an executor that declares it: the phase
//                         going (an id of the card's `phases`, from the core's table) and the percentage of the whole
//                         run, counted here from the phases' weights (core/runs/card.ts phasePercent), never going back.
//   undo(runId)           for an executor with `undo: "auto"`: runs its `undo` with what its run kept in memory.
//   direct(id, args)      one click, no card: only an executor with `card: "none"` that writes nothing, or one whose
//                         caller shows what will be sent and takes the click as the agreement (/api/ask).
//
// An executor file: export default { id | ids, byId?, validate(args) → problems[], probe?(args, env) → { installed?,
// … }, plan(args, probe, env) → card, run(args, ctx) → result, undo?(args, ctx) → result, where?(args) → { space?,
// project? } (ids the journal keeps with the run) }, where ctx is { signal, run (the run's id),
// log(msg, data?), progress(phase, within?), person(fn), keep(state), state, env, secret(name), capture, card }. `progress` names
// the phase of the card going now and, optionally, how much of it is done (0 to 100); an unknown phase is ignored.
// `card` is the plan card the player agreed to, as the server made it (read only). `keep` holds what
// the undo needs, in memory only (never in the journal, never shown to the page); the undo gets it back as
// `ctx.state`. Argv is constant, never a shell.
//
// Secrets typed in the page (server/lib/secrets.mjs): the agreement's `secrets` ({ <input id or argument>: text }),
// only for an executor whose `secret.via` has "page" and only for its arguments of kind `secret` (else 400 `bad
// secrets`, the plan not spent). In memory only: the run reads each once as a Buffer, `ctx.secret(argument)`, and
// gives it to its program on standard input; never in the plan, its fingerprint, the run record, the journal or a
// response. The run's log, result and error are scrubbed (the value becomes •••), and every Buffer is zeroed when the
// run ends. On a hosted machine, only when the machine's public origin is HTTPS (`env.https`).
//
// Locks (RFC 0033): a run holds targets while it goes, only what it changes, so several actions go on at once. They come
// from the table's `lock` and the executor's `where(args)`: "machine" (absent `lock`: the runtime's setup and the
// machine's programs), "runtime", "programs", one thing of its own (`{ only: "tool" }`: "tool:claude"), "all", and
// "space:<id>" or "project:<space>/<id>" when `where` names one ("project" holds that one alone). Two targets clash when
// they are the same, when one holds the other ("all", or "machine" and one of its two parts), or when one is a space and
// the other a project of that space. A run whose targets clash with those of a run going is refused (409, the run going
// and its title named) and its plan stays valid: the page says what it waits for and agrees again with the same plan.
// A wait for a person holds nothing: the executor waits inside `ctx.person(fn)`, which gives the targets back for the time
// of `fn` and takes them again after it, in its turn. A run that waits for a person (`ctx.person`, or a sign-in) and that
// no page reads gives way to the same action started again, and is stopped by itself after ABANDON_MS. A lock decides
// when a run may start, never whether it needs the owner's yes.
//
// Recordings (executors with `capture: "audio"`): attach(planId, capture) joins what the page recorded (a checked WAV
// file, server/lib/audio.mjs) to a plan before its agreement. The run gets it as `ctx.capture` ({ file, bytes,
// seconds }); an executor whose `needsCapture(args)` says so does not start without one (409). The file is deleted
// when the run ends (ok, failed or cancelled), when another recording replaces it, and when the plan expires.
// A result's `once` field (what was heard) is shown in the first view of the finished run, then forgotten.

import { randomBytes, createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { appendFile, mkdir } from "node:fs/promises";
import * as nodeModule from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { EXECUTORS, executorInfo, unsupported } from "./registry.mjs";
import { discard } from "../lib/audio.mjs";
import { SecretHolder, takeSecrets } from "../lib/secrets.mjs";
import { windowOpen } from "../exec/terminal.mjs";
import { cleanLine } from "../exec/proc.mjs";
import { jobState } from "../lib/jobs.mjs";
import { count, RUN_EVENTS } from "../lib/telemetry.mjs";
import { turnedOff } from "../lib/caps.mjs";

// The core's TypeScript is read by Node itself (type stripping). Its relative imports name no extension (the bundler's
// rule): this hook adds `.ts` for them, and only for a module of core/ that imports another one.
const CORE = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "core");
const CORE_URL = pathToFileURL(CORE).href;
if (typeof nodeModule.registerHooks === "function" && !globalThis.__worldCoreHook) {
  globalThis.__worldCoreHook = true;
  nodeModule.registerHooks({
    resolve(spec, ctx, next) {
      if (spec.startsWith(".") && !/\.[cm]?[jt]s$/.test(spec) && ctx.parentURL?.startsWith(CORE_URL) && ctx.parentURL.endsWith(".ts")) {
        try { return next(spec + ".ts", ctx); } catch { /* no such .ts file: resolved as written below */ }
      }
      return next(spec, ctx);
    },
  });
}
const { paramProblems, resolveArgs, looksSecret, looksCredential, isInputRef, isAnswerRef } = await import(pathToFileURL(join(CORE, "runs", "inputs.ts")).href);
const { pick } = await import(pathToFileURL(join(CORE, "platform", "platform.ts")).href);
const { executorPhases } = await import(pathToFileURL(join(CORE, "runs", "executors.ts")).href);
const { phasePercent } = await import(pathToFileURL(join(CORE, "runs", "card.ts")).href);

/** The id of the runtime the machine is bound to, or undefined (read late: server/runtimes imports the run engine's neighbours). */
async function boundRuntimeId() {
  try { return (await import("../runtimes/index.mjs")).boundRuntime() ?? undefined; } catch { return undefined; }
}

const EXEC_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "exec");
export const PLAN_TTL_MS = 5 * 60 * 1000;
const KEEP_RUNS = 50;
/** How long a sign-in in the way may go unread before it is stopped, and how long its program has to stop. */
const UNREAD_MS = 5000, STOP_MS = 10_000;
/** How long a run that waits for a person goes on with no page reading it, when nothing else needs its place. */
const ABANDON_MS = 10 * 60 * 1000;
/** Executors whose caller shows the player exactly what goes out and takes their click as the agreement. */
const SHOWN_BY_CALLER = new Set(["agent.message"]);

const err = (status, error, extra = {}) => Object.assign(new Error(error), { status, body: { error, ...extra } });
/** A capability the owner did not turn on: 403 `turned off` (server/lib/caps.mjs). */
const off = cap => { const { error, ...rest } = turnedOff(cap); return err(403, error, rest); };
const digest = (id, args) => createHash("sha256").update(JSON.stringify([id, args ?? {}])).digest("hex");
const plain = v => v !== null && typeof v === "object" && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype;
const isSecretSpec = s => !!s && !Array.isArray(s) && typeof s === "object" && s.kind === "secret";
const TARGET_ID = /^[a-z][a-z0-9-]{1,31}$/;

/** Where a run acts, when the executor says it (`where(args)`): the ids of a space and a project, never another value. */
function whereOf(ex, args) {
  try {
    const w = typeof ex?.where === "function" ? ex.where(args) : null;
    return Object.fromEntries(Object.entries(w ?? {}).filter(([k, v]) => (k === "space" || k === "project") && typeof v === "string" && TARGET_ID.test(v)));
  } catch { return {}; }
}

/** The targets a run holds (RFC 0033), from the table's `lock`, its arguments and what `where` names. */
export function targetsOf(info, where, args) {
  const { lock } = info;
  if (lock === "none" || lock === "all") return lock === "all" ? ["all"] : [];
  const named = where.space && where.project ? `project:${where.space}/${where.project}` : where.space ? `space:${where.space}` : null;
  if (lock === "project" && named?.startsWith("project:")) return [named];
  const only = lock?.only, value = only ? args?.[only] : undefined;
  const held = only ? (value === undefined ? only : `${only}:${value}`) : lock === "runtime" || lock === "programs" ? lock : "machine";
  return named ? [held, named] : [held];
}

/**
 * Whether a run going on acts on what a new plan names: every closed-list argument of the executor (which tool, which
 * mind, which channel) is the same. Free text (a request) is not what is acted on, so a run of the same executor on the
 * same targets with another text is still the one to follow.
 */
export function sameSubject(info, a, b) {
  return Object.entries(info?.args ?? {}).every(([k, spec]) =>
    !(Array.isArray(spec) || spec?.kind === "choice") || (a?.[k] ?? null) === (b?.[k] ?? null));
}

/** Two targets clash: the same, one that holds the other, or a space and a project of that space. */
export function clash(a, b) {
  const inSpace = (s, p) => s.startsWith("space:") && p.startsWith(`project:${s.slice(6)}/`);
  const partOf = (m, p) => m === "all" || (m === "machine" && (p === "runtime" || p === "programs"));
  return a === b || partOf(a, b) || partOf(b, a) || inSpace(a, b) || inSpace(b, a);
}

/** What the card says about undoing, from the table (and the executor's own command when it gives one). */
function undoOf(info, card) {
  const how = info.undo ?? "none";
  const command = how === "command" && typeof card?.undo?.command === "string" ? card.undo.command : undefined;
  const text = {
    auto: { en: "Alta can undo this: an Undo button appears once it is done.", fr: "Alta peut l'annuler : un bouton Annuler apparaît une fois que c'est fait." },
    archive: { en: "Alta can undo this: an Undo button appears once it is done. What it made goes to the archive (~/.local/share/archive/), never deleted.", fr: "Alta peut l'annuler : un bouton Annuler apparaît une fois que c'est fait. Ce qu'il a créé part aux archives (~/.local/share/archive/), jamais effacé." },
    command: command
      ? { en: `To undo it later, run: ${command}`, fr: `Pour revenir en arrière plus tard, lancer : ${command}` }
      // No command to show: the executor's own words on the way back (workflow.remove: add the chart again), else the
      // general ones.
      : (typeof card?.undo?.text?.en === "string" && typeof card.undo.text.fr === "string" ? { en: card.undo.text.en, fr: card.undo.text.fr }
        : { en: "It can be undone later with a command, shown when it is done.", fr: "On peut revenir en arrière plus tard avec une commande, montrée une fois que c'est fait." }),
    none: info.writes
      ? { en: "This cannot be undone by Alta.", fr: "Alta ne peut pas l'annuler." }
      : { en: "Nothing to undo: this changes nothing.", fr: "Rien à annuler : ça ne change rien." },
  }[how];
  return { how, ...(command ? { command } : {}), text };
}

/** What installs the missing program (the table's `installs`), as the card's "Install it first". */
function missingOf(info, args) {
  const i = info.installs;
  if (!i) return { text: { en: "A program this needs is not installed on this machine.", fr: "Un programme dont ça a besoin n'est pas installé sur cette machine." } };
  if (i.workflow) return { workflow: i.workflow, executor: "workflow.install", args: { id: i.workflow },
    text: { en: `The module ${i.workflow} is not installed yet: it needs installing first.`, fr: `Le module ${i.workflow} n'est pas encore installé : il faut d'abord l'installer.` } };
  const pkg = i.pkg ?? args?.[i.pkgArg];
  // An argument value that no package of pkg.install installs (a sign-in tool such as gh): said in words only.
  const known = executorInfo("pkg.install")?.args?.pkg ?? [];
  if (!known.includes(pkg)) return { text: { en: `${pkg} is not installed on this machine: it needs installing first.`, fr: `${pkg} n'est pas installé sur cette machine : il faut d'abord l'installer.` } };
  return { pkg, executor: "pkg.install", args: { pkg },
    text: { en: `${pkg} is not installed on this machine: it needs installing first.`, fr: `${pkg} n'est pas installé sur cette machine : il faut d'abord l'installer.` } };
}

/**
 * An engine with its own state (one per server; tests make their own). `env`: { caps, host, now?, journal?, execDir?,
 * onStart?({ executor, tag }), onEnd?({ executor, state, writes, args?, tag?, job? }) }: `onEnd` is told each run that ended
 * (`args`, never a secret, when it ended well),
 * whatever its end. `tag` is what the caller attached to a plan (`plan(…, { tag })`, `planStep(…, { tag })`): opaque
 * here, handed back as its run starts (`onStart`, only for a tagged plan) and ends; `job` is the id of the job a run
 * that ended well left going. A `tag` that is a function is asked for when the plan is agreed to.
 */
/**
 * A run in memory. `args`, `kept` and `secrets` never reach the view or the journal.
 * @typedef {{
 *   id: string, executor: string, title?: any, state: string, startedAt: string, endedAt?: string, log: any[], ac: AbortController,
 *   args: any, targets: string[], person?: boolean, undoOf?: string, undo?: { how: string, can: boolean, by?: string },
 *   result?: any, once?: any, progress?: { phase: string, percent: number, at: string }, live?: any, kept?: any,
 *   onInput?: ((buf: Buffer) => any) | null, secrets?: SecretHolder, reads?: number,
 * }} Run
 */

export function createEngine(env) {
  const now = () => (env.now ? env.now() : Date.now());
  const iso = () => new Date(now()).toISOString();
  const execDir = env.execDir ?? EXEC_DIR;
  const plans = new Map();
  const runs = new Map();
  /** The runs going, each with the targets it holds (`targets`). */
  const active = new Set();
  /** The run going that holds a target clashing with one of `targets`, and that target of ours; or null. */
  function holder(targets, info, args, self) {
    for (const r of active) {
      if (r === self) continue;
      // Waiting for a person: it holds nothing, but the same action a second time would undo what that person is doing.
      if (r.person) { if (!self && r.executor === info.id && sameSubject(info, r.args, args) && targets.length) return { r, target: targets[0] }; continue; }
      const t = targets.find(x => r.targets.some(y => clash(x, y)));
      if (t) return { r, target: t };
    }
    return null;
  }
  // Which action is in the way, in the words of its own card: the page says it while it waits.
  const busy = h => err(409, "a run is already going", { run: h.r.id, target: h.target, executor: h.r.executor, ...(h.r.title ? { title: h.r.title } : {}) });
  /** A run nobody but a person can bring to its end: a sign-in, or a wait inside `ctx.person` (a QR code to scan). */
  const waitsForPerson = r => !!executorInfo(r.executor)?.asks || !!r.person;
  const abandon = r => { r.log.push({ at: iso(), msg: "stopped: no page shows this action any more" }); r.ac.abort(); };
  /**
   * A run that waits for a person (`waitsForPerson`) and that no page reads any more: nobody can finish it, so it is
   * stopped and its targets are free. A page that shows it reads it every second (`get`); one read while this waits
   * keeps its place. False: what holds the target is another action, or one somebody has in front of them.
   */
  async function gaveWay({ r }) {
    if (!waitsForPerson(r)) return false;
    const reads = r.reads ?? 0;
    for (const until = Date.now() + (env.unreadMs ?? UNREAD_MS); active.has(r) && Date.now() < until;) {
      if ((r.reads ?? 0) !== reads) return false;
      await new Promise(ok => setTimeout(ok, 100));
    }
    if (active.has(r)) abandon(r);
    for (const until = Date.now() + STOP_MS; active.has(r) && Date.now() < until;) await new Promise(ok => setTimeout(ok, 50));
    return !active.has(r);
  }
  const cache = new Map();

  async function load(info) {
    if (cache.has(info.id)) return cache.get(info.id);
    const file = join(execDir, info.file);
    const ex = existsSync(file) ? (await import(pathToFileURL(file).href)).default : null;
    // One file may carry several executors (automation.enable and .disable): it lists them in `ids`, and may give each
    // its own object in `byId`.
    const one = !ex ? null : ex.id === info.id ? ex : ex.ids?.includes(info.id) ? (ex.byId?.[info.id] ?? ex) : null;
    cache.set(info.id, one);
    return one;
  }

  async function journal(entry) {
    if (!env.journal) return;
    try { await mkdir(dirname(env.journal), { recursive: true, mode: 0o700 }); await appendFile(env.journal, JSON.stringify(entry) + "\n", { mode: 0o600 }); } catch { /* the journal is best effort: a run never fails for it */ }
  }

  /** The executors of this build and whether they are active here. */
  function list() {
    return EXECUTORS.map(i => ({ id: i.id, cap: i.cap, writes: i.writes, card: i.card ?? "plan", undo: i.undo ?? "none", progress: !!i.progress,
      present: existsSync(join(execDir, i.file)), capOn: !i.cap || !!env.caps[i.cap], unsupported: unsupported(i, env.host) }));
  }

  /**
   * Capability, support, no secret in the arguments (when given), then presence: the first three before any file is
   * read or program probed.
   */
  async function admit(id, args) {
    const info = executorInfo(id);
    if (!info) throw err(404, "unknown executor");
    if (info.cap && !env.caps[info.cap]) throw off(info.cap);
    const u = unsupported(info, env.host);
    if (u) throw err(409, "unsupported", u);
    if (args !== undefined) noSecret(info, args);
    const ex = await load(info);
    if (!ex) throw err(404, "not in this version", { executor: id });
    if (typeof ex.validate !== "function" || typeof ex.plan !== "function" || typeof ex.run !== "function") throw err(500, "executor without validate, plan or run", { executor: id });
    return { info, ex };
  }

  /** An object of arguments that names no secret argument and holds nothing that looks like a credential. */
  function noSecret(info, args) {
    if (!plain(args)) throw err(400, "bad arguments", { problems: ["args must be an object of plain values"] });
    const spec = info.args ?? {};
    // A message to the player's own agent is free text the player wrote: it may say "password" or quote a key on
    // purpose, and it goes to their agent only. The credential look-alike guard is for the arguments of executors.
    const freeText = info.id === "agent.message";
    // A text argument a person wrote for a program (`prose`, the request of project.run): only a value shaped like a
    // credential is refused there, not a word about one.
    const prose = k => !!spec[k] && !Array.isArray(spec[k]) && spec[k].prose === true;
    const secret = Object.entries(args).filter(([k, v]) => isSecretSpec(spec[k]) || (!freeText && (prose(k) ? looksCredential(v) : looksSecret(v)))).map(([k]) => k);
    if (secret.length) throw err(400, "secret-in-args", { problems: secret.map(k => `${k}: a secret never travels in args`) });
  }

  /** The arguments, after noSecret: plain values; the table's rules; the executor's own rules. */
  function checkArgs(info, ex, args) {
    const refs = Object.entries(args).filter(([, v]) => v !== null && typeof v === "object").map(([k, v]) =>
      isInputRef(v) || isAnswerRef(v) ? `${k}: a reference must be resolved before the plan` : `${k} must be text, a number or true/false`);
    if (refs.length) throw err(400, "bad arguments", { problems: refs });
    // The table's rules and the executor's own can say the same thing: said once.
    const problems = [...new Set([...paramProblems(info.id, args), ...(ex.validate(args) ?? [])])];
    if (problems.length) throw err(400, "bad arguments", { problems });
  }

  /** Forgets expired plans, and deletes the recordings they hold: they are gone when it returns. */
  async function sweep() {
    const old = [...plans].filter(([, p]) => now() > p.expiresAt);
    for (const [k] of old) plans.delete(k);
    await Promise.all(old.map(([, p]) => discard(p.capture)));
  }

  /**
   * Joins a recording (a file already checked and written by the capture route) to a plan that records, before its
   * agreement. A second recording replaces the first, whose file is deleted. On a refusal the file is deleted too.
   */
  async function attach(planId, capture) {
    await sweep();
    const p = plans.get(String(planId));
    try {
      if (!p) throw err(404, "unknown plan");
      if (p.used) throw err(409, "plan already used");
      const info = executorInfo(p.id);
      if (info.capture !== "audio") throw err(409, "this action records nothing", { executor: p.id });
      if (info.cap && !env.caps[info.cap]) throw off(info.cap);
      const u = unsupported(info, env.host);
      if (u) throw err(409, "unsupported", u);
    } catch (e) { await discard(capture); throw e; }
    const old = p.capture;
    p.capture = capture;
    if (old && old.file !== capture?.file) await discard(old);
    return { planId: String(planId), executor: p.id, recorded: { seconds: capture.seconds, bytes: capture.bytes } };
  }

  /**
   * @param {string} id
   * @param {any} [args]
   * @param {object} [extra] fields added to the answer
   * @param {{ secretInputs?: any, tag?: any, since?: number | null }} [opts]
   */
  async function plan(id, args = {}, extra = {}, { secretInputs = null, tag = null, since = null } = {}) {
    await sweep();
    const { info, ex } = await admit(id, args);
    checkArgs(info, ex, args);
    const probe = ex.probe ? await ex.probe(args, env) : null;
    const card = { ...(await ex.plan(args, probe, env)) };
    delete card.following;
    // The same executor already going on the same targets (its run, or the job it left going): the page follows it,
    // never a silent card. The team of another project is another run, and so is the sign-in of another tool.
    const targets = targetsOf(info, whereOf(ex, args), args).join(" ");
    const same = [...runs.values()].reverse().find(r => r.executor === id && !r.undoOf && r.targets.join(" ") === targets && sameSubject(info, r.args, args) &&
      (r.state === "running" || (r.state === "ok" && r.result?.job && jobState(r.result.job)?.running)));
    // `since` (ms): the caller read the machine then, so a run of this very action that ended well after it is not in what
    // the caller read. It is followed too, never played a second time.
    const ended = since === null ? null : [...runs.values()].reverse().find(r => r.executor === id && !r.undoOf && r.state === "ok" && Date.parse(r.endedAt ?? "") >= since && isDeepStrictEqual(r.args, args));
    if (same ?? ended) card.following = (same ?? ended)?.id;
    card.undo = undoOf(info, card);
    // The milestones of the run come from the table, never from the executor's own card.
    delete card.phases;
    // A phase about the runtime says the bound runtime's name (its manifest's title).
    const phases = info.progress ? executorPhases(info.id, args, undefined, await boundRuntimeId()) : undefined;
    if (phases) card.phases = phases;
    // A missing prerequisite: said by the probe (`missing: true`), or `installed: false` from an executor whose table row
    // names what installs its program. For an executor without `installs` (pkg.install, app.open), `installed` is about
    // its own target and stays on the card for the executor to read.
    const missing = probe && (probe.missing === true || (probe.installed === false && info.installs)) ? missingOf(info, args) : null;
    if (missing) card.missing = missing;
    const planId = randomBytes(18).toString("base64url");
    const expiresAt = now() + PLAN_TTL_MS;
    // `secretInputs`: which input of the step feeds each secret argument (a plan from a step); never a value.
    plans.set(planId, { id, args, card, digest: digest(id, args), expiresAt, used: false, missing: !!missing, secretInputs, tag,
      ways: Array.isArray(card.ways) ? card.ways.filter(w => typeof w === "string") : [] });
    return { planId, executor: id, card, expiresAt: new Date(expiresAt).toISOString(), ...extra };
  }

  /**
   * The plan of a quest step (alta.game/0.3): `values` are what the player typed in the step's form (by input id),
   * `answers` the save's answers. A secret input's value never comes here: it goes with the agreement.
   * @param {any} step
   * @param {any} [values]
   * @param {any} [answers]
   * @param {{ tag?: any, since?: number | null }} [opts]
   */
  async function planStep(step, values = {}, answers = {}, { tag = null, since = null } = {}) {
    if (!plain(values)) throw err(400, "bad inputs", { problems: ["values must be an object"] });
    const spec = pick(step?.run ?? null, env.host.os);
    if (!spec?.do) throw err(409, "unsupported", { reason: "os", detail: `this step has nothing to run on ${env.host.os}` });
    const secretInputs = new Set((step.inputs ?? []).filter(i => i?.kind === "secret").map(i => i.id));
    const sent = Object.keys(values).filter(k => secretInputs.has(k) && values[k] !== undefined && values[k] !== null && values[k] !== "");
    if (sent.length) throw err(400, "secret-in-args", { problems: sent.map(k => `${k}: a secret goes with the agreement, never in a plan`) });
    await admit(spec.do); // capability and support first, as for any plan
    const r = resolveArgs(step, env.host.os, values, answers);
    if (r.problems.length) throw err(400, "bad inputs", { problems: r.problems });
    return plan(spec.do, r.args, { secretIds: r.secretIds, saves: r.saves }, { secretInputs: r.secretParams ?? {}, tag, since });
  }

  /** Undone, or being undone (an undo that failed or was cancelled may be tried again). */
  const undone = r => {
    const u = r.undo?.by ? runs.get(r.undo.by) : null;
    return !!r.undo?.by && !(u && (u.state === "failed" || u.state === "cancelled"));
  };
  // `once`: what a run gives the page a single time (what was heard); handed over in the first view after the run ends.
  const onceOf = r => {
    if (r.state === "running" || !r.once) return {};
    const o = r.once; r.once = null;
    return o;
  };
  // A run that left a job going (`job`, an id, ../lib/jobs.mjs): `running` while it goes; once it ended badly, the
  // run reads as failed with the job's own words, so the page shows the normal failure card.
  const jobOf = r => {
    const j = r.state === "ok" && r.result?.job ? jobState(r.result.job) : undefined;
    if (!j) return { state: r.state, extra: {} };
    if (j.running) return { state: r.state, extra: { running: true } };
    if (j.lost) return { state: r.state, extra: { running: false, lost: true } };
    return j.ok ? { state: r.state, extra: { running: false } } : { state: "failed", extra: { running: false, ok: false, error: j.error ?? "the install stopped" } };
  };
  const view = r => r && viewOf(r, jobOf(r));
  const viewOf = (r, job) => ({
    id: r.id, executor: r.executor, state: job.state, startedAt: r.startedAt, endedAt: r.endedAt, log: r.log,
    // A run that opened a Terminal window (`window`, an id): whether its program still runs, read at each view.
    result: r.result && { ...r.result, ...onceOf(r), ...(r.result.window ? { windowOpen: windowOpen(r.result.window) } : {}), ...job.extra },
    ...(r.progress ? { progress: r.progress } : {}),
    // What a run going shows the player besides its log (a sign-in link, a device code, whether it waits for a
    // code): never in the log or the journal, and gone once the run ended.
    ...(r.live && r.state === "running" ? { live: r.live } : {}),
    ...(r.undoOf ? { undoOf: r.undoOf } : {}),
    ...(r.undo ? { undo: { how: r.undo.how, available: (r.undo.how === "auto" || r.undo.how === "archive") && r.state === "ok" && !!r.undo.can && !undone(r), ...(r.undo.by ? { by: r.undo.by } : {}) } } : {}),
  });

  /**
   * Starts a run record and its work; `work(ctx)` returns the result.
   * @param {import("./registry.mjs").ExecutorInfo} info
   * @param {any} ex
   * @param {any} args
   * @param {(ctx: any) => any} work
   * @param {{ wait?: boolean, undoOf?: string, secrets?: SecretHolder, way?: string, card?: any, tag?: any }} [opts]
   * @returns {Promise<{ r: Run, done: Promise<void> }>}
   */
  async function start(info, ex, args, work, { wait, undoOf: of, secrets = new SecretHolder(), way, card, tag = null } = {}) {
    // Where it acted (ids only) and what it holds while it goes: checked and taken with no wait in between.
    const where = whereOf(ex, args);
    const targets = targetsOf(info, where, args);
    let h;
    while ((h = holder(targets, info, args)) && await gaveWay(h));
    if (h) { secrets.zero(); throw busy(h); }
    const ac = new AbortController();
    // `args` and `kept` stay in memory for the undo: never in the view or the journal.
    /** @type {Run} */
    const r = { id: randomBytes(12).toString("base64url"), executor: info.id, state: "running", startedAt: iso(), log: [], ac, args, targets,
      ...(card?.title ? { title: card.title } : {}),
      ...(of ? { undoOf: of } : { undo: { how: info.undo ?? "none", can: typeof ex.undo === "function" } }) };
    runs.set(r.id, r);
    // The holder stays reachable for what the player types while the run goes (input()): scrubbed and zeroed with the rest.
    Object.defineProperty(r, "secrets", { value: secrets, enumerable: false });
    active.add(r);
    // Left by its page with nothing else asking for its place: stopped all the same, once nobody read it for a while.
    const abandonMs = env.abandonMs ?? ABANDON_MS;
    let reads = 0, readAt = Date.now();
    const watch = setInterval(() => {
      if ((r.reads ?? 0) !== reads || !waitsForPerson(r)) { reads = r.reads ?? 0; readAt = Date.now(); return; }
      if (Date.now() - readAt >= abandonMs) { clearInterval(watch); abandon(r); }
    }, Math.min(30_000, Math.max(10, abandonMs / 4)));
    watch.unref?.();
    const ctx = {
      signal: ac.signal, env, run: r.id,
      log: (msg, data) => { r.log.push({ at: iso(), msg: secrets.scrub(String(msg)).slice(0, 300), ...(data ? { data: secrets.scrub(data) } : {}) }); },
      // The phase going now and how much of it is done: the percentage of the whole run, never going back.
      progress: (phase, within = 0) => {
        const p = typeof phase === "string" ? phasePercent(card?.phases ?? [], phase, Number(within)) : null;
        if (p === null) return;
        r.progress = { phase, percent: Math.max(r.progress?.percent ?? 0, p), at: iso() };
      },
      // The card the player agreed to (read only): what the run said it would do, such as a name it chose then.
      card: card ? structuredClone(card) : undefined,
      // What the undo needs (an old value): in memory only, never in the journal or the view.
      keep: state => { r.kept = state; },
      // The secret of an argument, once, as a Buffer the executor zeroes after use (null when none was given).
      secret: name => secrets.get(name),
      // What the page shows while the run goes (a plain object of short texts): replaced whole at each call, scrubbed.
      live: state => { r.live = state && typeof state === "object" ? secrets.scrub(state) : undefined; },
      // A wait for a person: the run's targets are free for the time of `fn`, and taken again after it, in its turn.
      person: async fn => {
        r.person = true;
        try { return await fn(); } finally {
          for (let said = false; holder(targets, info, args, r) && !ac.signal.aborted; await new Promise(ok => setTimeout(ok, 100))) {
            if (!said) { said = true; ctx.log("waiting for another action to end"); }
          }
          r.person = false;
        }
      },
      // An executor whose row says `asks` takes what the player types while it runs: `fn(buffer)` gets a Buffer it
      // zeroes after use, and answers { ok } or { ok: false, error }. One handler at a time.
      onInput: fn => { r.onInput = typeof fn === "function" ? fn : null; },
      way,
    };
    await journal({ at: r.startedAt, run: r.id, executor: r.executor, ...where, event: of ? "undo-start" : "start" });
    try { if (tag) env.onStart?.({ executor: r.executor, tag }); } catch { /* the caller's hook never stops a run */ }
    const done = (async () => {
      try {
        r.result = secrets.scrub(await work(ctx));
        if (r.result && typeof r.result === "object" && r.result.once && typeof r.result.once === "object") {
          const { once, ...rest } = r.result;
          r.once = once; r.result = rest;
        }
        r.state = ac.signal.aborted ? "cancelled" : r.result?.ok === false ? "failed" : "ok";
      } catch (e) {
        r.state = ac.signal.aborted ? "cancelled" : "failed";
        r.result = { ok: false, error: secrets.scrub(String(e?.message ?? e)).slice(0, 300) };
      } finally {
        clearInterval(watch);
        secrets.zero();
        r.onInput = null; r.live = undefined;
        r.endedAt = iso();
        // Ended well: the last phase, at 100. Not while a job it left goes on (its own progress keeps coming).
        const going = !!(r.result?.job && r.result.running !== false && jobState(r.result.job)?.running);
        const last = card?.phases?.at(-1)?.id;
        if (r.state === "ok" && info.progress && last && !going) r.progress = { phase: last, percent: 100, at: iso() };
        if (r.state === "ok" && !of && Object.hasOwn(RUN_EVENTS, r.executor)) count(RUN_EVENTS[r.executor]);
        active.delete(r);
        // A failed run's reason (its result's `error`, scrubbed, one cleaned line of 300 characters at most): what an
        // owner reads afterwards to know why it stopped.
        const why = r.state === "failed" && typeof r.result?.error === "string" ? cleanLine(r.result.error) : null;
        // A step of several checks says each one that failed (`fails` of its result): kept too, since the run is forgotten.
        const fails = r.state === "failed" && Array.isArray(r.result?.fails) ? r.result.fails.slice(0, 12).map(f => cleanLine([f?.where, f?.text].filter(Boolean).join(": "))).filter(Boolean) : [];
        await journal({ at: r.endedAt, run: r.id, executor: r.executor, ...where, event: of ? "undo-end" : "end", state: r.state, ...(why ? { error: why } : {}), ...(fails.length ? { fails } : {}) });
        // What the server does once a run ended (the machine's document computed again): it never fails the run.
        // `tag`: what the caller attached to the plan (a chart's part step), with the run's result (scrubbed) when it
        // ended well; `error`: why it failed; `job`: the job the run left going, if any.
        try { env.onEnd?.({ executor: r.executor, state: r.state, writes: !!info.writes, ...(why ? { error: why } : {}), ...(r.state === "ok" && !r.undoOf ? { args: r.args } : {}), ...(tag ? { tag, ...(r.state === "ok" ? { result: r.result } : {}) } : {}), ...(r.state === "ok" && r.result?.job ? { job: r.result.job } : {}) }); } catch { /* the caller's hook never fails a run */ }
        // The runs that ended first are forgotten, never one that still runs (its page and its cancel need it) nor this one.
        runs.delete(r.id); runs.set(r.id, r);
        for (const [k, old] of [...runs].slice(0, Math.max(0, runs.size - KEEP_RUNS))) if (!active.has(old)) runs.delete(k);
      }
    })();
    if (wait) await done;
    return { r, done };
  }

  /**
   * Starts the run of a plan. `wait`: resolve with the finished run (used by /api/ask).
   * @param {string} planId
   * @param {{ agree?: boolean, executor?: string, wait?: boolean, secrets?: any, way?: string | null, agreed?: () => Promise<void> }} [opts]
   */
  async function run(planId, { agree, executor, wait = false, secrets, way, agreed } = {}) {
    const p = plans.get(String(planId));
    if (!p) throw err(404, "unknown plan");
    if (p.used) throw err(409, "plan already used");
    if (now() > p.expiresAt) { plans.delete(String(planId)); await discard(p.capture); throw err(410, "plan expired"); }
    if (executor !== undefined && executor !== p.id) throw err(409, "plan of another executor");
    if (agree !== true) throw err(400, "the agreement is required");
    if (digest(p.id, p.args) !== p.digest) throw err(409, "plan changed");
    // A card that says it can never run as asked (`unsupported`): the step is Unsupported, the run is not started.
    if (p.card?.unsupported) throw err(409, "unsupported", { reason: "provider", detail: String(p.card.unsupported.en ?? "").slice(0, 200) });
    if (p.missing) throw err(409, "missing", { problems: ["a program this needs is not installed: install it first, then plan again"] });
    // `way`: one of the ways the card offered (`ways`), when the player picked another than the first.
    if (way !== undefined && way !== null && !(typeof way === "string" && (p.ways ?? []).includes(way))) throw err(400, "bad way", { problems: ["way must be one the card offers"] });
    const info = executorInfo(p.id), ex = await load(info);
    // `agreed`: what the caller writes with this agreement, once nothing here refuses the plan. It may refuse it itself.
    await agreed?.();
    const targets = targetsOf(info, whereOf(ex, p.args), p.args);
    let h;
    while ((h = holder(targets, info, p.args)) && await gaveWay(h));
    // Agreed to and waiting for its turn: the plan stays valid while the page asks again with it.
    if (h) { p.expiresAt = Math.max(p.expiresAt, now() + PLAN_TTL_MS); throw busy(h); }
    if (p.used) throw err(409, "plan already used");
    if (!p.capture && typeof ex.needsCapture === "function" && ex.needsCapture(p.args)) throw err(409, "nothing recorded", { problems: ["record first, then agree"] });
    // The secrets last: checked, then held as Buffers from here to the end of the run (zeroed by start()).
    if (secrets !== undefined && secrets !== null && env.host.mode === "hosted" && env.https !== true) {
      throw err(400, "bad secrets", { problems: ["a secret is only taken over HTTPS"] });
    }
    const held = takeSecrets(info, secrets, p.secretInputs);
    p.used = true;
    const capture = p.capture ?? null;
    p.capture = null;
    // The recording lives as long as its run: deleted when it ends, whatever the end.
    const { r } = await start(info, ex, p.args, async ctx => { try { return await ex.run(p.args, { ...ctx, capture }); } finally { await discard(capture); } }, { wait, secrets: held, way: way ?? undefined, card: p.card, tag: typeof p.tag === "function" ? p.tag() : p.tag });
    return view(r);
  }

  /**
   * Secrets typed in the page, checked before the agreement by the executor's own `checkSecret` (channel.connect: a
   * bot's token asked to its service). Read only: nothing is planned, run, stored or journaled. The same rules as an
   * agreement's secrets (takeSecrets, HTTPS on a hosted machine); each Buffer is zeroed at the end. The answer says
   * by name what the check found, scrubbed of the values.
   * @param {string} id
   * @param {any} args
   * @param {any} secrets
   */
  async function checkSecrets(id, args = {}, secrets = undefined) {
    const { info, ex } = await admit(id, args);
    checkArgs(info, ex, args);
    if (typeof ex.checkSecret !== "function") throw err(409, "this action checks no secret", { executor: id });
    if (env.host.mode === "hosted" && env.https !== true) throw err(400, "bad secrets", { problems: ["a secret is only taken over HTTPS"] });
    const held = takeSecrets(info, secrets);
    try {
      const names = held.names();
      if (!names.length) throw err(400, "bad secrets", { problems: ["no secret to check"] });
      const said = await Promise.all(names.map(async k => [k, (await ex.checkSecret(args, k, held.get(k), {})) ?? { answer: "unchecked" }]));
      return { answers: held.scrub(Object.fromEntries(said)) };
    } finally { held.zero(); }
  }

  /**
   * What the player types while a run goes (an executor whose row says `asks: "code"`): the code a sign-in page
   * showed. A secret (AGENTS.md §2): one line of text, 4096 bytes at most, over HTTPS on a hosted machine; held as a
   * Buffer, scrubbed from everything the run shows, handed once to the run, zeroed when the run ends. Never in the
   * journal, the log or a response. The text is dropped from the request body as soon as its Buffer exists.
   */
  async function input(id, body) {
    const drop = () => { if (body && typeof body === "object") body.code = null; };
    const r = runs.get(String(id ?? ""));
    if (!r) { drop(); throw err(404, "unknown run"); }
    const info = executorInfo(r.executor);
    if (!info?.asks) { drop(); throw err(409, "this action asks nothing"); }
    if (r.state !== "running" || !r.onInput) { drop(); throw err(409, "not waiting for a code"); }
    if (env.host.mode === "hosted" && env.https !== true) { drop(); throw err(400, "bad secrets", { problems: ["a secret is only taken over HTTPS"] }); }
    const v = body?.code;
    const n = typeof v === "string" ? Buffer.byteLength(v, "utf8") : 0;
    // One line: a line break would hand the program a second answer.
    if (typeof v !== "string" || !v.trim() || n > 4096 || /[\u0000-\u001f\u007f]/.test(v)) { drop(); throw err(400, "bad secrets", { problems: ["code: one line of text, 4096 bytes at most"] }); }
    const buf = Buffer.from(v.trim(), "utf8");
    drop();
    r.secrets.add("code", buf);
    const res = await r.onInput(Buffer.from(buf));
    r.log.push({ at: iso(), msg: res?.ok === false ? "the code was not handed over" : "code handed to the program" });
    return { ...view(r), accepted: res?.ok !== false, ...(res?.ok === false && res.error ? { error: r.secrets.scrub(String(res.error)).slice(0, 200) } : {}) };
  }

  /**
   * Undoes a finished run of an executor with `undo: "auto"`, with what its run kept.
   * @param {string} id
   * @param {{ wait?: boolean }} [opts]
   */
  async function undo(id, { wait = false } = {}) {
    const r = runs.get(String(id));
    if (!r || r.undoOf) throw err(404, "unknown run");
    const info = executorInfo(r.executor);
    if ((info.undo !== "auto" && info.undo !== "archive") || !r.undo?.can) throw err(409, "this run cannot be undone by Alta", { undo: info.undo ?? "none" });
    if (r.state !== "ok") throw err(409, "only a run that finished can be undone");
    if (undone(r)) throw err(409, "already undone", { by: r.undo.by });
    const { ex } = await admit(r.executor); // capability and support again
    const { r: u } = await start(info, ex, r.args, ctx => ex.undo(r.args, { ...ctx, state: r.kept, result: r.result }), { wait, undoOf: r.id });
    r.undo.by = u.id;
    return view(u);
  }

  /** The view of a run. Counted: a run that waits for a person keeps its place while somebody reads it (`gaveWay`). */
  const get = id => { const r = runs.get(String(id)) ?? null; if (r) r.reads = (r.reads ?? 0) + 1; return view(r); };
  function cancel(id) {
    const r = runs.get(String(id));
    if (!r) throw err(404, "unknown run");
    if (r.state === "running") { r.ac.abort(); r.log.push({ at: iso(), msg: "cancel asked" }); }
    return view(r);
  }

  /**
   * Plan then run at once. For an executor with `card: "none"` (it writes nothing: one click, Alta says what it
   * opened), or one whose caller shows what goes out and takes the click as the agreement (POST /api/ask: the owner
   * clicked "Send" under the shown text). The page's one click passes `click: true`: card "none" only.
   * @param {string} id
   * @param {any} [args]
   * @param {{ step?: any, values?: any, answers?: any, click?: boolean }} [opts]
   */
  async function direct(id, args, { step, values, answers, click = false } = {}) {
    const info = executorInfo(step ? pick(step.run ?? null, env.host.os)?.do : id);
    // `click`: the page's own one click (POST /api/runs/direct), only ever for an executor with card "none".
    const shown = !click && SHOWN_BY_CALLER.has(info?.id);
    if (info && !shown && !(info.card === "none" && info.writes === false)) {
      throw err(409, "this action needs its plan card and the player's agreement", { executor: info.id });
    }
    const { planId } = step ? await planStep(step, values, answers) : await plan(id, args);
    return run(planId, { agree: true, wait: true });
  }

  return { plan, planStep, attach, checkSecrets, run, input, undo, get, cancel, list, direct };
}

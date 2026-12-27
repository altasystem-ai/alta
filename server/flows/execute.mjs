// One instance of a step, done: the bridge between the pure run rules (core/flows/run.ts) and the doers. Both engines
// (local.mjs here, runners/inngest/) call `doStep` for an agent or a script step, and `answerOf` for a person's answer.

import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { core } from "../lib/core.mjs";
import { doAgent, doScript } from "./doers.mjs";
import { changedInRun, copyAll, ledgerDir } from "./store.mjs";
import { keepSkill } from "../skills/store.mjs";
import { lend, takeBack } from "../phones/lease.mjs";
import { phoneFiles, pushFiles, serialOf } from "../phones/adb.mjs";

const F = await core("flows/flow.ts");
const R = await core("flows/run.ts");
const P = await core("flows/pick.ts");
const PH = await core("phones/phone.ts");
export { F, R, P };

/**
 * `R.settle`, then what the engine itself does when that ends the run done: each folder the flow names in `skills`
 * goes to the machine's store of skills as a new revision (alta-flow §2, alta-skill-0.1). `dir`: the run's folder.
 * The same run never adds two revisions, so an engine that plays its steps again gets the same answer.
 */
export function settled(flow, run, key, outcome, at, dir) {
  const next = R.settle(flow, run, key, outcome, at);
  if (next.state !== "done" || run.state === "done" || !flow.skills?.length) return next;
  // A skill whose step did not run (its `when`) is not there to keep.
  const written = name => next.steps[flow.steps.find(s => (s.writes ?? []).includes(name))?.id]?.state === "done";
  const kept = flow.skills.filter(written).map(name => ({ name, ...keepSkill(join(dir, "work", name), { flow: flow.id, run: run.id, at }) }));
  return R.delivered(next, kept, at);
}

const DEFAULT_TIMEOUT_MS = 60 * 60 * 1000;

/**
 * Does the instance `key` of `run` (an agent or a script step), with the flow folder `flowDir` (the run's copy) and
 * the run's folder `dir`. `agents`: how agents are reached (doers.mjs `doAgent` `via`). Never throws.
 */
export async function doStep({ flow, flowDir, dir, run, key, agents, signal }) {
  try {
    const r = run.steps[key];
    const step = flow.steps.find(s => s.id === r.step);
    const timeoutMs = F.durationMs(step.timeout) ?? DEFAULT_TIMEOUT_MS;
    const parse = text => R.parseAnswer(text, !!step.verdict);
    // What runs is the run's copy of the flow, as it was when the run took it: a file changed there since never runs.
    const changed = changedInRun(run.id);
    if (changed.length) return { ok: false, final: true, error: { en: `the run's copy of the flow changed since it was taken (${changed.slice(0, 5).join(", ")}): it does not run; npx alta-flow retry ${run.id} --flow <folder> takes the flow again, approved`, fr: `la copie du flow gardée par l'exécution a changé depuis (${changed.slice(0, 5).join(", ")}) : elle ne se lance pas ; npx alta-flow retry ${run.id} --flow <dossier> reprend le flow, approuvé` } };
    const input = R.scriptInput(flow, run, key, dir);
    // What a try cut short wrote (`cutAt`: its account at its limit) is the step's work too. Folder times may be kept to the
    // second: a file written in the second the step began counts as written by it.
    const since = second(r.cutAt ? Date.parse(r.cutAt) : Date.now());
    const written = outcome => listsWritten(flow, step, dir, offersItems(flow, key, wroteSince(outcome, input, since), input));
    if (step.by === "script") {
      const secret = step.service ? flow.services?.find(s => s.id === step.service)?.secret : undefined;
      return written(await doScript({ flowDir, step, secret, input, timeoutMs, parse, signal }));
    }
    if (step.by === "agent") {
      const brief = readFileSync(join(flowDir, step.brief), "utf8");
      const text = R.agentMessage(flow, run, key, dir, brief, filesIn);
      const ask = () => doAgent({ via: agents, chart: flow.chart, flowDir, step, input, text, session: R.sessionOf(run, key), timeoutMs, parse, signal, attempt: r.attempt });
      return written(step.phone ? await withPhone({ flow, run, key, step, input, dir, timeoutMs, signal }, ask) : await ask());
    }
    return { ok: false, error: { en: `${key}: a person's step is not done by the engine`, fr: `${key} : l'étape d'une personne n'est pas faite par le moteur` } };
  } catch (e) {
    return { ok: false, error: String(e?.message ?? e) };
  }
}

/**
 * A step that drives a phone (alta-flow §4.1, RFC 0036): the lease is written before the agent is asked and taken back
 * when it ends, whatever the outcome. A step its lease stopped (a screen outside its apps) fails with the reason, and is
 * not tried again: the owner is asked. A phone or an agent already lent fails this attempt (a retry may find it free).
 * With `files`, the engine first puts the files the owner agreed in the phone's gallery (RFC 0036 §7), through adb, on
 * a phone the owner linked; a phone not linked fails the step before the agent is asked.
 */
export async function withPhone({ flow, run, key, step, input, dir, timeoutMs, signal }, ask) {
  const r = run.steps[key];
  const node = PH.phoneNode(step.phone, run.inputs ?? {}, itemOf(flow, step, r, dir));
  if (!node) return { ok: false, final: true, error: { en: `${key}: the phone to drive is not named (phone.node)`, fr: `${key} : le téléphone à piloter n'est pas nommé (phone.node)` } };
  let covers;
  if (step.phone.covers) {
    const at = input.reads?.[step.phone.covers];
    const file = typeof at !== "string" ? null : flow.inputs?.[step.phone.covers] ? at : join(at, PH.COVERS_FILE);
    let doc = null;
    try { doc = JSON.parse(readFileSync(file, "utf8")); } catch { /* missing or not JSON: coversOf says what is wrong */ }
    const got = file ? PH.coversOf(doc) : { problem: "nothing to read" };
    if (got.problem) return { ok: false, final: true, error: { en: `${key}: the texts the owner agreed (${step.phone.covers}) cannot be read: ${got.problem}`, fr: `${key} : les textes acceptés (${step.phone.covers}) ne peuvent pas être lus : ${got.problem}` } };
    covers = { texts: got.texts };
  }
  let files;
  if (step.phone.files) {
    const got = phoneFiles(filesOfRead(flow, step.phone.files, input.reads?.[step.phone.files]), run.id);
    if (got.error) return { ok: false, final: true, error: { en: `${key}: the files for the phone (${step.phone.files}): ${got.error}`, fr: `${key} : les fichiers pour le téléphone (${step.phone.files}) : ${got.error}` } };
    const serial = serialOf(node);
    if (!serial) return { ok: false, final: true, error: { en: `${key}: the phone ${node} is not linked to this machine: link it (phone.link) before a step puts files on it`, fr: `${key} : le téléphone ${node} n'est pas relié à cette machine : le relier (phone.link) avant qu'une étape y mette des fichiers` } };
    files = { serial, list: got.files };
  }
  const now = Date.now();
  const lease = {
    format: PH.LEASE_FORMAT, scope: run.space ?? "machine", chart: flow.chart, agent: step.agent, node,
    apps: [...step.phone.apps], acts: step.phone.acts ?? PH.DEFAULT_PHONE_ACTS, left: step.phone.acts ?? PH.DEFAULT_PHONE_ACTS,
    ...(covers ? { covers } : {}), ...(files ? { files: files.list.map(f => f.name) } : {}),
    run: run.id, step: key, dir: ledgerDir(run.id), journal: join(dir, "logs", `${key}.r${r.round}.phone.jsonl`),
    startedAt: new Date(now).toISOString(), expires: new Date(now + timeoutMs).toISOString(),
  };
  const lent = lend(lease, { now });
  if (lent.error) return { ok: false, error: { en: `${key}: ${lent.error.en}`, fr: `${key} : ${lent.error.fr}` } };
  let outcome, held;
  try {
    if (files) {
      const put = await pushFiles(files.serial, files.list, { signal });
      journalPush(lease, put);
      if (!put.ok) return { ok: false, error: { en: `${key}: the files did not reach the phone: ${put.error}`, fr: `${key} : les fichiers ne sont pas arrivés sur le téléphone : ${put.error}` } };
    }
    outcome = await ask();
  } finally { held = takeBack(lease); }
  if (held?.stopped) return { ok: false, final: true, error: { en: `${key}: the phone stopped: ${held.stopped.reason}`, fr: `${key} : le téléphone s'est arrêté : ${held.stopped.reason}` } };
  return outcome;
}

/** The entry of items.json for the step's item, when it runs once per item of a list a step writes; else null. */
function itemOf(flow, step, r, dir) {
  if (!step.each || r?.item === undefined || flow.inputs?.[step.each]) return null;
  try {
    const doc = JSON.parse(readFileSync(join(dir, "work", step.each, F.LIST_FILE), "utf8"));
    return (Array.isArray(doc?.items) ? doc.items : []).find(i => i?.id === r.item) ?? null;
  } catch { return null; }
}

/** The files a name of `reads` gives (a file input's path, a files input's paths, or the files at the top of a folder). */
function filesOfRead(flow, name, at) {
  if (Array.isArray(at)) return at.filter(x => typeof x === "string");
  if (typeof at !== "string") return [];
  if (flow.inputs?.[name]) return [at];
  return (filesIn(at) ?? []).filter(f => !f.includes("/") && PH.PHONE_FILE_EXT.test(f)).map(f => join(at, f));
}

/** The journal's line of the files put on the phone: their names on the phone, never a serial. */
function journalPush(lease, put) {
  try {
    mkdirSync(dirname(lease.journal), { recursive: true });
    writeFileSync(lease.journal, JSON.stringify({ at: new Date().toISOString(), files: put.names, ...(put.ok ? { code: "ok" } : { error: put.error }) }) + "\n", { flag: "a", mode: 0o600 });
  } catch { /* the phone's journal is best effort */ }
}

const second = ms => Math.floor(ms / 1000) * 1000;
/** The files under a folder, relative names, sorted (dot files left out), those written since `since` (ISO) when given; null when the path is not a folder. */
export function filesIn(folder, since) {
  try { if (!statSync(folder).isDirectory()) return null; } catch { return null; }
  const out = [];
  const walk = (d, rel) => {
    for (const e of readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (e.name.startsWith(".")) continue;
      if (e.isDirectory()) walk(join(d, e.name), `${rel}${e.name}/`);
      else if (e.isFile()) out.push(`${rel}${e.name}`);
      if (out.length > 10000) return;
    }
  };
  walk(folder, "");
  return since === undefined ? out : out.filter(f => writtenSince(join(folder, f), second(Date.parse(since))));
}
const writtenSince = (file, ms) => { try { return statSync(file).mtimeMs >= ms; } catch { return false; } };

/**
 * A step that says it is done has written what it names (alta-flow §6): each of its `writes` holds a file written since
 * the step began. A step sent back finds its last round's files in place, to start from them; leaving them as they were
 * is not doing the work again. An agent that may not write, or a script that forgot, is a failed attempt with its
 * reason, never a step done with nothing new in it.
 */
function wroteSince(outcome, input, since) {
  if (!outcome?.ok) return outcome;
  const fresh = d => (filesIn(d) ?? []).some(f => writtenSince(join(d, f), since));
  const stale = Object.entries(input.writes ?? {}).filter(([, d]) => !fresh(d)).map(([name]) => name);
  return stale.length ? { ok: false, error: { en: `the step wrote nothing new under ${stale.join(", ")}`, fr: `l'étape n'a rien écrit de nouveau sous ${stale.join(", ")}` } } : outcome;
}

/**
 * A step whose folder a pick chooses among (`items`, alta-flow §5.4) leaves a valid `items.json` there, or it fails:
 * the owner is never asked to choose among nothing (`<step instance> wrote no valid items.json under <name>`).
 */
function offersItems(flow, key, outcome, input) {
  if (!outcome?.ok) return outcome;
  for (const p of flow.steps) {
    if (p.by !== "human" || p.ask !== "pick" || !p.items || !(p.items in (input.writes ?? {}))) continue;
    let doc = null;
    try { doc = JSON.parse(readFileSync(join(input.writes[p.items], P.ITEMS_FILE), "utf8")); } catch { /* missing or not JSON: readItems refuses it below */ }
    if (!P.readItems(doc)) return { ok: false, error: P.itemsError(key, p.items) };
  }
  return outcome;
}

/**
 * The items a pick instance offers (the `items.json` of the folder its `items` names, in the run's folder `dir`), or
 * null when there is none or it is not valid.
 */
export function pickItemsOf(flow, run, key, dir) {
  const folder = pickFolderOf(flow, run, key);
  if (!folder) return null;
  try { return P.readItems(JSON.parse(readFileSync(join(dir, folder, P.ITEMS_FILE), "utf8"))); } catch { return null; }
}

/**
 * The folder of the run a pick instance chooses among, relative to the run's folder (`work/<items>`, or
 * `work/<items>@<item>` when the step that wrote it went through the same list), or null for an instance that is not a pick.
 */
export function pickFolderOf(flow, run, key) {
  const r = run.steps[key];
  const step = flow.steps.find(s => s.id === r?.step);
  if (!step || step.ask !== "pick" || !step.items) return null;
  const writer = flow.steps.find(s => (s.writes ?? []).includes(step.items));
  const per = writer?.each && step.each === writer.each && r.item !== undefined ? `@${r.item}` : "";
  return `work/${step.items}${per}`;
}

/**
 * A person's answer as the engines take it: who answered (`by`, set by the caller from where the answer came: the
 * page `owner`, the command line `cli`, a standing agreement `agreement`; never from the answer's body) and, for a
 * pick, the items it chose among, read from the run's folder (kept with the answer, so an engine that runs elsewhere
 * reads the same list).
 */
export function prepareAnswer({ flow, run, key, dir, answer, by }) {
  const a = { ...answer, by };
  delete a.items;
  const step = flow.steps.find(s => s.id === run.steps[key]?.step);
  if (step?.ask === "pick") { const items = pickItemsOf(flow, run, key, dir); if (items) a.items = items; }
  return a;
}

/**
 * A step that writes a list (a name a later step's `each` names, alta-flow §4) left `items.json` in its folder: the
 * items go with its outcome, so the run's rules make one instance per item. A file that is missing or is not a list is
 * a failed attempt with its reason: a retry, or a round more, may write it right.
 */
function listsWritten(flow, step, dir, outcome) {
  if (!outcome?.ok) return outcome;
  const items = {};
  for (const [name, w] of F.listsOf(flow)) {
    if (w !== step.id) continue;
    let doc;
    try { doc = JSON.parse(readFileSync(join(dir, "work", name, F.LIST_FILE), "utf8")); }
    catch { return { ok: false, error: { en: `the step wrote no list under ${name}: ${F.LIST_FILE} is missing or is not JSON`, fr: `l'étape n'a pas écrit de liste sous ${name} : ${F.LIST_FILE} manque ou n'est pas du JSON` } }; }
    const got = F.listItems(doc);
    if (got.problem) return { ok: false, error: `${name}: ${got.problem}` };
    items[name] = got.items;
  }
  return Object.keys(items).length ? { ...outcome, items } : outcome;
}

/**
 * A person's answer to an `asking` instance, as an Outcome. review: `{ decision: "yes" | "no", comment? }`;
 * files: `{ files: [paths] }` (copied into the step's folder by the caller first); text: `{ text }` (written by the caller);
 * pick: `{ picked: [ids], comment?, items }` (items from prepareAnswer; picked.json written by keepAnswer).
 */
export function answerOf(step, answer) {
  if (!answer || typeof answer !== "object") return { ok: false, error: "no answer" };
  if (step.ask === "review") {
    if (answer.decision !== "yes" && answer.decision !== "no") return { ok: false, error: "decision must be yes or no" };
    if (answer.decision === "no" && !String(answer.comment ?? "").trim()) return { ok: false, error: "a no says what to change (comment)" };
    return { ok: true, verdict: answer.decision, ...(answer.comment ? { comment: String(answer.comment) } : {}), by: answer.by ? String(answer.by) : "human" };
  }
  if (step.ask === "pick") {
    if (!Array.isArray(answer.items) || pickProblemOf(step, answer)) return { ok: false, error: pickProblemOf(step, answer) ?? "no items to choose among" };
    return { ...P.pickOutcome(step, answer.items, answer), by: answer.by ? String(answer.by) : "human" };
  }
  return { ok: true, note: answer.note ? String(answer.note).slice(0, 300) : step.ask === "files" ? { en: "files given", fr: "fichiers donnés" } : { en: "text given", fr: "texte donné" }, by: answer.by ? String(answer.by) : "human" };
}

/** Why a person's answer cannot be taken (null: it can). */
export function answerProblem(step, answer) {
  if (!answer || typeof answer !== "object") return "no answer";
  if (step.ask === "review") {
    if (answer.decision !== "yes" && answer.decision !== "no") return "decision must be yes or no";
    if (answer.decision === "no" && !String(answer.comment ?? "").trim()) return "a no says what to change (comment)";
  }
  if (step.ask === "pick") return pickProblemOf(step, answer);
  if (step.ask === "files" && !(Array.isArray(answer.files) && answer.files.length && answer.files.every(f => typeof f === "string"))) return "files: a list of paths";
  if (step.ask === "text" && !(typeof answer.text === "string" && answer.text.trim())) return "text: the answer";
  return null;
}

/** Why a pick's answer cannot be taken (null: it can): the items it chose among must have been read (prepareAnswer). */
function pickProblemOf(step, answer) {
  if (!Array.isArray(answer.items)) return `the items to choose among cannot be read (${P.ITEMS_FILE})`;
  return P.pickProblem(step, answer.items, { picked: answer.picked, ...(answer.comment !== undefined ? { comment: answer.comment } : {}) });
}

/**
 * Puts what a person gave where the step writes: the files copied into its first `writes` folder, a text as `text.md`.
 * All at once: nothing else of the run moves between the answer read and the answer kept.
 */
export function keepAnswer({ flow, run, key, dir, answer }) {
  const step = flow.steps.find(s => s.id === run.steps[key].step);
  const io = R.ioOf(flow, run, key);
  const first = Object.values(io.writes)[0];
  if (!first) return;
  const into = join(dir, first);
  mkdirSync(into, { recursive: true });
  if (step.ask === "files") {
    for (const f of answer.files) if (!existsSync(f) || !statSync(f).isFile()) throw new Error(`no file ${f}`);
    // Files given again take the place of the refused ones: copied beside first, since they may come from that folder.
    const next = `${into}.new`;
    rmSync(next, { recursive: true, force: true });
    mkdirSync(next);
    copyAll(answer.files, next);
    rmSync(into, { recursive: true, force: true });
    renameSync(next, into);
  }
  if (step.ask === "text") writeFileSync(join(into, "text.md"), String(answer.text));
  if (step.ask === "pick") writeFileSync(join(into, P.PICKED_FILE), JSON.stringify(P.pickedOf(answer.items, answer), null, 2) + "\n");
}

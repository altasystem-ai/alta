// The state document of this machine, alta.system/1 (docs/standards/alta-system-1.md; RFC 0004 §4): built by the
// server from the release records and the guard's state, checked by `checkSystem` (core/system/document.ts, the
// format) and written by the guard round. The format is the core's; this file only gathers what is seen.
//
//   ~/.local/state/alta/system.json     the document, mode 600, written atomically (RFC 0004 §4, "How it is made")
//
// What it reads, all read only: the machine's name (`target` in ~/.config/alta/system.toml, server/lib/target.mjs),
// the installed releases and their charts (server/lib/charts.mjs), the guard's state and this round's readings
// (server/charts/guard.mjs), its `objects` included (to keep `since`: when a status last changed, not when it was last
// read; RFC 0004 §5f).
//
// Sync (RFC 0004 §2, core/system/sync.ts): each release's agents, skills and automations are compared with the answer
// of its bound runtime to `observe` (server/runtimes/index.mjs, read only, through the dispatcher): missing
// (`ObjectMissing`, health `missing`), modified (`ObjectModified`: an agent labelled for another chart or revision, a
// skill of another version, an automation `on` that should be `off` or the reverse), `unknown` (`NotObserved`) where
// the runtime answered "unknown". What carries this chart's label and is not wanted is listed too (`ObjectExtra`);
// the revision the labels carry, when not the release's, is `observedRevision`; what has no label is `outside`.
// Health comes from the proofs that name an object: the alive proofs and the parts' `check` (the installed proofs of
// each part, read by the guard: `guard.parts`); one that no proof names is `unknown`, never `healthy` without a proof
// (with `NotObserved` while it was not observed). A connection (one per need) is synced when its release has a
// binding for it, and takes its health from its provider's alive proof, which this chart carries or the installed
// system chart does. An alive proof's health comes from the guard's readings.
// A part whose install is done and that has a `check` (its `proof` list) is a `proof part/<id>`: synced when the
// guard's last reading passed, `out-of-sync` (`PartDrift`, health `degraded`) when a check fails, `unknown` before
// the guard read it.
// While an install goes on, the release record's conditions (alta-chart §14, `conditions`: one per part, keyed by its
// install step, `part-<id>`, written by the run engine) give health by the table of RFC 0004 §2 (`healthOf`): a part
// that is not `Ready` is listed (`proof part/<id>`) and gives its health to what it creates (the agent of
// `agent.create`, the main agent of `agent.render-main`, the automation of `automation.enable`, the skill of
// `skill.install`, the connection of its `runtime.bind` part, an alive proof that names the part).
// `todo` is core/system/todo.ts's, from the guard's stops and requests, the differences and the unfinished install
// steps. The ready proofs are read by no round, so they are not listed yet.
// Never a value of a release, a file's content, a secret, an account or a model name.

import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { dirname, join } from "node:path";
import { readChart } from "../lib/chart-file.mjs";
import { HOME, ROOT } from "../lib/paths.mjs";
import { readLinks } from "../phones/adb.mjs";
import { ownerVoiceState } from "../exec/owner-voice.mjs";
import { readAlert } from "../lib/alert.mjs";
import { readAccountsFile } from "../lib/accounts-file.mjs";
import { core } from "../lib/core.mjs";
import { answersPath, hostAgents, inside, installedChart, instances, MACHINE, machineManifest, release, releaseBindings } from "../lib/charts.mjs";
import { spacesOfDocument } from "../spaces/store.mjs";
import { readSignins, signinReleases, storedReadings } from "./signins.mjs";
import { isProjectScope, projectScope, scopeOfRecord, scopeParts, spaceOfScope } from "../spaces/paths.mjs";
import { readTarget } from "../lib/target.mjs";
import { readPolicy } from "../charts/grants.mjs";
import { behindOf, saveNow, setupGoing } from "../charts/going.mjs";
import { answers, boundRuntime, call, observe, machineRuntime } from "../runtimes/index.mjs";
import { lastRepairs } from "../charts/tell.mjs";
import { withKnowledge } from "../knowledge/store.mjs";
import { catalogFolders } from "../lib/releases.mjs";
import { describeHost } from "../lib/mode.mjs";

const S = await core("system/document.ts");
const V = await core("charts/values.ts");
const B = await core("charts/bindings.ts");
const N = await core("charts/needs.ts");
const R = await core("charts/repairs.ts");
const W = await core("system/titles.ts");
const C = await core("charts/conditions.ts");
const T = await core("system/todo.ts");
const SP = await core("spaces/spaces.ts");
const Y = await core("system/sync.ts");
const CN = await core("system/connections.ts");
const SI = await core("system/signins.ts");
const K = await core("charts/connects.ts");
const RQ = await core("charts/requires.ts");
const CAP = await core("runtimes/capabilities.ts");
const PH = await core("phones/phone.ts");
const OV = await core("system/owner-voice.ts");
const DF = await core("system/defaults.ts");
const AC = await core("system/accounts.ts");
const CH = await core("charts/chart.ts");
const P = await core("charts/plan.ts");

export const systemPath = () => join(HOME, ".local/state/alta/system.json");
/**
 * When the machine's first setup was first seen done (RFC 0031 §5): `{ doneAt }`, mode 600, written once by the server
 * the first time every part of the system chart's install is Ready and its setup waits for nothing else, and never rewritten; the setup stays done after.
 */
export const setupStatePath = () => join(HOME, ".local/state/alta/setup.json");
/** The moment the first setup was first seen done, or undefined. */
export function readSetupDone(home = HOME) {
  const s = readJson(join(home, ".local/state/alta/setup.json"));
  return typeof s?.doneAt === "string" && !Number.isNaN(Date.parse(s.doneAt)) ? s.doneAt : undefined;
}

/**
 * What the connections are built from beyond the releases (RFC 0031 §4): the catalog's connector charts (with their
 * `connects`), the system chart of the catalog (the setup's steps before it is installed), and whether this machine can
 * take a provider (`hostCarries`; an opt-in provider is never offered here). Neither a chart nor a provider the machine's
 * runtime cannot serve is offered (its capabilities, its `provides`).
 */
export function connectionInputs() {
  const connectors = [], manifest = machineManifest();
  let systemChart;
  for (const [, folder] of catalogFolders()) {
    const c = readChart(folder);
    if (!c || typeof c !== "object") continue;
    if (K.connectsOf(c) && !(manifest && CAP.degrade(CAP.requiredCapabilities(c), manifest).state === "blocked")) connectors.push(c);
    if (c.kind === "system" && !systemChart) systemChart = c;
  }
  const host = describeHost();
  return { connectors, systemChart, carries: p => !p.optIn && N.hostCarries(p, host) && N.runtimeCarries(p, manifest?.provides) };
}

const REPAIR_ID = /^[a-z][a-z0-9-]{0,40}$/;
const iso = ms => new Date(ms).toISOString();
/** A proof's health as an object's health: its status, its reason and message when it has them. */
const healthOfProof = h => ({ status: h.status, ...(h.reason ? { reason: h.reason } : {}), ...(h.message ? { message: h.message } : {}) });
const isText = t => t && typeof t === "object" && typeof t.en === "string" && t.en.trim() && typeof t.fr === "string" && t.fr.trim();
const word = s => ({ en: String(s), fr: String(s) });
const readJson = f => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };
/** The words of the document (RFC 0004 §7): content/copy/<lang>/system.json. */
const COPY = { en: readJson(join(ROOT, "content/copy/en/system.json")) ?? {}, fr: readJson(join(ROOT, "content/copy/fr/system.json")) ?? {} };

/** The `name:` a skill's SKILL.md writes in its front matter (the first 4 KB only), or undefined. */
export function skillMdName(file) {
  let head;
  try { head = readFileSync(file, "utf8").slice(0, 4096); } catch { return undefined; }
  const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(head)?.[1] ?? "";
  const n = /^name:[ \t]*['"]?([^'"\r\n]{1,80}?)['"]?[ \t]*$/m.exec(fm)?.[1]?.trim();
  return n || undefined;
}

/**
 * The health of one alive proof, from the guard's state for it (`{ failures, incident, lastAt }`) and this round's
 * row (`{ status, result? }`, absent when the proof was not due): `{ status, reason?, readAt? }`.
 * Never read: `unknown`. A repair that ran this round waits for its proof: `progressing`. A pass: `healthy`;
 * `unverifiable`: `unknown`. A failure within the proof's grace is not yet a state (`healthy`); after it, `degraded`
 * (`ProofFails`), or with the reason of the guard's stop when automatic repair stopped for the incident
 * (`incident.stop`: `RepairGaveUp`, `RepairFlapping`, `RepairsPaused`; RFC 0004 §5e). A proof that was not due this
 * round is in its last state: unreadable (`unreadableSince`), failing (an open incident), else it last passed.
 * An update due (`incident.outdated`) is `healthy`, what is there works, until the guard stops on it or asks for it
 * (`UpdateAsks`); an update asked for whose part was applied since that reading (`appliedAt`, in ms: the agreement was
 * given there) is `healthy` until the next reading.
 * A proof that has read `unverifiable` at every reading for 24 hours (`unreadableSince`, alta-chart §13, "The
 * decision") is `unknown` with the reason `Unreadable` and a message that says since when. `now`: the document's
 * time, in ms.
 */
export const UNREADABLE_AFTER_MS = 24 * 3600 * 1000;
export function proofHealth(proof, entry, row, now = Date.now(), appliedAt = 0) {
  if (!entry?.lastAt) return { status: "unknown" };
  const readAt = iso(entry.lastAt);
  if (row?.result === "ran") return { status: "progressing", readAt };
  const unreadable = Number.isFinite(entry.unreadableSince) ? entry.unreadableSince : null;
  const status = row?.status && row.status !== "not-due" ? row.status : unreadable !== null ? "unverifiable" : entry.incident ? "fail" : "pass";
  if (status === "pass") return { status: "healthy", readAt };
  if (status === "unverifiable") {
    if (unreadable !== null && now - unreadable >= UNREADABLE_AFTER_MS)
      return { status: "unknown", reason: "Unreadable", message: `unreadable since ${iso(unreadable)}`, readAt };
    return { status: "unknown", readAt };
  }
  const grace = proof?.grace ?? R.REPAIR_RULES.grace;
  const inc = entry.incident;
  if (inc?.outdated ? !inc.stop && (!inc.asked || appliedAt > entry.lastAt) : (inc?.failures ?? 0) < grace) return { status: "healthy", readAt };
  return { status: "degraded", reason: inc?.stop ?? (inc?.outdated ? "UpdateAsks" : "ProofFails"), readAt };
}

/** Does a proof's check name this object (`agent { id }`, `automation { key }`, `skill { name }`; `identity`: the main agent)? */
const names = (check, kind, id) =>
  (check?.type === "identity" && kind === "agent" && id === "main") ||
  check?.type === kind && String(kind === "agent" ? check.id : kind === "automation" ? check.key : check.name) === id;

/** The guard's reading of one part's `check` (`guard.parts["<chart>/<part>"]`): { status, lastAt, checks }, or null. */
/** A non-empty string. */
const isText1 = v => typeof v === "string" && v.length > 0;

const partReading = (parts, key) => {
  const r = parts && typeof parts === "object" && Object.hasOwn(parts, key) ? parts[key] : null;
  return r && ["ok", "drift", "unknown"].includes(r.status) && Number.isFinite(r.lastAt) ? r : null;
};

/** The local id of a chart's skill: its slug, or the name of an `@scope/name` ref (what the runtime installs). */
const skillId = s => (typeof s?.slug === "string" ? s.slug : typeof s?.ref === "string" ? s.ref.split("/").pop() : null);

/**
 * The conditions of a release record (alta-chart §14), by part step of its install quest: `{ "part-<id>": { state,
 * reason?, detail? } }`, what is not a part's condition left out (a need, a value, a sign-in has none: they are derived). `detail`: why the part's run failed,
 * in one line; the message of what the part creates.
 */
export function stepConditions(record) {
  const out = new Map();
  const cs = record?.conditions;
  if (!cs || typeof cs !== "object" || Array.isArray(cs)) return out;
  for (const [step, c] of Object.entries(cs)) {
    if (!C.PART_CONDITION_KEY.test(step) || !c || typeof c !== "object" || !C.CONDITION_STATES.includes(c.state)) continue;
    out.set(step, { state: c.state, ...(C.CONDITION_REASONS.includes(c.reason) ? { reason: c.reason } : {}), ...(c.state === "Failed" && typeof c.detail === "string" && c.detail.trim() ? { detail: c.detail.replace(/\s+/g, " ").trim().slice(0, S.MESSAGE_MAX) } : {}) });
  }
  return out;
}

/** What a part creates, as `<kind>/<local id>` of the document's objects (core/system/todo.ts, the header's list). */
const createdBy = (p, chart) => T.createdBy(p ?? {}, chart ?? {});

/**
 * The document, pure: `{ target, at, repair?, alert?, releases, guard, round? }`.
 *   alert     where the guard tells the owner outside the game (`alertState`): `{ status: "none" }` when absent
 *   releases  [{ record, chart, raw, chosen, skillNames? }]: the release record, the chart with its needs bound, the
 *             chart file, the chosen values with the bindings (what a `when` reads), the names the chart's own skills
 *             write in their SKILL.md (by slug)
 *   guard     the guard's state: `{ proofs: { "<chart>/<proof id>" (`<space>/<chart>/<proof id>` outside default, guardKey): { failures, incident, lastAt, unreadableSince? } },
 *             objects?: { "<object id>": { sync?, health, reason?, since } } }`: `since` is kept while an object's
 *             statuses and reason are the same (RFC 0004 §5f)
 *             parts?: { "<chart>/<part id>": { status: "ok" | "drift" | "unknown", lastAt, checks, detail? } }: the parts'
 *             `check`, each check's status in the order of the part's `proof`; `detail`: what the first failing check said
 *   round     this round's rows `[{ chart, proof, status, result? }]` (guardOnce's answer)
 *   observed  the runtimes' answers to `observe`: `[{ runtime, answer, at? }]` (`at`: when it was read, ISO; the
 *             document's `at` when absent); a release's `runtime` names its own (absent or not answered: "unknown"
 *             everywhere, every object `NotObserved`)
 *   journal   the repairs journal's lines (guard.mjs `ledgerLines`): each object's `lastRepair` (tell.mjs `lastRepairs`)
 *   host      this machine (describeHost): a part that does not run on its system is not this install's (absent: all)
 * The caller checks it (`checkSystem`) before anything reads it.
 */
export function buildDocument({ target, at, repair = S.DEFAULT_REPAIR_POLICY, alert = { status: "none" }, spaces = S.DEFAULT_SPACES, releases, guard, round = [], observed = [], journal = [], connectors = [], carries, setupDoneAt, setupIsGoing = false, setupBehind = false, systemChart, owner = {}, phones, phoneLinks = [], signinReadings = {}, logins, accountsFile, host, ownerVoice }) {
  const answerOf = runtime => observed.find(o => o.runtime === runtime)?.answer;
  const atMs = Date.parse(at);
  const readOf = runtime => observed.find(o => o.runtime === runtime)?.at ?? at;
  const claimed = new Map(observed.map(o => [o.runtime, new Set()]));
  const readings = guard?.parts;
  const last = lastRepairs(journal);
  // The installed system chart (kind `system`): it carries the alive proof of the providers it binds (carriesFor,
  // core/charts/bindings.ts), which another chart's connections read.
  const system = releases.find(r => (r.raw ?? r.chart)?.kind === "system");
  const before = guard?.objects && typeof guard.objects === "object" ? guard.objects : {};
  const entries = guard?.proofs ?? {};
  // Keyed as the guard keys them: `<space>/` before an instance of a space other than default (RFC 0020 §5).
  const rows = new Map(round.map(x => [SP.guardKey(x.space, x.chart, x.proof), x]));

  const docReleases = [...releases].sort((a, b) => (a.record.chart < b.record.chart ? -1 : a.record.chart > b.record.chart ? 1 : String(a.record.space ?? "") < String(b.record.space ?? "") ? -1 : 1)).map(({ record, chart, raw, chosen, runtime, skillNames = {} }) => {
    const id = record.chart;
    // The space of the instance (RFC 0020): a record written before spaces is read as default or the machine scope.
    // A project instance (RFC 0029): its space and project; the guard keys it by the scope word `<space>@<project>`.
    const project = typeof record.project === "string" ? record.project : undefined;
    const scopeWord = project ? projectScope(record.space, project) : S.releaseScope(raw ?? chart, record);
    const scope = spaceOfScope(scopeWord);
    const objects = [];
    const seen = new Set();
    const alive = (chart?.proofs?.alive ?? []).filter(p => V.holds(p.when, chosen));
    const key = local => SP.guardKey(scopeWord, id, local);
    const appliedAt = p => { const c = typeof p.part === "string" ? record.conditions?.[`part-${p.part}`] : undefined; return c?.state === "Ready" ? Date.parse(c.since) || 0 : 0; };
    const aliveHealth = new Map(alive.map(p => [p.id, proofHealth(p, entries[key(p.id)], rows.get(key(p.id)), atMs, appliedAt(p))]));
    const answer = answerOf(runtime);
    const seenAt = readOf(runtime);
    // The owner label of the instance (alta-runtime §3.2): its space, absent for the machine scope (RFC 0020 §5).
    const owner = { chart: id, revision: record.revision, ...(scope !== "machine" ? { space: scope } : {}), ...(project ? { project } : {}) };
    // The revision each object kept from an earlier revision was last written for (alta-chart §14 `labels`).
    const carried = record.labels && typeof record.labels === "object" && !Array.isArray(record.labels) ? record.labels : undefined;

    // The install under way: each object's condition is the worst of the steps that create it, while not Ready.
    const conds = stepConditions(record);
    // The parts this install applies here (`partHere`: its values, and this host's system), as its plan has them.
    const parts = new Map(B.withMainPart(chart ?? {}).filter(p => CH.partHere(p, chosen, host)).map(p => [String(p.id), p]));
    const stepsOf = new Map();
    const link = (key, step) => { if (conds.has(step)) stepsOf.set(key, [...(stepsOf.get(key) ?? []), conds.get(step)]); };
    for (const [pid, p] of parts) { for (const key of createdBy(p, chart)) link(key, `part-${pid}`); link(`proof/part/${pid}`, `part-${pid}`); }
    for (const p of alive) if (typeof p.part === "string" && parts.has(p.part)) link(`proof/alive/${p.id}`, `part-${p.part}`);
    const installingCond = key => {
      const cs = stepsOf.get(key);
      if (!cs?.length) return null;
      const c = C.worst(cs.map(x => ({ ...x, since: at })));
      return c.state === "Ready" ? null : c;
    };
    const installing = key => {
      const c = installingCond(key);
      return c ? { status: S.healthOf(c.state), ...(c.reason ? { reason: c.reason } : {}), ...(c.detail ? { message: c.detail } : {}) } : null;
    };

    const add = (kind, local, title, sync, health, extra = {}) => {
      const oid = S.objectId(target, scope, id, kind, local, project);
      if (!S.parseObjectId(oid) || seen.has(oid)) return;
      seen.add(oid);
      health = installing(`${kind}/${local}`) ?? health;
      // Health with no reason of its own, while sync is not fine: the object's reason is the difference's.
      if (sync && sync.status !== "synced" && health.status !== "healthy" && !health.reason && sync.reason)
        health = { ...health, reason: sync.reason, ...(sync.message ? { message: sync.message } : {}) };
      const flat = S.objectState(sync ? { type: "sync", since: at, ...sync } : undefined, { type: "health", since: at, ...health });
      const old = Object.hasOwn(before, oid) ? before[oid] : null;
      const same = old && old.sync === flat.sync && old.health === flat.health && old.reason === flat.reason;
      objects.push({ kind, id: oid, title: isText(title) ? title : word(local), ...flat, since: same && typeof old.since === "string" ? old.since : at, ...extra, ...(last.has(oid) ? { lastRepair: last.get(oid) } : {}) });
    };

    // A part's `check` as last read: the guard's reading, or the release record's `Ready` condition when it is newer
    // (the run engine writes it when the part's step proof passed, so every check passed then).
    // A reading made before this install (the chart was removed, then added again) says nothing of it.
    const installed = !record.replaced && typeof record.installedAt === "string" ? Date.parse(record.installedAt) : NaN;
    const partRead = (pid, p) => {
      const last = partReading(readings, key(pid)), r = last && last.lastAt < installed ? null : last;
      const c = record.conditions?.[`part-${pid}`];
      const since = c?.state === "Ready" && typeof c.since === "string" ? Date.parse(c.since) : NaN;
      if (Number.isFinite(since) && (!r || since > r.lastAt)) return { status: "ok", lastAt: since, checks: (p.proof ?? []).map(() => "pass") };
      return r;
    };
    // The proofs that name an object: the alive proofs, and each check of a part's `check`.
    const named = [];
    for (const p of alive) named.push({ check: p.check, health: aliveHealth.get(p.id) });
    for (const [pid, p] of parts) {
      const r = partRead(pid, p);
      if (!r || installingCond(`proof/part/${pid}`)) continue;
      (p.proof ?? []).forEach((c, i) => {
        const st = Array.isArray(r.checks) ? r.checks[i] : undefined;
        const status = st === "pass" ? "healthy" : st === "fail" ? "degraded" : "unknown";
        named.push({ check: c, health: { status, ...(status === "degraded" ? { reason: "ProofFails" } : {}), readAt: iso(r.lastAt) } });
      });
    }
    const namedHealth = (kind, local) => {
      const hs = named.filter(n => names(n.check, kind, local)).map(n => n.health);
      if (!hs.length) return null;
      const status = S.worstHealth(hs.map(h => h.status));
      return hs.find(h => h.status === status);
    };
    const later = (a, b) => (!a ? b : !b ? a : Date.parse(a) >= Date.parse(b) ? a : b);

    // An agent, an automation or a skill: compared with what the runtime holds (core/system/sync.ts); its health from
    // the proofs that name it, `missing` when it is not there, else `unknown` (never `healthy` without a proof). An
    // automation's last run is one: failed, `degraded` (`LastRunFailed`) whatever its other proofs say; ended well, `healthy`.
    const wanted = [];
    const runtimeObject = (w, title, summary) => {
      wanted.push(w);
      const cmp = Y.compareObject(w, answer, owner, carried);
      for (const agent of w.agents?.length ? w.agents : [undefined]) {
        const key = Y.claimKey(w.kind, answer, w.local, owner, agent);
        if (key && claimed.has(runtime)) claimed.get(runtime).add(key);
      }
      const h = namedHealth(w.kind, w.local);
      const health = cmp.missing ? { status: "missing", reason: "ObjectMissing", ...(cmp.sync.message ? { message: cmp.sync.message } : {}) }
        : cmp.lastRun?.ok === false ? { status: "degraded", reason: "LastRunFailed" }
        : h ? healthOfProof(h)
        : cmp.lastRun?.ok === true ? { status: "healthy" }
        : cmp.read ? { status: "unknown" } : { status: "unknown", reason: "NotObserved" };
      const readAt = later(h?.readAt, cmp.read ? seenAt : undefined);
      add(w.kind, w.local, title, cmp.sync, health, {
        ...(isText(summary) ? { summary: { en: summary.en, fr: summary.fr } } : {}),
        ...(cmp.wanted !== undefined ? { wanted: cmp.wanted } : {}), ...(cmp.seen !== undefined ? { seen: cmp.seen } : {}),
        ...(cmp.lastRun ? { lastRun: cmp.lastRun } : {}), ...(readAt ? { readAt } : {}),
      });
    };

    // An automation is wanted `on` only when a part of the chart turns it on (`automation.enable`) and that part ran, unless its owner turned it off.
    const turnedOn = key => !(record.paused ?? []).includes(key) && [...parts.values()].some(p => p.do === "automation.enable" && p.args?.key === key && !["Planned", "NeedsInput", "Blocked", "Unsupported", "Unknown"].includes(conds.get(`part-${p.id}`)?.state));
    // An automation of a project or of the main agent is created by its part (RFC 0047): with no part that runs here, none is wanted.
    const madeHere = a => !(project || a.agent === SP.MAIN_AGENT) || [...parts.values()].some(p => p.do === "automation.enable" && p.args?.key === a.key);
    // An agent that is the machine's main agent (RFC 0032, the record's `main`) is the machine chart's object, not this
    // release's: its skills are read among the main agent's.
    const onMain = Array.isArray(record.main) ? record.main : [];
    for (const a of chart?.agents ?? []) if (V.holds(a.when, chosen) && !onMain.includes(a.id)) runtimeObject({ kind: "agent", local: String(a.id) }, a.name, a.summary);
    if (chart?.kind === "system" && chart.main) runtimeObject({ kind: "agent", local: "main" }, SP.mainName(chart.main, chosen));
    // A skill's words: its `title`, else the name in its SKILL.md, else its id (RFC 0004 §7).
    // A skill an agent's entry lists is read among that agent's own skills (RFC 0027), by its runtime name.
    const givenTo = sid => (chart?.agents ?? []).filter(a => V.holds(a.when, chosen) && Array.isArray(a.skills) && a.skills.includes(sid)).map(a => (onMain.includes(a.id) ? SP.hostOf(a.id, chosen) : SP.runtimeName(scope, String(a.id))));
    for (const s of chart?.skills ?? []) {
      const sid = skillId(s);
      // A skill whose `when` does not hold is not wanted (alta-chart §9): neither missing nor shown.
      if (!sid || (typeof s.slug === "string" && !V.holds(s.when, chosen))) continue;
      const agents = typeof s.slug === "string" ? givenTo(sid) : [];
      runtimeObject({ kind: "skill", local: sid, ...(typeof s.version === "string" ? { version: s.version } : {}), ...(agents.length ? { agents } : {}) }, isText(s.title) ? s.title : skillNames[sid] ? word(skillNames[sid]) : undefined);
    }
    for (const a of chart?.automations ?? []) if (V.holds(a.when, chosen) && madeHere(a)) runtimeObject({ kind: "automation", local: String(a.key), on: turnedOn(a.key) }, a.title);
    // An automation of the chart whose `when` does not hold is created off with its agent (agent.create creates every
    // automation of the agent, off; a value changed later turns another one on): while it is off, it is the release's,
    // neither outside any chart nor an extra; turned on, it is an extra (`ObjectExtra`).
    for (const a of chart?.automations ?? []) {
      if (V.holds(a.when, chosen)) continue;
      const w = { kind: "automation", local: String(a.key), on: false };
      const cmp = Y.compareObject(w, answer, owner, carried);
      if (cmp.missing || cmp.seen === "on") continue;
      const key = Y.claimKey("automation", answer, w.local, owner);
      if (key && claimed.has(runtime)) claimed.get(runtime).add(key);
      wanted.push(w);
    }
    // What carries this chart's label and is no longer wanted (`ObjectExtra`): shown, health from its proofs.
    for (const x of Y.extraObjects(owner, wanted, answer)) {
      const h = namedHealth(x.kind, x.local);
      add(x.kind, x.local, word(x.local), { status: "out-of-sync", reason: "ObjectExtra" }, h ? healthOfProof(h) : { status: "unknown" },
        { wanted: false, seen: true, readAt: seenAt });
    }

    // A connection per need: synced when the release has a binding; its health is its provider's alive proof
    // (`need-<provider>`), which this chart carries or the installed system chart does (core/charts/bindings.ts).
    for (const [need, decl] of Object.entries(N.needsOf(raw ?? {}))) {
      const pid = record.bindings?.[need];
      const p = typeof pid === "string" ? N.provider(pid) : undefined;
      if (!p) {
        if (!decl.optional) add("connection", need, word(need), { status: "out-of-sync", reason: "ObjectMissing" }, { status: "missing", reason: "ObjectMissing" }, { wanted: true, seen: false });
        continue;
      }
      let h = { status: "healthy" };
      if (p.proof) {
        const proofId = `need-${p.id}`;
        const own = alive.find(x => x.id === proofId);
        const carrier = own || !system ? key(proofId) : SP.guardKey(S.releaseScope(system.raw ?? system.chart, system.record), system.record.chart, proofId);
        const proof = own ?? (system?.chart?.proofs?.alive ?? []).find(x => x.id === proofId);
        h = proofHealth(proof, entries[carrier], rows.get(carrier), atMs);
      }
      add("connection", need, p.label, { status: "synced" }, healthOfProof(h), h.readAt ? { readAt: h.readAt } : {});
    }

    // A connection per sign-in of the chart's own (RFC 0070): its proof as last read (./signins.mjs). Not signed in: the
    // chart does not work, whatever its parts say. An optional one is listed once it is signed in.
    const own = signinReleases([{ record, raw, chart, chosen }])[0];
    for (const s of own?.signins ?? []) {
      if (!s.proof) continue;
      const step = `signin-${s.id}`, r = signinReadings[SI.signinKey(own, step)];
      const optional = (raw ?? chart).signins?.[s.id]?.optional === true;
      if (optional && r?.status !== "pass") continue;
      const readAt = r?.readAt ? { readAt: r.readAt } : {};
      const title = P.signinTitle(s.use, s.args, s.id);
      if (r?.status === "pass") add("connection", step, title, { status: "synced" }, { status: "healthy" }, readAt);
      else if (r?.status === "fail") add("connection", step, title, { status: "out-of-sync", reason: "SigninMissing" }, { status: "missing", reason: "SigninMissing" }, { wanted: true, seen: false, ...readAt });
      else add("connection", step, title, { status: "unknown", reason: "NotObserved" }, { status: "unknown", reason: "NotObserved" }, readAt);
    }

    for (const p of alive) {
      const h = aliveHealth.get(p.id);
      const repairs = (p.repair ?? []).filter(r => REPAIR_ID.test(String(r)) && (chart.repairs ?? []).some(x => x.id === r));
      add("proof", S.proofLocalId("alive", p.id), W.proofTitle(p, COPY), undefined, healthOfProof(h),
        { ...(h.readAt ? { readAt: h.readAt } : {}), ...(repairs.length ? { repairs } : {}) });
    }

    // A part: while its install goes on or after a failed run, its condition (a `Drifted` one is a drift: `PartDrift`),
    // with when the guard last read it; once done, its `check` as last read (a part with no `proof` has nothing to read and is not listed).
    for (const [pid, p] of parts) {
      const title = isText(p.title) ? p.title : word(pid);
      const local = S.proofLocalId("part", pid);
      const c = installingCond(`proof/part/${pid}`);
      // Its last reading, when the guard read it since (a part `Failed` is read at every round: its `readAt`).
      const seenAt = c && Array.isArray(p.proof) && p.proof.length ? partReading(readings, key(pid))?.lastAt : undefined;
      if (c) { add("proof", local, title, c.state === "Drifted" ? { status: "out-of-sync", reason: "PartDrift" } : { status: "unknown" }, { status: "unknown" }, seenAt ? { readAt: iso(seenAt) } : {}); continue; }
      if (!Array.isArray(p.proof) || !p.proof.length) continue;
      const r = partRead(pid, p);
      if (!r) { add("proof", local, title, { status: "unknown", reason: "NotObserved" }, { status: "unknown", reason: "NotObserved" }); continue; }
      const readAt = { readAt: iso(r.lastAt) };
      if (r.status === "ok") add("proof", local, title, { status: "synced" }, { status: "healthy" }, readAt);
      else if (r.status === "drift") add("proof", local, title, { status: "out-of-sync", reason: "PartDrift", ...(isText1(r.detail) ? { message: r.detail } : {}) }, { status: "degraded", reason: "PartDrift", ...(isText1(r.detail) ? { message: r.detail } : {}) }, readAt);
      else add("proof", local, title, { status: "unknown" }, { status: "unknown" }, readAt);
    }

    const observedRevision = Y.observedRevision(owner, answer, carried);
    return S.withAxes({ chart: id, space: scope, ...(project ? { project } : {}), version: record.version, revision: record.revision, ...(record.pinned === true ? { pinned: true } : {}), ...(observedRevision !== undefined ? { observedRevision } : {}), target, objects });
  });

  // A bundle's members (RFC 0037): each one's instance here, read from the releases above.
  for (const { record, raw, chart } of releases) {
    const c = raw ?? chart;
    if (c?.kind !== "bundle") continue;
    const row = docReleases.find(x => x.chart === record.chart && x.project === undefined && x.space === spaceOfScope(S.releaseScope(c, record)));
    if (row) row.members = S.bundleMemberStates((c.requires?.charts ?? []).filter(m => typeof m?.id === "string"), row.space, docReleases);
  }

  // What is left to do (RFC 0004 §6, core/system/todo.ts): the guard's stops and requests, the differences, the
  // unfinished install steps, as steps of each chart's install quest.
  const agentNames = Object.fromEntries(hostAgents().flatMap(a => (a.title?.en && a.title?.fr ? [[a.name, a.title]] : [])));
  const todo = T.todos([...releases].filter(r => r.chart).sort((a, b) => (a.record.chart < b.record.chart ? -1 : 1)).map(({ record, chart, raw, chosen }) => {
    const incidents = {};
    for (const p of chart.proofs?.alive ?? []) {
      const inc = entries[SP.guardKey(scopeOfRecord(record) ?? S.releaseScope(raw ?? chart, record), record.chart, p.id)]?.incident;
      if (inc) incidents[p.id] = { ...(inc.stop ? { stop: inc.stop } : {}), ...(inc.asked ? { asked: inc.asked } : {}) };
    }
    // The guard's sync repair (RFC 0004 lot 4e): what it puts back by itself is no todo.
    const sync = guard?.sync?.state && typeof guard.sync.state === "object" ? { reapply: { state: guard.sync.state, tried: Object.keys(guard.sync.tried ?? {}) } } : {};
    const project = typeof record.project === "string" ? record.project : undefined;
    const space = project ? record.space : S.releaseScope(raw ?? chart, record);
    return { chart, raw, record, chosen, agentNames, space, ...(project ? { project } : {}), objects: docReleases.find(d => d.chart === record.chart && d.space === space && d.project === project)?.objects ?? [], incidents, ...sync };
  }));

  // What the runtimes hold with no owner label and no release claims (RFC 0004 §4 `outside`): listed, never a state.
  const outside = observed.flatMap(o => Y.outsideObjects(o.answer, claimed.get(o.runtime)))
    .filter((x, i, all) => all.findIndex(y => y.kind === x.kind && y.id === x.id) === i);

  // The spaces (RFC 0020 §11): their axes from their releases, who holds each role, what is missing.
  const rowsOfSpaces = S.spaceRows(spaces, docReleases, releases.map(r => r.raw ?? r.chart).filter(Boolean));

  // The connections of the machine (RFC 0031 §4, core/system/connections.ts): the providers the releases are bound to
  // and those this machine can take, the connector charts installed and those of the catalog, each space's sites.
  const connRelease = ({ record, raw, chart, chosen }) => {
    const project = typeof record.project === "string" ? record.project : undefined;
    const space = project ? record.space : S.releaseScope(raw ?? chart, record);
    const d = docReleases.find(x => x.chart === record.chart && x.space === space && x.project === project);
    const needs = {};
    for (const o of d?.objects ?? []) if (o.kind === "connection") needs[o.id.split("/").pop()] = { health: o.health, ...(o.reason ? { reason: o.reason } : {}) };
    const worstObj = (d?.objects ?? []).find(o => o.health === d.health && o.reason);
    const bindings = Object.fromEntries(Object.entries(record.bindings ?? {}).filter(([, v]) => typeof v === "string" && N.provider(v)));
    const c = raw ?? chart ?? {};
    return { chart: record.chart, space, ...(project ? { project } : {}), ...(c.kind === "system" ? { system: true } : {}),
      ...(isText(c.title) ? { title: { en: c.title.en, fr: c.title.fr } } : {}), ...(isText(c.summary) ? { summary: { en: c.summary.en, fr: c.summary.fr } } : {}),
      ...(K.connectsOf(c) ? { connects: K.connectsOf(c) } : {}), requires: RQ.requiredCharts(c, chosen ?? record.values ?? {}).map(x => x.id),
      bindings, health: d?.health ?? "unknown", ...(worstObj ? { reason: worstObj.reason } : {}), needs };
  };
  const connRels = releases.filter(r => r.record).map(connRelease);
  // The sign-ins of each connection (RFC 0038 §3): its releases' sign-ins, their proofs as last read, the spaces' sites.
  const siRels = signinReleases(releases);
  const siteHosts = id => new Set([...(spaces.find(x => x.id === id)?.sites ?? []).map(x => x.host),
    ...siRels.filter(r => SI.sitesSpace(r.space) === id).flatMap(r => r.sites.filter(n => r.bindings[n.need] === N.SIGNIN_BROWSER).flatMap(n => n.sites))]).size;
  const connRows = CN.connectionRows({
    releases: connRels,
    catalog: connectors.flatMap(c => (K.connectsOf(c) && isText(c.title) ? [{ id: c.id, title: { en: c.title.en, fr: c.title.fr }, ...(isText(c.summary) ? { summary: { en: c.summary.en, fr: c.summary.fr } } : {}), connects: K.connectsOf(c), ...(c.status === "soon" ? { soon: true } : {}) }] : [])),
    spaces: spaces.map(x => ({ id: x.id, ...(x.bindings ? { bindings: x.bindings } : {}), ...(siteHosts(x.id) ? { sites: siteHosts(x.id) } : {}) })),
    ...(carries ? { carries } : {}),
    // A channel as an account: every sign-in passes, its pairing included (RFC 0041 §6).
    signedIn: id => SI.accountSignedIn(id, signinReadings),
    toPair: id => SI.channelToPair(id, signinReadings),
    // A channel no chart is bound to: the system chart carries its proof (withHeldChannels, core/charts/bindings.ts).
    held: id => {
      const proof = (system?.chart?.proofs?.alive ?? []).find(p => p.id === `need-${id}`);
      if (!proof) return undefined;
      const k = SP.guardKey(S.releaseScope(system.raw ?? system.chart, system.record), system.record.chart, proof.id);
      const h = proofHealth(proof, entries[k], rows.get(k), atMs);
      // Not read yet (the channel was just connected): its sign-ins hold, no health is said.
      return !h.readAt ? undefined : { health: h.status, ...(h.reason ? { reason: h.reason } : {}) };
    },
    // Each account's logins (RFC 0039 §1): the runtime's answer to `accounts`, in the owner's order.
    accounts: id => (logins?.[id] ? AC.accountsOf(logins[id], accountsFile, id, at) : undefined),
  });
  const connections = SI.withSignins(connRows, { releases: siRels, spaces: spaces.map(x => ({ id: x.id, ...(Array.isArray(x.sites) ? { sites: x.sites } : {}) })), readings: signinReadings, now: at });
  // A todo about a connection names it (RFC 0031 §4).
  const withConnection = todo.map(t => {
    const r = connRels.find(x => x.chart === t.chart && x.space === t.space && x.project === t.project);
    const c = CN.todoConnection(t, r, connections);
    return c ? { ...t, connection: c } : t;
  });

  // The first setup (RFC 0031 §5): the parts of the system chart's install and how many are not Ready yet.
  const sys = releases.find(r => (r.raw ?? r.chart)?.kind === "system");
  const sysChart = sys?.chart ?? systemChart;
  const chosenSys = sys ? sys.chosen : systemChart ? V.withDefaults(systemChart.values ?? {}, {}) : {};
  const setupParts = (sysChart?.parts ?? []).filter(p => V.holds(p.when, chosenSys)).map(p => ({ ready: sys?.record?.conditions?.[`part-${p.id}`]?.state === "Ready" }));
  const setup = { ...CN.setupState({ parts: setupParts, ...(typeof setupDoneAt === "string" ? { doneAt: setupDoneAt } : {}), going: setupIsGoing, now: at }), ...(setupBehind ? { behind: true } : {}) };

  // The machine's default of each kind of account (RFC 0031 §6, core/system/defaults.ts): the owner's answer, else the
  // default space's binding; the needs that follow it and those that keep their own.
  const defaults = DF.defaultRows({
    owner,
    spaces: spaces.map(x => ({ id: x.id, ...(x.bindings ? { bindings: x.bindings } : {}) })),
    releases: releases.filter(r => r.record).map((r, i) => ({ chart: connRels[i].chart, space: connRels[i].space, ...(connRels[i].project ? { project: connRels[i].project } : {}), ...((r.raw ?? r.chart)?.kind === "system" ? { system: true } : {}), bindings: connRels[i].bindings, needs: N.needsOf(r.raw ?? r.chart ?? {}) })),
  });

  // The phones of the machine's runtime (RFC 0036, alta-system-1 §3e): its answer to `phones`, when it gives a list.
  const phoneList = PH.phoneRows(phones, phoneLinks);
  return { ...S.emptyDocument(target, at, repair, alert), spaces: rowsOfSpaces, releases: docReleases, ...(outside.length ? { outside } : {}), todo: withConnection, connections, setup, defaults, ...(phoneList ? { phones: phoneList } : {}), ...(ownerVoice ? { ownerVoice } : {}) };
}

/** The guard's `objects` from a document (RFC 0004 §5f): per object id, `{ sync?, health, reason?, since }`. */
export function objectStates(doc) {
  const out = {};
  for (const r of doc?.releases ?? []) for (const o of r.objects ?? [])
    out[o.id] = { ...(o.sync ? { sync: o.sync } : {}), health: o.health, ...(o.reason ? { reason: o.reason } : {}), since: o.since };
  return out;
}

/**
 * The document's `alert` (alta-system-1 §1), from the owner's alert file (server/lib/alert.mjs): `{ status: "ready",
 * provider }` when the engine's sender can use it (the provider of its channel: telegram-bot → telegram), `{ status:
 * "none" }` when there is none, `{ status: "unusable", provider? }` when the sender would refuse it. Never the
 * destination nor the token's place.
 */
export function alertState(home = HOME) {
  const a = readAlert(home);
  const provider = a.channel ? { provider: N.alertProvider(a.channel) } : {};
  if (a.problem) return { status: "unusable", ...provider };
  return a.channel ? { status: "ready", ...provider } : { status: "none" };
}

/**
 * What is installed here, as buildDocument takes it (a release being removed is left out, as the guard does), each
 * with the runtime it is bound to (`runtime`).
 */
export function installedReleases(spaces = spacesOfDocument()) {
  const out = [];
  const listed = new Set(spaces.map(x => x.id));
  // Every instance, the machine scope's and each listed space's (RFC 0020 §11): a space no longer in the spaces file
  // is not the document's.
  for (const { id, scope } of instances()) {
    if (scope !== MACHINE && !listed.has(spaceOfScope(scope))) continue;
    if (isProjectScope(scope) && !spaces.find(x => x.id === spaceOfScope(scope))?.projects?.some(p => p.id === scopeParts(scope).project)) continue;
    const record = release(id, scope);
    if (!record || record.removing) continue;
    const ic = installedChart(id, scope);
    const chosen = ic ? B.withBindings(V.withDefaults(ic.raw.values, record.values ?? {}), releaseBindings(ic.raw, record)) : {};
    const skillNames = {};
    for (const s of ic?.raw?.skills ?? []) {
      const file = typeof s?.slug === "string" && typeof s.path === "string" ? inside(ic.folder, join(s.path, "SKILL.md")) : null;
      const n = file ? skillMdName(file) : undefined;
      if (n) skillNames[s.slug] = n;
    }
    out.push({ record, chart: ic?.chart ?? null, raw: ic?.raw ?? null, chosen, skillNames, runtime: boundRuntime(id) });
  }
  return out;
}

/**
 * The last answer of each runtime to `observe`, whichever process read it (the guard's job, the app's server):
 * runtime → { answer, at } (`at`: ISO, when read), in ~/.local/state/alta/observed.json (mode 600). Kept on disk so that
 * a document written from the last observation (`cached`) by a process that has not observed yet (the app just
 * started) says what the guard last saw, not "not observed". Names of agents, automations and skills only.
 */
export const observedPath = () => join(HOME, ".local/state/alta/observed.json");
const readObserved = () => { const o = readJson(observedPath()); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; };
function keepObserved(fresh) {
  const path = observedPath();
  const all = { ...readObserved() };
  for (const { runtime, answer, at } of fresh) all[runtime] = { answer, at };
  try {
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    const tmp = `${path}.${randomBytes(3).toString("hex")}`;
    writeFileSync(tmp, JSON.stringify(all) + "\n", { mode: 0o600 });
    renameSync(tmp, path);
  } catch { /* the next fresh observation keeps it */ }
}
/** The runtimes the releases are bound to, and the machine's own. */
const runtimesOf = releases => [...new Set([...releases.map(r => r.runtime), machineRuntime()].filter(x => typeof x === "string" && x))];
const UNKNOWN = Object.freeze({ agents: "unknown", automations: "unknown", skills: "unknown" });

/**
 * What each runtime the releases are bound to holds, and the machine's runtime (for `outside`): `[{ runtime, answer,
 * at }]`. With `cached`, the last answer kept (observedPath; none yet: "unknown"), with no call: nothing waits for a
 * runtime. Otherwise the verb `observe` through the dispatcher, read only, once per runtime, kept as the last answer;
 * a runtime that fails answers "unknown".
 */
export async function observeRuntimes(releases, ask = observe, { cached = false } = {}) {
  const ids = runtimesOf(releases);
  if (cached) {
    const kept = readObserved();
    return ids.map(runtime => {
      const last = kept[runtime];
      return last && last.answer && typeof last.answer === "object" ? { runtime, answer: last.answer, ...(typeof last.at === "string" ? { at: last.at } : {}) } : { runtime, answer: { ...UNKNOWN } };
    });
  }
  const fresh = await Promise.all(ids.map(async runtime => {
    let answer;
    try { answer = await ask(runtime); } catch { answer = { ...UNKNOWN }; }
    return { runtime, answer, at: new Date().toISOString() };
  }));
  keepObserved(fresh);
  return fresh;
}

/** What was observed, or what another process observed and kept since then; a runtime of these releases seen by neither is unknown. */
function newest(seen, releases) {
  const kept = readObserved();
  return runtimesOf(releases).map(runtime => {
    const mine = seen.find(o => o.runtime === runtime), last = kept[runtime];
    return last?.answer && typeof last.answer === "object" && typeof last.at === "string" && !(mine?.at && mine.at >= last.at) ? { runtime, answer: last.answer, at: last.at } : mine ?? { runtime, answer: { ...UNKNOWN } };
  });
}

/** The last answer of the machine's runtime to `phones` in this process. */
let lastPhones;
/**
 * What the machine's runtime says of its phones (alta-runtime §3.3, read only): its answer to `phones`, or undefined when
 * it has no such verb, fails or cannot tell. With `cached`, the last answer this process holds, with no call.
 */
export async function observePhones({ cached = false, runtime = machineRuntime() } = {}) {
  if (cached) return lastPhones;
  if (!runtime || !answers(runtime, "phones", "check")) return (lastPhones = undefined);
  try { lastPhones = await call(runtime, "phones", {}, "check"); } catch { lastPhones = undefined; }
  return lastPhones;
}

/** The logins of the document already written, as the runtime's answer would give them (no call). */
function loginsOfDocument() {
  const doc = readJson(systemPath());
  const out = {};
  for (const c of Array.isArray(doc?.connections) ? doc.connections : []) {
    if (c?.kind !== "account" || !Array.isArray(c.accounts) || typeof c.provider !== "string") continue;
    out[c.provider] = c.accounts.map(a => ({ id: a.id, who: a.who, ...(a.plan ? { plan: a.plan } : {}), ...(a.until ? { limitedUntil: a.until } : {}), ...(a.state === "signed-out" ? { signedOut: true } : {}) }));
  }
  return Object.keys(out).length ? out : undefined;
}

/** The last answer of the machine's runtime to `accounts` in this process. */
let lastLogins;
/**
 * What the machine's runtime says of each account's logins (RFC 0039 §4, read only): the `accounts` of its answer to
 * `accounts`, or undefined when it has no such verb, fails or cannot tell. With `cached`, the last answer, with no call.
 */
export async function observeAccounts({ cached = false, runtime = machineRuntime() } = {}) {
  // Cached, but never read in this process (a page that asks the sign-ins again just after a start): the accounts of
  // the document already written; the server reads them once at its start (readAccountsAtStart).
  if (cached) return lastLogins ?? loginsOfDocument();
  if (!runtime || !answers(runtime, "accounts", "check")) return (lastLogins = undefined);
  try {
    const a = (await call(runtime, "accounts", {}, "check"))?.accounts;
    lastLogins = a && typeof a === "object" && !Array.isArray(a) ? a : undefined;
  } catch { lastLogins = undefined; }
  return lastLogins;
}

/**
 * At the server's start: the runtime's logins read once, then the document written again with them, so an AI's
 * accounts show at once instead of at the next guard round.
 */
export async function readAccountsAtStart() {
  await observeAccounts();
  const { refreshSystem } = await import("./refresh.mjs");
  return refreshSystem(undefined, { cached: true });
}

/** Writes in the order they start: a write never replaces the document of one that started after it. */
let started = 0, written = 0;

/**
 * Builds this machine's document and writes it (mode 600, atomically). `{ guard, round?, now?, repair?, journal?,
 * observe?, cached? }`: the guard's state, this round's rows, the machine's repair policy (read with `readPolicy`,
 * server/charts/grants.mjs, when not given), the repairs journal's lines, how a runtime is observed (the dispatcher's
 * `observe`, read only) and `cached` (the last observation this process holds, no call: `observeRuntimes`). Nothing
 * is written while the machine has no name (no `target` in system.toml), when the document fails `checkSystem`, or
 * when a write that started later already wrote or the machine was renamed meanwhile (`stale`; `renamed` for the second). Resolves to `{ written, path, doc?, problems?, stale?, renamed? }`.
 * @param {{ guard?: any, round?: any[], now?: number, repair?: any, journal?: any[], observe?: (id?: any, ctx?: any) => Promise<any>, cached?: boolean }} [opts]
 */
export async function writeSystem({ guard, round = [], now = Date.now(), repair = readPolicy().policy, journal = [], observe: ask = observe, cached = false } = {}) {
  const ticket = ++started;
  const path = systemPath();
  const { target, problem } = readTarget(HOME);
  if (!target) return { written: false, path, problems: [problem] };
  let spaces = spacesOfDocument(), releases = installedReleases(spaces);
  const seen = await observeRuntimes(releases, ask, { cached });
  const phones = await observePhones({ cached });
  const logins = await observeAccounts({ cached });
  // The proofs of the sign-ins (RFC 0038 §3): those not read for a while, unless only the last readings are wanted.
  const signinReadings = cached ? storedReadings() : await readSignins(releases, { now, carries: connectionInputs().carries });
  // Those reads may take a minute, in which an install ends: from here to the write nothing waits, and what is on the
  // disk is read now. The guard and the app are two processes: the last observation is the newest either of them kept.
  spaces = spacesOfDocument();
  releases = installedReleases(spaces);
  const observed = newest(seen, releases);
  const inputs = connectionInputs();
  // Each space's knowledge (alta-knowledge-0.1 §9): the states of its blocks and counts of its documents.
  const setupDoneAt = readSetupDone(), save = saveNow(), setupIsGoing = setupGoing(save), setupBehind = behindOf(save);
  const owner = N.ownerFromAnswers(readJson(answersPath()));
  const doc = withKnowledge(buildDocument({ target, at: iso(now), repair, alert: alertState(), spaces, releases, guard, round, observed, journal, ...inputs, setupDoneAt, setupIsGoing, setupBehind, owner, phones, phoneLinks: Object.keys(readLinks()), signinReadings, logins, accountsFile: readAccountsFile(), host: describeHost(), ownerVoice: OV.ownerVoiceRow(ownerVoiceState()) }), { now: iso(now) });
  const problems = S.checkSystem(doc);
  if (problems.length) return { written: false, path, doc, problems };
  // A newer write is there, or the machine was renamed while this one was read: it would put back what is no more.
  if (readTarget(HOME).target !== target) return { written: false, path, doc, stale: true, renamed: true };
  if (ticket < written) return { written: false, path, doc, stale: true };
  written = ticket;
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const tmp = `${path}.${randomBytes(3).toString("hex")}`;
  writeFileSync(tmp, JSON.stringify(doc) + "\n", { mode: 0o600 });
  renameSync(tmp, path);
  // The first setup, seen done for the first time: kept, so that it stays done (RFC 0031 §5).
  if (doc.setup?.done && !setupDoneAt) {
    const st = setupStatePath(), t2 = `${st}.${randomBytes(3).toString("hex")}`;
    writeFileSync(t2, JSON.stringify({ doneAt: doc.setup.at }) + "\n", { mode: 0o600 });
    renameSync(t2, st);
  }
  return { written: true, path, doc };
}

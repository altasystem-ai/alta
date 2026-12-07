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
// Until a runtime answers `observe` (RFC 0004 lot 4), agents, automations and skills are `sync: unknown`
// (`NotObserved`) and take their health from the alive proofs that name them; one that no alive proof names is
// `unknown` (`NotObserved`): never `healthy` without a proof. A connection (one per need) is synced when its release
// has a binding for it, and takes its health from its provider's alive proof, which this chart carries or the
// installed system chart does. An alive proof's health comes from the guard's readings.
// While an install goes on, the release record's conditions (alta-chart §14, `conditions`: one per step of the
// chart's install quest, `part-<id>`, `need-<id>`, …) give health by the table of RFC 0004 §2 (`healthOf`): a part
// that is not `Ready` is listed (`proof part/<id>`) and gives its health to what it creates (the agent of
// `agent.create`, the main agent of `agent.render-main`, the automation of `automation.enable`, the skill of
// `skill.install`, the connection of its `runtime.bind` part or its need step, an alive proof that names the part).
// `todo` is core/system/todo.ts's, from the guard's stops and requests, the differences and the unfinished install
// steps. Parts' `check`, `observedRevision` and `outside` come with their own lots; the ready and installed proofs are
// read by no round, so they are not listed yet.
// Never a value of a release, a file's content, a secret, an account or a model name.

import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { dirname, join } from "node:path";
import { HOME, ROOT } from "../lib/paths.mjs";
import { readAlert } from "../lib/alert.mjs";
import { core } from "../lib/core.mjs";
import { inside, installedChart, release, releaseBindings } from "../lib/charts.mjs";
import { installed } from "../lib/releases.mjs";
import { readTarget } from "../lib/target.mjs";
import { readPolicy } from "../charts/grants.mjs";
import { lastRepairs } from "../charts/tell.mjs";

const S = await core("system/document.ts");
const V = await core("charts/values.ts");
const B = await core("charts/bindings.ts");
const N = await core("charts/needs.ts");
const R = await core("charts/repairs.ts");
const W = await core("system/titles.ts");
const C = await core("charts/conditions.ts");
const T = await core("system/todo.ts");

export const systemPath = () => join(HOME, ".local/state/alta/system.json");

const REPAIR_ID = /^[a-z][a-z0-9-]{0,40}$/;
const iso = ms => new Date(ms).toISOString();
const isText = t => t && typeof t === "object" && typeof t.en === "string" && t.en.trim() && typeof t.fr === "string" && t.fr.trim();
const word = s => ({ en: String(s), fr: String(s) });
const readJson = f => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };
/** The words of the document (RFC 0004 §7): content/copy/<lang>/system.json. */
const COPY = { en: readJson(join(ROOT, "content/copy/en/system.json")) ?? {}, fr: readJson(join(ROOT, "content/copy/fr/system.json")) ?? {} };

/** The `name:` a skill's SKILL.md writes in its front matter (the first 4 KB only), or undefined. */
export function skillMdName(file) {
  let head = "";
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
 * round has no open incident, so it last passed.
 */
export function proofHealth(proof, entry, row) {
  if (!entry?.lastAt) return { status: "unknown" };
  const readAt = iso(entry.lastAt);
  if (row?.result === "ran") return { status: "progressing", readAt };
  const status = row?.status && row.status !== "not-due" ? row.status : entry.incident ? "fail" : "pass";
  if (status === "pass") return { status: "healthy", readAt };
  if (status === "unverifiable") return { status: "unknown", readAt };
  const grace = proof?.grace ?? R.REPAIR_RULES.grace;
  if ((entry.incident?.failures ?? 0) < grace) return { status: "healthy", readAt };
  return { status: "degraded", reason: entry.incident?.stop ?? "ProofFails", readAt };
}

/** Does an alive proof's check name this object (`agent { id }`, `automation { key }`, `skill { name }`)? */
const names = (check, kind, id) =>
  check?.type === kind && String(kind === "agent" ? check.id : kind === "automation" ? check.key : check.name) === id;

/** The local id of a chart's skill: its slug, or the name of an `@scope/name` ref (what the runtime installs). */
const skillId = s => (typeof s?.slug === "string" ? s.slug : typeof s?.ref === "string" ? s.ref.split("/").pop() : null);

/**
 * The conditions of a release record (alta-chart §14), by step of its install quest: `{ "<step id>": { state,
 * reason? } }`, what is not a condition left out. Nothing else of a condition is read (its `detail` is a line of a
 * program, never shown here).
 */
export function stepConditions(record) {
  const out = new Map();
  const cs = record?.conditions;
  if (!cs || typeof cs !== "object" || Array.isArray(cs)) return out;
  for (const [step, c] of Object.entries(cs)) {
    if (!S.isTodoStep(step) || !c || typeof c !== "object" || !C.CONDITION_STATES.includes(c.state)) continue;
    out.set(step, { state: c.state, ...(C.CONDITION_REASONS.includes(c.reason) ? { reason: c.reason } : {}) });
  }
  return out;
}

/** What a part creates, as `<kind>/<local id>` of the document's objects (core/system/todo.ts, the header's list). */
const createdBy = p => T.createdBy(p ?? {});

/**
 * The document, pure: `{ target, at, repair?, alert?, releases, guard, round? }`.
 *   alert     where the guard tells the owner outside the game (`alertState`): `{ status: "none" }` when absent
 *   releases  [{ record, chart, raw, chosen, skillNames? }]: the release record, the chart with its needs bound, the
 *             chart file, the chosen values with the bindings (what a `when` reads), the names the chart's own skills
 *             write in their SKILL.md (by slug)
 *   guard     the guard's state: `{ proofs: { "<chart>/<proof id>": { failures, incident, lastAt } },
 *             objects?: { "<object id>": { sync?, health, reason?, since } } }`: `since` is kept while an object's
 *             statuses and reason are the same (RFC 0004 §5f)
 *   round     this round's rows `[{ chart, proof, status, result? }]` (guardOnce's answer)
 *   journal   the repairs journal's lines (guard.mjs `ledgerLines`): each object's `lastRepair` (tell.mjs `lastRepairs`)
 * The caller checks it (`checkSystem`) before anything reads it.
 */
export function buildDocument({ target, at, repair = S.DEFAULT_REPAIR_POLICY, alert = { status: "none" }, releases, guard, round = [], journal = [] }) {
  const last = lastRepairs(journal);
  // The installed system chart (kind `system`): it carries the alive proof of the providers it binds (carriesFor,
  // core/charts/bindings.ts), which another chart's connections read.
  const system = releases.find(r => (r.raw ?? r.chart)?.kind === "system");
  const before = guard?.objects && typeof guard.objects === "object" ? guard.objects : {};
  const entries = guard?.proofs ?? {};
  const rows = new Map(round.map(x => [`${x.chart}/${x.proof}`, x]));

  const docReleases = [...releases].sort((a, b) => (a.record.chart < b.record.chart ? -1 : 1)).map(({ record, chart, raw, chosen, skillNames = {} }) => {
    const id = record.chart;
    const objects = [];
    const seen = new Set();
    const alive = (chart?.proofs?.alive ?? []).filter(p => V.holds(p.when, chosen));
    const aliveHealth = new Map(alive.map(p => [p.id, proofHealth(p, entries[`${id}/${p.id}`], rows.get(`${id}/${p.id}`))]));

    // The install under way: each object's condition is the worst of the steps that create it, while not Ready.
    const conds = stepConditions(record);
    const parts = new Map(B.withMainPart(chart ?? {}).map(p => [String(p.id), p]));
    const stepsOf = new Map();
    const link = (key, step) => { if (conds.has(step)) stepsOf.set(key, [...(stepsOf.get(key) ?? []), conds.get(step)]); };
    for (const [pid, p] of parts) { for (const key of createdBy(p)) link(key, `part-${pid}`); link(`proof/part/${pid}`, `part-${pid}`); }
    for (const n of Object.keys(N.needsOf(raw ?? {}))) link(`connection/${n}`, `need-${n}`);
    for (const p of alive) if (typeof p.part === "string" && parts.has(p.part)) link(`proof/alive/${p.id}`, `part-${p.part}`);
    const installing = key => {
      const cs = stepsOf.get(key);
      if (!cs?.length) return null;
      const c = C.worst(cs.map(x => ({ ...x, since: at })));
      return c.state === "Ready" ? null : { status: S.healthOf(c.state), ...(c.reason ? { reason: c.reason } : {}) };
    };

    const add = (kind, local, title, sync, health, extra = {}) => {
      const oid = S.objectId(target, id, kind, local);
      if (!S.parseObjectId(oid) || seen.has(oid)) return;
      seen.add(oid);
      health = installing(`${kind}/${local}`) ?? health;
      const flat = S.objectState(sync ? { type: "sync", since: at, ...sync } : undefined, { type: "health", since: at, ...health });
      const old = Object.hasOwn(before, oid) ? before[oid] : null;
      const same = old && old.sync === flat.sync && old.health === flat.health && old.reason === flat.reason;
      objects.push({ kind, id: oid, title: isText(title) ? title : word(local), ...flat, since: same && typeof old.since === "string" ? old.since : at, ...extra, ...(last.has(oid) ? { lastRepair: last.get(oid) } : {}) });
    };
    // An agent, an automation or a skill: not observed yet; its health from the alive proofs that name it, `unknown`
    // when none does (until `observe`, RFC 0004 lot 4d, says it is there).
    const notObserved = { status: "unknown", reason: "NotObserved" };
    const namedHealth = (kind, local) => {
      const hs = alive.filter(p => names(p.check, kind, local)).map(p => aliveHealth.get(p.id));
      if (!hs.length) return notObserved;
      const status = S.worstHealth(hs.map(h => h.status));
      return hs.find(h => h.status === status);
    };
    const runtimeObject = (kind, local, title, summary) => {
      const h = namedHealth(kind, local);
      add(kind, local, title, notObserved, { status: h.status, ...(h.reason ? { reason: h.reason } : {}) }, { ...(isText(summary) ? { summary: { en: summary.en, fr: summary.fr } } : {}), ...(h.readAt ? { readAt: h.readAt } : {}) });
    };

    for (const a of chart?.agents ?? []) if (V.holds(a.when, chosen)) runtimeObject("agent", String(a.id), a.name, a.summary);
    if (chart?.kind === "system" && chart.main) runtimeObject("agent", "main", isText(chart.main.name) ? chart.main.name : { en: "Main agent", fr: "Agent principal" });
    // A skill's words: its `title`, else the name in its SKILL.md, else its id (RFC 0004 §7).
    for (const s of chart?.skills ?? []) { const sid = skillId(s); if (sid) runtimeObject("skill", sid, isText(s.title) ? s.title : skillNames[sid] ? word(skillNames[sid]) : undefined); }
    for (const a of chart?.automations ?? []) if (V.holds(a.when, chosen)) runtimeObject("automation", String(a.key), a.title);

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
        const carrier = own || !system ? id : system.record.chart;
        const proof = own ?? (system?.chart?.proofs?.alive ?? []).find(x => x.id === proofId);
        h = proofHealth(proof, entries[`${carrier}/${proofId}`], rows.get(`${carrier}/${proofId}`));
      }
      add("connection", need, p.label, { status: "synced" }, { status: h.status, ...(h.reason ? { reason: h.reason } : {}) }, h.readAt ? { readAt: h.readAt } : {});
    }

    for (const p of alive) {
      const h = aliveHealth.get(p.id);
      const repairs = (p.repair ?? []).filter(r => REPAIR_ID.test(String(r)) && (chart.repairs ?? []).some(x => x.id === r));
      add("proof", S.proofLocalId("alive", p.id), W.proofTitle(p, COPY), undefined, { status: h.status, ...(h.reason ? { reason: h.reason } : {}) },
        { ...(h.readAt ? { readAt: h.readAt } : {}), ...(repairs.length ? { repairs } : {}) });
    }

    // A part of the install that is not Ready yet (its `check` is read with lot 4d: its sync is not known here).
    for (const [pid, p] of parts) if (installing(`proof/part/${pid}`))
      add("proof", S.proofLocalId("part", pid), isText(p.title) ? p.title : word(pid), { status: "unknown" }, { status: "unknown" });

    return S.withAxes({ chart: id, version: record.version, revision: record.revision, ...(record.pinned === true ? { pinned: true } : {}), target, objects });
  });

  // What is left to do (RFC 0004 §6, core/system/todo.ts): the guard's stops and requests, the differences, the
  // unfinished install steps, as steps of each chart's install quest.
  const todo = T.todos([...releases].filter(r => r.chart).sort((a, b) => (a.record.chart < b.record.chart ? -1 : 1)).map(({ record, chart, raw, chosen }) => {
    const incidents = {};
    for (const p of chart.proofs?.alive ?? []) {
      const inc = entries[`${record.chart}/${p.id}`]?.incident;
      if (inc) incidents[p.id] = { ...(inc.stop ? { stop: inc.stop } : {}), ...(inc.asked ? { asked: inc.asked } : {}) };
    }
    return { chart, raw, record, chosen, objects: docReleases.find(d => d.chart === record.chart)?.objects ?? [], incidents };
  }));

  return { ...S.emptyDocument(target, at, repair, alert), releases: docReleases, todo };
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

/** What is installed here, as buildDocument takes it (a release being removed is left out, as the guard does). */
function installedReleases() {
  const out = [];
  for (const id of Object.keys(installed())) {
    const record = release(id);
    if (!record || record.removing) continue;
    const ic = installedChart(id);
    const chosen = ic ? B.withBindings(V.withDefaults(ic.raw.values, record.values ?? {}), releaseBindings(ic.raw, record)) : {};
    const skillNames = {};
    for (const s of ic?.raw?.skills ?? []) {
      const file = typeof s?.slug === "string" && typeof s.path === "string" ? inside(ic.folder, join(s.path, "SKILL.md")) : null;
      const n = file ? skillMdName(file) : undefined;
      if (n) skillNames[s.slug] = n;
    }
    out.push({ record, chart: ic?.chart ?? null, raw: ic?.raw ?? null, chosen, skillNames });
  }
  return out;
}

/**
 * Builds this machine's document and writes it (mode 600, atomically). `{ guard, round?, now?, repair? }`: the guard's
 * state, this round's rows and the machine's repair policy (read with `readPolicy`, server/charts/grants.mjs, when not
 * given). Nothing is written while the machine has no name (no `target` in system.toml) or when
 * the document fails `checkSystem`. Returns `{ written, path, doc?, problems? }`.
 */
export function writeSystem({ guard, round = [], now = Date.now(), repair = readPolicy().policy, journal = [] } = {}) {
  const path = systemPath();
  const { target, problem } = readTarget(HOME);
  if (!target) return { written: false, path, problems: [problem] };
  const doc = buildDocument({ target, at: iso(now), repair, alert: alertState(), releases: installedReleases(), guard, round, journal });
  const problems = S.checkSystem(doc);
  if (problems.length) return { written: false, path, doc, problems };
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const tmp = `${path}.${randomBytes(3).toString("hex")}`;
  writeFileSync(tmp, JSON.stringify(doc) + "\n", { mode: 0o600 });
  renameSync(tmp, path);
  return { written: true, path, doc };
}

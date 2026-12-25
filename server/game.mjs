// What the game reads: the system map (or the demo state), and the game itself: branches (alta.game/0.1 or 0.2; the
// client upgrades in memory), the quest fragments of content/quests/*.json, results of the read-only checks
// (each kept 20 s, then served while it is read again), quests proven by the machine, the Daemon's name, what the server may do (caps), the host it runs on,
// and where the runtime's Control UI is.

import { existsSync, readdirSync } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { DEMO } from "./lib/args.mjs";
import { ALLOW_ASK, CAPS } from "./lib/caps.mjs";
import { describeHost, MODE } from "./lib/mode.mjs";
import { helpers } from "./runtimes/index.mjs";
import { BRANCHES_LIVE, BRANCHES_SNAPSHOT, BRIDGES, DEMO_MAP, HOME, MAP, QUESTS_DIR } from "./lib/paths.mjs";
import { identityName, lastModel, provenQuests, runCheck, skillLister, withFix } from "./checks/index.mjs";
import { forgetReads, sharingReads } from "./checks/run.mjs";
import { forget as forgetModels } from "./checks/model.mjs";
import { forget as forgetChannels } from "./checks/channel.mjs";
import { forget as forgetNodes } from "./checks/permission.mjs";
import { forget as forgetSkills } from "./checks/skill.mjs";
import { sources } from "./sources.mjs";
import { catalogInstall, fromChart, installed, installedCharts } from "./lib/releases.mjs";
import { core } from "./lib/core.mjs";

const F = await core("quests/from.ts");
// The game renders each chart's install plan (core/charts/plan.ts) as its quests.
const FC = await core("quests/from-chart.ts");
// Who answers each check type: the protocol's, and those the game registered (through the quests module above).
const { answeredBy } = await core("steps/checks.ts");

/** The quests of a chart's plan, as a fragment; `install: false` leaves the install quest out, `only` keeps it alone. */
function chartFragment({ chart, options, removing = false }, { install = true, only = false } = {}) {
  const f = FC.chartToQuests(chart, { ...options, removing });
  // Its install quest names the instance's space outside the machine scope and `default` (RFC 0020 §3).
  const own = q => q.uid === FC.chartQuestUid(chart.id, options?.space, "install", f.branch, options?.project);
  return only ? { ...f, quests: f.quests.filter(own) } : install ? f : { ...f, quests: f.quests.filter(q => !own(q)) };
}

// The runtime's own Control UI (served by the runtime on the loopback; its adapter says where). The game only links to
// it: the UI refuses to be framed (X-Frame-Options: DENY), and its sign-in stays its own; no token passes through the game.
// Hosted mode (one VM per customer): a same-origin reverse proxy serves the Control UI, and then it can be framed.
// ALTA_CONTROL_UI sets its address (a path of that proxy), ALTA_CONTROL_UI_EMBED=1 shows it inside the game.
let controlUi = process.env.ALTA_CONTROL_UI ?? null;
const CONTROL_UI_EMBED = process.env.ALTA_CONTROL_UI_EMBED === "1";
export async function findControlUi() {
  if (DEMO || controlUi) return;
  try { controlUi = (await helpers().controlUi?.()) ?? null; } catch { controlUi = null; }
}

export async function world() {
  if (!DEMO && existsSync(MAP)) {
    const s = await stat(MAP);
    return { map: JSON.parse(await readFile(MAP, "utf8")), demo: false, source: MAP.replace(HOME, "~"), mtime: s.mtime.toISOString() };
  }
  return { map: JSON.parse(await readFile(DEMO_MAP, "utf8")), demo: true, source: "content/demo/system-map.demo.json" };
}

async function readJson(p) { return JSON.parse(await readFile(p, "utf8")); }
const GAME_SCHEMAS = new Set(["alta.game/0.1", "alta.game/0.2", "alta.game/0.3"]);
const FRAGMENT_SCHEMAS = new Set(["alta.quests/0.2", "alta.quests/0.3"]);

/** Quest fragments (alta.quests/0.2 or 0.3) of content/quests/, by file name. A broken file is reported, not read. */
export async function fragments(dir = QUESTS_DIR) {
  const out = [], problems = [];
  if (!existsSync(dir)) return { list: out, problems };
  for (const f of readdirSync(dir).filter(x => x.endsWith(".json")).sort()) {
    try {
      const j = await readJson(join(dir, f));
      if (!FRAGMENT_SCHEMAS.has(j?.schema) || typeof j.branch !== "string" || !Array.isArray(j.quests)) problems.push(`${f}: not an alta.quests fragment (0.2 or 0.3)`);
      else out.push(j);
    } catch { problems.push(`${f}: unreadable`); }
  }
  return { list: out, problems };
}

/** Adds fragments to their branch (same rule as core mergeFragments: unknown branch or repeated uid left out). */
export function mergeFragments(g, list) {
  const branches = g.branches.map(b => ({ ...b, acts: [...(b.acts ?? [])], skills: [...(b.skills ?? [])], quests: [...(b.quests ?? [])] }));
  const uids = new Set(branches.flatMap(b => b.quests.map(q => q.uid)));
  for (const f of list) {
    const b = branches.find(x => x.id === f.branch);
    if (!b) continue;
    for (const a of f.acts ?? []) if (!b.acts.some(x => x.id === a.id)) b.acts.push(a);
    for (const s of f.skills ?? []) if (!b.skills.some(x => x.id === s.id)) b.skills.push(s);
    for (const q of f.quests) if (q?.uid && !uids.has(q.uid)) { uids.add(q.uid); b.quests.push(q); }
  }
  return { ...g, branches };
}

const skills = skillLister();
/** How long a check's result is served as it is; after that it is still served once and read again behind. */
const FRESH_MS = 20000;
/** A result older than this is not served: the request waits for the check to answer again. */
const STALE_MS = 10 * 60 * 1000;
/**
 * The results of the checks, one by one (`key` of the check → `{ at, value }`), and the checks running now (`key` →
 * promise). A round runs only the checks it has no result for: a page that asks for one more chart's install quest
 * waits for that chart's checks alone, never for the whole game again.
 */
let results = new Map();
let running = new Map();
/** What the checks said before the last freshen: served for the quests a request does not name, while they run again. */
let before = new Map();
/** The system map the results were read against: a new map, the checks that read it (`module`, a script) again. */
let resultsOf = "";
let freshAt = 0;
/** The last freshen kept the programs' answers (a release record written). */
let readsKept = false;
/** Bumped by each freshen: checks that started before it are not kept (they may have read the state before a write). */
let checkGen = 0;
/**
 * "Check again": the next game() runs every check now (at most once every 2 s, always after a write of this server).
 * The answers the runtime's programs gave (checks/run.mjs, and the runtime's own) are dropped too, so a proof right
 * after a run reads the state after it; `reads: false` keeps them, for a write that changes only Alta's own files (a
 * release record, an answer): the checks run again over what the programs said a moment ago.
 */
export function freshen(written = false, { reads = true } = {}) {
  // Right after a write of this server (a release, an answer), always: the next proof must read it, even within 2 s.
  // A "Check again" right after a release record (whose answers were kept) still reads the programs again: the owner
  // may have changed something outside Alta just before.
  if (!written && !readsKept && Date.now() - freshAt <= 2000) return;
  freshAt = Date.now(); checkGen++; before = new Map([...before, ...results]); results = new Map(); running = new Map();
  readsKept = !reads;
  if (reads) { forgetReads(); forgetModels(); forgetChannels(); forgetNodes(); forgetSkills(); }
}

/** One check's result: kept, shared with the same check running, or read now. */
function checkOnce(k, c, env) {
  const had = running.get(k);
  if (had) return had;
  const gen = checkGen, map = running;
  const p = sharingReads(async () => withFix(c, await runCheck(c, env), env))
    .catch(() => ({ status: "unverifiable", detail: "the check did not answer" }))
    .then(value => { if (gen === checkGen) results.set(k, { at: Date.now(), value, type: c.type }); return value; })
    .finally(() => { if (map.get(k) === p) map.delete(k); });
  running.set(k, p);
  return p;
}

/**
 * The results of these checks. A result read within FRESH_MS is served as it is; an older one (up to STALE_MS, with no
 * write of this server since) is served at once while the check runs again behind (`behind`), so that a page opens on
 * what was last read; a check never read waits for its answer. Every write of this server and "Check again" drop them.
 *
 * With `asked` (the checks of the quests the request names), only those are waited for: the others are served as they
 * were before the drop and run again once those have answered. A step of a chart being added or removed is so proven by
 * the reading of its own quest, however many charts the machine has.
 */
async function checkResults(seen, env, mapKey, asked) {
  if (mapKey !== resultsOf) { resultsOf = mapKey; for (const m of [results, before]) for (const [k, r] of m) if (r.type === "module" || r.type === "script") m.delete(k); }
  const now = Date.now(), out = {}, wait = [], later = [];
  let behind = false;
  for (const [k, c] of seen) {
    const r = results.get(k);
    if (r && now - r.at < FRESH_MS) out[k] = r.value;
    else if (r && now - r.at < STALE_MS) { out[k] = r.value; behind = true; checkOnce(k, c, env); }
    else {
      const old = asked?.size && !asked.has(k) ? before.get(k) : undefined;
      if (old && now - old.at < STALE_MS) { out[k] = old.value; behind = true; later.push([k, c]); }
      else wait.push(checkOnce(k, c, env).then(v => { out[k] = v; }));
    }
  }
  await Promise.all(wait);
  for (const [k, c] of later) if (!results.has(k)) checkOnce(k, c, env);
  return { checks: out, behind };
}

/** Reads every check of the game once, behind (the server's start): the first page opens on results already read. */
export async function warm() {
  try { await game(); } catch { /* the next request reads them */ }
}

/**
 * The game's quests as this server serves them: the game file (or its snapshot), the quest fragments and the installed
 * charts merged in. Files only, no check: a plan of a step (routes/runs.mjs) never waits for a round of checks, each of
 * which may run the runtime's own program (slow on a busy machine).
 */
export async function quests({ install = [], remove = [] } = {}) {
  const w = await world();
  let g, gameSource;
  try {
    if (!BRANCHES_LIVE) throw new Error("no other game file");
    g = await readJson(BRANCHES_LIVE); gameSource = BRANCHES_LIVE.replace(HOME, "~");
  } catch { g = await readJson(BRANCHES_SNAPSHOT); gameSource = "content/branches.json (snapshot)"; }
  if (!GAME_SCHEMAS.has(g?.schema)) { g = await readJson(BRANCHES_SNAPSHOT); gameSource = "content/branches.json (snapshot)"; }
  const frags = await fragments();
  if (frags.list.length) g = mergeFragments(g, frags.list);
  // The installed Agent Charts: the install plan of each becomes its install (and, when asked, remove) quest
  // (docs/standards/alta-chart-extensions-0.2.md §15).
  // A chart a quest's `from` renders is played by those quests: its generated install quest stays out of the game
  // unless it is asked (`install`). It is still the plan of its release: an upgrade, the CLI, a todo of the system
  // view ask for it and drive it, whatever installed the chart.
  const host = describeHost();
  // `remove`: the uids of the remove quests asked before their removal is agreed to (nothing is marked by asking).
  // `install` names an instance as `<chart>` (the machine scope or `default`) or `<space>/<chart>`. A `from` quest
  // plays a chart of the machine scope or of `default` only: an instance of another space always has its install quest.
  const played = new Set(F.fromQuests(g).keys());
  // A project instance is `<space>/<chart>@<project>` (RFC 0029 §3).
  const keyOf = x => (x.options?.project ? `${x.options.space ?? "default"}/${x.chart.id}@${x.options.project}` : x.options?.space && x.options.space !== "default" ? `${x.options.space}/${x.chart.id}` : x.chart.id);
  /** @param {any} x */
  const removeUid = x => FC.chartQuestUid(x.chart.id, x.options?.space, "remove", "core", x.options?.project);
  const charts = DEMO ? { list: [], have: {} } : { list: installedCharts(host).map(x => chartFragment({ ...x, removing: x.removing || remove.includes(removeUid(x)) }, { install: keyOf(x) !== x.chart.id || !played.has(x.chart.id) || install.includes(keyOf(x)) })), have: installed() };
  if (charts.list.length) g = mergeFragments(g, charts.list);
  // The install of a chart of the catalog a guide plays (`core.<chart>.install`, alta-onboarding-0.3 "A chart's
  // install"), served before its release, consent first; once installed, installedCharts above serves it.
  // A demo that may write a release (--allow-install) serves none: it would not play the release once written. Any other
  // demo writes nothing: it serves the plan of a machine that has no chart (as the `from` quests below), to be read.
  const asked = DEMO && CAPS.install ? [] : install.map(k => {
    const [space, idAt] = k.includes("/") ? k.split("/") : [undefined, k];
    const [id, project] = idAt.split("@");
    if (DEMO) { const x = fromChart(id, host, { demo: true }); return x && { ...x, options: { ...x.options, asking: true, ...(space && space !== "default" ? { space } : {}) } }; }
    return catalogInstall(id, host, project ? `${space}@${project}` : space);
  }).filter(Boolean).map(x => chartFragment(x, { only: true }));
  if (asked.length) g = mergeFragments(g, asked);
  // Quests with `from` (RFC 0003 §4): their steps are the chart's generated install steps, rendered for this machine.
  // The demo reads no release of yours, unless this server may write one (--allow-install): the consent, need and
  // value steps it plays write the release, and the steps it serves next read it back.
  g = F.expandFrom(g, id => fromChart(id, host, { demo: DEMO && !CAPS.install }));
  return { w, g, gameSource, frags, charts, asked };
}

/**
 * The instances a quest uid asks to be served: `core.<chart>.install` asks for that chart's generated install quest,
 * `core.<space>.<chart>.install` for its instance in that space (as `<space>/<chart>`).
 */
export const askedBy = uid => { const c = FC.installQuestChart(uid); return c ? [c] : []; };

/**
 * Whether this server serves the plan of an instance's release (`space`: its space; absent, the machine scope or
 * `default`), so that a client can drive it step by step: its generated install quest, asked. A release is never
 * recorded when it is not (the install and rollback routes check it first).
 */
export async function servesPlan(id, space0) {
  // A project instance's scope is `<space>@<project>` (server/spaces/paths.mjs).
  const [space, project] = typeof space0 === "string" ? space0.split("@") : [space0];
  if (project) {
    const { g } = await quests({ install: [`${space}/${id}@${project}`] });
    const uid = FC.chartQuestUid(id, space, "install", "core", project);
    return (g.branches ?? []).some(b => (b.quests ?? []).some(q => q.uid === uid && (q.steps ?? []).length));
  }
  const at = space && space !== "default" && space !== "machine" ? space : undefined;
  const { g } = await quests({ install: [at ? `${at}/${id}` : id] });
  const uid = FC.chartQuestUid(id, at);
  return (g.branches ?? []).some(b => (b.quests ?? []).some(q => q.uid === uid && (q.steps ?? []).length));
}

/** `only`: the uids of the quests whose checks are waited for; none: every check. */
export async function game({ install = [], only = [] } = {}) {
  const { w, g, gameSource, frags, charts } = await quests({ install, remove: only });
  const bridges = await readJson(BRIDGES);
  const seen = new Map(), asked = new Set();
  for (const b of g.branches ?? []) for (const q of b.quests ?? []) for (const st of q.steps ?? []) if (st.check && answeredBy(st.check.type) !== "renderer") {
    const k = JSON.stringify(Object.keys(st.check).sort().reduce((o, x) => ({ ...o, [x]: st.check[x] }), {}));
    seen.set(k, st.check);
    if (only.includes(q.uid)) asked.add(k);
  }
  const { checks, behind } = await checkResults(seen, { home: HOME, map: w.map, bridges, skills }, String(w.mtime ?? "demo"), asked);
  const host = describeHost();
  // Lot Q2: probes and tasks for the generated quests, with the results of the checks they use.
  const gen = await sources({ controlUi, world: w });
  return {
    game: g, gameSource, checks: { ...gen.checks, ...checks }, proven: provenQuests(bridges, w.map, w.demo, MODE),
    identity: { name: w.demo ? null : await identityName(HOME) },
    // The default model the last model check read (Configure shows it beside the mind): a model reference, nothing more.
    mind: { model: lastModel() }, allowAsk: ALLOW_ASK, controlUi, controlUiEmbed: CONTROL_UI_EMBED && !!controlUi,
    os: host.os, caps: CAPS, host, mode: MODE,
    // Server data for the quests generated in the client (lot Q2: probes, tasks) and the installed items (S1).
    sources: gen.data, installed: {}, charts: charts.have,
    ...(frags.problems.length ? { fragmentProblems: frags.problems } : {}),
    // Results served from the last read while their checks run again: the page reads the game again in a moment.
    ...(behind ? { checking: true } : {}),
  };
}

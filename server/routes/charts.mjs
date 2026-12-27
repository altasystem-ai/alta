// Agent Charts (docs/standards/alta-chart-extensions-0.2.md §15): what this machine can install, and the owner's requests.
// Installing only writes the release record and the services registry (server/lib/releases.mjs): each change on the
// machine is then a step of the install plan (the game shows it as a quest), with its own plan card and the owner's yes.
//
// Spaces (RFC 0020 §3): every route that takes `{ id }` takes `space` too (a space id, or `machine`), and the reads
// `?space=<id>`. A chart of the machine scope is found in the machine scope whatever space is named; a chart of space
// scope is installed in the space named, else `default`; with two spaces or more an install (or its consent) that names
// none answers 400 SpaceMissing. The answers say the instance's `space`. Refusals at consent: RoleTaken,
// ConnectionDiffers (409); at removal: RoleNeeded (409); an upgrade that changes the scope: ScopeChanged (409).
//
//   GET  /api/charts?space=<id>       { charts: [{ id, version, kind, title, summary, scope, installable, installed?,
//                                     blocked?, roles?, values }] }  (`blocked`: RoleMissing or ConnectionMissing in
//                                     that space; `roles`: { <role>: <agent> } its agents would hold there, none: a member)
//                                     and what a catalog shows (RFC 0019, core/charts/listing.ts): status, listed,
//                                     categories, why, icon, previews, resources, comesWith, signins, services, off,
//                                     uses (its needs and the connectors it requires, each connected here or not) and,
//                                     for a connector, connects (RFC 0031 §1, §7; a connector is never `listed`)
//   GET  /api/charts/file?id=<id>&file=<path>  the chart's icon or one of its previews (png, webp, opus, mp3), read only
//   GET  /api/charts/ideas?id=<id>&value=<value>&space=<id>  { ideas: [name], titles?: { <name>: Text } }: the names of this machine a value
//                                     proposes (`values.<id>.ideas`: the folders of a tablet), read only
//   GET  /api/charts/history?id=<id>&space=<id>  { chart, space, current, releases: [ReleaseRecord] }   read only
//   POST /api/charts/template         { id, values?, partial? } → { chart, from, replaceable, digest, installable, plan, release?, refused?,
//                                     edited?, rewrite? }  read only: what installing or upgrading does (`plan`: the
//                                     install plan, core/charts/plan.ts InstallPlan; `from`: the catalog folder the
//                                     chart is read from, as `alta repo list` names it: modules, agents, engine,
//                                     ALTA_CHARTS, local, or a repository's name; `replaceable`:
//                                     whether a copy of `alta install <folder>` would be read instead)
//   POST /api/charts/plugin           { source, write? } → { id, version, title, left, risk, reasons, asks }   capability
//                                     install: an Agent Plugin (a folder, a Git address) as the chart that installs it;
//                                     `write` puts it with the owner's own charts (lib/plugin-add.mjs)
//   POST /api/charts/install          { id, values?, grants?, replaceEdited? } → { ok, chart, version, revision, quest, rewrite? }
//                                     capability install; `rewrite`: the steps to run again (new files); grants: the repairs the owner ticked in "Repairs I allow"
//                                     (none by default); refused (409) when pinned, lower, or its agent files edited,
//                                     and when this server would not serve its plan (PlanNotServed: nothing recorded;
//                                     the same for a rollback and a removal)
//   POST /api/charts/consent          { id, adding? } → { ok, chart, version, revision, written }   capability install: the
//                                     `consent` step of the install plan writes revision 1 of the release (values
//                                     filled by `from`, needs answered with no question); nothing when installed
//   POST /api/charts/drive            { id, space?, rewrite? } → 202 { ok, chart, space, driving }   capability install: the
//                                     page that drove an install agreed to goes away before its end; the server runs
//                                     its steps left that ask nothing (charts/auto-drive.mjs), in the background.
//                                     404 NotInstalled when the instance has no release (no consent: nothing agreed);
//                                     `rewrite`: the steps an install answered, run again though their proof holds;
//                                     GET /api/charts says `driven` on the chart meanwhile
//   POST /api/charts/answer           { id, value, answer } | { id, need, provider } | { id, space, need, talk }
//                                     → { ok, chart, revision, … }; `talk`: a channel need sent to another group of
//                                     its space (RFC 0020 §8, before Ready)
//                                     capability install: a value step or a need step, or its "change", rewrites the
//                                     current revision until the release is Ready (409 Ready after, unless the
//                                     answer is the one it has: a value changes
//                                     with an upgrade, a need's provider with the two routes below)
//   POST /api/charts/change/plan      { id, need, provider } → { chart, need, provider, from, to, plan } | { …, same }
//                                     | { …, inPlace }  read only: the new revision a provider change after Ready makes
//                                     (same version, files and values, other bindings), the steps that run again or
//                                     come with the new provider, what leaves the machine; before Ready `inPlace` (the
//                                     answer route rewrites the current revision then)
//   POST /api/charts/change           { id, need, provider, revision } → { ok, chart, version, revision, written, from }
//                                     capability install: the owner agrees to that plan; a new revision (reason
//                                     `change`), the record of the one before kept as it is; 409 Stale when the current
//                                     revision is no longer `revision`, NotReady, Pinned
//   POST /api/charts/update/plan      { id } → { chart, from, to, widens, asks, adds, refused? }  read only: the update of
//                                     an installed chart to the catalog's version (`asks`: what it asks for, in words;
//                                     `adds`: the lines the installed version did not ask); 409 UpToDate
//   POST /api/charts/update           { id, version, revision } → { ok, chart, version, revision, quest, rewrite?, driving? }
//                                     capability install: the owner agrees to that plan; the values and bindings are
//                                     kept; 409 Stale; `driving`: the server runs its steps from now on, whatever
//                                     becomes of the page; absent when a chart it requires is to be installed first
//   POST /api/charts/rollback/plan    { id, revision? } → { chart, from, to, plan, refused?, edited, rewrite }  read only
//                                     (`plan.rollback`: its steps)
//   POST /api/charts/rollback         { id, revision?, replaceEdited? } → { ok, chart, version, revision, from, quest }
//                                     capability install
//   POST /api/charts/pin              { id, reason } → { ok, chart, version, pinned }     capability install
//   POST /api/charts/unpin            { id } → { ok, chart, version, pinned }              capability install
//   POST /api/charts/remove/plan      { id, space? } → { ok, chart, space, quest, steps, removing }   read only: the remove
//                                     quest and its number of steps, or the refusal; the removal begins with the
//                                     agreement to its first step (routes/runs.mjs), or with the route below
//   POST /api/charts/remove           { id, space? } → { ok, chart, space, quest }; its waiting threads stop and its
//                                     standing agreements end                              capability install
//   GET  /api/charts/preferences?id=<id>&space=<id>  { chart, space, text, path, saved, before, editions?, notes? } what the
//                                     owner wants from a chart that declares `personalize` (§9a), and what each edition
//                                     of its `output` holds now (§9b); 404 NotPersonalized for another
//   POST /api/charts/preferences      { id, space?, text } → the same, the words written; text null: its
//                                     defaults again. { id, space?, before: true }: what was kept before the last
//                                     change (409 NothingBefore)                           capability install
//   POST /api/charts/personalize      { id, space? } → { session: { id, space } } its conversation with the agent, opened
//                                     when there is none (409 NoSessions: the runtime has none)    capability ask
//   POST /api/charts/forget           { id } → { ok, chart }  after the remove quest        capability install
//
// Projects (RFC 0029 §3): every route that takes `space` takes `project` too (the reads `?project=<id>`): the instance
// `<space>/<chart>@<project>` of a chart whose scope is `project`. Such a chart named with no project answers 400
// ProjectMissing; a project the space does not have, 404. The answers then say `space` and `project`.

import { readFileSync } from "node:fs";
import { readBody, send } from "../http.mjs";
import { DEMO } from "../lib/args.mjs";
import { CAPS } from "../lib/caps.mjs";
import { join } from "node:path";
import { ROOT } from "../lib/paths.mjs";

const FILE_TYPES = { ".png": "image/png", ".webp": "image/webp", ".opus": "audio/ogg", ".mp3": "audio/mpeg" };
import { describeHost } from "../lib/mode.mjs";
import { installedChart, release, releaseScope } from "../lib/charts.mjs";
import { NOT_SERVED, admit, answer, catalog, catalogFile, change, changePlan, consent, forget, history, pin, removalPlan, rollback, rollbackPlan, template, unpin, requiredLeft, update, updateDriven, updateDueCharts, updatesLeft, updatePlan, valuesNow } from "../lib/releases.mjs";
import { readCatalogAlone } from "../lib/catalog-update.mjs";
import { addPlugin } from "../lib/plugin-add.mjs";
import { freshen, servesPlan } from "../game.mjs";
import { agentIdeas, valueIdeas } from "../charts/value-ideas.mjs";
import { driveAgreed, isDriven } from "../charts/auto-drive.mjs";
import { count } from "../lib/telemetry.mjs";
import { notePaused } from "../automations/paused.mjs";
import { refreshRelease, refreshSoon, refreshSystem } from "../system/refresh.mjs";
import { startRemoval } from "../charts/removal.mjs";
import { isProjectScope, projectScope, scopeFields } from "../spaces/paths.mjs";

/** An answer that names a project instance's scope word says its `space` and `project` instead (RFC 0029 §3). */
const scoped = r => (r && typeof r === "object" && !Array.isArray(r) && isProjectScope(r.space) ? { ...r, ...scopeFields(r.space) } : r);
const reply = async (res, fn) => {
  try { return send(res, 200, scoped(await fn())); } catch (e) { return send(res, e.status ?? 500, e.body ?? { error: e.status ? e.message : "server error" }); }
};
/**
 * After a release record is written (install, upgrade, rollback, an answer, pin, remove, uninstall): the game's checks
 * are read again (always, even within 2 s of the last read: the next proof must see the write), and the machine's
 * document is computed again from the guard's last state (RFC 0004 §4), so it does not wait for the next guard round:
 * at once with the last observation the server holds, then with a fresh `observe` in the background. A request never
 * waits for a runtime, and never fails because of the document.
 */
function changed() {
  // A release record changes Alta's files, not what the runtime's programs answer: their last answers are kept.
  freshen(true, { reads: false });
  refreshSystem(undefined, { cached: true });
  refreshSoon();
}
/** A new revision of a release: its parts are read now, behind the answer (its state is not known until then). */
function revised(id, space) {
  changed();
  void refreshRelease(id, releaseScope(id, space));
}
const personal = () => import("../charts/personalize.mjs");
const idOf = b => String(b?.id ?? "");
const PROJECT_ID = /^[a-z][a-z0-9-]{1,31}$/;
/** The scope a request names: its `space`, and with a `project` the word `<space>@<project>`; undefined when none. */
function scopeOf(space, project) {
  if (project === undefined || project === null || project === "") return space || undefined;
  if (typeof project !== "string" || !PROJECT_ID.test(project)) throw Object.assign(new Error("project: a project id"), { status: 400, body: { error: "project: a project id" } });
  return projectScope(space || "default", project);
}
/** The space a request names (`space` of the body or of the query), undefined when none. */
const spaceOf = b => scopeOf(typeof b?.space === "string" ? b.space : undefined, b?.project);
const querySpace = req => { const q = new URL(req.url, "http://x").searchParams; return scopeOf(q.get("space") || undefined, q.get("project") || undefined); };
/** Runs the steps of an update recorded, the owner's yes given: its release says `updating` until the drive ends. */
async function driveUpdate(id, space, rewrite) {
  const d = await driveAgreed(id, { space, rewrite });
  if (d.busy) return;
  updateDriven(id, space);
  console.log(`chart ${id}: ${d.ran.length} step(s) of its update ran${d.stopped ? `, ${d.stopped.step} ${d.stopped.state}: it waits for the owner` : ""}`);
  changed();
}

let round = null, roundAgain = false;
/**
 * One round of the automatic updates of the installed charts (releases.mjs updateDueCharts). One at a time: asked while
 * one runs, another follows it.
 */
export function updateCharts() {
  if (round) { roundAgain = true; return round; }
  round = (async () => {
    do {
      roundAgain = false;
      try {
        // An update the server had not finished when it stopped goes on: the owner agreed to it.
        for (const u of updatesLeft()) if (!isDriven(u.id, u.space)) await driveUpdate(u.id, u.space, u.rewrite);
        const rows = await updateDueCharts(describeHost(), { drivable: servesPlan });
        for (const r of rows) console.log(`chart ${r.id}: ${r.ok ? `updated ${r.from} → ${r.to}` : `not updated to ${r.to} (${r.error})`}`);
        if (rows.some(r => r.ok)) changed();
        // The new revision asks nothing new: its steps run with the owner's earlier yes (charts/auto-drive.mjs).
        for (const r of rows.filter(x => x.ok)) await driveUpdate(r.id, r.space, r.rewrite);
      } catch (e) { console.error(`chart updates: ${e.message}`); }
    } while (roundAgain);
  })().finally(() => { round = null; });
  return round;
}

/**
 * Automatic updates of the installed charts: with the install capability, a while after the start and then every six
 * hours. The catalog is read first (lib/catalog-update.mjs readCatalogAlone), so a version just published comes without
 * a new version of the app. A chart whose updates are off is pinned, and left as it is.
 */
export function startChartUpdates({ every = 6 * 60 * 60 * 1000, first = Number(process.env.ALTA_CHART_UPDATES_AFTER_MS) || 30_000 } = {}) {
  const run = async () => {
    const end = await readCatalogAlone();
    if (end?.state === "failed") console.error(`catalog: not read (${end.error}), read again at the next round`);
    else if (end?.pulled) console.log(`catalog: ${end.pulled} chart(s) brought in`);
    await updateCharts();
  };
  setTimeout(run, first).unref();
  setInterval(run, every).unref();
}

/**
 * The members a bundle just recorded (RFC 0037 §3.2) go on with their own install, as an install the owner agreed to
 * does when its page goes away (charts/auto-drive.mjs): what needs an answer waits for the owner, in that member's page.
 */
function driveMembers(r) {
  for (const m of r?.members ?? []) {
    if (!m.written) continue;
    driveAgreed(m.chart, { space: m.space }).then(d => {
      if (d.busy) return;
      console.log(`chart ${m.chart}: ${d.ran.length} step(s) of its install ran with the bundle ${r.chart}${d.stopped ? `, ${d.stopped.step} ${d.stopped.state}: it waits for the owner` : ""}`);
      changed();
    }, e => console.error(`chart ${m.chart}: its install did not go on (${e.message})`));
  }
}

/** A rollback or a removal is refused before anything is written when no client could drive its plan. */
async function drivable(id, space) {
  const scope = releaseScope(id, space);
  if (scope && !(await servesPlan(id, scope))) throw Object.assign(new Error(NOT_SERVED(id, scope)), { status: 409, body: { error: NOT_SERVED(id, scope), reason: "PlanNotServed" } });
}
/** The demo machine's document: its spaces and releases. */
const demoDocument = () => JSON.parse(readFileSync(join(ROOT, "content/demo/system.demo.json"), "utf8"));
const revOf = b => (b?.revision === undefined || b?.revision === null ? undefined : b.revision);

export default [
  // A demo server answers the catalog of a space of the demo machine from its document (content/demo/system.demo.json).
  { method: "GET", path: "/api/charts", handler: (req, res) => reply(res, () => ({ charts: catalog(describeHost(), querySpace(req), DEMO && querySpace(req) ? demoDocument() : undefined).map(c => (c.installed && isDriven(c.id, c.scope) ? { ...c, driven: true } : c)) })) },
  { method: "GET", path: "/api/charts/file", handler: (req, res) => {
    const q = new URL(req.url, "http://x").searchParams;
    const file = q.get("file") ?? "", type = FILE_TYPES[(/\.[a-z0-9]+$/i.exec(file)?.[0] ?? "").toLowerCase()];
    try {
      if (!type) return send(res, 404, { error: "not found" });
      return send(res, 200, catalogFile(q.get("id") ?? "", file), type);
    } catch (e) { return send(res, e.status ?? 500, e.body ?? { error: "server error" }); }
  } },
  { method: "GET", path: "/api/charts/ideas", cap: "install", handler: (req, res) => reply(res, async () => {
    const q = new URL(req.url, "http://x").searchParams, now = valuesNow(q.get("id") ?? "", querySpace(req));
    if (now?.declared[q.get("value") ?? ""]?.ideas?.agents === true) return agentIdeas();
    return { ideas: now ? await valueIdeas(now.declared, q.get("value") ?? "", now.answers) : [] };
  }) },
  { method: "GET", path: "/api/charts/history", handler: (req, res) => reply(res, () => {
    const id = new URL(req.url, "http://x").searchParams.get("id") ?? "", space = querySpace(req);
    // The releases of this machine, with their values: a demo that installs nothing has none to say.
    if (DEMO && !CAPS.install) return { chart: id, space: space ?? null, current: null, releases: [] };
    return { chart: id, space: releaseScope(id, space) ?? space ?? null, current: release(id, space)?.revision ?? null, releases: history(id, space) };
  }) },
  { method: "POST", path: "/api/charts/template", handler: (req, res) => reply(res, async () => { const b = await readBody(req); return template({ id: idOf(b), values: b.values ?? {}, bindings: b.bindings, localOnly: b.localOnly === true, space: spaceOf(b), partial: b.partial === true }, describeHost()); }) },
  { method: "POST", path: "/api/charts/plugin", cap: "install", handler: (req, res) => reply(res, async () => { const b = await readBody(req); return addPlugin({ source: b.source, write: b.write === true }); }) },
  { method: "POST", path: "/api/charts/install", cap: "install", handler: (req, res) => reply(res, async () => { const b = await readBody(req); const r = await admit({ id: idOf(b), values: b.values ?? {}, grants: b.grants ?? [], replaceEdited: b.replaceEdited === true, bindings: b.bindings, localOnly: b.localOnly === true, space: spaceOf(b), without: b.without }, describeHost(), { drivable: servesPlan }); driveMembers(r); revised(idOf(b), spaceOf(b)); count("chart.installed", { locality: installedChart(idOf(b), r.space)?.chart?.locality }); return r; }) },
  // An install the owner agreed to goes on when its page goes away (charts/auto-drive.mjs): only an instance whose
  // consent was given (its release is recorded), and never for a removal under way.
  { method: "POST", path: "/api/charts/drive", cap: "install", handler: async (req, res) => {
    try {
      const b = await readBody(req), id = idOf(b);
      const ic = installedChart(id, spaceOf(b));
      if (!ic || ic.release.removing) return send(res, 404, { error: `${id} is not installed here`, reason: "NotInstalled" });
      const space = releaseScope(id, spaceOf(b));
      driveAgreed(id, { space, rewrite: Array.isArray(b.rewrite) ? b.rewrite.filter(x => typeof x === "string") : [] }).then(d => {
        if (d.busy) return;
        updateDriven(id, space);
        console.log(`chart ${id}: ${d.ran.length} step(s) of its install ran after its page went away${d.stopped ? `, ${d.stopped.step} ${d.stopped.state}: it waits for the owner` : ""}`);
        changed();
      }, e => console.error(`chart ${id}: its install did not go on (${e.message})`));
      return send(res, 202, { ok: true, chart: id, space, driving: true });
    } catch (e) { return send(res, e.status ?? 500, e.body ?? { error: e.status ? e.message : "server error" }); }
  } },
  { method: "POST", path: "/api/charts/consent", cap: "install", handler: (req, res) => reply(res, async () => { const b = await readBody(req); const r = await consent({ id: idOf(b), space: spaceOf(b), without: b.without, adding: b.adding === true }, describeHost()); if (r.adding) freshen(true, { reads: false }); driveMembers(r); if (r.written) { revised(idOf(b), spaceOf(b)); count("chart.installed", { locality: installedChart(r.chart, r.space)?.chart?.locality }); } return r; }) },
  { method: "POST", path: "/api/charts/answer", cap: "install", handler: (req, res) => reply(res, async () => {
    const b = await readBody(req);
    const r = await answer({ id: idOf(b), space: spaceOf(b), ...(b.value !== undefined ? { value: b.value, answer: b.answer } : {}), ...(b.need !== undefined ? { need: b.need, ...(b.talk !== undefined ? { talk: b.talk } : { provider: b.provider }) } : {}) }, describeHost());
    if ("adding" in r && r.adding) freshen(true, { reads: false });
    else if (r.written !== false) revised(idOf(b), spaceOf(b));
    return r;
  }) },
  { method: "POST", path: "/api/charts/change/plan", handler: (req, res) => reply(res, async () => { const b = await readBody(req); return changePlan({ id: idOf(b), need: b.need, provider: b.provider, space: spaceOf(b) }, describeHost()); }) },
  { method: "POST", path: "/api/charts/change", cap: "install", handler: (req, res) => reply(res, async () => {
    const b = await readBody(req);
    const r = await change({ id: idOf(b), need: b.need, provider: b.provider, revision: revOf(b), space: spaceOf(b) }, describeHost());
    if (r.written) revised(idOf(b), spaceOf(b));
    return r;
  }) },
  { method: "POST", path: "/api/charts/update/plan", handler: (req, res) => reply(res, async () => { const b = await readBody(req); return updatePlan({ id: idOf(b), space: spaceOf(b) }, describeHost()); }) },
  { method: "POST", path: "/api/charts/update", cap: "install", handler: (req, res) => reply(res, async () => { const b = await readBody(req); const r = await update({ id: idOf(b), space: spaceOf(b), version: b.version, revision: b.revision }, describeHost(), { drivable: servesPlan }); driveMembers(r); revised(idOf(b), spaceOf(b));
    // The agreement is all it takes: the steps run from here, so a page closed right after it leaves nothing halfway.
    if (requiredLeft(r.chart, r.space).length) return r;
    driveUpdate(r.chart, r.space, r.rewrite).catch(e => console.error(`chart ${r.chart}: its update did not go on (${e.message})`));
    return { ...r, driving: true };
  }) },
  { method: "POST", path: "/api/charts/rollback/plan", handler: (req, res) => reply(res, async () => { const b = await readBody(req); return rollbackPlan({ id: idOf(b), revision: revOf(b), space: spaceOf(b) }, describeHost()); }) },
  { method: "POST", path: "/api/charts/rollback", cap: "install", handler: (req, res) => reply(res, async () => { const b = await readBody(req); await drivable(idOf(b), spaceOf(b)); await notePaused(idOf(b), releaseScope(idOf(b), spaceOf(b))); const r = rollback({ id: idOf(b), revision: revOf(b), replaceEdited: b.replaceEdited === true, space: spaceOf(b) }, describeHost()); revised(idOf(b), spaceOf(b)); return r; }) },
  { method: "POST", path: "/api/charts/pin", cap: "install", handler: (req, res) => reply(res, async () => { const b = await readBody(req); const r = pin(idOf(b), b.reason, spaceOf(b)); changed(); return r; }) },
  { method: "POST", path: "/api/charts/unpin", cap: "install", handler: (req, res) => reply(res, async () => { const b = await readBody(req); const r = unpin(idOf(b), spaceOf(b)); changed(); return r; }) },
  { method: "POST", path: "/api/charts/remove/plan", handler: (req, res) => reply(res, async () => { const b = await readBody(req), id = idOf(b); await drivable(id, spaceOf(b)); return removalPlan(id, spaceOf(b)); }) },
  { method: "POST", path: "/api/charts/remove", cap: "install", handler: (req, res) => reply(res, async () => { const b = await readBody(req), id = idOf(b); await drivable(id, spaceOf(b)); const r = await startRemoval(id, spaceOf(b)); changed(); return r; }) },
  { method: "GET", path: "/api/charts/preferences", handler: (req, res) => reply(res, async () => {
    const r = DEMO ? null : await (await personal()).personalized(new URL(req.url, "http://x").searchParams.get("id") ?? "", querySpace(req));
    if (!r) throw Object.assign(new Error("not personalised"), { status: 404, body: { error: "not personalised", reason: "NotPersonalized" } });
    return r;
  }) },
  { method: "POST", path: "/api/charts/preferences", cap: "install", handler: (req, res) => reply(res, async () => { const b = await readBody(req); const p = await personal(); return b.before === true ? p.preferencesBefore(idOf(b), spaceOf(b)) : p.writePreferences(idOf(b), spaceOf(b), b.text); }) },
  { method: "POST", path: "/api/charts/personalize", cap: "ask", handler: (req, res) => reply(res, async () => { const b = await readBody(req); return (await personal()).conversation(idOf(b), spaceOf(b)); }) },
  { method: "POST", path: "/api/charts/forget", cap: "install", handler: (req, res) => reply(res, async () => { const b = await readBody(req); const r = forget(idOf(b), spaceOf(b)); changed(); return r; }) },
];

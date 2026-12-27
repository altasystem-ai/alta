// The automations of the machine's runtime, as the routes /api/automations give them (runs-routes-checks,
// "Automations"; alta-runtime §3.6). The runtime keeps the automations and starts them; this file places each one in
// a space (by its agent), says the times of a week, and keeps the one thing a runtime does not know: the project an
// automation the owner made belongs to.
//
//   createAutomations(deps)     the store over what the server lends it (the dispatcher, the spaces): tests give their
//                               own; server/automations/index.mjs wires the real ones
//     support()                 "full" when the machine's runtime answers every automation verb, else "none"
//     list({ space, project?, from?, to? })   { automations, support, zone, times? }
//     get(id, n?)               { automation, text?, runs }
//     create({ space, agent, project?, title, when, text, deliver? })   { automation }
//     change(id, { title, when, text, deliver?, agent?, project? })     { automation }
//     turn(id, state)           { automation }: on or off
//     run(id)                   {}: started now, not waited for; the row says `running` until it ends
//     remove(id)                {}
//     refreshProject(space, project)   the automations of a project are given its context again
//
// The project of an automation is kept in ~/.local/state/alta/automations.json (mode 600):
// { format, automations: { "<runtime>/<key>": { space, project } } }. No word of an automation is written there, nor
// logged: its text is the runtime's.

import { lstatSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { core } from "../lib/core.mjs";
import { agentDirectory } from "../lib/agent-directory.mjs";

const A = await core("automations/automation.ts");
const S = await core("sessions/session.ts");
const PJ = await core("projects/project.ts");

export const AUTOMATIONS_FORMAT = "alta.automations/0.1";
const LIST_KEEP_MS = 3000;
const MAX_RANGE_MS = 32 * 24 * 3600 * 1000;
const PROJECT = /^[a-z][a-z0-9-]{1,31}$/;

export const refuse = (status, error, extra = {}) => Object.assign(new Error(error), { status, body: { error, ...extra } });
const isObj = x => !!x && typeof x === "object" && !Array.isArray(x);

/** What an automation of a project tells its agent before the instruction: the project's context and its folder. */
export function projectText(project, text) {
  const sizes = {};
  for (const f of project.context?.files ?? []) {
    if (PJ.contextFileProblem(f)) continue;
    try { const st = lstatSync(join(project.path, f)); if (st.isFile()) sizes[f] = st.size; } catch { /* not there: said "not found" */ }
  }
  const context = PJ.contextText(project, sizes)?.slice(0, S.MAX_SESSION_CONTEXT);
  return A.withProject(text, context, project.path).slice(0, A.MAX_AUTOMATION_TEXT + S.MAX_SESSION_CONTEXT + 400);
}

/**
 * @param {{
 *   home: string,
 *   runtime: { machine: () => string | null, answers: (id: string, verb: string) => boolean,
 *     call: (id: string, verb: string, input: object) => Promise<any> },
 *   spaces: { list: () => { id: string }[], instancesOf: (space: string) => any[], systemChart: () => string | null, mainName?: () => { en: string, fr: string } | null,
 *     projectsOf: (space: string) => { id: string, title: string, path: string, context?: object }[] },
 *   ownerOf?: (key: string) => object, turned?: (key: string, state: string) => any, declared?: (owner: object, key: string) => object, zone?: () => string, now?: () => Date, stateFile?: string,
 * }} deps
 */
export function createAutomations({ home, runtime, spaces, ownerOf = () => ({}), turned = async () => {}, declared = () => ({ error: "unknown" }), zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone, now = () => new Date(), stateFile = join(home, ".local/state/alta/automations.json") }) {
  let listed = null;   // { at, runtime, rows }
  let changes = 0;     // how many times what the runtime holds was changed from here
  /** The automations this server started now, by key, until their run ends. */
  const running = new Set();

  const support = () => {
    const id = runtime.machine();
    return id && A.AUTOMATION_VERBS.every(v => runtime.answers(id, v)) && runtime.answers(id, "automation.set") ? "full" : "none";
  };
  const needSupport = () => { if (support() !== "full") throw refuse(409, "unsupported", { reason: "NoAutomations" }); return runtime.machine(); };

  async function verb(id, name, input) {
    let r;
    try { r = await runtime.call(id, name, input); } catch (e) { r = { error: S.oneLine(e?.message, 300) || "the runtime did not answer", code: e?.code ?? "RuntimeRefused" }; }
    if (isObj(r) && typeof r.error === "string") {
      const code = typeof r.code === "string" ? r.code : "RuntimeRefused";
      const status = code === "BadInput" ? 400 : code === "NoAutomation" ? 404 : code === "ChartOwned" ? 409 : 502;
      throw refuse(status, S.oneLine(r.error, 300) || "the runtime did not answer", { reason: status === 502 ? "Runtime" : code });
    }
    return isObj(r) ? r : {};
  }

  // ---------------------------------------------------------------- what the server keeps: the project of an automation

  function readKept() {
    try {
      const d = JSON.parse(readFileSync(stateFile, "utf8"));
      return d?.format === AUTOMATIONS_FORMAT && isObj(d.automations) ? d.automations : {};
    } catch { return {}; }   // no file yet, or unreadable: nothing kept
  }
  function writeKept(all) {
    mkdirSync(dirname(stateFile), { recursive: true });
    const tmp = `${stateFile}.tmp`;
    writeFileSync(tmp, JSON.stringify({ format: AUTOMATIONS_FORMAT, automations: all }, null, 2) + "\n", { mode: 0o600 });
    renameSync(tmp, stateFile);
  }
  function keep(rt, key, entry) {
    const all = readKept();
    if (entry) all[`${rt}/${key}`] = entry; else delete all[`${rt}/${key}`];
    writeKept(all);
  }
  /** The project an automation is kept in, when the space still has it. */
  function projectOf(rt, key, space, kept = readKept()) {
    const k = kept[`${rt}/${key}`];
    if (!isObj(k) || k.space !== space || typeof k.project !== "string") return null;
    return spaces.projectsOf(space).find(p => p.id === k.project) ?? null;
  }

  // ---------------------------------------------------------------- the runtime's list

  async function runtimeRows(rt, { fresh = false } = {}) {
    if (!fresh && listed && listed.runtime === rt && Date.now() - listed.at < LIST_KEEP_MS) return listed.rows;
    const asked = changes;
    const r = await verb(rt, "automation.list", {});
    const rows = [], seen = new Set();
    for (const x of Array.isArray(r.automations) ? r.automations : []) {
      const a = A.runtimeAutomation(x);
      if (!a || seen.has(a.key)) continue;
      seen.add(a.key);
      rows.push(a);
    }
    // A list asked for before a change is answered, never kept: it shows the automations as they were.
    if (asked === changes) listed = { at: Date.now(), runtime: rt, rows };
    return rows;
  }
  const forget = () => { listed = null; changes++; };

  /**
   * Who made an automation that is not the owner's: `{ chart, project? }` for one that bears an owner label or that an installed
   * chart declares (under its own name, or under the name the engine's install gives a core agent's job,
   * `alta:agent-<agent>:<slug>` for `<agent>-<slug>`), `{}` for another one the runtime says is declared elsewhere
   * (`fixed`: the engine's install, a part of the runtime), null for an automation the owner made, here or by hand.
   */
  function madeBy(a) {
    if (a.owner) return { chart: a.owner.chart, ...(a.owner.project ? { project: a.owner.project } : {}) };
    const m = /^alta:agent-([a-z][a-z0-9-]*):([a-z0-9][a-z0-9-]*)$/.exec(a.key);
    const chart = ownerOf(a.key)?.chart ?? (m ? ownerOf(`${m[1]}-${m[2]}`)?.chart : undefined);
    return typeof chart === "string" ? { chart } : a.fixed || a.key.startsWith("alta:") ? {} : null;
  }

  /** The keys of the engine's automations it paused because the AI of the machine is too slow (engine/lib/alta_own_work.py). */
  function slowKeys() {
    try {
      const d = JSON.parse(readFileSync(join(home, ".local/state/alta/bootstrap/paused-automations.json"), "utf8"));
      return d?.reason === "slow-ai" && Array.isArray(d.keys) ? d.keys : [];
    } catch { return []; }   // no file: nothing paused
  }

  /** The row of a runtime's automation; null when its agent is nobody's this server can name. */
  function rowOf(rt, a, dir, kept) {
    const who = dir.of(a.agent ?? "main");
    if (!who) return null;
    const made = madeBy(a);
    const project = made ? (made.project ? spaces.projectsOf(who.space).find(p => p.id === made.project) ?? null : null) : projectOf(rt, a.key, who.space, kept);
    return {
      id: A.automationId(a.key), space: who.space, agent: who.ref, title: a.title ?? a.key,
      ...(a.when ? { when: a.when } : {}), state: a.state,
      ...(a.next ? { next: a.next } : {}), ...(a.lastRun ? { lastRun: a.lastRun } : {}),
      ...(a.running || running.has(a.key) ? { running: true } : {}),
      ...(a.deliver !== undefined ? { deliver: a.deliver } : {}),
      ...(project ? { project: { id: project.id, title: project.title } } : {}),
      ...(made?.chart ? { chart: made.chart } : {}),
      mine: !made,
      ...(a.state === "off" && slowKeys().includes(a.key) ? { paused: "slow-ai" } : {}),
    };
  }

  async function list({ space, project, from, to }) {
    const z = zone();
    if (support() !== "full") return { automations: [], support: "none", zone: z };
    const rt = runtime.machine();
    const all = await runtimeRows(rt);
    const dir = agentDirectory(spaces, rt), kept = readKept();
    const rows = [], times = {};
    const range = from && to ? [new Date(from), new Date(to)] : null;
    if (range && !(range[1].getTime() > range[0].getTime() && range[1].getTime() - range[0].getTime() <= MAX_RANGE_MS)) throw refuse(400, "from, to: two ISO times, a month apart at most");
    for (const a of all) {
      const row = rowOf(rt, a, dir, kept);
      if (!row || row.space !== space || (project && row.project?.id !== project)) continue;
      rows.push(row);
      if (range && row.state === "on") times[row.id] = A.times(a.when, range[0], range[1], { zone: z, anchor: a.next });
    }
    rows.sort((x, y) => String(x.next ?? "9").localeCompare(String(y.next ?? "9")) || x.title.localeCompare(y.title));
    return { automations: rows, support: "full", zone: z, ...(range ? { times } : {}) };
  }

  /** The runtime's automation of an id and its row, or a 404. */
  async function found(id, opts) {
    const key = A.keyOfId(id);
    if (!key) throw refuse(404, "no such automation");
    const rt = needSupport();
    const a = (await runtimeRows(rt, opts)).find(x => x.key === key) ?? (opts?.fresh ? null : (await runtimeRows(rt, { fresh: true })).find(x => x.key === key));
    const row = a ? rowOf(rt, a, agentDirectory(spaces, rt), readKept()) : null;
    if (!a || !row) throw refuse(404, "no such automation");
    return { rt, key, a, row };
  }

  async function get(id, n = 20) {
    const { rt, key, a, row } = await found(id);
    const r = await verb(rt, "automation.runs", { key, n });
    const runs = (Array.isArray(r.runs) ? r.runs : []).map(A.runtimeRun).filter(Boolean)
      .map(x => ({ ...x, ...(x.session ? { session: S.sessionId(x.session) } : {}) }));
    // The runs are read after the list: a run that ended in between is the last one.
    const last = runs[0];
    if (last && !(row.lastRun && row.lastRun.at >= last.at)) row.lastRun = { at: last.at, status: last.status, ...(last.ms !== undefined ? { ms: last.ms } : {}) };
    return { automation: row, ...(a.text ? { text: A.instructionOf(a.text) } : {}), runs, zone: zone() };
  }

  /** What an owner gives of an automation, checked: { title, when, text, deliver }. */
  function given(b) {
    const title = A.oneLine(b?.title);
    if (!title || typeof b.title !== "string" || b.title.length > 200) throw refuse(400, `title: 1 to ${A.MAX_AUTOMATION_TITLE} characters`);
    if (typeof b.text !== "string" || !b.text.trim() || b.text.length > A.MAX_AUTOMATION_TEXT) throw refuse(400, `text: 1 to ${A.MAX_AUTOMATION_TEXT} characters`);
    const p = A.whenProblems(b.when);
    if (p.length) throw refuse(400, p[0]);
    if ("at" in b.when && Date.parse(b.when.at) <= now().getTime()) throw refuse(400, "when.at: a time to come");
    if (b.deliver !== undefined && typeof b.deliver !== "boolean") throw refuse(400, "deliver: true or false");
    // A cron with no zone is read in the machine's, said to the runtime so that both read the same hour.
    const when = "cron" in b.when && !b.when.tz ? { cron: b.when.cron, tz: zone() } : b.when;
    return { title, when, text: b.text, deliver: b.deliver === true };
  }
  function agentOf(rt, space, ref) {
    const who = isObj(ref) && typeof ref.chart === "string" && typeof ref.agent === "string" ? agentDirectory(spaces, rt).find(space, ref.chart, ref.agent) : null;
    if (!who) throw refuse(400, "agent: { chart, agent } of an agent of the space");
    return who;
  }
  function projectIn(space, id) {
    if (id === undefined || id === null) return null;
    const p = typeof id === "string" && PROJECT.test(id) ? spaces.projectsOf(space).find(x => x.id === id) : null;
    if (!p) throw refuse(400, "project: a project of the space");
    return p;
  }

  async function create(b) {
    const rt = needSupport();
    const g = given(b), who = agentOf(rt, b.space, b.agent), project = projectIn(b.space, b.project);
    const r = await verb(rt, "automation.write", { agent: who.name, title: g.title, when: g.when, text: project ? projectText(project, g.text) : g.text, deliver: g.deliver });
    forget();
    if (typeof r.key !== "string") throw refuse(502, "the runtime did not name the automation", { reason: "Runtime" });
    if (project) keep(rt, r.key, { space: b.space, project: project.id });
    return { automation: (await found(A.automationId(r.key), { fresh: true })).row };
  }

  async function change(id, b) {
    const { rt, key, a, row } = await found(id, { fresh: true });
    if (!row.mine) throw refuse(409, row.chart ? "an automation of a chart is changed by its chart" : "this automation is declared elsewhere: it is not changed here", { reason: "ChartOwned" });
    const g = given(b);
    const who = b.agent === undefined ? { name: a.agent ?? "main" } : agentOf(rt, row.space, b.agent);
    const project = b.project === undefined ? projectOf(rt, key, row.space) : projectIn(row.space, b.project);
    await verb(rt, "automation.write", { key, agent: who.name, title: g.title, when: g.when, text: project ? projectText(project, g.text) : g.text, deliver: g.deliver });
    forget();
    keep(rt, key, project ? { space: row.space, project: project.id } : null);
    return { automation: (await found(id, { fresh: true })).row };
  }

  async function turn(id, state) {
    if (state !== "on" && state !== "off") throw refuse(400, "state: on or off");
    const { rt, key } = await found(id, { fresh: true });
    const r = await runtime.call(rt, "automation.set", { ...ownerOf(key), key, state }).catch(e => ({ ok: false, error: e?.message }));
    forget();
    if (r?.ok !== true) throw refuse(502, S.oneLine(r?.error, 300) || "the runtime did not answer", { reason: "Runtime" });
    await turned(key, state);
    return { automation: (await found(id, { fresh: true })).row };
  }

  async function run(id) {
    const { rt, key } = await found(id, { fresh: true });
    if (running.has(key)) throw refuse(409, "this automation already runs", { reason: "Runs" });
    running.add(key);
    // Not waited for: a run lasts as long as its agent works. The row says `running` until it ends.
    void runtime.call(rt, "automation.set", { ...ownerOf(key), key, state: "once" }).catch(() => {}).finally(() => { running.delete(key); forget(); });
    return {};
  }

  async function remove(id) {
    const { rt, key, row } = await found(id, { fresh: true });
    if (!row.mine) throw refuse(409, row.chart ? "an automation of a chart is removed with its chart" : "this automation is declared elsewhere: it is not removed here", { reason: "ChartOwned" });
    await verb(rt, "automation.remove", { key });
    forget();
    keep(rt, key, null);
    return {};
  }

  /**
   * The automations of a project are given its context again (its instructions, files or title changed): the owner's,
   * and those a chart installed in the project declares (RFC 0047), written with its owner label.
   */
  async function refreshProject(space, projectId) {
    if (support() !== "full") return 0;
    const rt = runtime.machine(), kept = readKept();
    let n = 0;
    for (const a of await runtimeRows(rt, { fresh: true })) {
      if (a.owner?.project === projectId && a.owner.space === space) {
        const d = declared(a.owner, a.key), project = spaces.projectsOf(space).find(p => p.id === projectId);
        if (d.error || !project) continue;
        const text = projectText(project, d.text);
        if (text === a.text && d.agent === a.agent) continue;
        await verb(rt, "automation.write", { key: a.key, owner: a.owner, agent: d.agent, title: d.title, when: d.when, text, deliver: false });
        n++;
        continue;
      }
      const k = kept[`${rt}/${a.key}`];
      if (madeBy(a) || !isObj(k) || k.space !== space || k.project !== projectId || !a.text || !a.when) continue;
      const project = projectOf(rt, a.key, space, kept);
      if (!project) continue;
      const text = projectText(project, A.instructionOf(a.text));
      if (text === a.text) continue;
      await verb(rt, "automation.write", { key: a.key, agent: a.agent ?? "main", title: a.title ?? a.key, when: a.when, text, deliver: a.deliver === true });
      n++;
    }
    if (n) forget();
    return n;
  }

  return { support, list, get, create, change, turn, run, remove, refreshProject };
}

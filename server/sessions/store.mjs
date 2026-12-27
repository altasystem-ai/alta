// The sessions of the machine's runtime, as the routes /api/sessions give them (runs-routes-checks, "Sessions";
// alta-runtime §3.5). The runtime keeps the sessions; this file holds only what a page follows live: for each session
// a page has open or a turn runs in, the adapter's held session (one program of the runtime each), what ACP said so
// far turned into items, the ask that waits, and the owner's texts that wait for the turn to end.
//
//   createSessions(deps)        the store over what the server lends it (the dispatcher, the spaces, git): tests give
//                               their own; server/sessions/index.mjs wires the real ones
//     support()                 "full" when the machine's runtime answers every session verb, else "none"
//     list(q)                   { sessions, next?, support }
//     get(id)                   { session, items, plan?, ask?, modes? }
//     create({ space, agent, project?, text })   { session }: the session exists and its first turn runs; in a project,
//                               that turn carries the project's context (RFC 0042 §3)
//     agents(space)             the agents of a space the runtime may hold: [{ name, chart, agent, title }]
//     send(id, text)            the text starts a turn, or waits for the one that runs
//     answer(id, ask, option)   the owner's answer to the ask that waits
//     mode(id, mode)            { modes }
//     stop(id)                  the turn that runs is cancelled
//     subscribe(id, fn)         fn(event, data) for every change, first what the session shows now; → unsubscribe
//     changes(id, file?)        what git says of the session's folder
//     closeAll()                every held session is closed (the server stops)
//
// A session is held open while a page follows it (`subscribe`) or a turn runs, and a short while after. `state` is
// said only of a held session. The folder of a session this server started is kept in
// ~/.local/state/alta/sessions.json (mode 600): the runtime may not keep it. Nothing of a text is logged.

import { randomUUID } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";
import { core } from "../lib/core.mjs";
import { agentDirectory } from "../lib/agent-directory.mjs";

const S = await core("sessions/session.ts");
const SP = await core("spaces/spaces.ts");
const PJ = await core("projects/project.ts");
const G = await core("sessions/goal.ts");

export const SESSIONS_FORMAT = "alta.sessions/0.1";
const MAX_HELD = 16;
const MAX_QUEUE = 20;
const MAX_KEPT = 500;
const MAX_PAGES = 20;
const LIST_KEEP_MS = 4000;
const EPOCH = "1970-01-01T00:00:00.000Z";
const CANCELLED = Object.freeze({ outcome: "cancelled" });

/**
 * What a session started in a project is given with its first turn (RFC 0042 §3): the project's instructions and its
 * context files with their size, read here (a regular file of the folder, never a link); undefined with neither.
 * @param {{ title: string, path: string, context?: { instructions?: string, files?: string[] } }} project
 */
export function projectContextText(project) {
  const sizes = {};
  for (const f of project.context?.files ?? []) {
    if (PJ.contextFileProblem(f)) continue;
    try { const st = lstatSync(join(project.path, f)); if (st.isFile()) sizes[f] = st.size; } catch { /* not there: said "not found" */ }
  }
  return PJ.contextText(project, sizes)?.slice(0, S.MAX_SESSION_CONTEXT);
}

/** An error a route answers: its status and its body. */
export const refuse = (status, error, extra = {}) => Object.assign(new Error(error), { status, body: { error, ...extra } });
const isObj = x => !!x && typeof x === "object" && !Array.isArray(x);

/**
 * @param {{
 *   home: string,
 *   runtime: { machine: () => string | null, bound: (chart: string, space: string) => string | null,
 *     answers: (id: string, verb: string) => boolean, call: (id: string, verb: string, input: object, ctx?: object) => Promise<any>,
 *     locate: (id: string, agent: string) => { work?: string } | null },
 *   spaces: { list: () => { id: string }[], instancesOf: (space: string) => any[], systemChart: () => string | null, mainName?: () => { en: string, fr: string } | null,
 *     projectsOf: (space: string) => { id: string, title: string, path: string, context?: object }[] },
 *   git: { summary: (dir: string) => Promise<any>, changes: (dir: string, file?: string) => Promise<any>, forget?: (dir: string) => void },
 *   waiting?: (session: string) => boolean, reminder?: (id: string, said: string) => Promise<string | undefined>, checked?: (id: string, answer: string) => Promise<string | undefined>,
 *   graceMs?: number, now?: () => Date, stateFile?: string,
 * }} deps
 */
export function createSessions({ home, runtime, spaces, git, waiting = () => false, reminder = async () => undefined, checked = async () => undefined, graceMs = 20000, now = () => new Date(), stateFile = join(home, ".local/state/alta/sessions.json") }) {
  /** @type {Map<string, any>} the held sessions, by the runtime's session id */
  const held = new Map();
  let listed = null;   // { at, runtime, rows: RuntimeSession[] }

  const iso = () => now().toISOString();
  const support = () => {
    const id = runtime.machine();
    return id && S.SESSION_VERBS.every(v => runtime.answers(id, v)) ? "full" : "none";
  };
  const needSupport = () => { if (support() !== "full") throw refuse(409, "unsupported", { reason: "NoSessions" }); return runtime.machine(); };

  /** One verb; an answer `{ error, code }` or a throw is one error with one line. */
  async function verb(id, name, input, ctx) {
    let r;
    try { r = await runtime.call(id, name, input, ctx); } catch (e) { r = { error: S.oneLine(e?.message, 300) || "the runtime did not answer", code: e?.code ?? "RuntimeRefused" }; }
    if (isObj(r) && typeof r.error === "string") throw Object.assign(new Error(S.oneLine(r.error, 300) || "the runtime did not answer"), { code: typeof r.code === "string" ? r.code : "RuntimeRefused", ...(r.code === "LimitReached" ? Object.fromEntries(["until", "retryAt"].filter(k => Number.isFinite(Date.parse(r[k]))).map(k => [k, r[k]])) : {}) });
    return isObj(r) ? r : {};
  }
  const runtimeFailed = e => refuse(502, S.oneLine(e?.message, 300) || "the runtime did not answer", { reason: "Runtime" });

  // ---------------------------------------------------------------- what the server keeps of the sessions it started

  function readKept() {
    try {
      const d = JSON.parse(readFileSync(stateFile, "utf8"));
      return d?.format === SESSIONS_FORMAT && isObj(d.sessions) ? d.sessions : {};
    } catch { return {}; }   // no file yet, or unreadable: nothing kept
  }
  function keep(key, entry) {
    const all = { ...readKept(), [key]: entry };
    const keys = Object.keys(all).sort((a, b) => String(all[a].at).localeCompare(String(all[b].at)));
    for (const k of keys.slice(0, Math.max(0, keys.length - MAX_KEPT))) delete all[k];
    mkdirSync(dirname(stateFile), { recursive: true });
    const tmp = `${stateFile}.tmp`;
    writeFileSync(tmp, JSON.stringify({ format: SESSIONS_FORMAT, sessions: all }, null, 2) + "\n", { mode: 0o600 });
    renameSync(tmp, stateFile);
  }
  const keptOf = (rt, rid) => { const k = readKept()[`${rt}/${rid}`]; return isObj(k) ? k : null; };

  // ---------------------------------------------------------------- whose session it is

  /** The agents the machine's runtime may hold, by runtime name (server/lib/agent-directory.mjs). */
  const directory = rt => agentDirectory(spaces, rt);

  const folderOf = (rt, rs) => (typeof rs.cwd === "string" && isAbsolute(rs.cwd) ? rs.cwd : keptOf(rt, rs.id)?.cwd) ?? null;
  function projectOf(space, cwd) {
    if (!cwd) return null;
    let best = null;
    for (const p of spaces.projectsOf(space)) if (typeof p.path === "string" && (cwd === p.path || cwd.startsWith(`${p.path}/`)) && (!best || p.path.length > best.path.length)) best = p;
    return best ? { id: best.id, title: best.title } : null;
  }

  /** The row of a runtime's session, without its git facts; null when it is nobody's this server can name. */
  function rowOf(rt, rs, dir) {
    const who = dir.of(rs.agent);
    if (!who) return null;
    const h = held.get(rs.id);
    const k = keptOf(rt, rs.id);
    const cwd = folderOf(rt, rs);
    const project = projectOf(who.space, cwd);
    return {
      row: {
        id: S.sessionId(rs.id), space: who.space, agent: who.ref,
        // The title the owner gave (kept by this server) comes before the runtime's and the first words.
        title: (k?.named === true && typeof k.title === "string" && k.title) || (h?.shown.title ?? rs.title ?? (typeof k?.title === "string" ? k.title : "") ?? ""),
        at: h?.shown.at ?? rs.at ?? (typeof k?.at === "string" ? k.at : EPOCH),
        ...(project ? { project } : {}),
        ...(h?.state ? { state: h.state } : {}),
      },
      cwd, rid: rs.id,
    };
  }
  async function withGit({ row, cwd }) {
    if (!cwd || !existsSync(join(cwd, ".git"))) return row;
    let g = null;
    try { g = await git.summary(cwd); } catch { /* git did not answer: the row says nothing of it */ }
    return g ? { ...row, git: g } : row;
  }

  // ---------------------------------------------------------------- the runtime's list

  async function runtimeRows(rt, { fresh = false } = {}) {
    if (!fresh && listed && listed.runtime === rt && Date.now() - listed.at < LIST_KEEP_MS) return listed.rows;
    const rows = [], seen = new Set();
    let cursor;
    for (let page = 0; page < MAX_PAGES; page++) {
      const r = await verb(rt, "session.list", cursor ? { cursor } : {});
      for (const s of Array.isArray(r.sessions) ? r.sessions : []) {
        if (!isObj(s) || typeof s.id !== "string" || !s.id || s.id.length > S.MAX_RUNTIME_SESSION_ID || seen.has(s.id)) continue;
        seen.add(s.id);
        rows.push({ id: s.id, ...(typeof s.agent === "string" ? { agent: s.agent } : {}), ...(typeof s.title === "string" && S.oneLine(s.title) ? { title: S.oneLine(s.title) } : {}),
          ...(typeof s.at === "string" && Number.isFinite(Date.parse(s.at)) ? { at: new Date(s.at).toISOString() } : {}), ...(typeof s.cwd === "string" && isAbsolute(s.cwd) ? { cwd: s.cwd } : {}), ...(s.work === true ? { work: true } : {}) });
      }
      if (typeof r.next !== "string" || !r.next || r.next === cursor) break;
      cursor = r.next;
    }
    listed = { at: Date.now(), runtime: rt, rows };
    return rows;
  }
  /** The runtime's sessions and the held ones it does not list yet (one just started). */
  async function allRows(rt, opts) {
    const rows = await runtimeRows(rt, opts);
    const ids = new Set(rows.map(r => r.id));
    return [...[...held.values()].filter(h => h.runtime === rt && !ids.has(h.rid)).map(h => h.rs), ...rows];
  }
  async function find(rt, rid) {
    const h = held.get(rid);
    if (h) return h.rs;
    return (await allRows(rt)).find(r => r.id === rid) ?? (await allRows(rt, { fresh: true })).find(r => r.id === rid) ?? null;
  }

  const cursorOf = o => Buffer.from(JSON.stringify({ o }), "utf8").toString("base64url");
  function offsetOf(cursor) {
    if (cursor === undefined || cursor === null || cursor === "") return 0;
    try {
      const j = JSON.parse(Buffer.from(String(cursor), "base64url").toString("utf8"));
      if (Number.isSafeInteger(j?.o) && j.o >= 0 && j.o <= 100000 && cursorOf(j.o) === cursor) return j.o;
    } catch { /* not a cursor of this server */ }
    throw refuse(400, "cursor: the one a page gave");
  }

  /** @param {{ space?: string, agent?: string, project?: string, n?: number, cursor?: string }} [q] */
  async function list({ space, agent, project, n = 50, cursor } = {}) {
    const from = offsetOf(cursor);
    if (support() !== "full") return { sessions: [], support: "none" };
    const rt = runtime.machine();
    let rows;
    try { rows = await allRows(rt); } catch (e) { throw runtimeFailed(e); }
    const dir = directory(rt);
    // The agents' own work (a flow's step, a thread) is on its own page; here only while it waits for the owner.
    const mine = rows.filter(rs => !closedFor(rt, rs) && (!rs.work || waiting(rs.id) || held.has(rs.id))).map(rs => rowOf(rt, rs, dir)).filter(r => r && r.row.space === space
      && (!agent || `${r.row.agent.chart}/${r.row.agent.agent}` === agent) && (!project || r.row.project?.id === project));
    mine.sort((a, b) => (a.row.at < b.row.at ? 1 : a.row.at > b.row.at ? -1 : 0));
    const page = mine.slice(from, from + n);
    const sessions = [];
    // A session this server does not hold may wait for a yes all the same: the runtime said so (alta-runtime §3.7).
    for (const r of page) sessions.push(await withGit(!r.row.state && waiting(r.rid) ? { ...r, row: { ...r.row, state: "waiting" } } : r));
    return { sessions, ...(mine.length > from + n ? { next: cursorOf(from + n) } : {}), support: "full" };
  }

  // ---------------------------------------------------------------- a held session

  const emit = (h, event, data) => { for (const fn of [...h.streams]) try { fn(event, data); } catch { /* a reader that fails does not stop the others */ } };
  function apply(h, changes) {
    for (const c of changes) {
      if (c.event === "item") emit(h, "item", { item: c.item });
      else if (c.event === "delta") emit(h, "delta", { id: c.id, text: c.text });
      else if (c.event === "plan") emit(h, "plan", { plan: c.plan });
      else if (c.event === "modes") emit(h, "modes", { modes: c.modes });
      else if (c.event === "title") emit(h, "state", { state: h.state, title: c.title });
    }
  }
  function setState(h, state) {
    if (h.state === state) return;
    h.state = state;
    emit(h, "state", { state });
  }
  function settleAsk(h, outcome) {
    if (!h.ask) return;
    const a = h.ask;
    h.ask = null;
    a.resolve(outcome);
    emit(h, "ask", { ask: null });
  }
  /** What the server lends the adapter for the life of a held session: ACP's updates and permission requests. */
  const lent = h => ({
    update: u => { apply(h, S.reduceUpdate(h.shown, u, { at: h.replay ?? iso(), cwd: h.cwd ?? undefined, home, live: h.live })); },
    ask: req => new Promise(resolve => {
      // Nobody is asked outside a turn of this server: the answer is no answer, never a yes.
      if (!h.live) { resolve(CANCELLED); return; }
      if (isObj(req?.toolCall) && typeof req.toolCall.toolCallId === "string") apply(h, S.reduceUpdate(h.shown, { sessionUpdate: "tool_call_update", ...req.toolCall }, { at: iso(), cwd: h.cwd ?? undefined, home, live: true }));
      const ask = S.askOf(`a-${randomUUID()}`, req);
      if (!ask) { resolve(CANCELLED); return; }
      settleAsk(h, CANCELLED);   // one ask at a time: an older one left unanswered is not agreed
      h.ask = { ask, resolve };
      emit(h, "ask", { ask });
      setState(h, "waiting");
    }),
  });

  function release(h) {
    clearTimeout(h.timer);
    if (h.streams.size || h.state || h.queue.length || h.gone) return;
    h.timer = setTimeout(() => { if (!h.streams.size && !h.state && !h.queue.length) void close(h); }, graceMs);
    h.timer.unref?.();
  }
  async function close(h) {
    if (h.gone) return;
    h.gone = true;
    clearTimeout(h.timer);
    if (held.get(h.rid) === h) held.delete(h.rid);
    settleAsk(h, CANCELLED);
    try { await runtime.call(h.runtime, "session.close", { session: h.rid }); } catch { /* already closed */ }
  }
  function room() {
    if (held.size < MAX_HELD) return;
    const idle = [...held.values()].find(h => !h.streams.size && !h.state && !h.queue.length);
    if (!idle) throw refuse(503, "too many sessions are open", { reason: "TooManyOpen" });
    void close(idle);
  }
  const hold = (rt, rs, cwd) => ({ rid: rs.id, runtime: rt, rs, cwd, shown: S.emptyShown(), ask: null, state: null, queue: [], streams: new Set(), timer: undefined, live: false, replay: null, dead: false, gone: false, opening: null });

  /** The held session of an id, opened on the runtime when it is not held: its history comes as updates. */
  async function open(id) {
    const rid = S.runtimeSessionOf(id);
    if (!rid) throw refuse(404, "no such session");
    const rt = needSupport();
    const was = held.get(rid);
    if (was) { await was.opening; if (!was.gone) return was; }
    let rs;
    try { rs = await find(rt, rid); } catch (e) { throw runtimeFailed(e); }
    const dir = directory(rt);
    if (!rs || !dir.of(rs.agent)) throw refuse(404, "no such session");
    const again = held.get(rid);
    if (again) { await again.opening; if (!again.gone) return again; }
    room();
    const cwd = folderOf(rt, rs);
    const h = hold(rt, rs, cwd);
    held.set(rid, h);
    h.opening = (async () => {
      h.replay = rs.at ?? iso();
      try {
        const r = await verb(rt, "session.load", { session: rid, cwd: cwd ?? runtime.locate(rt, rs.agent)?.work ?? home }, lent(h));
        S.closeOpen(h.shown);
        // The context a turn was given and the opening text are the server's, not the owner's words: not shown.
        for (const i of h.shown.items) if (i.kind === "owner") i.text = G.withoutEngineTexts(S.withoutContext(i.text));
        h.shown.items = h.shown.items.filter(i => i.kind !== "owner" || i.text);
        h.shown.modes = S.modesOf(r.modes);
      } catch (e) {
        h.gone = true;
        if (held.get(rid) === h) held.delete(rid);
        try { await runtime.call(rt, "session.close", { session: rid }); } catch { /* nothing was held */ }
        throw runtimeFailed(e);
      } finally { h.replay = null; }
    })();
    await h.opening;
    release(h);
    return h;
  }

  const view = async h => {
    const dir = directory(h.runtime);
    const r = rowOf(h.runtime, h.rs, dir);
    if (!r) throw refuse(404, "no such session");
    // A session with no title of the runtime's: the first words of the owner's first text.
    if (!r.row.title) { const first = h.shown.items.find(i => i.kind === "owner"); if (first) r.row.title = S.titleOfText(first.text); }
    return {
      session: await withGit(r), items: h.shown.items.map(i => ({ ...i })),
      ...(h.shown.plan?.length ? { plan: h.shown.plan } : {}), ...(h.ask ? { ask: h.ask.ask } : {}), ...(h.shown.modes ? { modes: h.shown.modes } : {}), ...(h.failed ? { failed: h.failed } : {}),
    };
  };

  /** `quiet`: the text is the engine's, not shown as words of the owner. `done(ok, why, until)`: whether the agent answered, what the runtime said when it did not, and, when the account is at its limit, when to try again. `at`: when the owner's words came in, before the runtime opened their session (default: now). */
  /** @param {any} h @param {string} text @param {string} [context] @param {{ quiet?: boolean, done?: (ok: boolean, why?: string, until?: string) => void, at?: string }} [how] */
  async function turn(h, text, context, { quiet = false, done, at = iso() } = {}) {
    let ok = false, why, again;
    h.failed = undefined;
    const before = h.shown.n;
    // The agent's words of this turn, by their number: the list itself is cut from its start once it is long.
    const spoken = () => h.shown.items.filter(i => i.kind === "agent" && Number(i.id.slice(1)) > before);
    h.live = true;
    setState(h, "running");
    try {
      if (h.dead) {
        // The runtime's program ended since: the session is opened again, its history already shown.
        h.replay = iso();
        // The adapter keeps what it is lent for as long as the session is held: only what comes before its answer is the history.
        const l = lent(h);
        let loading = true;
        try { await verb(h.runtime, "session.load", { session: h.rid, cwd: h.cwd ?? runtime.locate(h.runtime, h.rs.agent)?.work ?? home }, { ...l, update: u => { if (!loading) l.update(u); } }); h.dead = false; } finally { loading = false; h.replay = null; }
      }
      if (!quiet) apply(h, S.ownerItem(h.shown, text, at));
      // A conversation the engine opened for a purpose: each later text goes with what is kept now (core/sessions/goal.ts).
      context ??= await reminder(S.sessionId(h.rid), text).catch(() => undefined);
      const r = await verb(h.runtime, "session.prompt", { session: h.rid, text, ...(context ? { context } : {}) });
      settleAsk(h, CANCELLED);
      apply(h, S.endTurn(h.shown, r.stop !== "cancelled"));
      ok = spoken().some(i => i.text.trim());
    } catch (e) {
      if (e?.code === "SessionClosed") h.dead = true;
      settleAsk(h, CANCELLED);
      apply(h, S.endTurn(h.shown, false));
      why = S.oneLine(e?.message, 300) || "the runtime did not answer";
      console.error(`session: a turn failed (${why})`);
      h.failed = { error: why, ...(e?.until ? { until: e.until } : {}) };
      again = e?.until ?? e?.retryAt;
      emit(h, "error", h.failed);
    }
    h.live = false;
    done?.(ok, why, again);
    h.shown.at = iso();
    h.rs = { ...h.rs, at: h.shown.at };
    listed = null;
    if (h.cwd) git.forget?.(h.cwd);
    // What the agent wrote for the engine is checked here, and the outcome given to it before the owner's next text.
    const said = spoken().map(i => i.text).join("\n");
    const outcome = ok && !h.gone ? await checked(S.sessionId(h.rid), said).catch(e => { console.error(`session: a draft was not checked (${e?.message})`); }) : undefined;
    if (outcome) { void turn(h, G.CHECKED_TEXT, outcome, { quiet: true }); return; }
    const next = h.gone ? undefined : h.queue.shift();
    if (next !== undefined) { void turn(h, next); return; }
    setState(h, null);
    release(h);
  }

  const checkText = text => {
    if (typeof text !== "string" || !text.trim() || text.length > S.MAX_SESSION_TEXT) throw refuse(400, `text: 1 to ${S.MAX_SESSION_TEXT} characters`);
    return text;
  };

  /** @param {{ space?: string, agent?: { chart?: string, agent?: string }, project?: string, text?: string }} [q] */
  async function create({ space, agent, project, text } = {}) {
    const asked = iso();
    checkText(text);
    if (!SP.isSpaceId(space) || !spaces.list().some(s => s.id === space)) throw refuse(404, `no space ${String(space)}`, { reason: "NoSpace" });
    if (!isObj(agent) || typeof agent.chart !== "string" || typeof agent.agent !== "string") throw refuse(400, "agent: { chart, agent }");
    const machine = needSupport();
    const who = directory(machine).find(space, agent.chart, agent.agent);
    if (!who) throw refuse(404, `no agent ${agent.chart}/${agent.agent} in the space ${space}`, { reason: "NoAgent" });
    const rt = runtime.bound(agent.chart, space) ?? machine;
    if (rt !== machine) throw refuse(409, "unsupported", { reason: "NoSessions" });
    let cwd = null, context;
    if (project !== undefined) {
      const p = typeof project === "string" ? spaces.projectsOf(space).find(x => x.id === project) : null;
      if (!p) throw refuse(404, `no project ${String(project)} in the space ${space}`, { reason: "NoProject" });
      cwd = p.path;
      context = projectContextText(p);
    }
    return launch(rt, who.name, { cwd, text, context, title: S.titleOfText(text), at: asked });
  }

  /** A new session of the runtime's agent `name`, its first turn started. */
  async function launch(rt, name, { cwd = null, text, context, title, named = false, ...how }) {
    room();
    const rs0 = { id: "", agent: name };
    const h = hold(rt, rs0, cwd);
    let r;
    try { r = await verb(rt, "session.new", { agent: name, cwd: cwd ?? runtime.locate(rt, name)?.work ?? home }, lent(h)); } catch (e) { throw runtimeFailed(e); }
    if (typeof r.session !== "string" || !r.session || r.session.length > S.MAX_RUNTIME_SESSION_ID) throw refuse(502, "the runtime gave no session", { reason: "Runtime" });
    const at = iso();
    h.rid = r.session;
    h.rs = { id: r.session, agent: name, at, ...(cwd ? { cwd } : {}) };
    h.shown.modes = S.modesOf(r.modes);
    h.shown.title = title;
    h.shown.at = at;
    h.opening = Promise.resolve();
    held.set(h.rid, h);
    try { keep(`${rt}/${h.rid}`, { ...(cwd ? { cwd } : {}), title: h.shown.title, ...(named ? { named } : {}), at }); } catch { /* not kept: the row then says what the runtime says */ }
    listed = null;
    void turn(h, text, context, how);
    return { session: (await view(h)).session };
  }

  /**
   * A conversation the engine opens with an agent for a purpose (core/sessions/goal.ts; a chart's personalisation, alta-chart
   * §9a, is one): the agent speaks first, from `context`; `name` is
   * the agent's in the runtime. `again`: a conversation whose first turn failed, asked again there when it still is.
   * @param {{ name: string, chart: string, scope: string, title: string, context: string, again?: string, done?: (ok: boolean, why?: string, until?: string) => void }} q
   */
  async function begin({ name, chart, scope, title, context, again, done }) {
    const rt = needSupport();
    if (!directory(rt).of(name)) throw refuse(404, `no agent ${name}`, { reason: "NoAgent" });
    if (name !== SP.MAIN_AGENT && (runtime.bound(chart, scope) ?? rt) !== rt) throw refuse(409, "unsupported", { reason: "NoSessions" });
    const h = again && await kept(again) ? await open(again) : null;
    if (h && !h.state) {
      clearTimeout(h.timer);
      void turn(h, G.OPENING_TEXT, context, { quiet: true, done });
      return { session: (await view(h)).session };
    }
    return launch(rt, name, { text: G.OPENING_TEXT, context, title: S.oneLine(title), named: true, quiet: true, done });
  }
  /** The row of a session the runtime still has and the owner did not close, or null. */
  async function kept(id) {
    const rid = S.runtimeSessionOf(id), rt = support() === "full" ? runtime.machine() : null;
    if (!rid || !rt) return null;
    let rs;
    try { rs = await find(rt, rid); } catch (e) { throw runtimeFailed(e); }
    return rs && !closedFor(rt, rs) ? rowOf(rt, rs, directory(rt))?.row ?? null : null;
  }

  async function send(id, text) {
    const asked = iso();
    checkText(text);
    const h = await open(id);
    clearTimeout(h.timer);
    if (h.state) {
      if (h.queue.length >= MAX_QUEUE) throw refuse(409, "too many texts wait in this session", { reason: "QueueFull" });
      h.queue.push(text);
      return {};
    }
    void turn(h, text, undefined, { at: asked });
    return {};
  }

  async function answer(id, ask, option) {
    const rid = S.runtimeSessionOf(id);
    const h = rid ? held.get(rid) : null;
    if (typeof ask !== "string" || typeof option !== "string") throw refuse(400, "ask and option");
    if (!h || !h.ask || h.ask.ask.id !== ask) throw refuse(409, "this ask is gone", { reason: "AskGone" });
    if (!h.ask.ask.options.some(o => o.id === option)) throw refuse(400, "option: one of the ask's options");
    settleAsk(h, { outcome: "selected", optionId: option });
    setState(h, "running");
    return {};
  }

  async function mode(id, to) {
    if (typeof to !== "string" || !to) throw refuse(400, "mode: one of the session's modes");
    const h = await open(id);
    if (!h.shown.modes?.available.some(m => m.id === to)) throw refuse(400, "mode: one of the session's modes");
    try { await verb(h.runtime, "session.mode", { session: h.rid, mode: to }); } catch (e) { throw runtimeFailed(e); }
    if (h.shown.modes.current !== to) { h.shown.modes = { ...h.shown.modes, current: to }; emit(h, "modes", { modes: h.shown.modes }); }
    release(h);
    return { modes: h.shown.modes };
  }

  async function stop(id) {
    const rid = S.runtimeSessionOf(id);
    if (!rid) throw refuse(404, "no such session");
    const h = held.get(rid);
    if (!h || !h.state) return {};
    if (h.ask) { settleAsk(h, CANCELLED); setState(h, "running"); }
    try { await verb(h.runtime, "session.cancel", { session: h.rid }); } catch (e) { throw runtimeFailed(e); }
    return {};
  }

  /** A session the owner closed stays out of the list until something new happens in it. */
  function closedFor(rt, rs) {
    const k = keptOf(rt, rs.id);
    if (typeof k?.closedAt !== "string" || held.get(rs.id)?.state) return false;
    return !(typeof rs.at === "string" && rs.at > k.closedAt);
  }
  /** The owner's own title of a session, kept by this server: the runtime's title is not changed. */
  async function rename(id, title) {
    const rid = S.runtimeSessionOf(id);
    const name = S.oneLine(title);
    if (!rid) throw refuse(404, "no such session");
    if (typeof title !== "string" || !name) throw refuse(400, `title: one line of 1 to ${S.MAX_TITLE} characters`);
    const rt = needSupport();
    let rs;
    try { rs = await find(rt, rid); } catch (e) { throw runtimeFailed(e); }
    if (!rs) throw refuse(404, "no such session");
    const k = keptOf(rt, rid) ?? {};
    keep(`${rt}/${rid}`, { ...k, title: name, named: true, at: typeof k.at === "string" ? k.at : now().toISOString() });
    const h = held.get(rid);
    if (h) emit(h, "state", { state: h.state, title: name });
    return { title: name };
  }
  /** The owner closes a session: its turn is stopped, this server lets go of it, and the list leaves it out. The runtime keeps it. */
  async function shut(id) {
    const rid = S.runtimeSessionOf(id);
    if (!rid) throw refuse(404, "no such session");
    const rt = needSupport();
    let rs;
    try { rs = await find(rt, rid); } catch (e) { throw runtimeFailed(e); }
    if (!rs) throw refuse(404, "no such session");
    const h = held.get(rid);
    if (h) {
      h.queue.length = 0;
      if (h.state) { try { await verb(h.runtime, "session.cancel", { session: h.rid }); } catch { /* the turn ends with the bridge */ } }
      await close(h);
    }
    const k = keptOf(rt, rid) ?? {};
    // A few seconds ahead: the runtime may stamp the stopped turn just after this.
    const at = new Date(now().getTime() + 5000).toISOString();
    keep(`${rt}/${rid}`, { ...k, closedAt: at, at: typeof k.at === "string" ? k.at : at });
    return {};
  }

  async function subscribe(id, fn) {
    const h = await open(id);
    clearTimeout(h.timer);
    // What the session shows now, in the events' own words, so nothing said between a read and this stream is lost.
    for (const item of h.shown.items) fn("item", { item: { ...item } });
    if (h.shown.plan?.length) fn("plan", { plan: h.shown.plan });
    if (h.shown.modes) fn("modes", { modes: h.shown.modes });
    fn("ask", { ask: h.ask?.ask ?? null });
    fn("state", { state: h.state });
    h.streams.add(fn);
    return () => { h.streams.delete(fn); release(h); };
  }

  async function changes(id, file) {
    const rid = S.runtimeSessionOf(id);
    if (!rid) throw refuse(404, "no such session");
    const rt = needSupport();
    let rs;
    try { rs = await find(rt, rid); } catch (e) { throw runtimeFailed(e); }
    if (!rs || !directory(rt).of(rs.agent)) throw refuse(404, "no such session");
    const cwd = folderOf(rt, rs);
    if (!cwd) return { branch: null, files: [] };
    return git.changes(cwd, file);
  }

  /** The agents of a space, by their runtime name (the machine's main agent in `default`). */
  const agents = space => {
    const rt = runtime.machine();
    return rt ? directory(rt).all().filter(a => a.space === space).map(a => ({ name: a.name, ...a.ref })) : [];
  };

  return {
    agents,
    support, list, create, begin, held: kept, send, answer, mode, stop, subscribe, changes, rename, close: shut,
    get: async id => { const h = await open(id); const v = await view(h); release(h); return v; },
    closeAll: () => Promise.all([...held.values()].map(close)),
    /** How many sessions are held (tests). */
    heldCount: () => held.size,
  };
}

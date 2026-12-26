// Sessions (RFC "Sessions": the session verbs of alta-runtime §3.5, the routes /api/sessions of runs-routes-checks).
// A session is a conversation with one agent that the runtime keeps. The runtime layer speaks ACP (Agent Client
// Protocol): an adapter hands the server ACP's own `session/update` payloads and permission requests, and this file
// turns them into what a page reads (items, a plan, an ask, modes). Pure: no disk, no clock of its own, no network.
// The protocol names no app.

/** A text of an interface: one string, or English and French. */
export type Text = string | { en: string; fr: string };

/** An agent of an instance of a space; `main` for the machine's main agent. */
export interface AgentRef { chart: string; agent: string; title: Text }

/** One session in a list. `state` only for a session the server holds open: a turn runs, or an ask waits. */
export interface SessionRow {
  id: string;
  space: string;
  agent: AgentRef;
  title: string;
  at: string;
  project?: { id: string; title: string };
  state?: "running" | "waiting";
  git?: { branch: string; added: number; removed: number };
}

export const STEP_TOOLS = ["read", "edit", "execute", "search", "fetch", "think", "other"] as const;
export type StepTool = (typeof STEP_TOOLS)[number];
export const STEP_STATUSES = ["pending", "running", "done", "failed"] as const;
export type StepStatus = (typeof STEP_STATUSES)[number];

/** What a session holds, in order: the owner's words, the agent's words, the agent's steps (ACP tool calls). */
export type Item =
  | { kind: "owner"; id: string; at: string; text: string }
  | { kind: "agent"; id: string; at: string; text: string }
  | { kind: "step"; id: string; at: string; title: string; status: StepStatus; tool?: StepTool; paths?: string[] };

export const PLAN_STATUSES = ["pending", "running", "done"] as const;
/** One entry of the agent's plan (ACP `plan`). */
export interface PlanEntry { title: string; status: (typeof PLAN_STATUSES)[number] }

export const ASK_KINDS = ["allow", "allow-always", "reject", "reject-always"] as const;
export type AskKind = (typeof ASK_KINDS)[number];
/** What the agent asks the owner before it acts (ACP `session/request_permission`); `title`: the whole of it, plain text of one or more lines. */
export interface Ask { id: string; title: string; step?: string; options: { id: string; label: string; kind: AskKind }[] }

/** The modes of a session (ACP session modes). */
export interface Modes { current: string; available: { id: string; title: string }[] }

/** A session as an adapter's `session.list` names it (alta-runtime §3.5). */
export interface RuntimeSession {
  id: string; agent?: string; title?: string; at?: string; cwd?: string;
  /** Opened by `send` with a `session` (a flow's step, a turn of a thread): the agents' work, no conversation with the owner. */
  work?: true;
}

// ---------------------------------------------------------------- limits

/** The most characters of one text sent to an agent (the verb `send` has the same). */
export const MAX_SESSION_TEXT = 16000;
/** The most items one session keeps in memory, and the most characters of one item's text. */
export const MAX_ITEMS = 2000;
export const MAX_ITEM_TEXT = 200_000;
export const MAX_TITLE = 200;
/** The most characters of what an ask says: a yes is given to all of it, so it is never cut without a sign. */
export const MAX_ASK_TEXT = 20_000;
export const MAX_PLAN = 100;
export const MAX_OPTIONS = 8;
export const MAX_PATHS = 20;
/** The most bytes of one file's patch (GET …/changes?file=). */
export const MAX_PATCH_BYTES = 200 * 1024;
/** The most characters of a runtime's own session id. */
export const MAX_RUNTIME_SESSION_ID = 300;
/** The session verbs of an adapter (alta-runtime §3.5): all of them, or none. */
export const SESSION_VERBS = ["session.list", "session.new", "session.load", "session.prompt", "session.mode", "session.cancel", "session.close"] as const;

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const str = (x: unknown): string => (typeof x === "string" ? x : "");
/** One line: control characters and line breaks become spaces, cut at `max`. */
export const oneLine = (x: unknown, max = MAX_TITLE): string => str(x).replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
/** One line of at most MAX_TITLE characters, which ends with "…" when some of it is left out. */
const cutLine = (x: unknown): string => { const line = oneLine(x, MAX_TITLE + 1); return line.length > MAX_TITLE ? `${line.slice(0, MAX_TITLE - 1)}…` : line; };

// ---------------------------------------------------------------- the context of a session's first turn (RFC 0042 §3)

/** The most characters of the context given with a turn (the verb `session.prompt`, `context`). */
export const MAX_SESSION_CONTEXT = 16000;
export const CONTEXT_OPEN = "<session-context>";
export const CONTEXT_CLOSE = "</session-context>";
/**
 * A context as an adapter hands it to a runtime that takes one text per turn: framed, before the owner's words. The
 * frame's own closing word is taken out of the context, so that the frame ends where the server ended it.
 */
export const framedContext = (context: string): string => `${CONTEXT_OPEN}\n${context.split(CONTEXT_CLOSE).join("")}\n${CONTEXT_CLOSE}`;
/**
 * An owner's text as the runtime replays it, without the framed contexts. One can also stand inside it: a runtime gives
 * two texts with no answer between them (a turn that failed, then the next) as one.
 */
export function withoutContext(text: string): string {
  let out = text;
  for (let from = out.indexOf(CONTEXT_OPEN); from >= 0; from = out.indexOf(CONTEXT_OPEN)) {
    const end = out.indexOf(CONTEXT_CLOSE, from);
    if (end < 0) break;
    out = out.slice(0, from) + out.slice(end + CONTEXT_CLOSE.length).replace(/^\s+/, "");
  }
  return out;
}

// ---------------------------------------------------------------- the id of a session in a route

const B64URL = /^[A-Za-z0-9_-]+$/;
/**
 * The id a route names a session by: the runtime's own session id in base64url, so any id a runtime gives (colons,
 * slashes) is URL-safe, stable, and needs no table on the server.
 */
export function sessionId(runtimeSession: string): string {
  let bin = "";
  for (const b of new TextEncoder().encode(runtimeSession)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
/** The runtime's session id a route id names, or null when it is not one `sessionId` wrote. */
export function runtimeSessionOf(id: unknown): string | null {
  if (typeof id !== "string" || !id || id.length > MAX_RUNTIME_SESSION_ID * 2 || !B64URL.test(id) || id.length % 4 === 1) return null;
  let s: string;
  try {
    const bin = atob(id.replace(/-/g, "+").replace(/_/g, "/"));
    s = new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
  } catch { return null; }
  // Canonical only: one id per session.
  return s && s.length <= MAX_RUNTIME_SESSION_ID && sessionId(s) === id ? s : null;
}

/** The title of a session that has none of the runtime's: the first words of the owner's first text. */
export function titleOfText(text: unknown): string {
  const max = 60;
  const line = oneLine(text, 400);
  if (line.length <= max) return line;
  const cut = line.slice(0, max + 1);
  const at = cut.lastIndexOf(" ");
  return (at > max / 2 ? cut.slice(0, at) : cut.slice(0, max)).trim() + "…";
}

// ---------------------------------------------------------------- ACP → what a page reads

const TOOL_OF: Record<string, StepTool> = { read: "read", edit: "edit", delete: "edit", move: "edit", search: "search", execute: "execute", think: "think", fetch: "fetch", switch_mode: "other", other: "other" };
const STATUS_OF: Record<string, StepStatus> = { pending: "pending", in_progress: "running", completed: "done", failed: "failed" };
const PLAN_OF: Record<string, PlanEntry["status"]> = { pending: "pending", in_progress: "running", completed: "done" };
const ASK_OF: Record<string, AskKind> = { allow_once: "allow", allow_always: "allow-always", reject_once: "reject", reject_always: "reject-always" };

/** The modes of an ACP `SessionModeState` (`{ currentModeId, availableModes }`), or undefined when it has none. */
export function modesOf(state: unknown): Modes | undefined {
  if (!isObj(state) || !Array.isArray(state.availableModes)) return undefined;
  const available = state.availableModes.filter(isObj).filter(m => typeof m.id === "string" && m.id && m.id.length <= 64)
    .slice(0, 32).map(m => ({ id: m.id as string, title: oneLine(m.name, 80) || (m.id as string) }));
  const current = str(state.currentModeId);
  return available.length && available.some(m => m.id === current) ? { current, available } : undefined;
}

/** The plan of an ACP `plan` update. */
export function planOf(update: unknown): PlanEntry[] {
  const entries = isObj(update) && Array.isArray(update.entries) ? update.entries : [];
  return entries.filter(isObj).map(e => ({ title: oneLine(e.content), status: PLAN_OF[str(e.status)] ?? "pending" })).filter(e => e.title).slice(0, MAX_PLAN);
}

/** A path of a step as a page shows it: relative to the session's folder when inside it, `~/…` under the home. */
export function shownPath(path: unknown, { cwd, home }: { cwd?: string; home?: string } = {}): string | null {
  const p = oneLine(path, 400);
  if (!p) return null;
  const under = (dir: string | undefined) => (dir && dir !== "/" && (p === dir || p.startsWith(dir.endsWith("/") ? dir : `${dir}/`)) ? p.slice(dir.length).replace(/^\/+/, "") : null);
  const inCwd = under(cwd);
  if (inCwd !== null) return inCwd || ".";
  const inHome = under(home);
  return inHome !== null ? `~/${inHome}` : p;
}

/** The step id of an ACP tool call. */
export const stepId = (toolCallId: unknown): string => `s-${oneLine(toolCallId, 80).replace(/[^A-Za-z0-9._-]/g, "_") || "0"}`;

/** What a held session shows: its items in order, the agent's plan, its modes, its title when the runtime says one. */
export interface Shown {
  items: Item[];
  plan?: PlanEntry[];
  modes?: Modes;
  title?: string;
  at?: string;
  /** How many owner and agent items were made (their ids are `m<n>`). */
  n: number;
  /** The item text chunks are appended to now: `{ kind, id }`, or null between messages. */
  open: { kind: "owner" | "agent" | "think"; id: string; message?: string } | null;
}
export const emptyShown = (): Shown => ({ items: [], n: 0, open: null });

/** What one update changed, for the events of a page: the `data` of each event, in order. */
export type Change =
  | { event: "item"; item: Item }
  | { event: "delta"; id: string; text: string }
  | { event: "plan"; plan: PlanEntry[] }
  | { event: "modes"; modes: Modes }
  | { event: "title"; title: string };

export interface ReduceOptions {
  /** ISO time given to a new item. */
  at: string;
  /** The session's folder and the owner's home, to shorten a step's paths. */
  cwd?: string;
  home?: string;
  /** A turn this server sent runs: the runtime's echo of the owner's own words is not a new item. */
  live?: boolean;
}

function push(s: Shown, item: Item): void {
  s.items.push(item);
  if (s.items.length > MAX_ITEMS) s.items.splice(0, s.items.length - MAX_ITEMS);
}
/** Closes the item chunks went to: a thought that was running is done. */
export function closeOpen(s: Shown): Change[] {
  const o = s.open;
  s.open = null;
  if (o?.kind !== "think") return [];
  const item = s.items.find(i => i.id === o.id);
  if (!item || item.kind !== "step" || item.status !== "running") return [];
  item.status = "done";
  return [{ event: "item", item: { ...item } }];
}
const textOf = (content: unknown): string => (isObj(content) && content.type === "text" ? str(content.text) : "");

function chunk(s: Shown, kind: "owner" | "agent" | "think", u: Record<string, unknown>, o: ReduceOptions): Change[] {
  const text = textOf(u.content);
  if (!text) return [];
  const message = typeof u.messageId === "string" ? u.messageId : undefined;
  const same = s.open && s.open.kind === kind && (s.open.message === message || message === undefined || s.open.message === undefined);
  if (same) {
    const item = s.items.find(i => i.id === s.open!.id);
    if (message && !s.open!.message) s.open!.message = message;
    if (item && item.kind !== "step") {
      const room = MAX_ITEM_TEXT - item.text.length;
      if (room <= 0) return [];
      const more = text.slice(0, room);
      item.text += more;
      return [{ event: "delta", id: item.id, text: more }];
    }
    if (item && item.kind === "step") return [];   // a thought: its title is its first words, the rest is not kept
  }
  const out = closeOpen(s);
  s.n += 1;
  const id = `m${s.n}`;
  const item: Item = kind === "think"
    ? { kind: "step", id: `t${s.n}`, at: o.at, title: oneLine(text) || "…", status: "running", tool: "think" }
    : { kind, id, at: o.at, text: text.slice(0, MAX_ITEM_TEXT) };
  push(s, item);
  s.open = { kind, id: item.id, ...(message ? { message } : {}) };
  return [...out, { event: "item", item: { ...item } }];
}

function step(s: Shown, u: Record<string, unknown>, o: ReduceOptions): Change[] {
  if (typeof u.toolCallId !== "string" || !u.toolCallId) return [];
  const id = stepId(u.toolCallId);
  const out = closeOpen(s);
  let item = s.items.find(i => i.id === id);
  if (!item) {
    item = { kind: "step", id, at: o.at, title: cutLine(u.title) || cutLine(u.name) || "…", status: STATUS_OF[str(u.status)] ?? "pending" };
    push(s, item);
  } else if (item.kind === "step") {
    if (cutLine(u.title)) item.title = cutLine(u.title);
    if (STATUS_OF[str(u.status)]) item.status = STATUS_OF[str(u.status)];
  }
  if (item.kind !== "step") return out;
  if (TOOL_OF[str(u.kind)]) item.tool = TOOL_OF[str(u.kind)];
  if (Array.isArray(u.locations)) {
    const paths = [...new Set(u.locations.filter(isObj).map(l => shownPath(l.path, o)).filter((p): p is string => !!p))].slice(0, MAX_PATHS);
    if (paths.length) item.paths = paths; else delete item.paths;
  }
  return [...out, { event: "item", item: { ...item, ...(item.paths ? { paths: [...item.paths] } : {}) } }];
}

/**
 * One ACP `session/update` payload (its `update` object) applied to what a session shows. Returns what changed, for a
 * page's events. An update this contract has no word for (usage, commands, config options) changes nothing.
 */
export function reduceUpdate(s: Shown, update: unknown, o: ReduceOptions): Change[] {
  if (!isObj(update)) return [];
  switch (update.sessionUpdate) {
    case "user_message_chunk": return o.live ? [] : chunk(s, "owner", update, o);
    case "agent_message_chunk": return chunk(s, "agent", update, o);
    case "agent_thought_chunk": return chunk(s, "think", update, o);
    case "tool_call":
    case "tool_call_update": return step(s, update, o);
    case "plan": { s.plan = planOf(update); return [{ event: "plan", plan: s.plan }]; }
    case "current_mode_update": {
      const id = str(update.currentModeId);
      if (!s.modes || s.modes.current === id || !s.modes.available.some(m => m.id === id)) return [];
      s.modes = { ...s.modes, current: id };
      return [{ event: "modes", modes: s.modes }];
    }
    case "session_info_update": {
      if (typeof update.updatedAt === "string" && Number.isFinite(Date.parse(update.updatedAt))) s.at = update.updatedAt;
      const title = oneLine(update.title);
      if (!title || title === s.title) return [];
      s.title = title;
      return [{ event: "title", title }];
    }
    default: return [];
  }
}

/** The owner's own text of a turn this server sends: a new owner item. */
export function ownerItem(s: Shown, text: string, at: string): Change[] {
  const out = closeOpen(s);
  s.n += 1;
  const item: Item = { kind: "owner", id: `m${s.n}`, at, text: text.slice(0, MAX_ITEM_TEXT) };
  push(s, item);
  return [...out, { event: "item", item: { ...item } }];
}

/**
 * The end of a turn: the open item is closed, and a step still pending or running is failed when the turn did not
 * end well (cancelled, an error), since nothing will say its end.
 */
export function endTurn(s: Shown, ok: boolean): Change[] {
  const out = closeOpen(s);
  if (ok) return out;
  for (const item of s.items) if (item.kind === "step" && (item.status === "pending" || item.status === "running")) { item.status = "failed"; out.push({ event: "item", item: { ...item } }); }
  return out;
}

/**
 * What an ask says, as plain text: the whole title of the tool call, its lines kept, then the command it runs
 * (`rawInput.command`) when the title does not hold all of it: a runtime may shorten its titles. A character that would
 * change the order the text is read in is written as its code; a text too long ends with "[…]".
 */
function askText(call: Record<string, unknown>): string {
  const plain = (x: string) => x.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b-\u001f\u007f\u2028\u2029]+/g, " ")
    .replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, c => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`).trim();
  const raw = isObj(call.rawInput) ? call.rawInput.command : undefined;
  const title = plain(str(call.title)), command = plain(Array.isArray(raw) ? raw.filter(x => typeof x === "string").join(" ") : str(raw));
  const text = title.includes(command) ? title : [title, command].filter(Boolean).join("\n");
  return text.length > MAX_ASK_TEXT ? `${text.slice(0, MAX_ASK_TEXT)} […]` : text;
}

/** The ask of an ACP permission request (`{ toolCall, options }`), or null when it offers nothing to choose. */
export function askOf(id: string, request: unknown): Ask | null {
  if (!isObj(request) || !Array.isArray(request.options)) return null;
  const options = request.options.filter(isObj).filter(o => typeof o.optionId === "string" && o.optionId && o.optionId.length <= 120 && ASK_OF[str(o.kind)])
    .slice(0, MAX_OPTIONS).map(o => ({ id: o.optionId as string, label: oneLine(o.name, 80) || (o.optionId as string), kind: ASK_OF[str(o.kind)] }));
  if (!options.length) return null;
  const call = isObj(request.toolCall) ? request.toolCall : {};
  return { id, title: askText(call), ...(typeof call.toolCallId === "string" && call.toolCallId ? { step: stepId(call.toolCallId) } : {}), options };
}

// ---------------------------------------------------------------- the demo's file

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;
const isText = (x: unknown) => (typeof x === "string" && !!x) || (isObj(x) && typeof x.en === "string" && typeof x.fr === "string" && !!x.en && !!x.fr);

/** The problems of a session row (empty: it is one). */
export function rowProblems(r: unknown, at = "session"): string[] {
  if (!isObj(r)) return [`${at}: an object`];
  const p: string[] = [];
  if (typeof r.id !== "string" || !/^[A-Za-z0-9._-]{1,600}$/.test(r.id)) p.push(`${at}.id: URL-safe`);
  if (typeof r.space !== "string" || !r.space) p.push(`${at}.space`);
  if (!isObj(r.agent) || typeof r.agent.chart !== "string" || typeof r.agent.agent !== "string" || !isText(r.agent.title)) p.push(`${at}.agent: { chart, agent, title }`);
  if (typeof r.title !== "string") p.push(`${at}.title`);
  if (typeof r.at !== "string" || !ISO.test(r.at)) p.push(`${at}.at: an ISO time`);
  if (r.project !== undefined && !(isObj(r.project) && typeof r.project.id === "string" && typeof r.project.title === "string")) p.push(`${at}.project: { id, title }`);
  if (r.state !== undefined && r.state !== "running" && r.state !== "waiting") p.push(`${at}.state: running or waiting`);
  if (r.git !== undefined && !(isObj(r.git) && typeof r.git.branch === "string" && Number.isInteger(r.git.added) && Number.isInteger(r.git.removed))) p.push(`${at}.git: { branch, added, removed }`);
  for (const k of Object.keys(r)) if (!["id", "space", "agent", "title", "at", "project", "state", "git"].includes(k)) p.push(`${at}.${k}: unknown key`);
  return p;
}
/** The problems of an item. */
export function itemProblems(i: unknown, at = "item"): string[] {
  if (!isObj(i)) return [`${at}: an object`];
  const p: string[] = [];
  if (typeof i.id !== "string" || !i.id) p.push(`${at}.id`);
  if (typeof i.at !== "string" || !ISO.test(i.at)) p.push(`${at}.at: an ISO time`);
  if (i.kind === "owner" || i.kind === "agent") { if (typeof i.text !== "string") p.push(`${at}.text`); }
  else if (i.kind === "step") {
    if (typeof i.title !== "string" || !i.title) p.push(`${at}.title`);
    if (!(STEP_STATUSES as readonly unknown[]).includes(i.status)) p.push(`${at}.status`);
    if (i.tool !== undefined && !(STEP_TOOLS as readonly unknown[]).includes(i.tool)) p.push(`${at}.tool`);
    if (i.paths !== undefined && !(Array.isArray(i.paths) && i.paths.every(x => typeof x === "string" && x && !x.startsWith("/")))) p.push(`${at}.paths: relative paths`);
  } else p.push(`${at}.kind: owner, agent or step`);
  return p;
}
/**
 * The problems of the demo's sessions file (`content/demo/sessions.demo.json`): `{ space, sessions: [{ session, items,
 * plan?, ask?, modes?, changes? }] }`, each part in the shape the routes answer.
 */
export function checkSessionsDemo(doc: unknown): string[] {
  if (!isObj(doc) || typeof doc.space !== "string" || !Array.isArray(doc.sessions)) return ["document: { space, sessions }"];
  const p: string[] = [];
  const seen = new Set<string>();
  doc.sessions.forEach((e, n) => {
    const at = `sessions[${n}]`;
    if (!isObj(e)) { p.push(`${at}: an object`); return; }
    p.push(...rowProblems(e.session, `${at}.session`));
    const row = isObj(e.session) ? e.session : {};
    if (row.space !== doc.space) p.push(`${at}.session.space: ${String(doc.space)}`);
    if (seen.has(str(row.id))) p.push(`${at}.session.id: twice`);
    seen.add(str(row.id));
    if (!Array.isArray(e.items)) p.push(`${at}.items: a list`);
    else {
      const ids = new Set<string>();
      e.items.forEach((i, k) => { p.push(...itemProblems(i, `${at}.items[${k}]`)); if (isObj(i)) { if (ids.has(str(i.id))) p.push(`${at}.items[${k}].id: twice`); ids.add(str(i.id)); } });
      if (isObj(e.ask) && e.ask.step !== undefined && !ids.has(str(e.ask.step))) p.push(`${at}.ask.step: an item of the session`);
    }
    if (e.plan !== undefined && !(Array.isArray(e.plan) && e.plan.every(x => isObj(x) && typeof x.title === "string" && (PLAN_STATUSES as readonly unknown[]).includes(x.status)))) p.push(`${at}.plan: [{ title, status }]`);
    if (e.ask !== undefined) {
      const a = e.ask;
      if (!isObj(a) || typeof a.id !== "string" || typeof a.title !== "string" || !Array.isArray(a.options) || !a.options.length
        || !a.options.every(o => isObj(o) && typeof o.id === "string" && typeof o.label === "string" && (ASK_KINDS as readonly unknown[]).includes(o.kind))) p.push(`${at}.ask: { id, title, step?, options }`);
      if (row.state !== "waiting") p.push(`${at}.ask: only on a session that waits`);
    } else if (row.state === "waiting") p.push(`${at}.ask: a session that waits has one`);
    if (e.modes !== undefined) {
      const m = e.modes;
      if (!isObj(m) || typeof m.current !== "string" || !Array.isArray(m.available) || !m.available.every(x => isObj(x) && typeof x.id === "string" && typeof x.title === "string")
        || !m.available.some(x => isObj(x) && x.id === m.current)) p.push(`${at}.modes: { current, available }`);
    }
    if (e.changes !== undefined) {
      const c = e.changes;
      if (!isObj(c) || typeof c.branch !== "string" || !Array.isArray(c.files)
        || !c.files.every(f => isObj(f) && typeof f.path === "string" && !f.path.startsWith("/") && Number.isInteger(f.added) && Number.isInteger(f.removed))
        || (c.patches !== undefined && !(isObj(c.patches) && Object.values(c.patches).every(x => typeof x === "string")))) p.push(`${at}.changes: { branch, files, patches? }`);
      else if (isObj(row.git)) {
        const files = c.files as { added: number; removed: number }[];
        if (row.git.branch !== c.branch || row.git.added !== files.reduce((n2, f) => n2 + f.added, 0) || row.git.removed !== files.reduce((n2, f) => n2 + f.removed, 0)) p.push(`${at}.changes: the row's git says the same branch and counts`);
      }
    }
    for (const k of Object.keys(e)) if (!["session", "items", "plan", "ask", "modes", "changes"].includes(k)) p.push(`${at}.${k}: unknown key`);
  });
  return p;
}

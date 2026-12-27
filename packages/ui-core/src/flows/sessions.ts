// The sessions of a space, over the owner's server: the owner starts a session with one of the machine's agents,
// follows it live, answers what it asks, and finds every session of the runtime in one list. The page never talks to
// the runtime: it calls these routes only.
//
//   GET  /api/sessions?space=…            the list, newest first (`support: "none"`: the runtime has no session verbs)
//   POST /api/sessions                    a session started, its first turn running
//   GET  /api/sessions/<id>               one session: its items, its plan, what it asks, its modes
//   POST /api/sessions/<id>/send|answer|mode|stop
//   GET  /api/sessions/<id>/events        the live stream (text/event-stream): item, delta, plan, ask, modes, state, error
//   GET  /api/sessions/<id>/changes       the files the session's folder changed (git, read only)
//
// Nothing here computes a state: a session's state, its items and its plan are the server's. The functions below only
// apply the stream's events to what was read (sessionReduce), and filter, sort and group the rows of the list.
//
//   sessionsSource({ token })   the owner's server; sessionsDemo() (testing/) without one.
import { callerOver, fetchTransport, type ClientOptions, type Transport } from "../client";
import type { Text } from "../model";
import type { InstanceRow, SpaceRow } from "./spaces";

// ---------------------------------------------------------------- the types of the routes

/** An agent of an instance of the space (`main`: the machine's main agent, as the machine's document names it). */
export interface SessionAgent { chart: string; agent: string; title: Text }
export type SessionState = "running" | "waiting";
/** One session of the list. `state` only for a session the server holds open: a turn runs, or an ask waits. */
export interface SessionRow {
  id: string; space: string; agent: SessionAgent;
  /** The runtime's title, else the first words of the first owner text. Shown as text. */
  title: string;
  /** ISO time of the last activity. */
  at: string;
  project?: { id: string; title: string };
  state?: SessionState;
  /** When the session's folder is a git repository. */
  git?: { branch: string; added: number; removed: number };
}
export type SessionStepStatus = "pending" | "running" | "done" | "failed";
export type SessionTool = "read" | "edit" | "execute" | "search" | "fetch" | "think" | "other";
/** One item of a session: the owner's words, the agent's, or a step the agent took. Every word is shown as text. */
export type SessionItem =
  | { kind: "owner"; id: string; at: string; text: string }
  | { kind: "agent"; id: string; at: string; text: string }
  | { kind: "step"; id: string; at: string; title: string; status: SessionStepStatus; tool?: SessionTool; paths?: string[] };
export interface SessionPlanEntry { title: string; status: "pending" | "running" | "done" }
export type SessionAskKind = "allow" | "allow-always" | "reject" | "reject-always";
/** What the agent asks before it goes on, and the answers it takes. */
export interface SessionAsk { id: string; title: string; step?: string; options: { id: string; label: string; kind: SessionAskKind }[] }
export interface SessionModes { current: string; available: { id: string; title: string }[] }
/** `GET /api/sessions`: one page of rows, the cursor of the next when there is one. */
export interface SessionsPage { sessions: SessionRow[]; next?: string; support: "full" | "none" }
/** `GET /api/sessions/<id>`. */
export interface SessionView { session: SessionRow; items: SessionItem[]; plan?: SessionPlanEntry[]; ask?: SessionAsk; modes?: SessionModes; failed?: SessionFailed }
/** Why the last turn failed, in the runtime's own words; `until`: the account is at its limit, and when that ends (ISO). */
export interface SessionFailed { error: string; until?: string }
/** One event of the live stream, with its name. */
export type SessionEvent =
  | { event: "item"; item: SessionItem }
  | { event: "delta"; id: string; text: string }
  | { event: "plan"; plan: SessionPlanEntry[] }
  | { event: "ask"; ask: SessionAsk | null }
  | { event: "modes"; modes: SessionModes }
  | { event: "state"; state: SessionState | null; title?: string }
  | ({ event: "error" } & SessionFailed);
/** `GET /api/sessions/<id>/changes`: `branch` null when the folder is not a git repository. */
export interface SessionChanges { branch: string | null; files: { path: string; added: number; removed: number }[]; patch?: string }

/** The most characters of a text sent to an agent (the routes' own limit). */
export const SESSION_TEXT_MAX = 16000;

// ---------------------------------------------------------------- the routes

export interface SessionsQuery { agent?: { chart: string; agent: string }; project?: string; n?: number; cursor?: string }
/** What a page does with a live stream. */
export interface SessionStreamHandlers {
  /** One event of the stream. */
  event(e: SessionEvent): void;
  /** The stream is open (the first time, and after each loss): what was read before may be behind. */
  open?(): void;
  /** The stream is lost; it opens again by itself. */
  lost?(): void;
}
export interface SessionsSource {
  list(space: string, q?: SessionsQuery): Promise<SessionsPage>;
  /** `POST /api/sessions` (capability ask): the session exists and its first turn runs. */
  start(a: { space: string; agent: { chart: string; agent: string }; project?: string; text: string }): Promise<SessionRow>;
  read(id: string): Promise<SessionView>;
  /** `POST …/send` (capability ask): while a turn runs the text is queued by the server and sent when the turn ends. */
  send(id: string, text: string): Promise<void>;
  /** `POST …/answer` (capability ask): 409 when that ask is gone. */
  answer(id: string, ask: string, option: string): Promise<void>;
  /** `POST …/mode` (capability ask). */
  setMode(id: string, mode: string): Promise<SessionModes>;
  /** `POST …/stop`: cancels the turn that runs; sends no word. */
  stop(id: string): Promise<void>;
  /** The owner's own title of a session, kept by the server. */
  rename(id: string, title: string): Promise<void>;
  /** The owner closes a session: it leaves the list; the runtime keeps it. */
  close(id: string): Promise<void>;
  /** `GET …/events`: the live stream, opened again by itself when it is lost. Returns what closes it. */
  events(id: string, on: SessionStreamHandlers): () => void;
  changes(id: string, file?: string): Promise<SessionChanges>;
  mode(): "live" | "demo";
}

const enc = encodeURIComponent;
const EVENTS: readonly string[] = ["item", "delta", "plan", "ask", "modes", "state", "error"];

/**
 * A decoder of `text/event-stream`: `push` takes the bytes as text, as they come, and calls `on` once per event whose
 * name is one of the stream's and whose data is one JSON object. Anything else (a comment, a keep-alive, an unknown
 * name, data that is not JSON) is passed over.
 */
export function sessionEventDecoder(on: (e: SessionEvent) => void): { push(chunk: string): void } {
  let rest = "", name = "", data: string[] = [];
  const end = () => {
    if (data.length && EVENTS.includes(name)) {
      try {
        const j: unknown = JSON.parse(data.join("\n"));
        if (j && typeof j === "object" && !Array.isArray(j)) on({ ...(j as object), event: name } as SessionEvent);
      } catch { /* not JSON: passed over */ }
    }
    name = ""; data = [];
  };
  return {
    push(chunk) {
      rest += chunk;
      for (;;) {
        const m = /\r\n|\n|\r/.exec(rest);
        // A lone \r at the very end may be the first half of \r\n: wait for more.
        if (!m || (m[0] === "\r" && m.index === rest.length - 1)) break;
        const line = rest.slice(0, m.index);
        rest = rest.slice(m.index + m[0].length);
        if (line === "") { end(); continue; }
        if (line.startsWith(":")) continue;
        const i = line.indexOf(":");
        const field = i < 0 ? line : line.slice(0, i);
        const value = i < 0 ? "" : line.slice(i + 1).replace(/^ /, "");
        if (field === "event") name = value;
        else if (field === "data") data.push(value);
      }
    },
  };
}

/** One open stream: `chunk` for each piece of text, `end` once when it closes or fails. Returns what aborts it. */
export type StreamTransport = (path: string, headers: Record<string, string>, on: { open(): void; chunk(text: string): void; end(): void }) => () => void;

/** The stream of a page: `fetch` with the token in its header (an EventSource cannot send one), read as it comes. */
export function fetchStream(o: Pick<ClientOptions, "baseUrl" | "fetch"> = {}): StreamTransport {
  const base = (o.baseUrl ?? "").replace(/\/$/, "");
  const doFetch = o.fetch ?? (typeof fetch === "function" ? fetch.bind(globalThis) : undefined);
  return (path, headers, on) => {
    const abort = new AbortController();
    (async () => {
      try {
        if (!doFetch) return;
        const r = await doFetch(base + path, { method: "GET", headers: { ...headers, Accept: "text/event-stream" }, credentials: "same-origin", signal: abort.signal });
        if (!r.ok || !r.body) return;
        on.open();
        const reader = r.body.getReader(), text = new TextDecoder();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          on.chunk(text.decode(value, { stream: true }));
        }
      } catch { /* lost or aborted: `end` says it */ } finally { if (!abort.signal.aborted) on.end(); }
    })();
    return () => abort.abort();
  };
}

/** How long before a lost stream is opened again: 1 s, then twice as long each time, 15 s at most. */
export const streamRetryMs = (tries: number): number => Math.min(15_000, 1000 * 2 ** Math.max(0, tries - 1));

export function sessionsSource(o: ClientOptions = {}): SessionsSource {
  const token = () => (typeof o.token === "function" ? o.token() : o.token) ?? "";
  return sessionsSourceOver(fetchTransport(o), { token, stream: fetchStream(o) });
}

/** The same over any transport. A refusal is an AltaError: the server's `error` as written. */
export function sessionsSourceOver(transport: Transport, o: { token?: () => string; stream?: StreamTransport; wait?: (ms: number, f: () => void) => () => void } = {}): SessionsSource {
  const call = callerOver(transport, o);
  const wait = o.wait ?? ((ms, f) => { const t = setTimeout(f, ms); return () => clearTimeout(t); });
  const one = (id: string) => `/api/sessions/${enc(id)}`;
  return {
    list: (space, q = {}) => {
      const p = [`space=${enc(space)}`, ...(q.agent ? [`agent=${enc(q.agent.chart)}/${enc(q.agent.agent)}`] : []), ...(q.project ? [`project=${enc(q.project)}`] : []),
        ...(q.n ? [`n=${q.n}`] : []), ...(q.cursor ? [`cursor=${enc(q.cursor)}`] : [])];
      return call<SessionsPage>("GET", `/api/sessions?${p.join("&")}`).then(r => ({ sessions: r.sessions ?? [], support: r.support ?? "full", ...(r.next ? { next: r.next } : {}) }));
    },
    start: a => call<{ session: SessionRow }>("POST", "/api/sessions", a).then(r => r.session),
    read: id => call<SessionView>("GET", one(id)).then(r => ({ ...r, items: r.items ?? [] })),
    send: (id, text) => call<unknown>("POST", `${one(id)}/send`, { text }).then(() => undefined),
    answer: (id, ask, option) => call<unknown>("POST", `${one(id)}/answer`, { ask, option }).then(() => undefined),
    setMode: (id, mode) => call<{ modes: SessionModes }>("POST", `${one(id)}/mode`, { mode }).then(r => r.modes),
    stop: id => call<unknown>("POST", `${one(id)}/stop`, {}).then(() => undefined),
    rename: (id, title) => call<unknown>("POST", `${one(id)}/title`, { title }).then(() => undefined),
    close: id => call<unknown>("POST", `${one(id)}/close`, {}).then(() => undefined),
    events: (id, on) => {
      const stream = o.stream;
      if (!stream) return () => {};
      let closed = false, tries = 0, abort = () => {}, cancelWait = () => {};
      const open = () => {
        if (closed) return;
        const decoder = sessionEventDecoder(e => { if (!closed) on.event(e); });
        const tk = o.token?.();
        abort = stream(`${one(id)}/events`, tk ? { "X-Alta-Token": tk } : {}, {
          open: () => { if (!closed) { tries = 0; on.open?.(); } },
          chunk: text => decoder.push(text),
          end: () => {
            if (closed) return;
            on.lost?.();
            cancelWait = wait(streamRetryMs(++tries), open);
          },
        });
      };
      open();
      return () => { closed = true; abort(); cancelWait(); };
    },
    changes: (id, file) => call<SessionChanges>("GET", `${one(id)}/changes${file ? `?file=${enc(file)}` : ""}`),
    mode: () => "live",
  };
}

// ---------------------------------------------------------------- one session, live

/** One session as the page shows it: what was read, with the stream's events applied. */
export interface SessionLive {
  session: SessionRow; items: SessionItem[]; plan?: SessionPlanEntry[]; ask?: SessionAsk; modes?: SessionModes;
  /** Why the last turn failed, until the next one. */
  failed?: SessionFailed;
}
export const sessionLive = (v: SessionView): SessionLive => ({
  session: v.session, items: v.items, ...(v.plan ? { plan: v.plan } : {}), ...(v.ask ? { ask: v.ask } : {}), ...(v.modes ? { modes: v.modes } : {}), ...(v.failed ? { failed: v.failed } : {}),
});

const without = <T extends object, K extends keyof T>(o: T, k: K): T => { const c = { ...o }; delete c[k]; return c; };

/** One event of the stream applied. Pure: the same events over the same reading give the same session. */
export function sessionReduce(s: SessionLive, e: SessionEvent): SessionLive {
  switch (e.event) {
    case "item": {
      // A new item, or the same id again with its new state.
      const i = s.items.findIndex(x => x.id === e.item.id);
      return { ...s, items: i < 0 ? [...s.items, e.item] : s.items.map((x, j) => (j === i ? e.item : x)) };
    }
    case "delta": {
      const i = s.items.findIndex(x => x.id === e.id);
      if (i < 0) return { ...s, items: [...s.items, { kind: "agent", id: e.id, at: s.items.at(-1)?.at ?? s.session.at, text: e.text }] };
      return { ...s, items: s.items.map((x, j) => (j === i && x.kind === "agent" ? { ...x, text: x.text + e.text } : x)) };
    }
    case "plan": return { ...s, plan: e.plan };
    case "ask": return e.ask ? { ...s, ask: e.ask } : without(s, "ask");
    case "modes": return { ...s, modes: e.modes };
    case "state": {
      const session = { ...(e.state ? { ...s.session, state: e.state } : without(s.session, "state")), ...(e.title ? { title: e.title } : {}) };
      // A turn that starts leaves the last turn's failure behind.
      return e.state === "running" ? { ...without(s, "failed"), session } : { ...s, session };
    }
    case "error": return { ...s, failed: { error: e.error, ...(e.until ? { until: e.until } : {}) } };
    default: return s;
  }
}

/**
 * What the stream sent while the session was read again, applied over that reading, in order. An item sent again
 * replaces the one read (the newest state wins). A piece of text for an item the reading already holds is dropped,
 * since the reading may hold it already, unless the item itself came in these events: then all of its text did.
 */
export function sessionCatchUp(read: SessionLive, during: readonly SessionEvent[]): SessionLive {
  const had = new Set(read.items.map(x => x.id));
  const whole = new Set<string>();
  return during.reduce((s, e) => {
    if (e.event === "item") whole.add(e.item.id);
    return e.event === "delta" && had.has(e.id) && !whole.has(e.id) ? s : sessionReduce(s, e);
  }, read);
}

/** The texts sent that no owner item shows yet, once `item` came: the first one with those words is taken out. */
export function sentLeft(sent: readonly string[], item: SessionItem): string[] {
  if (item.kind !== "owner") return [...sent];
  const i = sent.indexOf(item.text);
  return i < 0 ? [...sent] : [...sent.slice(0, i), ...sent.slice(i + 1)];
}

/** One part of a session as it is drawn: the owner's words, the agent's, or the steps taken in a row, folded. */
export type SessionPart =
  | { kind: "owner"; item: Extract<SessionItem, { kind: "owner" }> }
  | { kind: "agent"; item: Extract<SessionItem, { kind: "agent" }> }
  | { kind: "steps"; id: string; steps: Extract<SessionItem, { kind: "step" }>[] };
/** The items in their order, the steps that follow one another put together. */
export function sessionParts(items: readonly SessionItem[]): SessionPart[] {
  const out: SessionPart[] = [];
  for (const item of items) {
    const last = out.at(-1);
    if (item.kind === "step") { if (last?.kind === "steps") last.steps.push(item); else out.push({ kind: "steps", id: item.id, steps: [item] }); }
    else if (item.kind === "owner") out.push({ kind: "owner", item });
    else out.push({ kind: "agent", item });
  }
  return out;
}

/** The status of steps folded together: one failed, else one going, else one to come, else done. */
export function stepsStatus(steps: readonly { status: SessionStepStatus }[]): SessionStepStatus {
  for (const s of ["failed", "running", "pending"] as const) if (steps.some(x => x.status === s)) return s;
  return "done";
}

/** What the page says of the turn that runs, from the items: when the owner's words went, and what came since. */
export interface TurnWait {
  /** ISO time of the owner's last words; undefined when no item holds them. */
  since?: string;
  /** Nothing of the agent came since: no word, no step. */
  silent: boolean;
  /** The session's first turn. */
  first: boolean;
}
export function turnWait(items: readonly SessionItem[]): TurnWait {
  const i = items.map(x => x.kind).lastIndexOf("owner");
  return { ...(i >= 0 ? { since: items[i].at } : {}), silent: !items.slice(i + 1).some(x => x.kind === "step" || (x.kind === "agent" && !!x.text)), first: !items.slice(0, Math.max(i, 0)).length };
}

// ---------------------------------------------------------------- the list

const newest = (a: SessionRow, b: SessionRow) => (a.at < b.at ? 1 : a.at > b.at ? -1 : a.id < b.id ? -1 : 1);
const stateRank = (r: SessionRow) => (r.state === "waiting" ? 0 : r.state === "running" ? 1 : 2);

/** The groups of the list: the sessions the server holds open (those that wait first), then by the owner's day. */
export interface SessionGroups { open: SessionRow[]; today: SessionRow[]; yesterday: SessionRow[]; earlier: SessionRow[] }
export function sessionGroups(rows: readonly SessionRow[], now: number): SessionGroups {
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const today = day(new Date(now));
  const g: SessionGroups = { open: [], today: [], yesterday: [], earlier: [] };
  for (const r of [...rows].sort(newest)) {
    if (r.state) { g.open.push(r); continue; }
    const d = new Date(r.at);
    const diff = isNaN(+d) ? Infinity : Math.round((today - day(d)) / 86_400_000);
    (diff <= 0 ? g.today : diff === 1 ? g.yesterday : g.earlier).push(r);
  }
  g.open.sort((a, b) => stateRank(a) - stateRank(b) || newest(a, b));
  return g;
}

/** The sessions the menu lists: those that wait, those that run, then the newest; `n` at most. */
export const recentSessions = (rows: readonly SessionRow[], n = 5): SessionRow[] =>
  [...rows].sort((a, b) => stateRank(a) - stateRank(b) || newest(a, b)).slice(0, n);

/** How many of these rows wait for an answer, as the server marks them. */
export const waitingSessions = (rows: readonly SessionRow[]): number => rows.filter(r => r.state === "waiting").length;

export const agentKey = (a: { chart: string; agent: string }): string => `${a.chart}/${a.agent}`;

/** The agents of rows and of a first list, each once, in the order met. */
export function agentsOf(first: readonly SessionAgent[], rows: readonly SessionRow[] = []): SessionAgent[] {
  const by = new Map<string, SessionAgent>();
  for (const a of [...first, ...rows.map(r => r.agent)]) if (!by.has(agentKey(a))) by.set(agentKey(a), a);
  return [...by.values()];
}

/**
 * The agents of a space a session can be started with, as the machine's document names them: the machine's main
 * agent when it leads the space, then the agents of its instances (the lead's first), then those of its projects.
 */
export function spaceAgents(space: Pick<SpaceRow, "instances" | "projects" | "mainLead"> | undefined): SessionAgent[] {
  if (!space) return [];
  const of = (i: InstanceRow): SessionAgent[] => i.agents.map(a => ({ chart: i.chart, agent: a.id, title: a.title }));
  return agentsOf([
    ...(space.mainLead ? [{ chart: space.mainLead.chart, agent: "main", title: space.mainLead.title }] : []),
    ...space.instances.flatMap(of), ...space.projects.flatMap(p => p.instances.flatMap(of)),
  ]);
}

// ---------------------------------------------------------------- what a session makes: its files, its changes

/** The files the agent wrote: the paths of its edit steps that did not fail, each once, the latest first. */
export function writtenPaths(items: readonly SessionItem[]): string[] {
  const out: string[] = [];
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    if (it.kind !== "step" || it.tool !== "edit" || it.status === "failed") continue;
    for (const p of it.paths ?? []) if (!out.includes(p)) out.push(p);
  }
  return out;
}

/** One line of a patch: kept, added or removed, with its number in the new file (in the old one when removed). */
export interface PatchLine { kind: "same" | "add" | "del"; n: number; text: string }
/** One hunk of a patch: its lines, and what its header names after the ranges (a function, a section). */
export interface PatchHunk { at?: string; lines: PatchLine[] }
const HUNK = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@ ?(.*)$/;
/**
 * The hunks of a unified diff of one file, as `git diff` writes it. Everything before the first `@@` (the file's
 * headers) and the lines that are not of a hunk (`\ No newline at end of file`) are passed over; a patch without a
 * hunk (a binary file, an empty patch) gives none.
 */
export function parsePatch(patch: string): PatchHunk[] {
  const hunks: PatchHunk[] = [];
  let was = 0, now = 0, hunk: PatchHunk | undefined;
  const lines = patch.split(/\r?\n/);
  if (lines.at(-1) === "") lines.pop();
  for (const line of lines) {
    const m = HUNK.exec(line);
    if (m) { was = Number(m[1]); now = Number(m[2]); hunk = { ...(m[3] ? { at: m[3] } : {}), lines: [] }; hunks.push(hunk); continue; }
    if (!hunk) continue;
    const text = line.slice(1);
    if (line.startsWith("+")) hunk.lines.push({ kind: "add", n: now++, text });
    else if (line.startsWith("-")) hunk.lines.push({ kind: "del", n: was++, text });
    else if (line.startsWith(" ") || line === "") { hunk.lines.push({ kind: "same", n: now++, text }); was++; }
  }
  return hunks;
}

// ---------------------------------------------------------------- sessions side by side, and the home

/** The most sessions shown side by side. */
export const SIDE_MAX = 4;
/** The tiles with one more: each session once, `SIDE_MAX` at most (one more is refused, the tiles stay). */
export const tilesWith = (ids: readonly string[], id: string): string[] => (ids.includes(id) || ids.length >= SIDE_MAX ? [...ids] : [...ids, id]);
export const tilesWithout = (ids: readonly string[], id: string): string[] => ids.filter(x => x !== id);
/** The tiles an address names: each id once, `SIDE_MAX` at most, in its order. */
export const tilesOf = (ids: readonly string[]): string[] => [...new Set(ids.filter(Boolean))].slice(0, SIDE_MAX);
/** The tiles when the address names none: the sessions the server holds open, those that wait first. */
export const openTiles = (rows: readonly SessionRow[]): string[] => recentSessions(rows.filter(r => r.state), SIDE_MAX).map(r => r.id);
/** The end of a session for a tile: its last `n` parts (the steps taken in a row count for one). */
export const sessionTail = (items: readonly SessionItem[], n = 2): SessionPart[] => sessionParts(items).slice(-n);

/** What the home gathers of the sessions, as the server marks them: those that wait, those that run, the newest others. */
export interface HomeSessions { waiting: SessionRow[]; running: SessionRow[]; recent: SessionRow[] }
export function homeSessions(rows: readonly SessionRow[], n = 5): HomeSessions {
  const sorted = [...rows].sort(newest);
  return { waiting: sorted.filter(r => r.state === "waiting"), running: sorted.filter(r => r.state === "running"), recent: sorted.filter(r => !r.state).slice(0, n) };
}

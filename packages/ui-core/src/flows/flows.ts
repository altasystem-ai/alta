// The Flows console: the flows on this machine, their runs, a flow drawn as a graph, a step and its code. Pure: no
// DOM. It reads the routes of /api/flows (docs/standards/alta-flow-0.1.md, the console's API) through a FlowsSource:
// `flowsSource({ token })` over the owner's server, `flowsDemo()` (testing/) without one, `flowsLiveOrDemo` between
// the two. `flowGraph(flow, run?)` lays a flow out top to bottom for a graph library (React Flow in an app):
// layers by the longest path over `after`, the flow's order inside a layer, forward edges and the loop-back edges of
// `verdict.back`, and with a run the state of each node (one per item for a step with `each`). A run step shows only
// what alta.run/0.1 has: its state, round, tries, note, error, verdict, comments, when it started and ended; the
// attempts and logs are the engine's own page (RunDetail.dashboard).
//
// The flow and the run are the core's own shapes (core/flows/flow.ts, alta.flow/0.1; core/flows/run.ts, alta.run/0.1,
// with its title and the person's `to`). The routes' answers are written by server/flows/views.mjs (plain JS, a layer
// this package may not import): their shapes are declared below as the standard's §12 gives them, and
// tests/flows-api.test.ts holds the server to them.
import type { Flow, FlowStep, StepBy } from "../../../../core/flows/flow";
import type { Run, RunState, StepRun, StepState } from "../../../../core/flows/run";
import { saidIn, type Said } from "../../../../core/flows/said";
import { t, baseLang } from "../strings/index";
import { callerOver, fetchTransport, AltaError, type ClientOptions, type Transport } from "../client";

export type { Flow, FlowStep, StepBy, Run, RunState, StepRun, StepState, Said };
export { saidIn };

/** A text in English and maybe French (alta.flow/0.1 `FlowText`). */
export type FlowsText = { en: string; fr?: string };
/** A step of a flow as the console shows it: the core's FlowStep (who is asked at a person's step is its `to`). */
export type FlowStepView = FlowStep;

export const RUN_STATES = ["running", "asking", "done", "failed", "cancelled"] as const;
export const STEP_STATES = ["waiting", "running", "asking", "done", "skipped", "failed"] as const;
/** The states a page shows for an instance: the run's own, and `stopped` (see shownState). */
export const SHOWN_STEP_STATES = [...STEP_STATES, "stopped"] as const;
export type ShownStepState = StepState | "stopped";
const ENDED: readonly RunState[] = ["done", "failed", "cancelled"];
/**
 * An instance's state as a page shows it (alta-flow-0.1.md §6): an instance still `running` or `asking` in a run that
 * ended (cancelled, or failed by another instance) is `stopped`: nothing moves it any more and nobody is waited for.
 * The run document keeps its own state; only the views say it.
 */
export const shownState = (state: StepState, run: RunState): ShownStepState =>
  (state === "running" || state === "asking") && ENDED.includes(run) ? "stopped" : state;

// ------------------------------------------------------------------ the API's shapes (GET /api/flows…)

/** `default`: the engine a run starts on when the page asks for none. */
export interface FlowsEngine { id: string; title: FlowsText; available: boolean; default?: boolean; dashboard?: string }
export interface FlowsIndex {
  flows: FlowSummary[];
  engines: FlowsEngine[];
  /** Every instance that waits for a person, all runs, oldest first. */
  asking: AskingRow[];
  /** false when the server was started without --allow-flows: the actions are hidden. */
  can: { write: boolean };
  demo?: boolean;
}
export interface FlowSummary {
  id: string; version: string; title: FlowsText; summary?: FlowsText;
  /** `<space>--<id>`: its id in the routes, for a flow of a space other than default (RFC 0020 §7). */
  key?: string;
  /** The space of the instance whose flow it is; absent: default or the machine. */
  space?: string;
  /** The flow's `chart`: the chart whose agents do its agent steps. */
  chart?: string;
  steps: number;
  by: { agent: number; script: number; human: number };
  /** checkFlow: not empty = it cannot start. */
  problems: string[];
  /** Files to approve before it may start. */
  unapproved: string[];
  runs: { total: number; running: number; asking: number; failed: number; done: number; cancelled: number };
  last?: RunSummary;
}
export interface RunSummary {
  id: string; title?: string; flow: { id: string; version: string };
  /** The space of the run, other than default. */
  space?: string;
  state: RunState;
  engine?: string;
  /** Why it failed, and the step instance that comes from. */
  error?: Said; failedStep?: string;
  startedAt: string; endedAt?: string;
  /** Instances done or skipped / all instances. */
  progress: { done: number; total: number };
  /** Instances waiting for a person. */
  asking: number;
  /** Instances answered, whose answer the engine has not taken yet (it is stopped, or busy). */
  held?: number;
  /** Why an instance failed that will be tried again: the run goes on, and waits for that. */
  again?: Said;
}
export interface AskingRow {
  run: string; runTitle?: string; flow: string; flowTitle: FlowsText; key: string; step: string; item?: string;
  title: FlowsText; ask: "review" | "files" | "text" | "pick"; to?: FlowsText; since: string;
  /** pick: how many items are proposed. */
  count?: number;
  /** The space of the run's instance; absent: default or the machine. */
  space?: string;
}
/** A flow read, as the routes name it: its key, `<space>--<id>` in a space other than default (flowKeyOf for a run's). */
export const flowKeyIn = (d: { summary: Pick<FlowSummary, "id" | "key"> }): string => d.summary.key ?? d.summary.id;
/** The flow of a row that waits as the routes name it: its key, `<space>--<id>`, in a space other than default. */
export const askingFlow = (a: Pick<AskingRow, "flow" | "space">): string => (a.space && a.space !== "default" ? `${a.space}--${a.flow}` : a.flow);
export interface FlowDetail {
  flow: Flow;
  files: string[];
  problems: string[]; warnings: string[]; unapproved: string[];
  /** The secrets its script steps need, and whether each is set on the machine (never the value). Absent in demo. */
  secrets?: FlowSecret[];
  /** Where a missing secret goes: a line NAME=value in this file, mode 600. */
  secretsPlace?: string;
  summary: FlowSummary;
}
export interface FlowSecret { name: string; service: string; set: boolean }
export interface FileView { path: string; size: number; text?: string; truncated?: boolean; binary?: boolean }
export interface RunsIndex { runs: RunSummary[] }
export interface RunDetail {
  run: Run;
  /** The run's own copy of the flow. */
  flow: Flow;
  summary: RunSummary;
  files: string[];
  /** The engine's own page for this run (its attempts and logs), when it has one. */
  dashboard?: string;
}
export interface StartBody { inputs: Record<string, string | string[]>; title?: string; engine?: string }
export interface AnswerBody { key: string; decision?: "yes" | "no"; comment?: string; text?: string; files?: string[] }

/**
 * A refusal of the server, with what it gave beside its `error` (§12): `unapproved` (409 "not approved": the files to
 * approve first), `engine` (409 "engine not available"), `files` (409 of an approval: the folder's digests now, to show
 * and approve again), `problems` (400 "bad input").
 */
export type FlowsRefusal = AltaError & { unapproved?: string[]; engine?: string; files?: Record<string, string> };
/** The server's words of a refusal of approve: the folder changed since it was shown. */
export const isFolderChanged = (e: unknown): boolean => (e as FlowsRefusal)?.status === 409 && !!(e as FlowsRefusal).files;

/** Where the console reads from and acts: the owner's server, or the demo. */
export interface FlowsSource {
  index(): Promise<FlowsIndex>;
  flow(id: string): Promise<FlowDetail>;
  flowFile(id: string, path: string): Promise<FileView>;
  runs(flow?: string): Promise<RunSummary[]>;
  run(id: string): Promise<RunDetail>;
  runFile(run: string, path: string): Promise<FileView>;
  start(flow: string, body: StartBody): Promise<RunSummary>;
  /** Sends a file to the machine; the path it answers is given as an input or an answer. */
  upload(file: File): Promise<string>;
  answer(run: string, body: AnswerBody): Promise<RunSummary>;
  cancel(run: string): Promise<RunSummary>;
  digests(id: string): Promise<Record<string, string>>;
  approve(id: string, files: Record<string, string>): Promise<void>;
  /** What it answered last: the server's, or the demo's (shown as such). */
  mode?(): "live" | "demo" | undefined;
}

// ------------------------------------------------------------------ the sources

const enc = encodeURIComponent;
/** The owner's server: the routes of /api/flows, with the page's token. */
export function flowsSource(o: ClientOptions = {}): FlowsSource {
  const base = (o.baseUrl ?? "").replace(/\/$/, "");
  const doFetch = o.fetch ?? (typeof fetch === "function" ? fetch.bind(globalThis) : undefined);
  const token = () => (typeof o.token === "function" ? o.token() : o.token) ?? "";
  // A file goes as the raw body of a PUT (JSON would not carry 8 GB), streamed by the browser.
  const upload = async (file: File): Promise<string> => {
    if (!doFetch) throw new AltaError(0, "network");
    let r: Response;
    try {
      r = await doFetch(`${base}/api/flows/uploads/${enc(file.name)}`, {
        method: "PUT", body: file, credentials: "same-origin",
        headers: { "Content-Type": "application/octet-stream", ...(token() ? { "X-Alta-Token": token() } : {}) },
      });
    } catch { throw new AltaError(0, "network"); }
    const j = await r.json().catch(() => ({})) as { path?: string; error?: string };
    if (!r.ok || typeof j.path !== "string") throw new AltaError(r.status, typeof j.error === "string" ? j.error : "error");
    return j.path;
  };
  return flowsSourceOver(fetchTransport(o), { token }, upload);
}

/** The same over any transport (the tests give theirs); `upload` sends a file (the transport carries JSON only). */
export function flowsSourceOver(transport: Transport, o: { token?: () => string } = {}, upload?: (file: File) => Promise<string>): FlowsSource {
  // The client's caller, which keeps what a refusal gives beside its `error` (FlowsRefusal).
  const call = async <T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> => {
    let said: unknown;
    const seen: Transport = async (p, init) => { const r = await transport(p, init); said = r.json; return r; };
    try { return await callerOver(seen, o)<T>(method, path, body); }
    catch (e) { throw refusalOf(e, said); }
  };
  return {
    index: () => call<FlowsIndex>("GET", "/api/flows"),
    flow: id => call<FlowDetail>("GET", `/api/flows/${enc(id)}`),
    flowFile: (id, path) => call<FileView>("GET", `/api/flows/${enc(id)}/file?path=${enc(path)}`),
    runs: flow => call<RunsIndex>("GET", `/api/flows/runs${flow ? `?flow=${enc(flow)}` : ""}`).then(r => r.runs ?? []),
    run: id => call<RunDetail>("GET", `/api/flows/runs/${enc(id)}`),
    runFile: (run, path) => call<FileView>("GET", `/api/flows/runs/${enc(run)}/file?path=${enc(path)}`),
    start: (flow, body) => call<{ run: RunSummary }>("POST", `/api/flows/${enc(flow)}/runs`, body).then(r => r.run),
    upload: file => (upload ? upload(file) : Promise.reject(new AltaError(0, "network"))),
    answer: (run, body) => call<{ run: RunSummary }>("POST", `/api/flows/runs/${enc(run)}/answer`, body).then(r => r.run),
    cancel: run => call<{ run: RunSummary }>("POST", `/api/flows/runs/${enc(run)}/cancel`, {}).then(r => r.run),
    digests: id => call<{ files: Record<string, string> }>("GET", `/api/flows/${enc(id)}/digests`).then(r => r.files ?? {}),
    approve: (id, files) => call<unknown>("POST", `/api/flows/${enc(id)}/approve`, { files }).then(() => undefined),
  };
}

/** The fields of a refusal (FlowsRefusal) from the server's answer, checked. */
function refusalOf(e: unknown, said: unknown): unknown {
  if (!(e instanceof AltaError) || !said || typeof said !== "object") return e;
  const j = said as Record<string, unknown>;
  const more: { unapproved?: string[]; engine?: string; files?: Record<string, string> } = {};
  if (Array.isArray(j.unapproved)) more.unapproved = j.unapproved.filter((x): x is string => typeof x === "string").slice(0, 200);
  if (typeof j.engine === "string" && /^[a-z][a-z0-9-]{0,40}$/.test(j.engine)) more.engine = j.engine;
  if (j.files && typeof j.files === "object" && !Array.isArray(j.files))
    more.files = Object.fromEntries(Object.entries(j.files as Record<string, unknown>).filter((x): x is [string, string] => typeof x[1] === "string").slice(0, 500));
  return Object.assign(e, more);
}

/**
 * The server's flows as soon as it serves them, else the demo's: a server without the /api/flows routes answers a bare
 * 404 to GET /api/flows, and the console shows the demo (`said("demo")`) rather than an error. Once the index answers,
 * the server is read from then on. Any other failure stays an error.
 */
export function flowsLiveOrDemo(live: FlowsSource, demo: FlowsSource, said: (mode: "live" | "demo") => void = () => {}): FlowsSource {
  let mode: "live" | "demo" | undefined;
  const side = () => (mode === "demo" ? demo : live);
  const index = async () => {
    if (mode === "demo") return demo.index();
    try {
      const r = await live.index();
      if (mode !== "live") { mode = "live"; said("live"); }
      return r;
    } catch (e) {
      if ((e as { status?: number }).status !== 404 || mode === "live") throw e;
      mode = "demo"; said("demo");
      return demo.index();
    }
  };
  let first: Promise<unknown> | undefined;
  const known = async () => { if (!mode) { first ??= index().catch(() => {}); await first; } return side(); };
  return {
    index,
    flow: async id => (await known()).flow(id),
    flowFile: async (id, p) => (await known()).flowFile(id, p),
    runs: async f => (await known()).runs(f),
    run: async id => (await known()).run(id),
    runFile: async (r, p) => (await known()).runFile(r, p),
    start: async (f, b) => (await known()).start(f, b),
    upload: async f => (await known()).upload(f),
    answer: async (r, b) => (await known()).answer(r, b),
    cancel: async r => (await known()).cancel(r),
    digests: async id => (await known()).digests(id),
    approve: async (id, f) => (await known()).approve(id, f),
    mode: () => mode,
  };
}

/** How often a page reads a run again: every 2 s while it moves, every 10 s while it waits only for people. */
export const RUN_POLL = { running: 2000, asking: 10_000 } as const;
export const pollEvery = (state: RunState): number | null => (state === "running" ? RUN_POLL.running : state === "asking" ? RUN_POLL.asking : null);

// ------------------------------------------------------------------ the graph

/** The sizes the layout suggests (CSS pixels): a graph library may draw nodes of this size at these places. */
export const GRAPH = { nodeW: 200, nodeH: 56, gapX: 40, gapY: 44 } as const;
/** The id of the node of what is given at start (never a step id: they have no "@"). */
export const START_NODE = "@start";
/** A row holds at most this many steps when a step of it can be drawn lower (see flowGraph). */
export const ROW_MAX = 3;

export interface GraphItem { item: string; key: string; state: ShownStepState; /** The item's own words, when its list gives some. */ title?: string }
export interface GraphNode {
  id: string;
  /** The start node: what a person gives at start (the flow's inputs). */
  start?: true;
  step?: FlowStepView;
  title: FlowsText;
  by: StepBy | "start";
  /** by agent: the agent's id; by script: its file; by human: who is asked (`to`). */
  who?: string | FlowsText;
  /** The input it runs once per item of (one per language…). */
  each?: string;
  /** Row from the top (0: the start node), and place in the row. */
  layer: number; index: number;
  /** Top-left corner and size suggested, top to bottom, each row centred. */
  x: number; y: number; w: number; h: number;
  /** With a run: the node's state as shown (for `each`, the items' together; `stopped` in a run that ended, see
   *  shownState) and the instance key when it has one instance. */
  state?: ShownStepState;
  key?: string;
  items?: GraphItem[];
  /** With a run, not started yet: drawn grey and dashed. */
  idle?: boolean;
}
export interface GraphEdge {
  id: string; from: string; to: string;
  kind: "forward" | "back";
  /** A forward edge over more than one row. */
  long?: boolean;
  /** A loop back (`verdict.back`): at most this many rounds; `lane` 0 is the nearest the nodes, on the left. */
  max?: number; lane?: number;
  /** With a run: the step it comes from is done (or skipped). */
  passed?: boolean;
}
export interface FlowGraph { nodes: GraphNode[]; edges: GraphEdge[]; width: number; height: number; layers: number }

/** The state of a step with several items, together: failed, then asking, running, stopped, waiting; done when every
 *  item is done or skipped, skipped when every one is skipped. */
export function aggregateState(states: readonly ShownStepState[]): ShownStepState {
  if (!states.length) return "skipped";
  for (const s of ["failed", "asking", "running", "stopped"] as const) if (states.includes(s)) return s;
  if (states.every(s => s === "skipped")) return "skipped";
  if (states.every(s => s === "done" || s === "skipped")) return "done";
  return "waiting";
}

/**
 * The flow laid out top to bottom. Rows by the longest path over `after` from the start node; then a row wider than
 * three gives its last steps that can go lower to the row just above their next steps (a side branch sits beside the
 * step it feeds). Inside a row, the flow's order, the row centred. Forward edges along `after` (a step with no
 * `after` comes from the start node); loop-back edges from a step with a verdict to its `back`, each in its lane.
 */
export function flowGraph(flow: Pick<Flow, "steps">, run?: Pick<Run, "steps" | "state" | "lists">): FlowGraph {
  const steps = flow.steps as FlowStepView[];
  const ids = new Set(steps.map(s => s.id));
  const after = (s: FlowStep) => (s.after ?? []).filter(a => ids.has(a));
  const layer = new Map<string, number>([[START_NODE, 0]]);
  const visit = (s: FlowStep, path: Set<string>): number => {
    const k = layer.get(s.id);
    if (k !== undefined) return k;
    if (path.has(s.id)) return 1;
    path.add(s.id);
    const deps = after(s).map(a => visit(steps.find(x => x.id === a)!, path));
    path.delete(s.id);
    const l = deps.length ? Math.max(...deps) + 1 : 1;
    layer.set(s.id, l);
    return l;
  };
  for (const s of steps) visit(s, new Set());
  const children = new Map<string, string[]>(steps.map(s => [s.id, steps.filter(c => after(c).includes(s.id)).map(c => c.id)]));
  const count = (l: number) => steps.filter(s => layer.get(s.id) === l).length;
  // A row wider than ROW_MAX gives its last steps (in the flow's order) that can go lower to the row just above their
  // next steps, while that row has room.
  for (const s of [...steps].reverse()) {
    const from = layer.get(s.id)!;
    const kids = children.get(s.id)!;
    if (count(from) <= ROW_MAX || !kids.length) continue;
    const to = Math.min(...kids.map(k => layer.get(k)!)) - 1;
    if (to > from && count(to) < ROW_MAX) layer.set(s.id, to);
  }
  const layers = Math.max(0, ...layer.values()) + 1;
  const rows: string[][] = Array.from({ length: layers }, () => []);
  rows[0].push(START_NODE);
  for (const s of steps) rows[layer.get(s.id)!].push(s.id);

  const { nodeW: w, nodeH: h, gapX, gapY } = GRAPH;
  const widest = Math.max(...rows.map(r => r.length * w + (r.length - 1) * gapX));
  const nodes: GraphNode[] = [];
  rows.forEach((row, l) => {
    const rowW = row.length * w + (row.length - 1) * gapX;
    const x0 = (widest - rowW) / 2;
    row.forEach((id, i) => {
      const at = { layer: l, index: i, x: x0 + i * (w + gapX), y: l * (h + gapY), w, h };
      if (id === START_NODE) {
        nodes.push({ id, start: true, title: { en: "Start", fr: "Départ" }, by: "start", ...at, ...(run ? { state: "done" as const } : {}) });
        return;
      }
      const s = steps.find(x => x.id === id)!;
      const who = s.by === "agent" ? s.agent : s.by === "script" ? s.run : s.to;
      const n: GraphNode = { id, step: s, title: s.title as FlowsText, by: s.by, ...(who ? { who } : {}), ...(s.each ? { each: s.each } : {}), ...at };
      if (run) {
        const mine = Object.entries(run.steps).filter(([, r]) => r.step === id);
        if (s.each) n.items = mine.map(([key, r]) => {
          const title = run.lists?.[s.each!]?.find(i => i.id === r.item)?.title;
          return { item: r.item ?? "", key, state: shownState(r.state, run.state), ...(title ? { title } : {}) };
        });
        else if (mine[0]) n.key = mine[0][0];
        // A step per item has no instance until its list is written: it waits, it was not skipped.
        const unwritten = !!s.each && !mine.length && !run.lists?.[s.each];
        n.state = unwritten ? shownState("waiting", run.state) : aggregateState(mine.map(([, r]) => shownState(r.state, run.state)));
        n.idle = mine.every(([, r]) => r.state === "waiting" && !r.attempt);
      }
      nodes.push(n);
    });
  });

  const byId = new Map(nodes.map(n => [n.id, n]));
  const passed = (from: string) => (run ? ["done", "skipped"].includes(byId.get(from)?.state ?? "") : undefined);
  const edges: GraphEdge[] = [];
  for (const s of steps) {
    const from = after(s).length ? after(s) : [START_NODE];
    for (const f of from) {
      const long = byId.get(s.id)!.layer - byId.get(f)!.layer > 1;
      edges.push({ id: `${f}->${s.id}`, from: f, to: s.id, kind: "forward", ...(long ? { long } : {}), ...(run ? { passed: passed(f) } : {}) });
    }
  }
  // Loop backs: the shortest spans nearest the nodes; two that share rows take two lanes.
  const backs = steps.filter(s => s.verdict && ids.has(s.verdict.back))
    .map(s => ({ s, lo: byId.get(s.verdict!.back)!.layer, hi: byId.get(s.id)!.layer }))
    .sort((a, b) => (a.hi - a.lo) - (b.hi - b.lo) || a.lo - b.lo);
  const lanes: { lo: number; hi: number }[][] = [];
  for (const b of backs) {
    let lane = lanes.findIndex(l => l.every(x => x.hi < b.lo || x.lo > b.hi));
    if (lane < 0) { lane = lanes.length; lanes.push([]); }
    lanes[lane].push(b);
    edges.push({ id: `${b.s.id}->${b.s.verdict!.back}:back`, from: b.s.id, to: b.s.verdict!.back, kind: "back", max: b.s.verdict!.max ?? 3, lane, ...(run ? { passed: passed(b.s.id) } : {}) });
  }
  return { nodes, edges, width: widest, height: layers * h + (layers - 1) * gapY, layers };
}

// ------------------------------------------------------------------ the instances of a run

/** The input values of a step with `each`, in the run's order (`languages: ["en", "nl-be"]`). */
export interface InstanceView { key: string; step: string; item?: string; run: StepRun }
/** The instances of a step in a run, in the run's order of its items. */
export function instancesOf(run: Pick<Run, "steps" | "inputs" | "lists">, step: FlowStep): InstanceView[] {
  const order = !step.each ? [] : Array.isArray(run.inputs[step.each]) ? (run.inputs[step.each] as string[]) : (run.lists?.[step.each] ?? []).map(i => i.id);
  return Object.entries(run.steps).filter(([, r]) => r.step === step.id)
    .sort(([, a], [, b]) => order.indexOf(a.item ?? "") - order.indexOf(b.item ?? ""))
    .map(([key, r]) => ({ key, step: r.step, ...(r.item !== undefined ? { item: r.item } : {}), run: r }));
}
/** The label of an item: its choice's label in the flow's input (`nl-be` → "Flemish"), the title its list gives it
 *  in the run (`lists`, for a list a step wrote), else the id. */
export function itemLabel(flow: Pick<Flow, "inputs">, step: Pick<FlowStep, "each">, item: string | undefined, lang: string, lists?: Run["lists"]): string {
  if (item === undefined) return "";
  const c = step.each ? flow.inputs[step.each]?.choices?.find(x => x.id === item) : undefined;
  if (c) return textIn(c.label as FlowsText, lang);
  return (step.each ? lists?.[step.each]?.find(x => x.id === item)?.title : undefined) ?? item;
}
/** The words of what a step runs once for each of: the label of its input, or the title of the step that writes its
 *  list (a list has no words of its own), else the name. */
export function eachWords(flow: Pick<Flow, "inputs" | "steps">, each: string | undefined, lang: string): string {
  if (!each) return "";
  const input = flow.inputs[each];
  if (input) return textIn(input.label as FlowsText, lang) || each;
  const w = flow.steps.find(s => s.writes?.includes(each));
  return (w && textIn(w.title as FlowsText, lang)) || each;
}
/** How many tries a step has in a round: 1, plus its retries. */
export const triesAllowed = (step: Pick<FlowStep, "retry">) => 1 + (step.retry?.times ?? 0);

// ------------------------------------------------------------------ words

const L = (lang: string) => (baseLang(lang) === "fr" ? "fr" : "en");
/** A FlowText in a language (English when it has none). */
export const textIn = (x: FlowsText | { en: string; fr?: string; [k: string]: string | undefined } | undefined, lang: string): string =>
  (x ? (x as Record<string, string | undefined>)[baseLang(lang)] ?? x.en : "") ?? "";

/** The word of a run's or an instance's state, in a language ("Waiting for someone", "Done", "Stopped"). */
export function stateWord(state: RunState | ShownStepState, lang: string, of: "run" | "step" = "step"): string {
  return t(`flows.${of}.${state}`, undefined, lang);
}

/** A duration in words: "45 s", "12 min", "7 h 38", "1 d 4 h" ("1 j 4 h" in French). */
export function durationWords(ms: number, lang: string): string {
  if (!Number.isFinite(ms) || ms < 0) return "";
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s} s`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min`;
  const hh = Math.floor(m / 60), mm = m % 60;
  if (hh < 24) return mm ? `${hh} h ${String(mm).padStart(2, "0")}` : `${hh} h`;
  const d = Math.floor(hh / 24), rh = hh % 24;
  const day = L(lang) === "fr" ? "j" : "d";
  return rh ? `${d} ${day} ${rh} h` : `${d} ${day}`;
}

/** When something happened, short: "Today, 09:12", "Yesterday, 18:44", "7 Dec, 14:30" (with the year when not this one). */
export function whenWords(iso: string | undefined, now: number, lang: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(+d)) return iso;
  const time = d.toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" });
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(new Date(now)) - day(d)) / 86_400_000);
  if (diff === 0) return t("flows.when.today", { time }, lang);
  if (diff === 1) return t("flows.when.yesterday", { time }, lang);
  const date = d.toLocaleDateString(lang, { day: "numeric", month: "short", ...(d.getFullYear() !== new Date(now).getFullYear() ? { year: "numeric" } : {}) });
  return t("flows.when.date", { date, time }, lang);
}
/** The full date and time, for a title on hover. */
export const fullDate = (iso: string | undefined, lang: string): string => {
  const d = iso ? new Date(iso) : null;
  return d && !isNaN(+d) ? d.toLocaleString(lang, { dateStyle: "full", timeStyle: "short" }) : iso ?? "";
};
/** How long a run took, or has taken until now. */
export const runDuration = (r: Pick<RunSummary, "startedAt" | "endedAt">, now: number): number =>
  (r.endedAt ? Date.parse(r.endedAt) : now) - Date.parse(r.startedAt);

/** "16 steps · 7 agents, 5 scripts, 4 people" (the kinds a flow has none of are left out). */
export function stepsWords(s: Pick<FlowSummary, "steps" | "by">, lang: string): string {
  const kinds = (["agent", "script", "human"] as const).filter(k => s.by[k] > 0)
    .map(k => t(`flows.by.${k}.${s.by[k] === 1 ? "one" : "many"}`, { n: s.by[k] }, lang));
  return [t(s.steps === 1 ? "flows.steps.one" : "flows.steps.many", { n: s.steps }, lang), kinds.join(", ")].filter(Boolean).join(" · ");
}

/** The words of a step's doer: "Agent translator-a", "Script scripts/avatar.mjs", "A person: the client". */
export function whoWords(s: FlowStepView, lang: string): string {
  if (s.by === "agent") return t("flows.who.agent", { agent: s.agent ?? "" }, lang);
  if (s.by === "script") return t("flows.who.script", { file: s.run ?? "" }, lang);
  return s.to ? t("flows.who.humanTo", { to: textIn(s.to, lang) }, lang) : t("flows.who.human", undefined, lang);
}
/** The short word of who does a step, under its title on a node: "Agent", "Script", "A person". */
export const byWord = (by: StepBy | "start", lang: string): string => t(`flows.by.${by}`, undefined, lang);

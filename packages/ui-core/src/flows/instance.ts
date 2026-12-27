// The page of one instance of a space, over the owner's server: what it reads beside the SpacesSource (spaces.ts), and
// how it arranges it. Nothing here computes the machine's state: a thread's state,
// its result and its turns are the engine's (GET /api/threads, alta-thread-0.1 §8); an instance's flows are the
// flows whose `space` and `chart` say so (GET /api/flows, alta-flow-0.1 §12); the documents it wrote are the rows
// whose `by` is its chart (GET /api/spaces/<space>/documents?by=, alta-knowledge-0.1 §9); its values are its release's
// (GET /api/charts?space= and /api/charts/history?id=&space=, alta-chart-extensions-0.2 §15); what waits for the owner is the
// queue's (alta-decisions-0.1 §7). The functions below only filter, sort and group those answers.
//
//   instanceSource({ token })   the owner's server; instanceDemo() (testing/) without one.
import type { Thread } from "../../../../core/threads/thread";
import type { ReleaseRecord } from "../../../../core/charts/catalog";
import { DEFAULT_SPACE } from "../../../../core/spaces/space-id";
import { callerOver, fetchTransport, type ClientOptions, type Transport } from "../client";
import { textOf, type Text } from "../model";
import type { FlowsIndex, FlowSummary } from "./flows";
import type { ListedChart } from "./system";
import type { KnowledgeTitles, Decision, Decisions, DocumentRow, InstanceRow, ThreadsList } from "./spaces";

// ---------------------------------------------------------------- the routes

/** The routes the page of one instance reads or acts on, beside the SpacesSource. */
export interface InstanceSource {
  /** `POST /api/threads/<id>/stop`: the thread closed as `stopped` (no capability; 403 in a demo). */
  stop(id: string): Promise<Thread>;
  /** `POST /api/threads/pause { space, paused }`: the threads of a space paused or moving again. */
  pause(space: string, paused: boolean): Promise<{ space: string; paused: boolean }>;
  /** `GET /api/flows`: the flows of the machine, each with its space and chart, its runs counted, its last run. */
  flows(): Promise<FlowsIndex>;
  /** `GET /api/charts?space=`: the charts as that space sees them, with their values' declarations. */
  charts(space: string): Promise<ListedChart[]>;
  /** `GET /api/charts/history?id=&space=`: the revisions of an instance, oldest first (the values it holds). */
  history(chart: string, space: string): Promise<ReleaseRecord[]>;
  mode(): "live" | "demo";
}

const enc = encodeURIComponent;

export function instanceSource(o: ClientOptions = {}): InstanceSource {
  const token = () => (typeof o.token === "function" ? o.token() : o.token) ?? "";
  return instanceSourceOver(fetchTransport(o), { token });
}

/** The same over any transport. A refusal is an AltaError: the server's `error` as written. */
export function instanceSourceOver(transport: Transport, o: { token?: () => string } = {}): InstanceSource {
  const call = callerOver(transport, o);
  return {
    stop: id => call<{ thread: Thread }>("POST", `/api/threads/${enc(id)}/stop`, {}).then(r => r.thread),
    pause: (space, paused) => call<{ space: string; paused: boolean }>("POST", "/api/threads/pause", { space, paused }),
    flows: () => call<FlowsIndex>("GET", "/api/flows"),
    charts: space => call<{ charts?: ListedChart[] }>("GET", `/api/charts?space=${enc(space)}`).then(r => r.charts ?? []),
    history: (chart, space) => call<{ releases?: ReleaseRecord[] }>("GET", `/api/charts/history?id=${enc(chart)}&space=${enc(space)}`).then(r => r.releases ?? []),
    mode: () => "live",
  };
}

// ---------------------------------------------------------------- threads

/** Who speaks for a side of a thread: the agent's name as the machine's document gives it, its chart. */
export interface ThreadSide { chart: string; agent: string; name: Text | string }

/** A side's name: the agent's title in the document's instances of the space, else its id. */
export function sideOf(instances: readonly InstanceRow[], side: { chart: string; agent: string }): ThreadSide {
  const a = instances.find(i => i.chart === side.chart)?.agents.find(x => x.id === side.agent);
  return { chart: side.chart, agent: side.agent, name: a?.title ?? side.agent };
}

/** Threads in the order the page shows them: the waiting ones first, then the closed; each newest first. */
export function threadsInOrder(threads: readonly Thread[]): Thread[] {
  const newest = (a: Thread, b: Thread) => (a.opened < b.opened ? 1 : a.opened > b.opened ? -1 : a.id < b.id ? 1 : -1);
  return [...threads.filter(t => t.state === "waiting").sort(newest), ...threads.filter(t => t.state !== "waiting").sort(newest)];
}

/** One line of the list: the facts of the thread file, nothing computed but the count of its turns. */
export interface ThreadLine {
  id: string; kind: Thread["kind"]; task?: string; subject: string;
  from: { chart: string; agent: string }; to: { chart: string; agent: string };
  state: Thread["state"];
  /** The side whose turn it is, on a waiting thread. */
  waiting?: "from" | "to";
  /** How it closed, on a closed thread. */
  result?: NonNullable<Thread["result"]>["state"];
  turns: number; limit: number;
  opened: string; closed?: string;
}
export const threadLine = (t: Thread): ThreadLine => ({
  id: t.id, kind: t.kind, ...(t.task ? { task: t.task } : {}), subject: t.subject, from: t.from, to: t.to, state: t.state,
  ...(t.waiting ? { waiting: t.waiting } : {}), ...(t.result ? { result: t.result.state } : {}),
  turns: t.turns.length, limit: t.limits.turns, opened: t.opened, ...(t.closed ? { closed: t.closed } : {}),
});

/** The threads one instance takes part in, opener or receiver, in the order of the list. */
export const threadsOfChart = (list: Pick<ThreadsList, "threads"> | null | undefined, chart: string): Thread[] =>
  threadsInOrder((list?.threads ?? []).filter(t => t.from.chart === chart || t.to.chart === chart));

// ---------------------------------------------------------------- one instance

/** Whether a flow is an instance's: its `chart` is the instance's and its `space` is the instance's space. */
export const flowOfInstance = (f: Pick<FlowSummary, "chart" | "space">, space: string, chart: string): boolean =>
  f.chart === chart && (f.space ?? DEFAULT_SPACE) === space;

/** An instance's flows, those with a run first (the newest last run first), then by id. */
export function instanceFlows(index: Pick<FlowsIndex, "flows"> | null | undefined, space: string, chart: string): FlowSummary[] {
  return (index?.flows ?? []).filter(f => flowOfInstance(f, space, chart)).sort((a, b) => {
    const x = a.last?.startedAt ?? "", y = b.last?.startedAt ?? "";
    return x !== y ? (x < y ? 1 : -1) : a.id.localeCompare(b.id);
  });
}

/** The decisions of the queue that come from one instance of a space (`space` and `chart` of each). */
export const instanceDecisions = (queue: Pick<Decisions, "open"> | null | undefined, space: string, chart: string): Decision[] =>
  (queue?.open ?? []).filter(d => d.space === space && d.chart === chart);

/** The documents an instance wrote, by kind: each kind's rows newest first, the kind with the newest document first. */
export function documentsByKind(rows: readonly DocumentRow[]): { kind: string; rows: DocumentRow[] }[] {
  const by = new Map<string, DocumentRow[]>();
  for (const r of rows) by.set(r.kind, [...(by.get(r.kind) ?? []), r]);
  const newest = (a: DocumentRow, b: DocumentRow) => (a.at < b.at ? 1 : a.at > b.at ? -1 : a.id < b.id ? 1 : -1);
  return [...by].map(([kind, list]) => ({ kind, rows: list.sort(newest) })).sort((a, b) => newest(a.rows[0], b.rows[0]) || a.kind.localeCompare(b.kind));
}

/** The title of a kind of documents, as the server gives it (`titles.kinds`); that of a chart no longer in the space has
 *  none: its own word, without its chart's prefix (`marketing-machine.article` → `article`). */
export const kindTitle = (kind: string, titles: KnowledgeTitles, lang: string): string => (titles.kinds[kind] ? textOf(titles.kinds[kind], lang) : kind.slice(kind.indexOf(".") + 1));

// The pages of spaces, over the owner's server: the spaces of the machine as its document lists them (GET /api/system,
// alta-system-1 §3a), the owner's gestures on a space (server/routes/spaces.mjs: add, rename, a channel group, the
// plan of a removal and the removal), and the reads the other pages of a space start from: the queue of decisions
// (GET /api/decisions, alta-decisions-0.1 §7), the knowledge of a space (GET /api/spaces/<space>/profile and
// /documents, alta-knowledge-0.1 §9) and its threads (GET /api/threads, alta-thread-0.1 §8).
//
// `spacesSource({ token })` over the owner's server, `spacesDemo()` (testing/) without one. A page computes nothing of
// the machine's state: what waits is the queue's `waiting`, a space's axes and roles are the document's. `spacesView`
// only arranges the document (each space with its instances, the role each holds, its agents) beside the queue's
// counts; `spaceIdFrom` proposes an id from a title, which the server checks again.
//
// The shapes are the core's own (core/system/document.ts, core/decisions/queue.ts, core/threads/thread.ts,
// core/knowledge/*, core/spaces/spaces.ts); the routes' answers are declared below as their standards give them.
import type { SystemDocument, SystemRelease, SystemSpace, HealthStatus, SyncStatus } from "../../../../core/system/document";
import type { Decisions, Decision, Closed, Waiting } from "../../../../core/decisions/queue";
import { checkDecisions } from "../../../../core/decisions/queue";
import type { Thread, ThreadResultState } from "../../../../core/threads/thread";
import type { DocumentHeader, DocumentStatus } from "../../../../core/knowledge/document";
import type { IndexedRow } from "../../../../core/knowledge/index";
import type { BlockState, BlockReason, Proposed, Declined } from "../../../../core/knowledge/profile";
import type { Space, Talk, TalkFor } from "../../../../core/spaces/spaces";
import { TALK_FOR, TALK_ID, SPACE_TITLE_MAX, LEAD_ROLE } from "../../../../core/spaces/spaces";
import { DEFAULT_SPACE, RESERVED_SPACE_IDS, isSpaceId } from "../../../../core/spaces/space-id";
import { PROVIDERS } from "../../../../core/charts/needs";
import { AltaError, callerOver, fetchTransport, type ClientOptions, type Transport } from "../client";
import type { Text } from "../model";

export type { Decisions, Decision, Closed, Waiting, Thread, ThreadResultState, DocumentHeader, DocumentStatus, BlockState, BlockReason, Space, Talk, TalkFor, SystemSpace };
export { TALK_FOR, TALK_ID, SPACE_TITLE_MAX, DEFAULT_SPACE, LEAD_ROLE, isSpaceId };

// ---------------------------------------------------------------- the routes' answers

/** The plan of a space's removal (`POST /api/spaces/<space>/remove/plan`): the instances removed first, members then the
 *  lead, each with its own plan; then the space's own steps; `digest` is what the removal sends back. */
export interface SpaceRemovePlan {
  space: { id: string; title: string };
  instances: { chart: string; lead?: true; removing?: true }[];
  steps: ({ id: "archive"; do: "space.archive"; folders: string[]; to: string } | { id: "leave"; do: "space.leave"; file: string })[];
  digest: string;
}
/** What a removal did (`POST /api/spaces/<space>/remove`). */
export interface SpaceRemoved { id: string; archived: string[]; agreementsEnded: number }

/** A block of a space's profile as `GET /api/spaces/<space>/profile` gives it: its state, its texts, who declares it. */
export interface ProfileBlock {
  key: string; title: Text; scope: "space" | "chart"; state: BlockState; change?: true; reason?: BlockReason; rev: number;
  confirmed?: { text: string; at: string; by: "owner"; rev: number }; proposed?: Proposed; declined?: Declined;
  declared: string[]; max: number; hint?: Text; ask?: Text;
}
export interface SpaceProfile { space: string; blocks: Record<string, ProfileBlock> }
/** A row of `GET /api/spaces/<space>/documents`: never a whole text. */
export type DocumentRow = IndexedRow;
/** The filters of `GET /api/spaces/<space>/documents`. */
export interface DocumentQuery { q?: string; kind?: string; about?: string; since?: string; by?: string; thread?: string; status?: DocumentStatus; n?: number }
/** One document (`GET /api/spaces/<space>/documents/<id>`): its header (never its seal), its status, its text. */
export interface DocumentView { header: Omit<DocumentHeader, "seal">; status: DocumentStatus; body: string }

/** The threads of a space (`GET /api/threads?space=`), newest first, and the counts the engine gives. */
export interface ThreadsList { threads: Thread[]; counts: { waiting: number; today: number; stopped: number; paused: boolean } }
/** One thread and the words of its turns (`GET /api/threads/<id>`). */
export interface ThreadView { thread: Thread; turns: { n: number; by: "from" | "to"; at: string; text: string }[] }

/** Everything the pages of spaces read and the owner's gestures on a space. */
export interface SpacesSource {
  /** The machine's document (`GET /api/system`): its `spaces`, the releases of each. */
  system(): Promise<SystemDocument>;
  /** The queue of decisions, of one space or all (`GET /api/decisions[?space=]`); null before its first build (404 NoQueue). */
  decisions(space?: string): Promise<Decisions | null>;
  /** `POST /api/spaces { id, title }` (capability install): the space as written. */
  add(id: string, title: string): Promise<Space>;
  /** `POST /api/spaces/<space>/title { title }` (capability install). */
  rename(space: string, title: string): Promise<Space>;
  /** `POST /api/spaces/<space>/talk { id, title, provider, for }` (capability install): a channel group added. */
  talk(space: string, group: Talk): Promise<Space>;
  /** `POST /api/spaces/<space>/remove/plan`: what a removal does, read only. */
  removePlan(space: string): Promise<SpaceRemovePlan>;
  /** `POST /api/spaces/<space>/remove { digest }` (capability install). */
  remove(space: string, digest: string): Promise<SpaceRemoved>;
  /** `GET /api/spaces/<space>/profile`. */
  profile(space: string): Promise<SpaceProfile>;
  /** `GET /api/spaces/<space>/documents`. */
  documents(space: string, q?: DocumentQuery): Promise<DocumentRow[]>;
  /** `GET /api/spaces/<space>/documents/<id>`. */
  document(space: string, id: string): Promise<DocumentView>;
  /** `GET /api/threads?space=&state=&n=`. */
  threads(space: string, o?: { state?: "waiting" | "closed"; n?: number }): Promise<ThreadsList>;
  /** `GET /api/threads/<id>`. */
  thread(id: string): Promise<ThreadView>;
  /** `demo` for the demo's source (the pages say they show an example). */
  mode(): "live" | "demo";
}

const enc = encodeURIComponent;
const query = (o: Record<string, string | number | undefined>) => {
  const q = Object.entries(o).filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => `${k}=${enc(String(v))}`).join("&");
  return q ? `?${q}` : "";
};

/**
 * The queue as a page may read it: a document that passes `alta.decisions/0.1` (core's own check), `waiting` included.
 * Any other answer is refused as `bad-queue` with its first problems, so a page shows a notice and never reads a field
 * that is not there.
 */
export function readQueue(doc: unknown): Decisions {
  const problems = checkDecisions(doc);
  if (problems.length) throw new AltaError(0, "bad-queue", problems.slice(0, 5));
  return doc as Decisions;
}

export function spacesSource(o: ClientOptions = {}): SpacesSource {
  const token = () => (typeof o.token === "function" ? o.token() : o.token) ?? "";
  return spacesSourceOver(fetchTransport(o), { token });
}

/** The same over any transport (the tests give theirs). A refusal is an AltaError: the server's `error` as written. */
export function spacesSourceOver(transport: Transport, o: { token?: () => string } = {}): SpacesSource {
  const call = callerOver(transport, o);
  return {
    system: () => call<SystemDocument>("GET", "/api/system"),
    decisions: space => call<unknown>("GET", `/api/decisions${query({ space })}`).then(readQueue, e => { if ((e as { status?: number }).status === 404) return null; throw e; }),
    add: (id, title) => call<{ space: Space }>("POST", "/api/spaces", { id, title }).then(r => r.space),
    rename: (space, title) => call<{ space: Space }>("POST", `/api/spaces/${enc(space)}/title`, { title }).then(r => r.space),
    talk: (space, g) => call<{ space: Space }>("POST", `/api/spaces/${enc(space)}/talk`, { id: g.id, title: g.title, provider: g.provider, for: g.for }).then(r => r.space),
    removePlan: space => call<{ plan: SpaceRemovePlan }>("POST", `/api/spaces/${enc(space)}/remove/plan`, {}).then(r => r.plan),
    remove: (space, digest) => call<{ removed: SpaceRemoved }>("POST", `/api/spaces/${enc(space)}/remove`, { digest }).then(r => r.removed),
    profile: space => call<SpaceProfile>("GET", `/api/spaces/${enc(space)}/profile`),
    documents: (space, q = {}) => call<{ rows: DocumentRow[] }>("GET", `/api/spaces/${enc(space)}/documents${query({ ...q })}`).then(r => r.rows ?? []),
    document: (space, id) => call<DocumentView>("GET", `/api/spaces/${enc(space)}/documents/${enc(id)}`),
    threads: (space, t = {}) => call<ThreadsList>("GET", `/api/threads${query({ space, state: t.state, n: t.n })}`),
    thread: id => call<ThreadView>("GET", `/api/threads/${enc(id)}`),
    mode: () => "live",
  };
}

// ---------------------------------------------------------------- the view of the list

/** An agent of an instance, as the document names it (its object of kind agent). */
export interface InstanceAgent { id: string; title: Text }
/**
 * What is left to do for an instance, as the document's `todo` says it (alta-system-1 §6): the step's words, and the
 * titles of the objects it is about (`objects`: what is missing, changed or failing). Read, never computed.
 */
export interface InstanceTodo { step: string; title: Text; about: Text[] }
/** One instance of a space: its chart, the role it holds (`lead`, an author's word, or none: a member), its agents. */
export interface InstanceRow {
  chart: string; version: string; sync: SyncStatus; health: HealthStatus;
  /** The roles it holds in its space (`roles` of the document); empty: a member. */
  roles: string[];
  lead: boolean;
  agents: InstanceAgent[];
  /** The document's todos of this instance, in its order; empty when there is none (or no `todo` was given). */
  todos: InstanceTodo[];
}
/** One space of the list: the document's fields, its instances (the lead first), and what waits (the queue's count). */
export interface SpaceRow {
  id: string; title: string; sync: SyncStatus; health: HealthStatus;
  instances: InstanceRow[];
  missing: { chart: string; role: string }[];
  /** The queue's `waiting.spaces[id]`; undefined when no queue was read. */
  waiting?: number;
  knowledge?: SystemSpace["knowledge"];
  /** `default` is never removed (alta-spaces-0.1 §7). */
  removable: boolean;
}
export interface SpacesView { spaces: SpaceRow[]; waiting?: number }

const agentId = (id: string) => id.split("/").slice(4).join("/") || id;

/** The instances of one space, from its releases: the lead first, then by chart. */
export function spaceInstances(doc: Pick<SystemDocument, "releases" | "spaces"> & Partial<Pick<SystemDocument, "todo">>, space: string): InstanceRow[] {
  const s = doc.spaces.find(x => x.id === space);
  const rolesOf = (chart: string) => Object.entries(s?.roles ?? {}).filter(([, h]) => h.chart === chart).map(([r]) => r).sort();
  return doc.releases.filter((r: SystemRelease) => r.space === space).map(r => {
    const roles = rolesOf(r.chart);
    const titles = new Map(r.objects.map(o => [o.id, o.title] as const));
    const todos = (doc.todo ?? []).filter(x => x.space === space && x.chart === r.chart)
      .map(x => ({ step: x.step, title: x.title, about: (x.objects ?? []).flatMap(id => (titles.has(id) ? [titles.get(id)!] : [])) }));
    return {
      chart: r.chart, version: r.version, sync: r.sync, health: r.health, roles, lead: roles.includes(LEAD_ROLE),
      agents: r.objects.filter(o => o.kind === "agent").map(o => ({ id: agentId(o.id), title: o.title })),
      todos,
    };
  }).sort((a, b) => Number(b.lead) - Number(a.lead) || a.chart.localeCompare(b.chart));
}

/** The list of spaces: the document's order (`default` first), each with its instances and what waits in the queue. */
export function spacesView(doc: Pick<SystemDocument, "releases" | "spaces"> & Partial<Pick<SystemDocument, "todo">>, queue?: Pick<Decisions, "waiting"> | null): SpacesView {
  return {
    ...(queue ? { waiting: queue.waiting.total } : {}),
    spaces: doc.spaces.map(s => ({
      id: s.id, title: s.title, sync: s.sync, health: s.health, instances: spaceInstances(doc, s.id), missing: s.missing ?? [],
      ...(queue ? { waiting: queue.waiting.spaces[s.id] ?? 0 } : {}), ...(s.knowledge ? { knowledge: s.knowledge } : {}),
      removable: s.id !== DEFAULT_SPACE,
    })),
  };
}

/** The decisions that wait, as the queue counts them (the sidebar's number); undefined without a queue. */
export const waitingCount = (queue: Pick<Decisions, "waiting"> | null | undefined, space?: string): number | undefined =>
  !queue ? undefined : space === undefined ? queue.waiting.total : queue.waiting.spaces[space] ?? 0;

/**
 * An id proposed from a title (the server checks it again and its refusal is shown as written): lower case, accents
 * dropped, every other character a dash, no `--`, no dash at either end, 32 characters at most, a letter first; a
 * reserved word or an id already `taken` gets `-2`, `-3`… Empty when nothing usable is left.
 */
export function spaceIdFrom(title: string, taken: readonly string[] = []): string {
  let id = title.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^[^a-z]+/, "").replace(/-+$/, "");
  id = id.slice(0, 32).replace(/-+$/, "");
  if (id.length < 2) return "";
  const free = (x: string) => isSpaceId(x) && !taken.includes(x) && !(RESERVED_SPACE_IDS as readonly string[]).includes(x);
  if (free(id)) return id;
  for (let n = 2; n < 100; n++) {
    const s = `-${n}`, x = `${id.slice(0, 32 - s.length).replace(/-+$/, "")}${s}`;
    if (free(x)) return x;
  }
  return "";
}

/** The channel providers a group may use (`talk.provider`): the provider table's channels, with their names. */
export const channelProviders = (): { id: string; label: Text }[] =>
  PROVIDERS.filter(p => p.kind === "channel").map(p => ({ id: p.id, label: p.label as Text }));

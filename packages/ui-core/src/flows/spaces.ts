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
import type { SystemDocument, SystemRelease, SystemSpace, SystemProject, HealthStatus, SyncStatus } from "../../../../core/system/document";
import type { Decisions, Decision, Closed, Waiting } from "../../../../core/decisions/queue";
import { checkDecisions } from "../../../../core/decisions/queue";
import type { Thread, ThreadResultState } from "../../../../core/threads/thread";
import type { DocumentHeader, DocumentStatus } from "../../../../core/knowledge/document";
import type { IndexedRow } from "../../../../core/knowledge/index";
import type { BlockState, BlockReason, Proposed, Declined } from "../../../../core/knowledge/profile";
import type { Space, Talk, TalkFor } from "../../../../core/spaces/spaces";
import { DEFAULT_SPACE_TITLE, TALK_FOR, TALK_ID, SPACE_TITLE_MAX, LEAD_ROLE, MAIN_AGENT, MACHINE_SCOPE } from "../../../../core/spaces/spaces";
import { DEFAULT_SPACE, RESERVED_SPACE_IDS, isSpaceId } from "../../../../core/spaces/space-id";
import { PROVIDERS } from "../../../../core/charts/needs";
import { AltaError, callerOver, fetchTransport, type ClientOptions, type Transport } from "../client";
import type { Text } from "../model";

export type { Decisions, Decision, Closed, Waiting, Thread, ThreadResultState, DocumentHeader, DocumentStatus, BlockState, BlockReason, Space, Talk, TalkFor, SystemSpace, SystemProject };
export { TALK_FOR, TALK_ID, SPACE_TITLE_MAX, DEFAULT_SPACE, LEAD_ROLE, isSpaceId };

/**
 * The spaces of a document, titled for a page's language: `default` keeps the title the server gave it when it wrote
 * the file until the owner renames it, and that title is a word of Alta's, said in the language of the page. A title the
 * owner wrote is shown as written.
 */
export function titledSpaces<T extends { id: string; title: string }>(spaces: readonly T[], lang: "en" | "fr"): T[] {
  const given: readonly string[] = Object.values(DEFAULT_SPACE_TITLE);
  return spaces.map(s => (s.id === DEFAULT_SPACE && given.includes(s.title) ? { ...s, title: DEFAULT_SPACE_TITLE[lang] } : s));
}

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

/** A project of a space as the spaces file writes it (RFC 0029 §2): only `GET /api/spaces/<space>/projects` gives its
 *  path, to the owner's own page; the machine's document never does. */
export interface Project { id: string; title: string; path: string; createdAt: string; context?: { instructions?: string; files?: string[]; agents?: string[] } }
/** A project's context as its page reads it (`GET …/projects/<project>/context`, RFC 0042): the owner's instructions,
 *  the context files with their size (`missing`: the folder no longer has it), the agents (`<chart>/<agent>`). */
export interface ProjectContext { instructions: string; files: { path: string; size?: number; missing?: boolean }[]; agents: string[] }
/** What the owner changes of a context (`POST …/context`): what is left out stays as it is. */
export interface ProjectContextPatch { instructions?: string; files?: string[]; agents?: string[] }
/** One entry of a folder of a project (`GET …/projects/<project>/files`). */
export interface ProjectFolderEntry { name: string; kind: "dir" | "file"; size?: number }
export interface ProjectFolder { dir: string; entries: ProjectFolderEntry[]; more?: boolean }
/** The limits of a context (core/projects/project.ts). */
export const CONTEXT_INSTRUCTIONS_MAX = 8000;
export const CONTEXT_FILES_MAX = 24;
/** What a project adds (`POST /api/spaces/<space>/projects`): the id proposed from the title, the folder. */
export interface ProjectAsk { id: string; title: string; path: string }
/** The refusals of a project's registration (RFC 0029 §2), as the server's `reason` says them. */
export const PROJECT_REFUSALS = ["ProjectPathTaken", "ProjectPathRefused"] as const;
export type ProjectRefusal = (typeof PROJECT_REFUSALS)[number];
/** The plan of a project's removal (`POST /api/spaces/<space>/projects/<project>/remove/plan`, RFC 0029 §7): its
 *  instances removed first, each with its own plan, then the project taken out of the spaces file. The folder is never
 *  moved or deleted. `digest` is what the removal sends back. */
export interface ProjectRemovePlan {
  project: { id: string; title: string };
  instances: { chart: string; removing?: true }[];
  steps?: { id: string; do?: string; [k: string]: unknown }[];
  digest: string;
}
/** What a project's removal did (`POST …/remove`). */
export interface ProjectRemoved { id: string; [k: string]: unknown }

/** A block of a space's profile as `GET /api/spaces/<space>/profile` gives it: its state, its texts, who declares it. */
export interface ProfileBlock {
  key: string; title: Text; scope: "space" | "chart"; state: BlockState; change?: true; reason?: BlockReason; rev: number;
  confirmed?: { text: string; at: string; by: "owner"; rev: number }; proposed?: Proposed; declined?: Declined;
  declared: string[]; max: number; hint?: Text; ask?: Text;
}
/** The titles of what the texts of a space name by id: kinds, charts, agents (`<chart>/<agent>`), blocks (alta-knowledge-0.1 §9). */
export interface KnowledgeTitles { kinds: Record<string, Text>; charts: Record<string, Text>; agents: Record<string, Text>; blocks: Record<string, Text> }
export interface SpaceProfile { space: string; blocks: Record<string, ProfileBlock>; titles: KnowledgeTitles }
/** A row of `GET /api/spaces/<space>/documents`: never a whole text; `found: "meaning"` when found by meaning only. */
export type DocumentRow = IndexedRow & { found?: "meaning" };
/** The filters of `GET /api/spaces/<space>/documents`. */
export interface DocumentQuery { q?: string; kind?: string; about?: string; since?: string; by?: string; thread?: string; status?: DocumentStatus; n?: number; from?: number }
/**
 * One page of `GET /api/spaces/<space>/documents`: its rows, how many the whole search has, the `from` of the next page
 * (none: the last), and the kinds and authors of every document of the space (a page's filters).
 */
export interface DocumentPage { rows: DocumentRow[]; total: number; next?: number; choices: { kinds: string[]; by: string[] }; titles: KnowledgeTitles }
/** One document (`GET /api/spaces/<space>/documents/<id>`): its header (never its seal), its status, its text. */
export interface DocumentView { header: Omit<DocumentHeader, "seal">; status: DocumentStatus; body: string; titles: KnowledgeTitles }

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
  /** `GET /api/spaces/<space>/documents`: the rows of one page. */
  documents(space: string, q?: DocumentQuery): Promise<DocumentRow[]>;
  /** `GET /api/spaces/<space>/documents`: one page, with its total, where the next starts, and the filters' choices. */
  documentPage(space: string, q?: DocumentQuery): Promise<DocumentPage>;
  /** `GET /api/spaces/<space>/documents/<id>`. */
  document(space: string, id: string): Promise<DocumentView>;
  /** `GET /api/threads?space=&state=&n=`. */
  threads(space: string, o?: { state?: "waiting" | "closed"; n?: number }): Promise<ThreadsList>;
  /** `GET /api/threads/<id>`. */
  thread(id: string): Promise<ThreadView>;
  /** `GET /api/spaces/<space>/projects`: the projects with their folder, for the owner's page only. */
  projects(space: string): Promise<Project[]>;
  /** `POST /api/spaces/<space>/projects { id, title, path }` (capability install): 409 ProjectPathTaken, 400 ProjectPathRefused. */
  addProject(space: string, p: ProjectAsk): Promise<Project>;
  /** `POST /api/spaces/<space>/projects/<project>/title { title }` (capability install). */
  renameProject(space: string, project: string, title: string): Promise<Project>;
  /** `GET /api/spaces/<space>/projects/<project>/context`: what the project's sessions share. */
  projectContext(space: string, project: string): Promise<ProjectContext>;
  /** `POST /api/spaces/<space>/projects/<project>/context` (capability install): 400 ContextRefused, ContextFileRefused, NoAgent. */
  setProjectContext(space: string, project: string, patch: ProjectContextPatch): Promise<ProjectContext>;
  /** `GET /api/spaces/<space>/projects/<project>/files?dir=`: one folder of the project, read only. */
  projectFolder(space: string, project: string, dir?: string): Promise<ProjectFolder>;
  /** `POST /api/spaces/<space>/projects/<project>/remove/plan`: what a project's removal does, read only. */
  removeProjectPlan(space: string, project: string): Promise<ProjectRemovePlan>;
  /** `POST /api/spaces/<space>/projects/<project>/remove { digest }` (capability install): the folder stays as it is. */
  removeProject(space: string, project: string, digest: string): Promise<ProjectRemoved>;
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
    documentPage: (space, q = {}) => call<Partial<DocumentPage>>("GET", `/api/spaces/${enc(space)}/documents${query({ ...q })}`)
      .then(r => ({ rows: r.rows ?? [], total: r.total ?? (r.rows ?? []).length, ...(r.next !== undefined ? { next: r.next } : {}), choices: { kinds: r.choices?.kinds ?? [], by: r.choices?.by ?? [] }, titles: r.titles ?? { kinds: {}, charts: {}, agents: {}, blocks: {} } })),
    document: (space, id) => call<DocumentView>("GET", `/api/spaces/${enc(space)}/documents/${enc(id)}`),
    threads: (space, t = {}) => call<ThreadsList>("GET", `/api/threads${query({ space, state: t.state, n: t.n })}`),
    thread: id => call<ThreadView>("GET", `/api/threads/${enc(id)}`),
    projects: space => call<{ projects: Project[] }>("GET", `/api/spaces/${enc(space)}/projects`).then(r => r.projects ?? []),
    addProject: (space, p) => call<{ project: Project }>("POST", `/api/spaces/${enc(space)}/projects`, { id: p.id, title: p.title, path: p.path }).then(r => r.project),
    renameProject: (space, project, title) => call<{ project: Project }>("POST", `/api/spaces/${enc(space)}/projects/${enc(project)}/title`, { title }).then(r => r.project),
    projectContext: (space, project) => call<{ context: ProjectContext }>("GET", `/api/spaces/${enc(space)}/projects/${enc(project)}/context`).then(r => r.context),
    setProjectContext: (space, project, patch) => call<{ context: ProjectContext }>("POST", `/api/spaces/${enc(space)}/projects/${enc(project)}/context`, patch).then(r => r.context),
    projectFolder: (space, project, dir = "") => call<ProjectFolder>("GET", `/api/spaces/${enc(space)}/projects/${enc(project)}/files${dir ? `?dir=${enc(dir)}` : ""}`).then(r => ({ ...r, entries: r.entries ?? [] })),
    removeProjectPlan: (space, project) => call<{ plan: ProjectRemovePlan }>("POST", `/api/spaces/${enc(space)}/projects/${enc(project)}/remove/plan`, {}).then(r => r.plan),
    removeProject: (space, project, digest) => call<{ removed: ProjectRemoved }>("POST", `/api/spaces/${enc(space)}/projects/${enc(project)}/remove`, { digest }).then(r => r.removed),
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
export interface InstanceTodo {
  step: string; title: Text; about: Text[];
  /** The chart and space of the step (`todo` of the document): the instance's own, or, for a connection it uses that
   *  needs a person (`connection` of the todo, `usedBy` of the connection), the chart that holds that step. */
  chart: string; space: string;
  /** The connection the todo is about (`connection` of the todo), when it has one. */
  connection?: string;
}
/** One instance of a space: its chart, the role it holds (`lead`, an author's word, or none: a member), its agents. */
export interface InstanceRow {
  chart: string; version: string; sync: SyncStatus; health: HealthStatus;
  /** The roles it holds in its space (`roles` of the document); empty: a member. */
  roles: string[];
  lead: boolean;
  /** The roles of the machine's main agent this instance gives the work of (`through` in the document's `roles`): its
   *  agent works as the main agent. Empty for every other instance. */
  through: string[];
  agents: InstanceAgent[];
  /** The document's todos of this instance, in its order; empty when there is none (or no `todo` was given). */
  todos: InstanceTodo[];
}
/** One project of a space (RFC 0029 §8): the document's fields (never a path) and its project instances. */
export interface ProjectRow extends SystemProject { instances: InstanceRow[] }
/** One space of the list: the document's fields, its instances (the lead first), and what waits (the queue's count). */
export interface SpaceRow {
  id: string; title: string; sync: SyncStatus; health: HealthStatus;
  /** Its instances of space scope; a project instance is under its project. */
  instances: InstanceRow[];
  /** Its projects, in the document's order, each with its instances. */
  projects: ProjectRow[];
  missing: { chart: string; role: string }[];
  /**
   * The machine's main agent when it holds the role lead of the space (`roles.lead.agent` is `main`, `default` only):
   * its title as the document names its object, its machine chart, and `through` the instance that gives it the work
   * of a lead (its directing is on), absent while none does.
   */
  mainLead?: { chart: string; title: Text; through?: string };
  /** The document's `idle`: a role an instance needs that the main agent holds without its work. */
  idle: { chart: string; role: string }[];
  /** The queue's `waiting.spaces[id]`; undefined when no queue was read. */
  waiting?: number;
  knowledge?: SystemSpace["knowledge"];
  /** `default` is never removed (alta-spaces-0.1 §7). */
  removable: boolean;
}
export interface SpacesView { spaces: SpaceRow[]; waiting?: number }

const agentId = (id: string) => id.split("/").slice(4).join("/") || id;

/** The instances of one space, from its releases: the lead first, then by chart. Without `project`, those of space
 *  scope; with it, the project instances of that project (they hold no role, RFC 0029 §3). */
export function spaceInstances(doc: Pick<SystemDocument, "releases" | "spaces"> & Partial<Pick<SystemDocument, "todo" | "connections">>, space: string, project?: string): InstanceRow[] {
  const s = doc.spaces.find(x => x.id === space);
  const rolesOf = (chart: string) => (project !== undefined ? [] : Object.entries(s?.roles ?? {}).filter(([, h]) => h.chart === chart).map(([r]) => r).sort());
  return doc.releases.filter((r: SystemRelease) => r.space === space && r.project === project).map(r => {
    const roles = rolesOf(r.chart);
    const titles = new Map(r.objects.map(o => [o.id, o.title] as const));
    // Its own todos, then those of a connection it uses (alta-system-1 §3b `usedBy`, §6 `connection`): a channel not
    // signed in breaks the instance, and its step is held by the chart that connects it.
    const me = `${space}/${r.chart}${project !== undefined ? `@${project}` : ""}`;
    const uses = new Set((doc.connections ?? []).filter(c => c.usedBy.includes(me)).map(c => c.id));
    const todos = (doc.todo ?? []).filter(x => (x.space === space && x.chart === r.chart) || (x.connection !== undefined && uses.has(x.connection)))
      .map(x => ({ step: x.step, title: x.title, chart: x.chart, space: x.space, ...(x.connection ? { connection: x.connection } : {}), about: (x.objects ?? []).flatMap(id => (titles.has(id) ? [titles.get(id)!] : [])) }));
    const through = Object.entries(s?.roles ?? {}).filter(([, h]) => h.through === r.chart).map(([x]) => x).sort();
    return {
      chart: r.chart, version: r.version, sync: r.sync, health: r.health, roles, lead: roles.includes(LEAD_ROLE), through,
      agents: r.objects.filter(o => o.kind === "agent").map(o => ({ id: agentId(o.id), title: o.title })),
      todos,
    };
  }).sort((a, b) => Number(b.lead) - Number(a.lead) || a.chart.localeCompare(b.chart));
}

/** The list of spaces: the document's order (`default` first), each with its instances and what waits in the queue. */
export function spacesView(doc: Pick<SystemDocument, "releases" | "spaces"> & Partial<Pick<SystemDocument, "todo" | "connections">>, queue?: Pick<Decisions, "waiting"> | null): SpacesView {
  return {
    ...(queue ? { waiting: queue.waiting.total } : {}),
    spaces: doc.spaces.map(s => ({
      id: s.id, title: s.title, sync: s.sync, health: s.health, instances: spaceInstances(doc, s.id), missing: s.missing ?? [], idle: s.idle ?? [],
      projects: (s.projects ?? []).map(p => ({ id: p.id, title: p.title, sync: p.sync, health: p.health, instances: spaceInstances(doc, s.id, p.id) })),
      ...mainLeadOf(doc, s),
      ...(queue ? { waiting: queue.waiting.spaces[s.id] ?? 0 } : {}), ...(s.knowledge ? { knowledge: s.knowledge } : {}),
      removable: s.id !== DEFAULT_SPACE,
    })),
  };
}

/** The main agent as the lead of a space, read from the document: its holder `main`, its object's title, `through`. */
function mainLeadOf(doc: Pick<SystemDocument, "releases">, s: SystemSpace): { mainLead?: SpaceRow["mainLead"] } {
  const h = s.roles?.[LEAD_ROLE];
  if (!h || h.agent !== MAIN_AGENT) return {};
  const rel = doc.releases.find(r => r.chart === h.chart && r.space === MACHINE_SCOPE);
  const title = rel?.objects.find(o => o.kind === "agent" && agentId(o.id) === MAIN_AGENT)?.title ?? { en: "Main agent", fr: "Agent principal" };
  return { mainLead: { chart: h.chart, title, ...(h.through ? { through: h.through } : {}) } };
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

/** An id proposed for a project from its title: the grammar and reserved words of a space id (RFC 0029 §2), unique in
 *  its space (`taken`: the ids of its projects). */
export const projectIdFrom = (title: string, taken: readonly string[] = []): string => spaceIdFrom(title, taken);

/** The id of a project instance (RFC 0029 §3): `<space>/<chart>@<project>`. */
export const projectInstanceId = (space: string, chart: string, project: string): string => `${space}/${chart}@${project}`;

/** The channel providers a group may use (`talk.provider`): the provider table's channels, with their names. */
export const channelProviders = (): { id: string; label: Text }[] =>
  PROVIDERS.filter(p => p.kind === "channel").map(p => ({ id: p.id, label: p.label as Text }));

/** A size in words: `812 B`, `4.7 KB`, `1.2 MB` (a comma in French). */
export function fileSize(bytes: number, lang: "en" | "fr" = "en"): string {
  const n = (x: number) => (lang === "fr" ? String(x).replace(".", ",") : String(x));
  if (bytes < 1024) return `${bytes} ${lang === "fr" ? "o" : "B"}`;
  if (bytes < 1024 * 1024) return `${n(Math.round(bytes / 102.4) / 10)} ${lang === "fr" ? "Ko" : "KB"}`;
  return `${n(Math.round(bytes / 1024 / 102.4) / 10)} ${lang === "fr" ? "Mo" : "MB"}`;
}

// The pages of spaces without a server (the static demo, the tests): the demo machine's example space, read only,
// from the same files a server started with --demo answers from: its document (content/demo/system.demo.json), its
// queue of decisions (content/demo/decisions.demo.json), its threads (content/demo/threads.demo.json) and the knowledge
// of the space `bakery` as the routes give it (content/demo/knowledge.demo.json, built by scripts/knowledge-demo.mjs),
// and its projects with their folder, as only GET /api/spaces/<space>/projects gives them (content/demo/projects.demo.json).
// Every gesture is refused as the demo server refuses it (403 `turned off`). Nothing talks to a server.
import system from "../../../../content/demo/system.demo.json";
import queue from "../../../../content/demo/decisions.demo.json";
import threadsFile from "../../../../content/demo/threads.demo.json";
import knowledge from "../../../../content/demo/knowledge.demo.json";
import projectsFile from "../../../../content/demo/projects.demo.json";
import type { SystemDocument } from "../../../../core/system/document";
import { queueOfSpace } from "../../../../core/decisions/queue";
import { AltaError } from "../client";
import { pageOf } from "../../../../core/knowledge/search";
import type { Decisions, DocumentPage, DocumentQuery, DocumentRow, DocumentView, KnowledgeTitles, Project, ProjectContext, ProjectFolderEntry, SpaceProfile, SpacesSource, Thread, ThreadView, ThreadsList } from "../flows/spaces";

/** The demo machine's queue of decisions, as `alta --demo` serves it. */
export const DEMO_DECISIONS = queue as unknown as Decisions;
/** The threads of the example space, newest first, and the words of their turns. */
export const DEMO_THREADS = threadsFile as unknown as { threads: Thread[]; turns: Record<string, ThreadView["turns"]> };
/** The knowledge of the example space as the routes answer it. */
export const DEMO_KNOWLEDGE = knowledge as unknown as { space: string; profile: SpaceProfile; rows: DocumentRow[]; documents: Record<string, Omit<DocumentView, "titles">> };
const NO_TITLES: KnowledgeTitles = { kinds: {}, charts: {}, agents: {}, blocks: {} };
/** The projects of the example space, with their folder (RFC 0029 §2). */
export const DEMO_PROJECTS = projectsFile as unknown as {
  space: string; projects: Project[];
  /** Each project's context (RFC 0042), its instructions in both languages. */
  contexts: Record<string, { instructions?: { en: string; fr: string }; files?: ProjectContext["files"]; agents?: string[] }>;
  /** What each folder of each project holds. */
  folders: Record<string, Record<string, ProjectFolderEntry[]>>;
};
/** The example space's id. */
export const DEMO_SPACE = "bakery";

export function spacesDemo(o: { delay?: number; lang?: () => "en" | "fr" } = {}): SpacesSource {
  // The contexts of the example's projects, kept in memory: the owner's changes are played, and gone with the page.
  const contexts = new Map<string, ProjectContext>();
  const contextOf = (space: string, project: string): ProjectContext => {
    if (space !== DEMO_PROJECTS.space || !DEMO_PROJECTS.projects.some(p => p.id === project)) throw new AltaError(404, `no project ${project} in ${space}`);
    let c = contexts.get(project);
    if (!c) {
      const d = DEMO_PROJECTS.contexts[project] ?? {};
      c = { instructions: d.instructions?.[o.lang?.() ?? "en"] ?? "", files: structuredClone(d.files ?? []), agents: [...(d.agents ?? [])] };
      contexts.set(project, c);
    }
    return c;
  };
  const sizeOf = (project: string, path: string) => {
    const at = path.lastIndexOf("/");
    return (DEMO_PROJECTS.folders[project]?.[at < 0 ? "" : path.slice(0, at)] ?? []).find(e => e.kind === "file" && e.name === path.slice(at + 1))?.size;
  };
  const wait = <T>(x: () => T) => new Promise<T>((ok, ko) => setTimeout(() => { try { ok(structuredClone(x())); } catch (e) { ko(e); } }, o.delay ?? 0));
  const off = () => Promise.reject(new AltaError(403, "turned off"));
  const noSpace = (space: string) => { throw new AltaError(404, `no space ${space} on this machine`); };
  const known = (space: string) => (system as unknown as SystemDocument).spaces.some(s => s.id === space);
  // One page of the example space's documents, as GET …/documents answers it (its filters, `n` and `from`).
  const demoPage = (space: string, q: DocumentQuery): DocumentPage => {
    if (space !== DEMO_KNOWLEDGE.space) return known(space) ? { rows: [], total: 0, choices: { kinds: [], by: [] }, titles: NO_TITLES } : noSpace(space);
    const all = DEMO_KNOWLEDGE.rows;
    const found = all.filter(r => (!q.kind || r.kind === q.kind) && (!q.about || (r.about ?? []).includes(q.about)) && (q.status ? r.status === q.status : r.status !== "replaced")
      && (!q.by || r.by === q.by) && (!q.thread || r.thread === q.thread)
      && (!q.q || `${r.title} ${r.excerpt}`.toLowerCase().includes(q.q.toLowerCase())));
    const sorted = (xs: string[]) => [...new Set(xs)].sort();
    return { ...pageOf(found, q), choices: { kinds: sorted(all.map(r => r.kind)), by: sorted(all.map(r => r.by)) }, titles: DEMO_KNOWLEDGE.profile.titles };
  };
  return {
    system: () => wait(() => ({ ...(system as unknown as SystemDocument), at: new Date().toISOString() })),
    // Filtered by the server's own function, as GET /api/decisions?space= does.
    decisions: space => wait(() => (space === undefined ? DEMO_DECISIONS : queueOfSpace(DEMO_DECISIONS, space))),
    add: off, rename: off, talk: off, removePlan: off, remove: off,
    // Each project with its context as it is now (the owner's changes of this page included).
    projects: space => wait(() => (space === DEMO_PROJECTS.space ? DEMO_PROJECTS.projects.map(p => {
      const c = contextOf(space, p.id);
      const { context: _c, ...rest } = p;
      const context = { ...(c.instructions ? { instructions: c.instructions } : {}), ...(c.files.length ? { files: c.files.map(f => f.path) } : {}), ...(c.agents.length ? { agents: c.agents } : {}) };
      return Object.keys(context).length ? { ...rest, context } : rest;
    }) : known(space) ? [] : noSpace(space))),
    projectContext: (space, project) => wait(() => contextOf(space, project)),
    setProjectContext: (space, project, patch) => wait(() => {
      const c = contextOf(space, project);
      if (patch.instructions !== undefined) c.instructions = patch.instructions.trim();
      if (patch.files !== undefined) c.files = patch.files.map(path => { const size = sizeOf(project, path); return size === undefined ? { path, missing: true } : { path, size }; });
      if (patch.agents !== undefined) c.agents = [...patch.agents];
      return c;
    }),
    projectFolder: (space, project, dir = "") => wait(() => { contextOf(space, project); return { dir, entries: DEMO_PROJECTS.folders[project]?.[dir] ?? [] }; }),
    addProject: off, renameProject: off, removeProjectPlan: off, removeProject: off,
    profile: space => wait(() => (space === DEMO_KNOWLEDGE.space ? DEMO_KNOWLEDGE.profile : known(space) ? { space, blocks: {}, titles: NO_TITLES } : noSpace(space))),
    documents: (space, q = {}) => wait(() => demoPage(space, q).rows),
    documentPage: (space, q = {}) => wait(() => demoPage(space, q)),
    document: (space, id) => wait(() => {
      const d = space === DEMO_KNOWLEDGE.space ? DEMO_KNOWLEDGE.documents[id] : undefined;
      if (!d) throw new AltaError(404, `no document ${id}`, undefined, "NoDocument");
      return { ...d, titles: DEMO_KNOWLEDGE.profile.titles };
    }),
    threads: (space, t = {}): Promise<ThreadsList> => wait(() => {
      const all = DEMO_THREADS.threads.filter(x => x.space === space);
      const today = new Date().toISOString().slice(0, 10);
      return {
        threads: all.filter(x => !t.state || x.state === t.state).slice(0, t.n ?? 50),
        counts: { waiting: all.filter(x => x.state === "waiting").length, today: all.filter(x => x.opened.startsWith(today)).length, stopped: 0, paused: false },
      };
    }),
    thread: id => wait(() => {
      const thread = DEMO_THREADS.threads.find(x => x.id === id);
      if (!thread) throw new AltaError(404, "unknown thread");
      return { thread, turns: DEMO_THREADS.turns[id] ?? [] };
    }),
    mode: () => "demo",
  };
}

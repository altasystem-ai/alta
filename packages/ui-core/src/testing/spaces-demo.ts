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
import type { Decisions, DocumentRow, DocumentView, Project, SpaceProfile, SpacesSource, Thread, ThreadView, ThreadsList } from "../flows/spaces";

/** The demo machine's queue of decisions, as `alta --demo` serves it. */
export const DEMO_DECISIONS = queue as unknown as Decisions;
/** The threads of the example space, newest first, and the words of their turns. */
export const DEMO_THREADS = threadsFile as unknown as { threads: Thread[]; turns: Record<string, ThreadView["turns"]> };
/** The knowledge of the example space as the routes answer it. */
export const DEMO_KNOWLEDGE = knowledge as unknown as { space: string; profile: SpaceProfile; rows: DocumentRow[]; documents: Record<string, DocumentView> };
/** The projects of the example space, with their folder (RFC 0029 §2). */
export const DEMO_PROJECTS = projectsFile as unknown as { space: string; projects: Project[] };
/** The example space's id. */
export const DEMO_SPACE = "bakery";

export function spacesDemo(o: { delay?: number } = {}): SpacesSource {
  const wait = <T>(x: () => T) => new Promise<T>((ok, ko) => setTimeout(() => { try { ok(structuredClone(x())); } catch (e) { ko(e); } }, o.delay ?? 0));
  const off = () => Promise.reject(new AltaError(403, "turned off"));
  const noSpace = (space: string) => { throw new AltaError(404, `no space ${space} on this machine`); };
  const known = (space: string) => (system as unknown as SystemDocument).spaces.some(s => s.id === space);
  return {
    system: () => wait(() => ({ ...(system as unknown as SystemDocument), at: new Date().toISOString() })),
    // Filtered by the server's own function, as GET /api/decisions?space= does.
    decisions: space => wait(() => (space === undefined ? DEMO_DECISIONS : queueOfSpace(DEMO_DECISIONS, space))),
    add: off, rename: off, talk: off, channel: off, removePlan: off, remove: off,
    projects: space => wait(() => (space === DEMO_PROJECTS.space ? DEMO_PROJECTS.projects : known(space) ? [] : noSpace(space))),
    addProject: off, renameProject: off, removeProjectPlan: off, removeProject: off,
    profile: space => wait(() => (space === DEMO_KNOWLEDGE.space ? DEMO_KNOWLEDGE.profile : known(space) ? { space, blocks: {} } : noSpace(space))),
    documents: (space, q = {}) => wait(() => (space === DEMO_KNOWLEDGE.space
      ? DEMO_KNOWLEDGE.rows.filter(r => (!q.kind || r.kind === q.kind) && (!q.about || (r.about ?? []).includes(q.about)) && (!q.status || r.status === q.status)
        && (!q.by || r.by === q.by) && (!q.thread || r.thread === q.thread)
        && (!q.q || `${r.title} ${r.excerpt}`.toLowerCase().includes(q.q.toLowerCase()))).slice(0, q.n ?? 50)
      : known(space) ? [] : noSpace(space))),
    document: (space, id) => wait(() => {
      const d = space === DEMO_KNOWLEDGE.space ? DEMO_KNOWLEDGE.documents[id] : undefined;
      if (!d) throw new AltaError(404, `no document ${id}`, undefined, "NoDocument");
      return d;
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

// Two route files serve paths under /api/spaces/ (server/routes/index.mjs): spaces.mjs (make, rename, remove a space,
// RFC 0020 §3) and knowledge.mjs (its profile and documents, RFC 0021 §9). The server takes the first route of its
// table that matches a request's method and path: no route of one file may shadow a route of the other. One test per
// path and method, each with space ids and keys that are the other file's literal words. A space's projects
// (RFC 0029 §2) are spaces.mjs's.
import { beforeAll, describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";

const env = sandboxEnv();
Object.assign(process.env, env);

type Route = { method: string; path: string; prefix?: boolean; handler: unknown };
let table: (Route & { match: (p: string) => Record<string, string> | null })[] = [];
let spaces: Route[] = [], knowledge: Route[] = [];

// Words the other file uses as a literal segment: a space, a key, a chart or an id named so must still reach its route.
const TRICKY = ["title", "talk", "remove", "plan", "profile", "documents", "files", "reindex", "projects"];
const SAMPLES: Record<string, string[]> = {
  space: ["atelier-nord", ...TRICKY],
  project: ["site", ...TRICKY],
  key: ["offer", ...TRICKY],
  chart: ["social-posts", ...TRICKY],
  block: ["budget", ...TRICKY],
  id: ["doc-2026-12-14-001", ...TRICKY],
  name: ["brand.pdf", ...TRICKY],
};

/** Every concrete path a route serves with the sample words of each parameter (one parameter varied at a time). */
function pathsOf(path: string): string[] {
  const names = [...path.matchAll(/:([a-zA-Z]+)/g)].map(m => m[1]);
  const base = (over: Record<string, string> = {}) => path.replace(/:([a-zA-Z]+)/g, (_, n) => over[n] ?? SAMPLES[n]?.[0] ?? "x");
  // A prefix route takes what follows it: the file names.
  if (path.endsWith("/")) return names.flatMap(n => (SAMPLES[n] ?? ["x"]).flatMap(w => SAMPLES.name!.map(f => base({ [n]: w }) + f)));
  const out = new Set([base()]);
  for (const n of names) for (const w of SAMPLES[n] ?? ["x"]) out.add(base({ [n]: w }));
  return [...out];
}

beforeAll(async () => {
  const { buildRoutes } = await import("../server/routes/index.mjs" as any);
  const { matcher } = await import("../server/http.mjs" as any);
  table = (await buildRoutes()).map((r: Route) => ({ ...r, match: matcher(r.path, r.prefix) }));
  spaces = (await import("../server/routes/spaces.mjs" as any)).default;
  knowledge = (await import("../server/routes/knowledge.mjs" as any)).default;
}, 60000);

/** The route the server would take for this method and path: the first of its table that matches. */
const first = (method: string, path: string) => table.find(r => r.method === method && r.match(path));

describe("the routes under /api/spaces/ never shadow each other", () => {
  it("both files are in the table, and every route of theirs is under /api/spaces", () => {
    expect(spaces.length).toBe(13);
    expect(knowledge.length).toBe(9);
    for (const r of [...spaces, ...knowledge]) expect(r.path.startsWith("/api/spaces")).toBe(true);
  });

  const cases: [string, string, string][] = [
    ["spaces.mjs", "POST", "/api/spaces"],
    ["spaces.mjs", "POST", "/api/spaces/:space/title"],
    ["spaces.mjs", "POST", "/api/spaces/:space/talk"],
    ["spaces.mjs", "POST", "/api/spaces/:space/remove/plan"],
    ["spaces.mjs", "POST", "/api/spaces/:space/remove"],
    ["spaces.mjs", "GET", "/api/spaces/:space/projects"],
    ["spaces.mjs", "POST", "/api/spaces/:space/projects"],
    ["spaces.mjs", "GET", "/api/spaces/:space/projects/:project/context"],
    ["spaces.mjs", "POST", "/api/spaces/:space/projects/:project/context"],
    ["spaces.mjs", "GET", "/api/spaces/:space/projects/:project/files"],
    ["spaces.mjs", "POST", "/api/spaces/:space/projects/:project/title"],
    ["spaces.mjs", "POST", "/api/spaces/:space/projects/:project/remove/plan"],
    ["spaces.mjs", "POST", "/api/spaces/:space/projects/:project/remove"],
    ["knowledge.mjs", "GET", "/api/spaces/:space/profile"],
    ["knowledge.mjs", "POST", "/api/spaces/:space/profile/:key"],
    ["knowledge.mjs", "POST", "/api/spaces/:space/profile/:chart/:block"],
    ["knowledge.mjs", "GET", "/api/spaces/:space/documents"],
    ["knowledge.mjs", "GET", "/api/spaces/:space/documents/:id"],
    ["knowledge.mjs", "POST", "/api/spaces/:space/documents"],
    ["knowledge.mjs", "PUT", "/api/spaces/:space/files/"],
    ["knowledge.mjs", "POST", "/api/spaces/:space/documents/:id"],
    ["knowledge.mjs", "POST", "/api/spaces/:space/reindex"],
  ];
  for (const [file, method, path] of cases) {
    it(`${method} ${path} reaches its route of ${file}`, () => {
      const own = (file === "spaces.mjs" ? spaces : knowledge).find(r => r.method === method && r.path === path);
      expect(own, `${method} ${path} is a route of ${file}`).toBeDefined();
      for (const p of pathsOf(path)) {
        const got = first(method, p);
        expect(got?.handler === own!.handler, `${method} ${p} is served by ${got ? `${got.method} ${got.path}` : "no route"}, not ${path} of ${file}`).toBe(true);
      }
    });
  }

  it("every route of the two files is one of the cases above", () => {
    const listed = new Set(cases.map(([, m, p]) => `${m} ${p}`));
    for (const r of [...spaces, ...knowledge]) expect(listed.has(`${r.method} ${r.path}`), `${r.method} ${r.path}`).toBe(true);
  });

  it("a path neither file serves answers no route of theirs", () => {
    for (const [m, p] of [["GET", "/api/spaces/atelier-nord"], ["POST", "/api/spaces/atelier-nord/profile/a/b/c"], ["GET", "/api/spaces/atelier-nord/remove"]] as const) {
      const got = first(m, p);
      expect(!!got && [...spaces, ...knowledge].some(r => r.handler === got.handler), `${m} ${p}`).toBe(false);
    }
  });
});


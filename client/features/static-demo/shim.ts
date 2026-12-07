// The server of the static demo, inside the page (lot DM). The static build (scripts/demo-build.mjs) has no server:
// every call of the client to /api/* is answered here, before any request leaves. Reads come from the demo's own
// files (demo-data/*.json, written by the build next to index.html); the save stays in this browser (api.ts falls
// back to localStorage when /api/save does not answer); every write is refused; a call to another origin is refused.
// Nothing here touches the DOM, so the routing is tested in Node (tests/static-demo.test.ts).

/** What the shim does with one call: serve a file of the demo, answer in place, or let it through (own files). */
export type Route =
  | { kind: "file"; file: string }
  | { kind: "answer"; status: number; body: Record<string, unknown> }
  | { kind: "pass" };

/** The data files of the demo, relative to index.html. */
export const DATA = { world: "demo-data/world.json", game: "demo-data/game.json", system: "demo-data/system.json" } as const;

/** Where one call goes. `url` is absolute; `origin` is the demo's own. */
export function route(method: string, url: string, origin: string): Route {
  let u: URL;
  try { u = new URL(url); } catch { return { kind: "answer", status: 400, body: { error: "static demo: bad address" } }; }
  if (u.origin !== origin) return { kind: "answer", status: 403, body: { error: "static demo: nothing leaves this page", staticDemo: true } };
  const m = method.toUpperCase();
  // The API may sit under a sub-path when the demo is deployed in a folder; only the /api/ segment counts.
  const at = u.pathname.indexOf("/api/");
  if (at < 0) return m === "GET" || m === "HEAD" ? { kind: "pass" } : { kind: "answer", status: 405, body: { error: "static demo: files only" } };
  const path = u.pathname.slice(at);
  if (m !== "GET") return { kind: "answer", status: 403, body: { error: "static demo: nothing is written", staticDemo: true } };
  if (path === "/api/world") return { kind: "file", file: DATA.world };
  if (path === "/api/game") return { kind: "file", file: DATA.game };
  if (path === "/api/system") return { kind: "file", file: DATA.system };
  // 404 on the save: the client keeps it in this browser (app/api.ts).
  if (path === "/api/save") return { kind: "answer", status: 404, body: { error: "static demo: the save stays in this browser", staticDemo: true } };
  return { kind: "answer", status: 404, body: { error: "not in the static demo", staticDemo: true } };
}

/** What the shim saw: every call answered in place (a refused write shows here). Read by the e2e test. */
export interface Journal { calls: { method: string; path: string; status: number }[]; refused: string[] }

/** Puts the shim in front of window.fetch. `base`: the folder of index.html. Data files are read once. */
export function install(win: { fetch: typeof fetch; location: { origin: string } }, base: string): Journal {
  const real = win.fetch.bind(win);
  const journal: Journal = { calls: [], refused: [] };
  const cache = new Map<string, Promise<string>>();
  const json = (status: number, text: string) => new Response(text, { status, headers: { "Content-Type": "application/json" } });
  win.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? new URL(input, base).href : input instanceof URL ? input.href : input.url;
    const method = init?.method ?? (typeof input === "object" && "method" in input ? input.method : "GET");
    const r = route(method, url, win.location.origin);
    if (r.kind === "pass") return real(input, init);
    const path = new URL(url).pathname;
    if (r.kind === "answer") {
      journal.calls.push({ method, path, status: r.status });
      if (r.status === 403) journal.refused.push(`${method} ${url}`);
      return json(r.status, JSON.stringify(r.body));
    }
    const file = new URL(r.file, base).href;
    if (!cache.has(file)) cache.set(file, real(file).then(x => { if (!x.ok) throw new Error(`${r.file}: ${x.status}`); return x.text(); }));
    try {
      const text = await cache.get(file)!;
      journal.calls.push({ method, path, status: 200 });
      return json(200, text);
    } catch {
      cache.delete(file);
      journal.calls.push({ method, path, status: 503 });
      return json(503, JSON.stringify({ error: `static demo: ${r.file} is missing` }));
    }
  };
  return journal;
}

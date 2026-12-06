// A plain static file server for the static demo (lot DM), on 127.0.0.1 and a free port: what any static host does,
// and nothing more (no /api, no rewrite). Used by the capture script and tests/e2e/static-demo.spec.ts.

import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize, resolve, sep } from "node:path";

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8",
  ".mp4": "video/mp4", ".webm": "video/webm" };

/** Serves `dir`. Resolves to { base, hits, close }; `hits` lists every path asked, with its status. */
export function serve(dir, port = 0) {
  const root = resolve(dir);
  const hits = [];
  const server = createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    let path = normalize(decodeURIComponent(url.pathname));
    if (path.endsWith("/")) path += "index.html";
    const file = join(root, path);
    const ok = (file === root || file.startsWith(root + sep)) && req.method === "GET" && existsSync(file) && statSync(file).isFile();
    hits.push({ method: req.method, path: url.pathname, status: ok ? 200 : 404 });
    if (!ok) { res.writeHead(404, { "Content-Type": "text/plain" }); res.end("not found"); return; }
    res.writeHead(200, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream", "Cache-Control": "no-store" });
    res.end(readFileSync(file));
  });
  return new Promise((ok, ko) => {
    server.once("error", ko);
    server.listen(port, "127.0.0.1", () => {
      const a = server.address();
      ok({ base: `http://127.0.0.1:${a.port}`, hits, close: () => new Promise(r => server.close(() => r())) });
    });
  });
}

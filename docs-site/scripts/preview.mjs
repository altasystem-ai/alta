#!/usr/bin/env node
// Serves the assembled documentation (docs-site/.vitepress/dist, written by `npm run docs:build`) on this machine, as
// the host serves it: one origin for every space, so the product switcher and the links between spaces work. Clean
// addresses (/charts/quickstart -> charts/quickstart.html), the 301/302 lines of _redirects, and the 404 page of the
// space an address belongs to. Listens on 127.0.0.1 only. `npm run docs:preview [-- --port 4173]`.
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { OUT } from "./build.mjs";
import { SPACES, spaceOfPath } from "./sites.mjs";

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".json": "application/json", ".md": "text/markdown; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml", ".woff2": "font/woff2", ".woff": "font/woff" };

/** The redirects of the site: [from, to, status], `*` and :splat as the host reads them. */
const rules = root => (existsSync(join(root, "_redirects")) ? readFileSync(join(root, "_redirects"), "utf8") : "").split("\n")
  .map(l => l.trim()).filter(l => l && !l.startsWith("#")).map(l => l.split(/\s+/)).filter(r => r.length >= 2).map(([from, to, code = "302"]) => [from, to, Number(code)]);

function redirect(root, path) {
  for (const [from, to, code] of rules(root)) {
    if (from.endsWith("*") ? path.startsWith(from.slice(0, -1)) : path === from || path === `${from}/`) return [to.replace(":splat", from.endsWith("*") ? path.slice(from.length - 1) : ""), code];
  }
  return undefined;
}

/** The file of a path, inside the site only. */
function fileOf(root, path) {
  const safe = normalize(decodeURIComponent(path)).replace(/^(\.\.[/\\])+/, "");
  for (const c of [safe, `${safe}.html`, join(safe, "index.html")]) {
    const f = join(root, c);
    if (!f.startsWith(root + sep) && f !== root) continue;
    if (existsSync(f) && statSync(f).isFile()) return f;
  }
  return undefined;
}

/** Serves `root` (the assembled site) on 127.0.0.1:`port`; returns the server. */
export function start({ port = 4173, root = OUT, quiet = false } = {}) {
  if (!existsSync(join(root, "index.html"))) throw new Error("No assembled site: run npm run docs:build first.");
  const server = createServer((req, res) => {
    const path = new URL(req.url ?? "/", "http://localhost").pathname;
    const r = redirect(root, path);
    if (r) { res.writeHead(r[1], { Location: r[0] }); res.end(); return; }
    let file = fileOf(root, path), status = 200;
    if (!file) { status = 404; file = join(root, spaceOfPath(path).base, "404.html"); }
    if (!existsSync(file)) { res.writeHead(404, { "Content-Type": "text/plain" }); res.end("Not found"); return; }
    res.writeHead(status, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream" });
    createReadStream(file).pipe(res);
  });
  server.listen(port, "127.0.0.1", () => quiet || console.log(`docs: the assembled site at http://127.0.0.1:${port}/ (spaces: ${SPACES.map(s => s.base).join(" ")})`));
  return server;
}

const i = process.argv.indexOf("--port");
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) start({ port: i > 0 ? Number(process.argv[i + 1]) : 4173 });

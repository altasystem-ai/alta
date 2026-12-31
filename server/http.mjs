// HTTP of the game server, with the security model of Alta's onboarding server.py: exact Host, a random token sent
// back as a header on every API call (local mode) or a header signed by the gateway on every request (hosted mode,
// lib/mode.mjs), exact Origin for every POST and PUT and a JSON body for every POST, a bounded body, a strict CSP; Alta
// OS's page (desktop/ui-dist, or the folder given with --ui) served as static files at `/`, and each app's page under
// /apps/<app id>/ (lib/apps.mjs, rfcs/0017). POST /mcp is Alta's own MCP server for the agents (alta-mcp/server.mjs):
// loopback only, with an instance's token, never the page's.

import { randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync, statSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { STATIC } from "./lib/paths.mjs";
import { appFile } from "./lib/apps.mjs";
import { CAPS, turnedOff } from "./lib/caps.mjs";
import { HOSTED, hostOk, originOk, signedOk } from "./lib/mode.mjs";
import { inngestBase } from "./flows/inngest.mjs";
import { DEMO } from "./lib/args.mjs";
import { MCP_PATH, mcpHandler } from "./alta-mcp/server.mjs";
import { core } from "./lib/core.mjs";
import { FRAME_PATH } from "./dashboards/store.mjs";
import { dashboards } from "./dashboards/index.mjs";
import { deviceRequest, isDeviceHost } from "./devices/index.mjs";

const { DASHBOARD_CSP } = await core("dashboards/dashboard.ts");

export const TOKEN = process.env.ALTA_TOKEN ?? randomBytes(24).toString("base64url");

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".ico": "image/x-icon",
  ".mp4": "video/mp4", ".webm": "video/webm" };

/**
 * The origins a page of this server may show in a frame besides its own: the engines' own interfaces, as this server
 * was configured with them (the flows' Inngest, INNGEST_BASE_URL, default http://127.0.0.1:8288), so a page can embed
 * `engines[].dashboard` and `RunDetail.dashboard` (docs/standards/alta-flow-0.1.md §12). Never an origin from a
 * request or a file: only http(s) origins of the server's own settings, read when the server starts.
 */
export function frameOrigins(bases = [inngestBase()]) {
  const out = [];
  for (const b of bases) {
    try { const u = new URL(b); if ((u.protocol === "http:" || u.protocol === "https:") && !out.includes(u.origin)) out.push(u.origin); } catch { /* not a URL: left out */ }
  }
  return out;
}
/** The server's Content-Security-Policy. `data:` media: a chart's sound preview, read with the token and played from a data address. */
export const cspOf = (frames = frameOrigins()) =>
  `default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' data:; connect-src 'self'; font-src 'self'; frame-src ${["'self'", ...frames].join(" ")}; frame-ancestors 'self'; base-uri 'none'; form-action 'none'`;
const CSP = cspOf();

/**
 * Answers `code` with `body`: a Buffer or a string as is, any other value as JSON.
 * @param {import("node:http").ServerResponse} res
 * @param {number} code
 * @param {unknown} [body]
 * @param {string} [type]
 */
export function send(res, code, body = "", type = "application/json") {
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(typeof body === "string" ? body : JSON.stringify(body));
  res.writeHead(code, {
    "Content-Type": type, "Content-Length": buf.length, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": CSP,
  });
  res.end(buf);
}

function tokenOk(req) {
  const got = Buffer.from(String(req.headers["x-alta-token"] ?? ""));
  const want = Buffer.from(TOKEN);
  return got.length === want.length && timingSafeEqual(got, want);
}

export async function readBody(req, limit = 64 * 1024) {
  let size = 0; const parts = [];
  for await (const c of req) { size += c.length; if (size > limit) throw Object.assign(new Error("too large"), { status: 413 }); parts.push(c); }
  let body;
  try { body = JSON.parse(Buffer.concat(parts).toString("utf8") || "{}"); } catch { throw Object.assign(new Error("bad json"), { status: 400 }); }
  // Every route reads an object: null, an array, a number or a string is a bad request, never a 500.
  if (body === null || typeof body !== "object" || Array.isArray(body)) throw Object.assign(new Error("not an object"), { status: 400 });
  return body;
}

/** A route path ("/api/runs/:id", or a prefix) as a matcher returning its parameters, or null. */
export function matcher(path, prefix = false) {
  const names = [];
  const re = new RegExp("^" + path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/:([a-zA-Z]+)/g, (_, n) => { names.push(n); return "([A-Za-z0-9._-]{1,120})"; }) + (prefix ? "" : "$"));
  return pathname => { const m = re.exec(pathname); return m ? Object.fromEntries(names.map((n, i) => [n, m[i + 1]])) : null; };
}

/**
 * The request handler. `routes`: [{ method, path, prefix?, cap?, handler(req, res, url, params) }], matched in order,
 * after the common checks. A route whose capability is off answers 403; an API path that no route takes answers 404.
 */
export function handler(routes) {
  const table = routes.map(r => ({ ...r, match: matcher(r.path, r.prefix) }));
  const altaMcp = mcpHandler();
  return async (req, res) => {
    try {
      // A paired device (alta-devices-0.1): its own host, its own closed list of paths, its own token; first, so that
      // nothing below, the MCP server included, answers there.
      if (isDeviceHost(req.headers.host)) return await deviceRequest(req, res, { send, readBody });
      // Alta's own MCP server (RFC 0020 §6): the runtime's agents, on the loopback, with an instance's token; its own
      // checks (alta-mcp/server.mjs), never the page's token. A demo server serves none.
      if (String(req.url ?? "").split("?")[0] === MCP_PATH) return DEMO ? send(res, 403, { error: "demo" }) : await altaMcp(req, res);
      if (!hostOk(req.headers.host)) return send(res, 403, { error: "host" });
      // Hosted: nothing is served without the gateway's signature, static files included.
      if (HOSTED && !signedOk(req)) return send(res, 403, { error: "gateway" });
      const url = new URL(req.url, `http://${req.headers.host}`);
      if (url.pathname.startsWith("/api/")) {
        if (!HOSTED && !tokenOk(req)) return send(res, 403, { error: "token" });
        if (req.method === "POST" || req.method === "PUT") {
          if (!originOk(String(req.headers.origin ?? ""), req.headers.host)) return send(res, 403, { error: "origin" });
          // A PUT carries a file as it is (a flow's upload): any type; it needs the token and a preflight anyway.
          if (req.method === "POST" && !String(req.headers["content-type"] ?? "").startsWith("application/json")) return send(res, 415, { error: "type" });
        }
        for (const r of table) {
          if (r.method !== req.method) continue;
          const params = r.match(url.pathname);
          if (!params) continue;
          if (r.cap && !CAPS[r.cap]) return send(res, 403, turnedOff(r.cap));
          return await r.handler(req, res, url, params);
        }
        return send(res, 404, { error: "not found" });
      }
      if (req.method !== "GET") return send(res, 405, "");
      // A dashboard an agent made (alta-dashboard-0.1), for a frame: its page alone, under its own policy, never the
      // server's. The path's key opens that one page; anything else answers 404.
      if (url.pathname.startsWith("/dashboards/")) {
        const m = FRAME_PATH.exec(url.pathname);
        const page = m ? (await dashboards()).page(m[1], m[2], m[3]) : null;
        if (!page) return send(res, 404, "not found", "text/plain");
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Content-Length": page.length, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer",
          "X-Content-Type-Options": "nosniff", "Content-Security-Policy": DASHBOARD_CSP });
        return res.end(page);
      }
      // An app's page (rfcs/0017): the static files of its view, same origin, same checks.
      if (url.pathname === "/apps" || url.pathname.startsWith("/apps/")) {
        const r = appFile(url.pathname);
        if (r.redirect) { res.writeHead(302, { Location: r.redirect + url.search, "Cache-Control": "no-store", "Content-Security-Policy": CSP }); return res.end(); }
        if (r.status) return send(res, r.status, "not found", "text/plain");
        if (!existsSync(r.file) || !statSync(r.file).isFile()) return send(res, 404, "not found", "text/plain");
        return send(res, 200, await readFile(r.file), TYPES[extname(r.file)] ?? "application/octet-stream");
      }
      let decoded;
      try { decoded = decodeURIComponent(url.pathname); } catch { return send(res, 400, "bad path", "text/plain"); }
      let path = normalize(decoded).replace(/^(\.\.[/\\])+/, "");
      if (path === "/" || path === "") path = "/index.html";
      const file = join(STATIC, path);
      if (!file.startsWith(STATIC + sep)) return send(res, 403, "");
      if (!existsSync(file) || !statSync(file).isFile()) return send(res, 404, "not found", "text/plain");
      return send(res, 200, await readFile(file), TYPES[extname(file)] ?? "application/octet-stream");
    } catch (e) {
      if (e?.status === 413 || e?.status === 400) return send(res, e.status, { error: e.message });
      return send(res, 500, { error: "server error" });
    }
  };
}

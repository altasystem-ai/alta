// Alta's own MCP server (RFC 0020 §6): the tools Alta serves to agents (the events, the knowledge of RFC 0021, the
// threads of RFC 0023), over MCP's streamable HTTP, at POST /mcp of the owner's server, on the loopback only. One
// registration per instance (alta.connect, connect.mjs), each with a token of its own: the token tells the server the
// space and the chart of the call (tokens.mjs), so no tool takes a space or a chart and no call can name another space.
//
//   POST /mcp     one JSON-RPC message (no batch) → its answer as application/json; a notification → 202
//   GET, DELETE   405: the server sends no stream and keeps no session: a request is answered with or without an
//                 `initialize` before it, so an agent already connected goes on after a restart or a change of its tools
//
// Checks before any message is read: the peer is on the loopback and the Host is the loopback address of the port the
// server listens on (no other machine, no DNS rebinding), no Origin (a web page never calls it), `Authorization: Bearer
// <token>` of an instance whose chart is installed (else 401), a JSON body of 1 MiB at most. Then the MCP core
// (server/lib/mcp.mjs) checks every argument against the tool's schema and cleans every string that leaves of secrets.
// A tool is listed and answers only when an agent of the instance allows it; `as` is checked (as.mjs). Nothing of the
// token is logged or answered.

import { HOME } from "../lib/paths.mjs";
import { createServer, ToolError } from "../lib/mcp.mjs";
import { resolveAgent } from "./as.mjs";
import { instanceChart, instanceId, agentsAllowing } from "./instance.mjs";
import { tools as buildTools } from "./loader.mjs";
import { instanceOfToken } from "./tokens.mjs";

export const MCP_PATH = "/mcp";
export const MAX_BODY = 1024 * 1024;
const LOOPBACK = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);

function answer(res, code, body, headers = {}) {
  const buf = Buffer.from(body === undefined ? "" : typeof body === "string" ? body : JSON.stringify(body));
  res.writeHead(code, { ...(buf.length ? { "Content-Type": "application/json" } : {}), "Content-Length": buf.length, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...headers });
  res.end(buf);
}

async function readJson(req) {
  let size = 0; const parts = [];
  for await (const c of req) { size += c.length; if (size > MAX_BODY) throw Object.assign(new Error("too large"), { status: 413 }); parts.push(c); }
  try { return JSON.parse(Buffer.concat(parts).toString("utf8")); } catch { throw Object.assign(new Error("not JSON"), { status: 400 }); }
}

/** The bearer token of a request, or null. */
function bearer(req) {
  const m = /^Bearer ([A-Za-z0-9_-]{32,128})$/.exec(String(req.headers.authorization ?? ""));
  return m ? m[1] : null;
}

/** Is the request from this machine, to this server's own loopback address? */
export function fromLoopback(req) {
  if (!LOOPBACK.has(String(req.socket?.remoteAddress ?? ""))) return false;
  const port = req.socket?.localPort;
  return [`127.0.0.1:${port}`, `localhost:${port}`, `[::1]:${port}`].includes(String(req.headers.host ?? ""));
}

const words = "The tools of this machine's owner for this agent's chart: say an event, read and write what its space knows, talk to the other agents of its space. Facts only in an event; never the words of a message, the content of a file or a secret.";

/**
 * The request handler of /mcp. `home`: the machine's home (tests); `tools`: () => Promise of the tools (loader.mjs);
 * `now`: the clock given to the tools.
 */
export function mcpHandler({ home = HOME, tools = buildTools, now = () => new Date() } = {}) {
  /** One MCP server per instance, kept while its listed tools stay the same (its calls run one at a time). */
  const servers = new Map();
  async function serverFor(inst, chart) {
    const all = await tools();
    const listed = all.filter(t => agentsAllowing(chart, t.tool).length);
    const key = `${inst.scope}/${inst.chart}`, sig = listed.map(t => t.name).join(",");
    const had = servers.get(key);
    if (had && had.sig === sig) return had.server;
    const server = createServer({
      name: "alta", version: "0.1.0", title: "Alta", instructions: words, stateless: true,
      tools: listed.map(t => ({
        name: t.name, description: t.description, inputSchema: t.inputSchema,
        handler: async args => {
          // Read again at each call: the chart may have changed since the server was made.
          const current = instanceChart(inst.scope, inst.chart, home)?.chart ?? { agents: [] };
          let agent;
          try { ({ agent } = resolveAgent(current, t.tool, args, t.inputSchema.properties?.as !== undefined)); } catch (e) { throw new ToolError(e.message, { code: e.code }); }
          const { as: _as, ...rest } = args ?? {};
          const ctx = Object.freeze({ home, space: inst.space, chart: inst.chart, instance: instanceId(inst.scope, inst.chart), agent, now: now() });
          let value;
          try { value = await t.handler(ctx, rest); } catch (e) {
            if (e && typeof e.code === "string" && /^[A-Z][A-Za-z]{1,40}$/.test(e.code) && typeof e.message === "string") throw new ToolError(e.message, { code: e.code });
            throw e;
          }
          const structured = value && typeof value === "object" && !Array.isArray(value) ? value : { result: value ?? null };
          return { structured, text: JSON.stringify(value ?? null) };
        },
      })),
    });
    servers.set(key, { sig, server });
    return server;
  }

  return async function handle(req, res) {
    try {
      if (!fromLoopback(req)) return answer(res, 403, { error: "loopback only" });
      if (req.headers.origin !== undefined) return answer(res, 403, { error: "origin" });
      if (req.method !== "POST") return answer(res, 405, { error: "POST only" }, { Allow: "POST" });
      const token = bearer(req);
      const inst = token ? instanceOfToken(token, home) : null;
      if (!inst) return answer(res, 401, { error: "token" }, { "WWW-Authenticate": "Bearer" });
      const found = instanceChart(inst.scope, inst.chart, home);
      if (!found) return answer(res, 403, { error: "the chart of this token is not installed" });
      if (!String(req.headers["content-type"] ?? "").startsWith("application/json")) return answer(res, 415, { error: "type" });
      const msg = await readJson(req);
      const server = await serverFor(inst, found.chart);
      const out = await server.handle(msg);
      return out === undefined ? answer(res, 202) : answer(res, 200, out);
    } catch (e) {
      if (e?.status === 413 || e?.status === 400) return answer(res, e.status, { error: e.message });
      return answer(res, 500, { error: "server error" });
    }
  };
}

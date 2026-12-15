// The executors alta.connect and alta.disconnect (RFC 0020 §6): Alta's own MCP server registered in the bound runtime
// for one instance, through the runtime's verb `mcp.set` (alta-runtime §3) and its input McpInput, so an adapter never
// learns more than for any MCP server of a chart:
//
//   name      the instance's runtime name of Alta's server, `alta-<10 hex of sha256("<space or machine>/<chart>")>`
//   http      { url: http://127.0.0.1:<the server's port>/mcp, transport: streamable-http,   (the port the machine keeps,
//               `--port kept`, server/lib/port.mjs: the same at every launch; check.mjs fails when it is not)
//               headers: { Authorization: { secret: "secret1", prefix: "Bearer " } } }
//   agents    the runtime names of the instance's agents that allow a tool of Alta's server (core/charts/mcp.ts
//             altaToolsOf): the only agents a runtime that hands a server to every agent unless told gives it to
//   secrets   [{ arg: "secret1", label }]: the token made for the instance, given once in ctx.secrets, never in the input
//
// alta.connect makes the token (tokens.mjs), hands it to the runtime, and keeps its hash once the runtime holds it; its
// undo takes the server and the hash away. alta.disconnect (a removal) takes the hash away first, so the token stops at
// once, then the server. The plan card is the runtime's, with Alta's words for what it is. The step reaches the adapter
// as `mcp.add` / `mcp.remove` of the server `alta` (the adapter's own card, undo and record).

import { core } from "../lib/core.mjs";
import { HOME } from "../lib/paths.mjs";
import { boundRuntime, call } from "../runtimes/index.mjs";
import { ownerLabel } from "../runtimes/render-input.mjs";
import { listSpaces } from "../spaces/paths.mjs";
import { agentRuntimeName } from "../lib/charts.mjs";
import { CHART_ID, MACHINE, SCOPE, scopeOf, serverName } from "./instance.mjs";
import { dropToken, keepToken, newToken } from "./tokens.mjs";
import { altaPort, altaUrl } from "./check.mjs";

const M = await core("charts/mcp.ts");
const say = (en, fr) => ({ en, fr });
const TOKEN_WORDS = say("Alta's token for this chart", "Le jeton d'Alta pour ce chart");

/** The problems of the step's arguments: { chart, space? }. */
export function argProblems(a) {
  const p = [];
  for (const k of Object.keys(a ?? {})) if (!["chart", "space"].includes(k)) p.push(`unknown argument ${k}`);
  if (typeof a?.chart !== "string" || !CHART_ID.test(a.chart)) p.push("chart: a chart id");
  if (a?.space !== undefined && !SCOPE.test(String(a.space))) p.push("space: a space id, or machine");
  return p;
}

/**
 * The input of `mcp.set` for one instance (`state: "off"` to take it away), or { error }. `port`: the server's (tests);
 * `home`: the machine's.
 */
export function altaInput(a, { off = false, home = HOME, port = altaPort(home) } = {}) {
  const bad = argProblems(a);
  if (bad.length) return { chart: a?.chart, server: M.ALTA_SERVER, error: bad.join("; ") };
  const { scope, found } = scopeOf(a.chart, a.space, home);
  const name = serverName(scope, a.chart);
  const step = { do: off ? "mcp.remove" : "mcp.add", args: { chart: a.chart, server: M.ALTA_SERVER } };
  // A removal takes the server away even when the chart's record is already gone.
  if (!found) return off ? { chart: a.chart, server: M.ALTA_SERVER, scope, name, step, state: "off" } : { chart: a.chart, server: M.ALTA_SERVER, scope, name, step, error: `the chart ${a.chart} is not installed in ${scope}` };
  const base = { chart: a.chart, server: M.ALTA_SERVER, scope, owner: { ...ownerLabel({ ...found.release, chart: a.chart }), ...(scope !== MACHINE ? { space: scope } : {}) }, name, step };
  if (off) return { ...base, state: "off" };
  if (!Number.isInteger(port) || port <= 0) return { ...base, error: "the owner's server does not listen on a port yet" };
  if (!M.altaToolsOf(found.chart).length) return { ...base, error: `no agent of ${a.chart} allows a tool of Alta's server` };
  return {
    ...base,
    // An agent that is the machine's main agent (RFC 0032, the release's `main`) is handed the server as `main`.
    agents: [...new Set(M.altaToolsOf(found.chart).map(x => agentRuntimeName(a.chart, scope, x.agent, home)))],
    http: { url: altaUrl(port), transport: "streamable-http", headers: { Authorization: { secret: "secret1", prefix: "Bearer " } } },
    secrets: [{ arg: "secret1", label: TOKEN_WORDS }],
  };
}

/**
 * The verb's input without the server's own field `scope`.
 * @param {{ scope?: string, [field: string]: any }} input
 */
const verbInput = ({ scope: _scope, ...rest }) => rest;
const titleOf = (found, chart) => (found?.chart?.title && typeof found.chart.title === "object" ? found.chart.title : say(chart, chart));
const spaceTitle = (scope, home) => (scope === MACHINE ? null : listSpaces(home).find(s => s.id === scope)?.title || null);

/** Alta's words on the runtime's card: what is connected, for which chart and space. */
function altaCard(card, i, a, off, home) {
  if (!card || typeof card !== "object" || i.error) return card;
  const { found } = scopeOf(a.chart, a.space, home);
  const t = titleOf(found, a.chart), st = spaceTitle(i.scope, home);
  const title = off
    ? say(`Take Alta's tools away from ${t.en}${st ? ` in ${st}` : ""}`, `Retirer les outils d'Alta de ${t.fr}${st ? ` dans ${st}` : ""}`)
    : say(`Connect Alta's tools for ${t.en}${st ? ` in ${st}` : ""}`, `Brancher les outils d'Alta pour ${t.fr}${st ? ` dans ${st}` : ""}`);
  const body = off
    ? say(`The runtime forgets the server ${i.name}, and its token stops working at once: the agents of this chart no longer reach Alta's tools (events, knowledge, threads).`,
      `Le runtime oublie le serveur ${i.name}, et son jeton cesse de marcher aussitôt : les agents de ce chart n'atteignent plus les outils d'Alta (événements, connaissances, fils).`)
    : say(`The runtime reaches Alta's tools (events, knowledge, threads) on this machine only, at ${i.http?.url}, under the name ${i.name}; the agents of this chart get only the tools their chart allows. A token made for this chart goes to the runtime's secret store; Alta keeps only its digest.`,
      `Le runtime atteint les outils d'Alta (événements, connaissances, fils) sur cette machine seulement, à ${i.http?.url}, sous le nom ${i.name} ; les agents de ce chart n'ont que les outils que leur chart permet. Un jeton fait pour ce chart va dans le coffre à secrets du runtime ; Alta n'en garde que l'empreinte.`);
  const { planIntegrity: _pi, ...rest } = card;
  return { ...rest, summary: title.en, title, body, ...(card.blocked ? { blocked: card.blocked } : {}) };
}

function executor(id, off) {
  const runtime = a => boundRuntime(a?.chart, a?.space);
  const input = (a, o) => verbInput(altaInput(a, { off, ...o }));
  const ex = {
    id,
    validate: a => { const p = argProblems(a); return p.length ? p : call(runtime(a), "mcp.set", input(a), "validate"); },
    probe: (a, env) => call(runtime(a), "mcp.set", input(a), "probe", { env }),
    plan: async (a, probe, env) => altaCard(await call(runtime(a), "mcp.set", { ...input(a), probe: probe ?? null }, "plan", { env }), altaInput(a, { off }), a ?? {}, off, HOME),
    verify: a => call(runtime(a), "mcp.set", input(a), "check"),
  };
  if (!off) {
    ex.run = async (a, ctx = {}) => {
      const i = altaInput(a);
      if (i.error) return { ok: false, error: i.error };
      const { token, hash } = newToken();
      let r;
      try { r = await call(runtime(a), "mcp.set", verbInput(i), "apply", { ...ctx, secrets: { secret1: token } }); } finally { token.fill(0); }
      if (r?.ok !== true) return r ?? { ok: false, error: "the runtime did not answer" };
      keepToken(i.scope, a.chart, hash);
      ctx.log?.("Alta's tools connected", { server: i.name });
      return { ...r, server: i.name };
    };
    ex.undo = async (a, ctx = {}) => {
      const i = altaInput(a);
      if (i.scope) dropToken(i.scope, a.chart);
      return call(runtime(a), "mcp.set", { ...verbInput(i), result: ctx.result ?? null, kept: ctx.state ?? null }, "undo", ctx);
    };
  } else {
    ex.run = async (a, ctx = {}) => {
      const i = altaInput(a, { off: true });
      if (i.scope) dropToken(i.scope, a.chart);
      if (i.error) return { ok: false, error: i.error };
      return call(runtime(a), "mcp.set", verbInput(i), "apply", ctx);
    };
  }
  return ex;
}

export const connect = executor("alta.connect", false);
export const disconnect = executor("alta.disconnect", true);

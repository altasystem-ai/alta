// The tools of Alta's own MCP server: every file of server/alta-mcp/tools/, in name order. A tool file is an ES module
// whose default export is a list of tools (RFC 0020 §6; the contract every tool file follows):
//
//   { tool, name, description, inputSchema, handler(ctx, args) }
//
//   tool         the Alta tool it gives: one Alta's server serves (core/runtimes/tools.ts ALTA_SERVED, `knowledge.read`),
//                or `mcp.alta.<name>` for a tool with no Alta tool of its own (`mcp.alta.event_emit`)
//   name         the MCP tool name: ALTA_SERVED's for an Alta tool, `<name>` of `mcp.alta.<name>` otherwise
//   inputSchema  the subset of JSON Schema the MCP core checks (server/lib/mcp.mjs checkArgs), an object that refuses
//                unknown keys; a tool that records an author declares `as` (as.mjs)
//   handler      ctx: { home, space, chart, instance, agent, now }, from the caller's token, never from args; returns a
//                JSON value or throws { code, message }
//
// The files are code of this repository, loaded once; nothing downloaded adds to the list. A malformed tool stops the
// load with the reason, so a mistake shows in the tests and never as a tool an agent half gets.

import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { core } from "../lib/core.mjs";

const T = await core("runtimes/tools.ts");
export const TOOLS_DIR = join(dirname(fileURLToPath(import.meta.url)), "tools");
const NAME = /^[a-z][a-z0-9_]{0,63}$/;
const ALTA_MCP_TOOL = /^mcp\.alta\.([a-z0-9][a-z0-9_-]*)$/;
const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);

/** The problems of one tool of a tool file ([] when it follows the contract). */
export function toolProblems(t, at = "tool") {
  const p = [];
  if (!isObj(t)) return [`${at}: an object { tool, name, description, inputSchema, handler }`];
  for (const k of Object.keys(t)) if (!["tool", "name", "description", "inputSchema", "handler"].includes(k)) p.push(`${at}: unknown key ${k}`);
  const m = typeof t.tool === "string" ? ALTA_MCP_TOOL.exec(t.tool) : null;
  const served = typeof t.tool === "string" && Object.hasOwn(T.ALTA_SERVED, t.tool) ? T.ALTA_SERVED[t.tool] : undefined;
  if (!served && !m) p.push(`${at}: tool is an Alta tool Alta's server serves (${Object.keys(T.ALTA_SERVED).join(", ")}) or mcp.alta.<name>`);
  if (typeof t.name !== "string" || !NAME.test(t.name)) p.push(`${at}: name is an MCP tool name, ${NAME.source}`);
  else if (served && t.name !== served) p.push(`${at}: the MCP name of ${t.tool} is ${served}`);
  else if (m && t.name !== m[1]) p.push(`${at}: the MCP name of ${t.tool} is ${m[1]}`);
  if (typeof t.description !== "string" || !t.description.trim() || t.description.length > 1000) p.push(`${at}: description is one sentence, 1000 characters at most`);
  const s = t.inputSchema;
  if (!isObj(s) || s.type !== "object" || s.additionalProperties !== false || (s.properties !== undefined && !isObj(s.properties))) p.push(`${at}: inputSchema is { type: "object", properties, additionalProperties: false }`);
  else if (s.properties?.as !== undefined && (s.properties.as.type !== "string" || (s.required ?? []).includes("as"))) p.push(`${at}: as is an optional string (the agent of the instance; checked by the server)`);
  if (typeof t.handler !== "function") p.push(`${at}: handler is async (ctx, args) => value`);
  return p;
}

/** Loads the tools of a folder: [{ …tool, file }], or throws with every problem found. */
export async function loadTools(dir = TOOLS_DIR) {
  let files = [];
  try { files = readdirSync(dir).filter(f => f.endsWith(".mjs")).sort(); } catch { return []; }
  const out = [], problems = [];
  for (const f of files) {
    const list = (await import(pathToFileURL(join(dir, f)).href)).default;
    if (!Array.isArray(list)) { problems.push(`${f}: its default export is a list of tools`); continue; }
    list.forEach((t, i) => {
      const p = toolProblems(t, `${f}[${i}]`);
      if (p.length) problems.push(...p);
      else if (out.some(x => x.name === t.name || x.tool === t.tool)) problems.push(`${f}[${i}]: ${t.name} is given twice`);
      else out.push({ ...t, file: f });
    });
  }
  if (problems.length) throw new Error(`Alta's MCP tools: ${problems.join("; ")}`);
  return out;
}

let cached = null;
/** The tools of this build, loaded once. */
export const tools = () => (cached ??= loadTools());

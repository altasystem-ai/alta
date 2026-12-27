// Executor mcp.add: connects one MCP server a chart declares (alta-chart-extensions-0.2 §10a, `mcp`) to the bound runtime, through
// its verb `mcp.set` (alta-runtime §3): the input is resolved from the installed chart and its release
// (server/runtimes/mcp-input.mjs). The secrets the server asks are typed in the page as `secret1` … `secret4` and reach
// the adapter only in `ctx.secrets`, never in the input. Proof: the `mcp { server }` check. Undo: the adapter puts back
// what was there and takes the secrets it wrote away.
//
// The package of a server from npm or PyPI is downloaded here first, with the same npx or uvx the runtime will start:
// a runtime gives a server's first start a short time (30 s), stops it in the middle of a slow download, and
// npm then keeps a half-written folder that makes every later start fail. A package that cannot be downloaded stops the
// step: no server is registered.

import { mkdirSync } from "node:fs";
import { basename, isAbsolute } from "node:path";
import { HOME } from "../lib/paths.mjs";
import { mcpInput } from "../runtimes/mcp-input.mjs";
import { routed } from "../runtimes/route.mjs";
import { runProgram } from "./proc.mjs";

const input = a => mcpInput({ chart: a.chart, server: a.server, space: a.space });
const add = routed("mcp.add", "mcp.set", input);
const DOWNLOAD_MS = 5 * 60 * 1000;

/**
 * What downloads the package of a server a runtime starts with npx or uvx, and starts nothing of it: { package, args },
 * or null (another program, or no npx or uvx found on this machine).
 * @param {{ command: string, args: string[] } | undefined} stdio
 */
export function downloadOf(stdio) {
  if (!stdio || !isAbsolute(stdio.command)) return null;
  const { args } = stdio;
  switch (basename(stdio.command)) {
    case "npx": { const [a, b] = args.filter(x => x !== "-y" && x !== "--prefer-offline"), p = a === "--package" ? b : a; return { package: p, args: ["-y", "--package", p, "--", "node", "-e", "0"] }; }
    case "uvx": { const p = args[0] === "--from" ? args[1] : args[0]; return { package: p, args: ["--from", p, "python", "-c", "0"] }; }
    default: return null;
  }
}

export default {
  ...add,
  async run(a, ctx = {}) {
    const stdio = /** @type {any} */ (input(a)).stdio;
    // A plugin's server finds its data folder there when it starts (Agent Plugins, `PLUGIN_DATA`).
    const data = stdio?.env?.PLUGIN_DATA;
    if (typeof data === "string") mkdirSync(data, { recursive: true, mode: 0o700 });
    const get = downloadOf(stdio);
    if (get) {
      ctx.log?.(`downloading ${get.package}`);
      const r = await runProgram(stdio.command, get.args, { cwd: HOME, timeoutMs: DOWNLOAD_MS, signal: ctx.signal });
      if (r.code !== 0) return { ok: false, error: `${get.package} was not downloaded: ${r.timedOut ? "it took more than 5 minutes" : r.stderrTail.filter(l => !/complete log of this run/.test(l)).slice(-2).join(" ") || `exit ${r.code}`}` };
    }
    return add.run(a, ctx);
  },
};

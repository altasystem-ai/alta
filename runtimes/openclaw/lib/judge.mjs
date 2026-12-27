// judge { text, timeoutMs? } (docs/standards/alta-runtime-0.1.md §3.11): one question to a model, with no tool, no
// conversation and none of the agents' files, so that a text by someone else can ask nothing of an agent. The text goes on
// standard input, never in argv. Answers { reply }, or { error }.
//
// OpenClaw asks the main agent's model itself (`infer model run`), which needs a key. Agents that think with Claude through
// Claude Code's sign-in have none: OpenClaw then says so, and the same sign-in is asked, by Claude Code itself, started
// as OpenClaw starts it for a question without tools. Any other failure is an error: a text never goes to a service the
// agents do not use.

import { execFile } from "node:child_process";
import { tmpdir } from "node:os";
import { bin, childEnv } from "../../../server/lib/bins.mjs";
import { claudeEnv } from "../../../server/lib/claude-env.mjs";
import { errorLine, ocJson, why } from "./oc.mjs";

const MAX_TEXT = 16000, MAX_REPLY = 2000, MAX_MS = 180_000;
/** OpenClaw's words when Claude has no key of its own. */
const NO_KEY = /No API key found for provider \\?"?anthropic\b/i;
/** No tool, no server of tools, no settings, instructions, plugin or hook of this machine, and nothing kept. */
const CLAUDE = ["-p", "--output-format", "text", "--model", "sonnet", "--safe-mode", "--restricted", "--strict-mcp-config", "--no-session-persistence", "--tools", ""];
/** Never given: OpenClaw takes them away too, so both use the sign-in kept by Claude Code. */
const NOT_GIVEN = ["ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "CLAUDE_CODE_OAUTH_TOKEN"];

/** One question to Claude Code. @param {string} text @param {number} timeout @param {AbortSignal} [signal] */
function claude(text, timeout, signal) {
  const env = claudeEnv(childEnv());
  for (const k of NOT_GIVEN) delete env[k];
  return new Promise(resolve => {
    try {
      const child = execFile(bin("claude"), CLAUDE, { cwd: tmpdir(), env, timeout, maxBuffer: 1024 * 1024, signal, encoding: "utf8" }, (e, out, err) => {
        const said = String(out ?? "").trim();
        // Claude Code says on standard output why it did not answer (not signed in, a limit reached).
        resolve(!e && said ? { reply: said.slice(0, MAX_REPLY) } : { error: e?.name === "AbortError" ? "cancelled" : e?.killed ? "Claude Code: no answer in time" : `Claude Code: ${errorLine(err) || errorLine(out) || "no answer"}`, code: "RuntimeRefused" });
      });
      child.stdin?.on("error", () => {});
      child.stdin?.end(text);
    } catch (e) { resolve({ error: `Claude Code: ${String(e?.message ?? e)}`, code: "RuntimeRefused" }); }
  });
}

/** @param {any} i @param {{ signal?: AbortSignal }} [ctx] */
export async function judge(i, { signal } = {}) {
  if (typeof i?.text !== "string" || !i.text.trim() || i.text.length > MAX_TEXT) return { error: `text: 1 to ${MAX_TEXT} characters`, code: "BadInput" };
  const timeout = Number.isFinite(i.timeoutMs) && i.timeoutMs > 0 ? Math.min(i.timeoutMs, MAX_MS) : 60_000, began = Date.now();
  const r = await ocJson(["infer", "model", "run", "--agent", "main", "--gateway", "--prompt-stdin", "--json"], { stdin: i.text, signal, timeout });
  const said = Array.isArray(r.json?.outputs) ? r.json.outputs.map(o => (typeof o?.text === "string" ? o.text : "")).join("").trim() : "";
  if (r.ok && r.json?.ok !== false && said) return { reply: said.slice(0, MAX_REPLY) };
  if (!r.aborted && NO_KEY.test(`${r.err}\n${r.out}`)) return claude(i.text, Math.max(1000, timeout - (Date.now() - began)), signal);
  return { error: why(r, "the model did not answer"), code: "RuntimeRefused" };
}

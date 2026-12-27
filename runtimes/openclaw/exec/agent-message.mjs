// Executor agent.message: sends a prepared message to an agent, `openclaw agent --agent X --message-file - --json`.
// The text goes on stdin (openclaw 2026.12.2 reads `--message-file -`), never in argv: an instruction can be private
// and argv is visible to every process of the machine (`ps`). It changes the live system (a session of the agent):
// capability `ask`, refused unless the owner started the server with --allow-ask (or in a hosted world).
//
// Any agent of OpenClaw's grammar (exec/agent-chart.mjs AGENT, 64 characters: `<space>--<id>` included, `main` too); a
// text of 16000 characters at most (a thread's turn, 8000, and the engine's framing; OpenClaw itself takes 4 MiB); a
// session key in lower case (OpenClaw lowers every key, so two keys that differ only by case would be one session) with
// no `:thread:` in it (OpenClaw's own mark of a thread of another session): a thread is `alta-thread-<id>`. The turn's
// limit goes to OpenClaw too (`--timeout <seconds>`, per model attempt), so it ends the run cleanly; the adapter's own
// SIGTERM stays as the backstop. `dir`: the folder this turn works in (a flow's run), given to OpenClaw as the root of
// that session (`gateway call sessions.create`, `cwd`) before the turn: an agent held to its own folder opens the files
// of that one instead, and no other. Exit 75: the turn ended while subagents it waits for still run. The answer is cut to
// 8000 characters: the adapter's rule, not OpenClaw's (which sets no limit).

import { spawn } from "node:child_process";
import { isAbsolute } from "node:path";
import { childEnv, oc, openclaw } from "../lib/oc.mjs";
import { AGENT } from "./agent-chart.mjs";

export const MAX_TEXT = 16000;
/** The session `a.session` of the agent, rooted in `a.dir` (made, or found again as it is). */
export const rootArgs = a => ["gateway", "call", "sessions.create", "--admin", "--json", "--timeout", "15000", "--params",
  JSON.stringify({ key: `agent:${a.agent}:${a.session}`, agentId: a.agent, cwd: a.dir })];
/** What the adapter keeps of an answer: 8000 characters (its own cut; OpenClaw sets none). */
export const MAX_REPLY = 8000;
export const TIMEOUT_MS = 180000;
/** OpenClaw's exit when the turn ended while the subagents it waits for still run. */
export const STILL_RUNNING = 75;
/** How long this turn may take: the time its sender allows (`timeoutMs`, a flow's step and its `timeout`), else 3 minutes; 48 hours at most. */
export const limitMs = a => (Number.isFinite(a?.timeoutMs) && a.timeoutMs > 0 ? Math.min(a.timeoutMs, 48 * 3600 * 1000) : TIMEOUT_MS);
/** A session key the turn may name (`--session-key`, scoped to the agent): one argv word, no option, no space. */
export const SESSION = /^(?!.*:thread:)[a-z0-9][a-z0-9:@._-]{0,199}$/;
/** `--timeout` in whole seconds, at least 1. */
export const timeoutArgs = ms => ["--timeout", String(Math.max(1, Math.ceil(ms / 1000)))];

/**
 * The agent's words in what `openclaw agent --json` prints. OpenClaw 2026.12.4 keeps them in `result.payloads[].text`
 * (one payload per message of the turn); older ones in `reply`, `text`, `message` or `result.text`.
 */
export function parse(stdout) {
  let reply = String(stdout).trim();
  try {
    const j = JSON.parse(reply);
    const payloads = [j.result?.payloads, j.payloads].find(Array.isArray);
    const said = payloads?.map(p => (typeof p?.text === "string" ? p.text.trim() : "")).filter(Boolean).join("\n\n");
    reply = said || (j.reply ?? j.text ?? j.message ?? j.result?.text ?? reply);
  } catch { /* not JSON: the output is the reply */ }
  return String(typeof reply === "string" ? reply : JSON.stringify(reply)).slice(0, MAX_REPLY);
}

const SILENT = "the agent did not answer";
/**
 * Why the agent did not answer, in a few words: what OpenClaw said in its JSON answer (`error.message`, or the turn's own
 * error: its payloads marked `isError`, its `summary` when its `status` is `error`), else the last line it wrote on its error
 * output. Kept short, on one line: it is shown to the owner (a session that expired, a model that is not there), and is never the message that was sent.
 */
export function whyNot(stdout, stderr) {
  let why = "";
  try {
    const j = JSON.parse(String(stdout).trim());
    why = j?.error?.message ?? (typeof j?.error === "string" ? j.error : "");
    const payloads = [j?.result?.payloads, j?.payloads].find(Array.isArray) ?? [];
    why ||= payloads.find(p => p?.isError === true && typeof p.text === "string")?.text ?? (j?.status === "error" && typeof j.summary === "string" ? j.summary : "");
  } catch { /* not JSON: no reason given */ }
  if (!why) why = String(stderr).trim().split("\n").filter(l => l.trim()).pop() ?? "";
  why = String(why).replace(/\s+/g, " ").trim().slice(0, 300);
  return why ? `${SILENT}: ${why}` : SILENT;
}

export default {
  id: "agent.message",
  validate(a) {
    const p = [];
    if (typeof a?.agent !== "string" || !AGENT.test(a.agent)) p.push("agent: an agent's runtime name, 64 characters at most");
    if (a?.session !== undefined && (typeof a.session !== "string" || !SESSION.test(a.session))) p.push("session: a session key in lower case, without :thread:");
    if (a?.dir !== undefined && (typeof a.dir !== "string" || !isAbsolute(a.dir) || a.session === undefined)) p.push("dir: an absolute path, with a session");
    if (typeof a?.text !== "string" || !a.text.trim()) p.push("text needed");
    else if (a.text.length > MAX_TEXT) p.push(`text longer than ${MAX_TEXT}`);
    return p;
  },
  probe() { return { program: openclaw() }; },
  plan(a) {
    return { summary: `Send a message to the agent ${a.agent}`, writes: ["a session of this agent in OpenClaw"], chars: a.text.length, reversible: false };
  },
  async run(a, { signal, log }) {
    if (a.dir !== undefined) {
      const r = await oc(rootArgs(a), { signal, timeout: 25000 });
      if (!r.ok) return { ok: false, error: whyNot(r.out, r.err) };
    }
    return new Promise(resolve => {
      let out = "", err = "", size = 0, settled = false;
      const end = r => { if (!settled) { settled = true; clearTimeout(timer); resolve(r); } };
      // A session key of its own (a flow's step) keeps the turn out of the agent's main session and of every other turn.
      const session = typeof a.session === "string" && SESSION.test(a.session) ? ["--session-key", a.session] : [];
      const limit = limitMs(a);
      const child = spawn(openclaw(), ["agent", "--agent", a.agent, ...session, ...timeoutArgs(limit), "--message-file", "-", "--json"], { env: childEnv(), stdio: ["pipe", "pipe", "pipe"], signal });
      const timer = setTimeout(() => { child.kill("SIGTERM"); end({ ok: false, error: `the agent did not answer in ${Math.round(limit / 1000)} s` }); }, limit);
      child.stdout.setEncoding("utf8").on("data", c => { size += c.length; if (size <= 8 * 1024 * 1024) out += c; });
      child.on("error", () => end({ ok: false, error: "the agent did not answer" }));
      child.stderr.setEncoding("utf8").on("data", c => { err = (err + c).slice(-4000); });
      child.on("close", code => end(code === 0 ? { ok: true, reply: parse(out) }
        : code === STILL_RUNNING ? { ok: false, running: true, reply: parse(out), error: "the turn ended while the agents it waits for still run" }
          : { ok: false, error: whyNot(out, err) }));
      child.stdin.on("error", () => {});
      child.stdin.end(a.text.trim());
      log?.("sent", { agent: a.agent, chars: a.text.length });
    });
  },
};

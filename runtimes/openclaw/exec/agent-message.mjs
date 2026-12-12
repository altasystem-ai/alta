// Executor agent.message: sends a prepared message to an agent, `openclaw agent --agent X --message-file - --json`.
// The text goes on stdin (openclaw 2026.12.2 reads `--message-file -`), never in argv: an instruction can be private
// and argv is visible to every process of the machine (`ps`). It changes the live system (a session of the agent):
// capability `ask`, refused unless the owner started the server with --allow-ask (or in a hosted world).

import { spawn } from "node:child_process";
import { childEnv, openclaw } from "../lib/oc.mjs";

export const AGENTS = new Set(["main", "architect", "operator", "reviewer", "guardian"]);
export const MAX_TEXT = 4000;
export const TIMEOUT_MS = 180000;
/** How long this turn may take: the time its sender allows (`timeoutMs`, a flow's step and its `timeout`), else 3 minutes; 48 hours at most. */
export const limitMs = a => (Number.isFinite(a?.timeoutMs) && a.timeoutMs > 0 ? Math.min(a.timeoutMs, 48 * 3600 * 1000) : TIMEOUT_MS);
/** A session key the turn may name (`--session-key`, scoped to the agent): one argv word, no option, no space. */
export const SESSION = /^[A-Za-z0-9][A-Za-z0-9:@._-]{0,199}$/;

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
  } catch {}
  return String(typeof reply === "string" ? reply : JSON.stringify(reply)).slice(0, 8000);
}

const SILENT = "the agent did not answer";
/**
 * Why the agent did not answer, in a few words: what OpenClaw said in its JSON answer (`error.message`), else the last
 * line it wrote on its error output. Kept short, on one line: it is shown to the owner (a session that expired, a
 * model that is not there), and is never the message that was sent.
 */
export function whyNot(stdout, stderr) {
  let why = "";
  try { const j = JSON.parse(String(stdout).trim()); why = j?.error?.message ?? (typeof j?.error === "string" ? j.error : ""); } catch {}
  if (!why) why = String(stderr).trim().split("\n").filter(l => l.trim()).pop() ?? "";
  why = String(why).replace(/\s+/g, " ").trim().slice(0, 300);
  return why ? `${SILENT}: ${why}` : SILENT;
}

export default {
  id: "agent.message",
  validate(a) {
    const p = [];
    if (!AGENTS.has(a?.agent)) p.push("unknown agent");
    if (typeof a?.text !== "string" || !a.text.trim()) p.push("text needed");
    else if (a.text.length > MAX_TEXT) p.push(`text longer than ${MAX_TEXT}`);
    return p;
  },
  probe() { return { program: openclaw() }; },
  plan(a) {
    return { summary: `Send a message to the agent ${a.agent}`, writes: ["a session of this agent in OpenClaw"], chars: a.text.length, reversible: false };
  },
  run(a, { signal, log }) {
    return new Promise(resolve => {
      let out = "", err = "", size = 0, settled = false;
      const end = r => { if (!settled) { settled = true; clearTimeout(timer); resolve(r); } };
      // A session key of its own (a flow's step) keeps the turn out of the agent's main session and of every other turn.
      const session = typeof a.session === "string" && SESSION.test(a.session) ? ["--session-key", a.session] : [];
      const limit = limitMs(a);
      const child = spawn(openclaw(), ["agent", "--agent", a.agent, ...session, "--message-file", "-", "--json"], { env: childEnv(), stdio: ["pipe", "pipe", "pipe"], signal });
      const timer = setTimeout(() => { child.kill("SIGTERM"); end({ ok: false, error: `the agent did not answer in ${Math.round(limit / 1000)} s` }); }, limit);
      child.stdout.on("data", c => { size += c.length; if (size <= 8 * 1024 * 1024) out += c; });
      child.on("error", () => end({ ok: false, error: "the agent did not answer" }));
      child.stderr.on("data", c => { err = (err + c).slice(-4000); });
      child.on("close", code => end(code === 0 ? { ok: true, reply: parse(out) } : { ok: false, error: whyNot(out, err) }));
      child.stdin.on("error", () => {});
      child.stdin.end(a.text.trim());
      log?.("sent", { agent: a.agent, chars: a.text.length });
    });
  },
};

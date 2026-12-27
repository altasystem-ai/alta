// A client of ACP (Agent Client Protocol, https://agentclientprotocol.com) over a program's standard input and output:
// JSON-RPC 2.0, one message per line. The session verbs of an adapter (alta-runtime §3.5) are ACP's own methods, so an
// adapter whose runtime has an ACP program gives its argv here and maps nothing but names.
//
//   connect({ program, args, env, cwd, onUpdate, onAsk, onExit })
//     → { request(method, params, { timeoutMs }), notify(method, params), close(), alive(), errorLine() }
//
// The program is started with a constant argv, never a shell. What the owner writes reaches it on standard input,
// inside the JSON of `session/prompt`: never in argv. The client offers the agent nothing of the machine: it answers
// no `fs/*` and no `terminal/*` request (it says so in `initialize`), only `session/request_permission`, which goes to
// `onAsk` and whose answer is the owner's.

import { spawn } from "node:child_process";
import { stopChild } from "../../server/lib/child.mjs";

/** The ACP protocol version this client speaks. */
export const ACP_VERSION = 1;
/** The longest line read from the program: a line beyond it ends the connection (a program that is not speaking ACP). */
const MAX_LINE = 16 * 1024 * 1024;

/** What `initialize` sends: no file system, no terminal. */
export const initializeParams = (name, version) => ({
  protocolVersion: ACP_VERSION,
  clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false },
  clientInfo: { name, title: name, version },
});

/** One line that says what went wrong, from a JSON-RPC error or a program's error output. */
export function lineOf(text) {
  const lines = String(text ?? "").split("\n").map(l => l.replace(/\x1b\[[0-9;]*[A-Za-z]/g, "").replace(/[\u0000-\u001f\u007f]+/g, " ").trim()).filter(Boolean);
  return (lines.find(l => /error|not found|unable|cannot|could not|fail/i.test(l)) ?? lines.at(-1) ?? "").slice(0, 300);
}
const rpcError = e => Object.assign(new Error(lineOf(typeof e?.data === "string" ? e.data : e?.data?.details ?? e?.message) || lineOf(e?.message) || "the runtime refused"), { code: "AcpError", rpc: Number.isInteger(e?.code) ? e.code : undefined });

/**
 * Starts the program and speaks ACP with it.
 * @param {{ program: string, args: string[], env?: NodeJS.ProcessEnv, cwd?: string,
 *   onUpdate?: (params: { sessionId?: string, update?: unknown }) => void,
 *   onAsk?: (params: { sessionId?: string, toolCall?: unknown, options?: unknown }) => Promise<unknown>,
 *   onExit?: (why: string) => void }} o
 */
export function connect({ program, args, env, cwd, onUpdate, onAsk, onExit }) {
  const child = spawn(program, args, { env, cwd, stdio: ["pipe", "pipe", "pipe"] });
  const pending = new Map();
  let next = 1, buffer = "", errTail = "", ended = null;

  const end = why => {
    if (ended !== null) return;
    ended = why || "the runtime's session program ended";
    for (const p of pending.values()) { clearTimeout(p.timer); p.reject(Object.assign(new Error(ended), { code: "AcpClosed" })); }
    pending.clear();
    stopChild(child, 5000);
    onExit?.(ended);
  };
  const write = msg => {
    if (ended !== null) return false;
    try { return child.stdin.write(JSON.stringify(msg) + "\n"); } catch { return false; }
  };
  const answer = (id, result, error) => write({ jsonrpc: "2.0", id, ...(error ? { error } : { result }) });

  function incoming(msg) {
    if (!msg || typeof msg !== "object" || Array.isArray(msg)) return;
    if (typeof msg.method === "string") {
      if (msg.id === undefined || msg.id === null) { if (msg.method === "session/update") onUpdate?.(msg.params ?? {}); return; }
      if (msg.method === "session/request_permission" && onAsk) {
        // The owner's answer, or `cancelled` when nobody could be asked: never an agreement made up here.
        Promise.resolve().then(() => onAsk(msg.params ?? {})).then(
          outcome => answer(msg.id, { outcome: outcome && typeof outcome === "object" ? outcome : { outcome: "cancelled" } }),
          () => answer(msg.id, { outcome: { outcome: "cancelled" } }));
        return;
      }
      answer(msg.id, undefined, { code: -32601, message: `Method not found: ${msg.method}` });
      return;
    }
    const p = pending.get(msg.id);
    if (!p) return;
    pending.delete(msg.id);
    clearTimeout(p.timer);
    if (msg.error) p.reject(rpcError(msg.error)); else p.resolve(msg.result ?? {});
  }

  child.stdout.setEncoding("utf8");
  child.stdout.on("data", chunk => {
    buffer += chunk;
    if (buffer.length > MAX_LINE) { end("the runtime's session program sent a line too long"); return; }
    let at;
    while ((at = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, at).trim();
      buffer = buffer.slice(at + 1);
      if (!line) continue;
      let msg;
      try { msg = JSON.parse(line); } catch { continue; }   // a line that is not JSON (a banner): not a message
      try { incoming(msg); } catch { /* a handler that fails does not end the connection */ }
    }
  });
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", chunk => { errTail = (errTail + chunk).slice(-4000); });
  child.stdin.on("error", () => {});
  child.on("error", e => end(lineOf(e?.message) || "the runtime's session program did not start"));
  child.on("exit", code => end(lineOf(errTail) || `the runtime's session program ended (${code ?? "signal"})`));

  return {
    /**
     * A request: resolves its result, rejects with one line (`code`: AcpError, AcpClosed or AcpTimeout).
     * @param {string} method
     * @param {object} [params]
     * @param {{ timeoutMs?: number }} [opts]
     * @returns {Promise<any>}
     */
    request(method, params, { timeoutMs } = {}) {
      return new Promise((resolve, reject) => {
        if (ended !== null) { reject(Object.assign(new Error(ended), { code: "AcpClosed" })); return; }
        const id = next++;
        const timer = timeoutMs ? setTimeout(() => { pending.delete(id); reject(Object.assign(new Error(`the runtime did not answer ${method}`), { code: "AcpTimeout" })); }, timeoutMs) : undefined;
        pending.set(id, { resolve, reject, timer });
        write({ jsonrpc: "2.0", id, method, params });
      });
    },
    notify: (method, params) => write({ jsonrpc: "2.0", method, params }),
    /** Ends the program: its input closed, then a signal if it stays. */
    close() {
      if (ended !== null) return;
      try { child.stdin.end(); } catch { /* already closed */ }
      end("closed");
    },
    alive: () => ended === null,
    pid: child.pid,
  };
}

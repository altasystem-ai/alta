// A fake runtime for the threads (RFC 0023): the verbs `send` and `locate` of an adapter, in process, each agent
// answering from a script. Nothing runs, nothing leaves the temporary home.
//
//   fakeThreadRuntime({ root, answers })
//     root     a temporary folder: each agent's own folder is <root>/<runtime name>/ (home = work)
//     answers  { <runtime name>: [answer, …] }, taken in order; an answer is a string, a function
//              ({ text, session, work }) => string | Promise<string> | { ok: false, error }, or { hang: true } (never
//              answers until the signal aborts it). When an agent's list is empty it answers "Noted."
//   → { send, locate, calls, adapter }   `calls`: [{ agent, session, text }]; `adapter`: the same as an adapter object
//                                        ({ manifest, verbs }) for the dispatcher (server/runtimes/index.mjs)

import { mkdirSync } from "node:fs";
import { join } from "node:path";

export function fakeThreadRuntime({ root, answers = {} }) {
  const calls = [];
  const queue = Object.fromEntries(Object.entries(answers).map(([k, v]) => [k, [...v]]));
  const locate = ({ agent }) => {
    const dir = join(root, agent);
    mkdirSync(dir, { recursive: true });
    return { runtime: { home: root }, home: dir, work: dir, files: [] };
  };
  const send = async ({ agent, text, session }, { signal } = {}) => {
    calls.push({ agent, session, text });
    const next = (queue[agent] ?? []).shift() ?? "Noted.";
    if (next && typeof next === "object" && next.hang) {
      return new Promise(resolve => signal?.addEventListener("abort", () => resolve({ ok: false, error: "aborted" }), { once: true }));
    }
    const got = typeof next === "function" ? await next({ text, session, work: locate({ agent }).work }) : next;
    return got && typeof got === "object" ? got : { ok: true, reply: String(got) };
  };
  const adapter = {
    manifest: { id: "fake-threads" },
    verbs: { send: (input, ctx) => send(input, ctx), locate: { check: input => (input.agent ? locate(input) : { runtime: { home: root } }) } },
  };
  return { send, locate, calls, adapter };
}

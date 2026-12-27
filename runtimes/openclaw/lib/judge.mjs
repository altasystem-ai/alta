// judge { text, timeoutMs? } (docs/standards/alta-runtime-0.1.md §3.11): one question to the main agent's model, with no
// tool, no conversation and none of its files, so that a text by someone else can ask nothing of an agent. The text goes on
// standard input, never in argv. Answers { reply }, or { error }.

import { ocJson, why } from "./oc.mjs";

const MAX_TEXT = 16000, MAX_REPLY = 2000, MAX_MS = 180_000;

/** @param {any} i @param {{ signal?: AbortSignal }} [ctx] */
export async function judge(i, { signal } = {}) {
  if (typeof i?.text !== "string" || !i.text.trim() || i.text.length > MAX_TEXT) return { error: `text: 1 to ${MAX_TEXT} characters`, code: "BadInput" };
  const timeout = Number.isFinite(i.timeoutMs) && i.timeoutMs > 0 ? Math.min(i.timeoutMs, MAX_MS) : 60_000;
  const r = await ocJson(["infer", "model", "run", "--agent", "main", "--gateway", "--prompt-stdin", "--json"], { stdin: i.text, signal, timeout });
  const said = Array.isArray(r.json?.outputs) ? r.json.outputs.map(o => (typeof o?.text === "string" ? o.text : "")).join("").trim() : "";
  return r.ok && r.json?.ok !== false && said ? { reply: said.slice(0, MAX_REPLY) } : { error: why(r, "the model did not answer"), code: "RuntimeRefused" };
}

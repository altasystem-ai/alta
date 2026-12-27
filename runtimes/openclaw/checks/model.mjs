// model { mind, primary? } (RFC 0028 §4): OpenClaw can think with that mind. Read only: `openclaw models status
// --json`, run once for every model check of a round (cached 5 s). Just after a Gateway restart (runtime.bind) the
// command can be slow or fail for a moment: a run that fails or prints no JSON is tried again, twice, 2 s apart. Only
// the provider of the default model and its routes are read; no profile, token, key or account leaves this file.
//
// primary: true, OpenClaw's default model thinks with the mind:
//   claude  default model `anthropic/…` run through the local Claude Code sign-in (runtime route `claude-cli`)
//   codex   default model `openai/…` with an OpenAI sign-in (a runtime route, or an OAuth profile for openai)
//   gemini  default model `google/…` with the Gemini API key in OpenClaw's .env
//   antigravity  default model `acp-antigravity/…` (the Antigravity CLI run by the plugin acpx), the CLI signed in
//   local   default model of a local provider (ollama, lmstudio, omlx, vllm, sglang, llama.cpp)
// primary: false (the default), OpenClaw has a sign-in for the mind, whatever its default model:
//   claude  the runtime route anthropic / claude-cli
//   codex   a runtime route or an OAuth profile for openai
//   gemini  the Gemini API key in OpenClaw's .env: `alta-mind-key status gemini`, by its exit code (the key is never read)
//   antigravity  the plugin acpx in `openclaw plugins list --json` and the Antigravity CLI signed in (`agy login
//           --status`, by its exit code: no token, no account is read)
//   local   Ollama lists the model of this machine (`ollama list`): fail when Ollama is not installed or lacks the
//           model (the provider's repair `model.pull` brings it), unverifiable when it does not answer (the service's
//           own proof fails then), as the `embeddings` check reads the local embeddings model

import { run } from "../../../server/checks/run.mjs";
import { ask } from "../lib/oc.mjs";
import { bin } from "../../../server/lib/bins.mjs";
import { localModel } from "../../../server/lib/local-model.mjs";
import { signinProgram } from "../../../server/lib/signin-program.mjs";

export const LOCAL_PROVIDERS = new Set(["ollama", "lmstudio", "omlx", "vllm", "sglang", "llama-cpp", "llamacpp", "apple-fm"]);

let memo = { at: 0, p: null };
let last = null;
export const RETRY = { tries: 3, pauseMs: 2000 };
const once = openclaw => ask(openclaw, ["models", "status", "--json"], 20000).then(r => {
  try { const j = r.ok ? JSON.parse(r.out) : null; return j && typeof j === "object" ? j : null; } catch { return null; }
});
async function tried(openclaw) {
  // A program that is not installed (a bare name) is not tried again: it will not appear in 2 s.
  const tries = String(openclaw ?? "").includes("/") ? RETRY.tries : 1;
  for (let i = 1; ; i++) {
    const j = await once(openclaw);
    if (j || i >= tries) return j;
    await new Promise(r => setTimeout(r, RETRY.pauseMs));
  }
}
async function status(openclaw) {
  if (memo.p && Date.now() - memo.at < 5000) return memo.p;
  const m = memo = { at: Date.now(), p: tried(openclaw) };
  m.p.then(j => { last = j; m.at = Date.now(); });
  return m.p;
}
/** Tests reset the cache between two states of the fake. */
export const forget = () => { memo = { at: 0, p: null }; last = null; };

/**
 * The name of OpenClaw's default model as the last model check read it ("ollama/qwen3:4b"), for the game to show
 * beside the mind: a model reference only (provider/model, plain characters), never a profile, a route or an account.
 * Null when no model check ran yet or the name does not look like a model reference.
 */
export function lastModel() {
  const ref = String(last?.resolvedDefault ?? last?.defaultModel ?? "");
  return /^[a-z0-9][a-z0-9._-]{0,39}\/[A-Za-z0-9._:@-]{1,80}$/.test(ref) ? ref : null;
}

/** Is the local model in `ollama list`: true, false (not listed, or Ollama not installed), null (no answer). */
export async function localServed(model = localModel()) {
  const p = bin("ollama");
  if (!p.includes("/")) return false;
  const r = await run(p, ["list"], 5000);
  if (!r.ok) return null;
  const want = model.includes(":") ? model : `${model}:latest`;
  return r.out.split("\n").slice(1).some(l => { const n = l.trim().split(/\s+/)[0]; return n === model || n === want; });
}

/** Is the Gemini API key where OpenClaw reads it: `alta-mind-key status gemini` exits 0 (true), else false. */
export async function geminiKey() {
  const path = signinProgram({ program: "alta-mind-key" });
  if (!path) return false;
  return (await run(path, ["status", "gemini"], 10000)).ok;
}

/** Is the Antigravity CLI signed in: `agy login --status` exits 0 (true), else false (not installed: false). */
export async function antigravitySignedIn() {
  const path = signinProgram({ program: "agy" });
  if (!path) return false;
  return (await run(path, ["login", "--status"], 15000)).ok;
}

/** Does OpenClaw have its plugin acpx (the one that runs `agy acp`): true, false, null (no answer). */
export async function acpxPlugin(openclaw) {
  const r = await ask(openclaw, ["plugins", "list", "--json"], 20000);
  if (!r.ok) return null;
  try {
    const list = JSON.parse(r.out)?.plugins;
    return Array.isArray(list) ? list.some(p => p?.id === "acpx" && p.enabled !== false) : null;
  } catch { return null; }
}

const pass = detail => ({ status: "pass", detail }), fail = detail => ({ status: "fail", detail });

/**
 * The verdict from the JSON of `openclaw models status --json` (pure: tested on its own). `o.primary`: the default
 * model is read (true) or a sign-in for the mind (false, the default). `o.key`: the Gemini API key is there (true,
 * false; read by the caller for `gemini`). `o.local`: the local model is listed by Ollama (true, false, null when Ollama
 * does not answer; read by the caller for `local` without primary).
 */
export function verdict(mind, j, o = {}) {
  if (!["claude", "codex", "gemini", "antigravity", "local"].includes(mind)) return { status: "unverifiable", detail: `model: unknown mind ${String(mind)}` };
  if (!o.primary && mind === "local") {
    // The runtime's default model is already a local one (the system's own mind): it thinks with it.
    const dflt = String(j?.resolvedDefault ?? j?.defaultModel ?? "");
    if (LOCAL_PROVIDERS.has(dflt.split("/")[0])) return pass("OpenClaw thinks with a local model");
    if (o.local === true) return pass("OpenClaw can think with a local model: Ollama serves it");
    if (o.local === false) return fail("The local model is not downloaded yet");
    return { status: "unverifiable", detail: "Ollama does not answer: whether the local model is there cannot be told" };
  }
  if (mind === "antigravity" && !o.signed) return fail("The Antigravity CLI is not signed in to a Google account");
  if (!o.primary && mind === "antigravity") {
    if (o.plugin === null) return { status: "unverifiable", detail: "openclaw plugins list did not answer" };
    return o.plugin ? pass("OpenClaw can think with Antigravity, through the Antigravity CLI") : fail("OpenClaw does not have its plugin acpx, which runs the Antigravity CLI");
  }
  if (!o.primary && mind === "gemini") return o.key ? pass("OpenClaw can think with Gemini: its API key is set") : fail("The Gemini API key is not set for OpenClaw");
  if (!j || typeof j !== "object") return { status: "unverifiable", detail: "openclaw models status did not answer" };
  const ref = String(j.resolvedDefault ?? j.defaultModel ?? "");
  const provider = ref.includes("/") ? ref.split("/")[0] : "";
  const auth = j.auth ?? {};
  const routes = Array.isArray(auth.runtimeAuthRoutes) ? auth.runtimeAuthRoutes : [];
  const oauth = [...(Array.isArray(auth.providersWithOAuth) ? auth.providersWithOAuth : []), ...Object.keys(auth.oauth?.providers ?? {})];
  const claudeRoute = routes.some(r => r?.provider === "anthropic" && r?.runtime === "claude-cli");
  const openaiSignin = routes.some(r => r?.provider === "openai") || oauth.includes("openai");
  if (!o.primary) {
    if (mind === "claude") return claudeRoute ? pass("OpenClaw can think with Claude, through the Claude Code sign-in") : fail("OpenClaw has no Claude Code sign-in yet");
    return openaiSignin ? pass("OpenClaw can think with ChatGPT (Codex), through the ChatGPT sign-in") : fail("OpenClaw has no ChatGPT sign-in yet");
  }
  if (!provider) return fail("OpenClaw has no default model yet");
  if (mind === "claude") {
    if (provider !== "anthropic") return fail("OpenClaw's default model is not Claude");
    return claudeRoute ? pass("OpenClaw thinks with Claude, through the Claude Code sign-in") : fail("OpenClaw uses Claude, but not through the Claude Code sign-in");
  }
  if (mind === "codex") {
    if (provider !== "openai") return fail("OpenClaw's default model is not ChatGPT (Codex)");
    return openaiSignin ? pass("OpenClaw thinks with ChatGPT (Codex), through your sign-in") : fail("OpenClaw uses an OpenAI model, but without the ChatGPT sign-in");
  }
  if (mind === "gemini") {
    if (provider !== "google") return fail("OpenClaw's default model is not Gemini");
    return o.key ? pass("OpenClaw thinks with Gemini, with its API key") : fail("OpenClaw uses Gemini, but its API key is not set");
  }
  if (mind === "antigravity") return provider === "acp-antigravity" ? pass("OpenClaw thinks with Antigravity, through the Antigravity CLI") : fail("OpenClaw's default model is not an Antigravity one");
  return LOCAL_PROVIDERS.has(provider) ? pass("OpenClaw thinks with a local model") : fail("OpenClaw's default model is not a local one");
}

export default async function model(k, env) {
  const primary = k?.primary === true;
  const o = { primary };
  if (k?.mind === "gemini") o.key = await geminiKey();
  if (k?.mind === "local" && !primary) o.local = await localServed();
  if (k?.mind === "antigravity") {
    o.signed = await antigravitySignedIn();
    if (o.signed && !primary) o.plugin = await acpxPlugin(env.openclaw);
  }
  // A sign-in read from OpenClaw (claude, codex, or a default model, a local one included): its status; Gemini's key
  // without primary needs nothing of OpenClaw.
  const needs = primary || k?.mind === "claude" || k?.mind === "codex" || k?.mind === "local";
  return verdict(k?.mind, needs ? await status(env.openclaw) : null, o);
}

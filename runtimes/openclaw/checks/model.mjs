// model { mind }: OpenClaw's default model thinks with that mind. Read only: `openclaw models status --json`, run
// once for every model check of a round (cached 5 s). Just after a Gateway restart (runtime.bind) the command can be
// slow or fail for a moment: a run that fails or prints no JSON is tried again, twice, 2 s apart. Only the provider of the default model and its routes are
// read; no profile, token or account leaves this file.
//   claude  default model `anthropic/…` run through the local Claude Code sign-in (runtime route `claude-cli`)
//   codex   default model `openai/…` with an OpenAI sign-in (a runtime route, or an OAuth profile for openai)
//   local   default model of a local provider (ollama, lmstudio, omlx, vllm, sglang, llama.cpp)

import { run } from "../../../server/checks/run.mjs";

export const LOCAL_PROVIDERS = new Set(["ollama", "lmstudio", "omlx", "vllm", "sglang", "llama-cpp", "llamacpp", "apple-fm"]);

let memo = { at: 0, p: null };
let last = null;
export const RETRY = { tries: 3, pauseMs: 2000 };
const once = openclaw => run(openclaw, ["models", "status", "--json"], 20000).then(r => {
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

/** The verdict from the JSON of `openclaw models status --json` (pure: tested on its own). */
export function verdict(mind, j) {
  if (!j || typeof j !== "object") return { status: "unverifiable", detail: "openclaw models status did not answer" };
  const ref = String(j.resolvedDefault ?? j.defaultModel ?? "");
  const provider = ref.includes("/") ? ref.split("/")[0] : "";
  const auth = j.auth ?? {};
  const routes = Array.isArray(auth.runtimeAuthRoutes) ? auth.runtimeAuthRoutes : [];
  const oauth = [...(Array.isArray(auth.providersWithOAuth) ? auth.providersWithOAuth : []), ...Object.keys(auth.oauth?.providers ?? {})];
  if (!provider) return { status: "fail", detail: "OpenClaw has no default model yet" };
  if (mind === "claude") {
    if (provider !== "anthropic") return { status: "fail", detail: "OpenClaw's default model is not Claude" };
    return routes.some(r => r?.provider === "anthropic" && r?.runtime === "claude-cli")
      ? { status: "pass", detail: "OpenClaw thinks with Claude, through the Claude Code sign-in" }
      : { status: "fail", detail: "OpenClaw uses Claude, but not through the Claude Code sign-in" };
  }
  if (mind === "codex") {
    if (provider !== "openai") return { status: "fail", detail: "OpenClaw's default model is not ChatGPT (Codex)" };
    return routes.some(r => r?.provider === "openai") || oauth.includes("openai")
      ? { status: "pass", detail: "OpenClaw thinks with ChatGPT (Codex), through your sign-in" }
      : { status: "fail", detail: "OpenClaw uses an OpenAI model, but without the ChatGPT sign-in" };
  }
  if (mind === "local") return LOCAL_PROVIDERS.has(provider) ? { status: "pass", detail: "OpenClaw thinks with a local model" } : { status: "fail", detail: "OpenClaw's default model is not a local one" };
  return { status: "unverifiable", detail: `model: unknown mind ${String(mind)}` };
}

export default async function model(k, env) {
  return verdict(k.mind, await status(env.openclaw));
}

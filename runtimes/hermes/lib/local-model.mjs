// The window (tokens of a conversation) a local model's server really serves to Hermes, for `bind mind local`. Seen on
// Ollama 0.40.25 and Hermes Agent v1.0.8:
//
//   Hermes speaks to Ollama by its OpenAI address (/v1), which ignores the window a request asks for (`options.num_ctx`,
//   Hermes' `model.ollama_num_ctx`): the model is loaded with the server's default, 4,096 or 8,192 tokens, and a longer
//   conversation is cut without a word. The window counts there only when the model itself carries it. So on Ollama the
//   adapter adds a variant of the model, `<model>-alta-<window>` (POST /api/create, `from` and `num_ctx`): the same
//   weights, no download, the owner's model untouched. Ollama never serves more than the model was trained for,
//   whatever is asked: a model under Hermes' floor is refused here, in words, instead of forgetting later.
//
//   Any other server (llama.cpp, vLLM, LM Studio) serves the window it was started with: `args.context` says it.

export const FLOOR = 64000;   // Hermes refuses a smaller window
const USUAL = 65536;          // what is asked when the bind names none
const TIMEOUT = 15000;

const rootOf = baseUrl => baseUrl.replace(/\/+$/, "").replace(/\/v1$/, "");
const variantOf = (model, n) => `${model.includes(":") ? model : `${model}:latest`}-alta-${n}`;
export const isVariantOf = (name, model) => /-alta-\d+$/.test(name) && variantOf(model, name.split("-").pop()) === name;

/** @param {string} url @param {object} [body] @param {AbortSignal} [signal] */
async function ask(url, body, signal) {
  const r = await fetch(url, { redirect: "error", signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT)]) : AbortSignal.timeout(TIMEOUT),
    ...(body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {}) });
  /** @type {any} */
  let json = null;
  try { json = await r.json(); } catch { /* not JSON: not Ollama's answer */ }
  return { status: r.status, json };
}

/**
 * The model to name to Hermes and the window it is served with: { ok, model, context? }, or { ok: false, error }.
 * @param {{ baseUrl: string, model: string, context?: number }} a
 * @param {{ signal?: AbortSignal, log?: (line: string) => void }} [ctx]
 * @returns {Promise<{ ok: boolean, model?: string, context?: number, error?: string }>}
 */
export async function served({ baseUrl, model, context }, { signal, log } = {}) {
  const root = rootOf(baseUrl);
  try {
    const v = await ask(`${root}/api/version`, undefined, signal);
    if (typeof v.json?.version !== "string") return { ok: true, model, ...(context ? { context } : {}) };
    const show = await ask(`${root}/api/show`, { model }, signal);
    if (show.status === 404) return { ok: false, error: `Ollama does not have the model ${model}: ollama pull ${model}` };
    const info = show.json?.model_info ?? {};
    const max = Number(Object.entries(info).find(([k]) => k.endsWith(".context_length"))?.[1]) || 0;
    if (show.status !== 200 || !max) return { ok: false, error: `Ollama does not say how long a conversation ${model} can hold` };
    const want = context ?? Math.min(max, USUAL);
    if (max < want || want < FLOOR) return { ok: false, error: `${model} holds a conversation of ${max} tokens at most, and ${Math.max(want, FLOOR)} are needed: choose another model` };
    const name = variantOf(model, want);
    const made = await ask(`${root}/api/create`, { model: name, from: model, parameters: { num_ctx: want }, stream: false }, signal);
    if (made.json?.status !== "success") return { ok: false, error: `Ollama did not add ${name}` };
    log?.(`${name} added to Ollama: the same weights, a conversation of ${want} tokens`);
    return { ok: true, model: name, context: want };
  } catch (e) {
    return { ok: false, error: signal?.aborted ? "cancelled" : `no model server answers at ${root}` };
  }
}

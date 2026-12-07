// embeddings { provider }: the embeddings model the memory indexes with, through that provider, is on this machine.
// Not the runtime's mind (`model { mind }`): the memory's search has its own model, whatever mind the owner picked.
//
//   embeddings { provider: "ollama" }   the provider's embeddings model (EMBEDDINGS_MODELS in core/quests/standard.ts,
//                                       the model the memory part pulls) is in `ollama list`
//
// Verdicts: `pass` when the model is listed; `fail` when Ollama is not installed or does not list the model (the
// repair `model.pull` brings both); `unverifiable` when Ollama is installed but does not answer: whether the model is
// there cannot be told then, and the service's own proof (`service { id: "ollama" }`) is the one that fails and
// restarts it. Read only: one `ollama list`, a 5 s timeout, nothing downloaded, no model called.

import { bin } from "../lib/bins.mjs";
import { core } from "../lib/core.mjs";
import { run } from "./run.mjs";

const Q = await core("quests/standard.ts");

/** Is `model` among the names of `ollama list`'s output (a name without a tag is `:latest`). */
export function listed(out, model) {
  const want = model.includes(":") ? model : `${model}:latest`;
  return String(out).split("\n").slice(1).some(l => { const n = l.trim().split(/\s+/)[0]; return n === model || n === want; });
}

export default async function embeddings(k, env, via = "") {
  const model = Object.hasOwn(Q.EMBEDDINGS_MODELS, String(k.provider)) ? Q.EMBEDDINGS_MODELS[k.provider] : null;
  if (!model) return { status: "unverifiable", detail: `embeddings: provider ${Q.EMBEDDINGS_PROVIDERS.join(", ")}` };
  const p = bin("ollama");
  if (!p.includes("/")) return { status: "fail", detail: `Ollama is not installed, so the embeddings model ${model} is not there${via}` };
  const r = await run(p, ["list"], 5000);
  if (!r.ok) return { status: "unverifiable", detail: `Ollama does not answer: the embeddings model ${model} cannot be read${via}` };
  return listed(r.out, model)
    ? { status: "pass", detail: `the embeddings model ${model} is there${via}` }
    : { status: "fail", detail: `the embeddings model ${model} is not in Ollama${via}` };
}

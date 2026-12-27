// embeddings { provider }: the memory indexes its pages for search through that provider (the need kind `embeddings`,
// docs/standards/alta-chart-extensions-0.2.md §4a). Not the runtime's mind (`model { mind }`): the memory's search has its own
// model, whatever mind the owner picked.
//
//   embeddings { provider: "ollama" }   the provider's embeddings model (EMBEDDINGS_MODELS in core/steps/checks.ts,
//                                       the model the memory part pulls) is in `ollama list`
//   embeddings { provider: "openai" }   the memory's configured embeddings model (`gbrain config get embedding_model`,
//   embeddings { provider: "voyage" }   "<provider>:<model>") belongs to that provider, and a key for it is set: the
//                                       status command of the provider's sign-in tool (core/runs/signin.ts) exits 0.
//                                       The key itself is never read, printed or returned.
//
// Verdicts, ollama: `pass` when the model is listed; `fail` when Ollama is not installed or does not list the model
// (the repair `model.pull` brings both); `unverifiable` when Ollama is installed but does not answer: whether the model
// is there cannot be told then, and the service's own proof (`service { id: "ollama" }`) is the one that fails and
// restarts it. Cloud: `pass` when both hold; `fail` when the memory is not installed, has no embeddings model set, has
// one of another provider, or no key is set (the provider's repair `signin.again` asks for the key again).
// Read only: one `ollama list`, or one `gbrain config get` and one status command; 5 to 10 s timeouts, nothing
// downloaded, no model called, no network.

import { bin } from "../lib/bins.mjs";
import { core } from "../lib/core.mjs";
import { run } from "./run.mjs";

const Q = await core("steps/checks.ts");
const N = await core("charts/needs.ts");
const S = await core("runs/signin.ts");

/** Is `model` among the names of `ollama list`'s output (a name without a tag is `:latest`). */
export function listed(out, model) {
  const want = model.includes(":") ? model : `${model}:latest`;
  return String(out).split("\n").slice(1).some(l => { const n = l.trim().split(/\s+/)[0]; return n === model || n === want; });
}

/** The last line of `gbrain config get`'s output: the value ("" when nothing is printed). */
const lastLine = out => String(out).split("\n").map(l => l.trim()).filter(Boolean).at(-1) ?? "";

async function local(model, via) {
  const p = bin("ollama");
  if (!p.includes("/")) return { status: "fail", detail: `Ollama is not installed, so the embeddings model ${model} is not there${via}` };
  const r = await run(p, ["list"], 5000);
  if (!r.ok) return { status: "unverifiable", detail: `Ollama does not answer: the embeddings model ${model} cannot be read${via}` };
  return listed(r.out, model)
    ? { status: "pass", detail: `the embeddings model ${model} is there${via}` }
    : { status: "fail", detail: `the embeddings model ${model} is not in Ollama${via}` };
}

async function cloud(id, via) {
  const row = N.provider(id);
  const name = row?.service?.name ?? id;
  const g = bin("gbrain");
  if (!g.includes("/")) return { status: "fail", detail: `the memory is not installed, so it does not index with ${name}${via}` };
  const r = await run(g, ["config", "get", "embedding_model"], 10000);
  const model = r.ok ? lastLine(r.out) : "";
  if (!model) return { status: "fail", detail: `the memory has no embeddings model set${via}` };
  const of = model.split(":", 1)[0];
  if (of !== id) return { status: "fail", detail: `the memory indexes with ${model.slice(0, 120)}, not with ${name}${via}` };
  // The key: the status of the provider's sign-in tool, by its exit code only (never its output, never the key).
  const tool = S.signinTool(row?.signins?.[0]?.args?.tool);
  const kp = tool ? bin(tool.program) : "";
  if (!tool || !kp.includes("/")) return { status: "fail", detail: `no ${name} key can be read here: the ${tool?.program ?? "key"} command is not installed${via}` };
  const k = await run(kp, [...tool.status.argv], 5000);
  return k.ok
    ? { status: "pass", detail: `the memory indexes with ${model.slice(0, 120)}, and a ${name} key is set${via}` }
    : { status: "fail", detail: `no ${name} key is set for the memory${via}` };
}

export default async function embeddings(k, env, via = "") {
  const id = String(k.provider);
  if (!Q.EMBEDDINGS_PROVIDERS.includes(id)) return { status: "unverifiable", detail: `embeddings: provider ${Q.EMBEDDINGS_PROVIDERS.join(", ")}` };
  const model = Object.hasOwn(Q.EMBEDDINGS_MODELS, id) ? Q.EMBEDDINGS_MODELS[id] : null;
  return model ? local(model, via) : cloud(id, via);
}

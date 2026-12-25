// memory { provider?, upkeep? }: the memory is there and can work (docs/standards/runs-routes-checks.md, RFC 0075).
//
//   memory {}                      gbrain is installed, it holds a brain, it has an embeddings model, and a model that
//                                  runs on this machine is in `ollama list`
//   memory { provider: "ollama" }  and that model belongs to that provider (a need of the kind `embeddings`)
//   memory { upkeep: true }        and the model of its upkeep is set; one that runs on this machine is there too. A
//                                  brain indexed by a cloud API has no model of its own for it: nothing more is asked
//
// The marker of a part (`part { id }`) says that its step ended once; this check reads what the step left. Whether the
// memory's server answers is a service's own proof (`service { id }`). `fail` names what is missing; `unverifiable` when
// Ollama is installed and does not answer: whether the model is there cannot be told then.
// Read only: `gbrain engine status`, one or two `gbrain config get` and one `ollama list`; 5 to 10 s timeouts, no model
// called, no network. Of what they print, only a model's name is kept.

import { bin } from "../lib/bins.mjs";
import { core } from "../lib/core.mjs";
import { listed } from "./embeddings.mjs";
import { run } from "./run.mjs";

const Q = await core("steps/checks.ts");
const N = await core("charts/needs.ts");

const lastLine = out => String(out).split("\n").map(l => l.trim()).filter(Boolean).at(-1) ?? "";
const LOCAL = "ollama:";

export default async function memory(k, env, via = "") {
  if (k.provider !== undefined && !Q.EMBEDDINGS_PROVIDERS.includes(k.provider)) return { status: "unverifiable", detail: `memory: provider ${Q.EMBEDDINGS_PROVIDERS.join(", ")}` };
  const no = detail => ({ status: "fail", detail: `${detail}${via}` });
  const g = bin("gbrain");
  if (!g.includes("/")) return no("the memory's program, gbrain, is not installed");
  const get = async key => { const r = await run(g, ["config", "get", key], 10000); return r.ok ? lastLine(r.out).slice(0, 120) : ""; };
  const st = await run(g, ["engine", "status", "--json"], 10000);
  let brain = {};
  try { brain = JSON.parse(String(st.out).slice(String(st.out).indexOf("{"))); } catch { /* no status: no brain */ }
  if (!st.ok || !(brain?.config_file_engine || brain?.database_url)) return no("the memory is not set up: gbrain holds no brain yet");
  const model = await get("embedding_model");
  if (!model) return no("the memory has no embeddings model set");
  if (k.provider !== undefined && model.split(":", 1)[0] !== k.provider) return no(`the memory indexes with ${model}, not with ${N.provider(k.provider)?.service?.name ?? k.provider}`);
  const wanted = [model];
  if (k.upkeep === true && model.startsWith(LOCAL)) {
    const chat = await get("chat_model");
    if (!chat) return no("the memory has no model set for its upkeep");
    wanted.push(chat);
  }
  const local = wanted.filter(m => m.startsWith(LOCAL)).map(m => m.slice(LOCAL.length));
  if (local.length) {
    const o = bin("ollama");
    if (!o.includes("/")) return no(`Ollama is not installed, so the memory's model ${local[0]} is not there`);
    const r = await run(o, ["list"], 5000);
    if (!r.ok) return { status: "unverifiable", detail: `Ollama does not answer: the memory's model ${local[0]} cannot be read${via}` };
    const missing = local.find(m => !listed(r.out, m));
    if (missing) return no(`the memory's model ${missing} is not in Ollama`);
  }
  return { status: "pass", detail: `the memory works with ${wanted.join(" and ")}${via}` };
}

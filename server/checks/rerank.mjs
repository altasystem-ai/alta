// rerank { provider }: who ranks what the memory's search finds (the need kind `rerank`,
// docs/standards/alta-chart-extensions-0.2.md §4a, RFC 0066).
//
//   rerank { provider: "voyage-rerank" }  the memory's ranking is turned on (`gbrain config get search.reranker.enabled`
//                                         says `true`) and a key for its service is set: the status command of the
//                                         provider's sign-in tool (core/runs/signin.ts) exits 0
//   rerank { provider: "memory-order" }   the memory's ranking is turned off (`false`): nothing of a search is sent
//
// It passes only when the setting is the one chosen: on without its key, or the other way round, it fails, and the part
// `memory` applied again sets it. The key is never read, printed or returned, and neither provider is called. Read
// only: one `gbrain config get` and, for a service, one status command; 5 to 10 s timeouts, no network.

import { bin } from "../lib/bins.mjs";
import { core } from "../lib/core.mjs";
import { run } from "./run.mjs";

const Q = await core("steps/checks.ts");
const N = await core("charts/needs.ts");
const S = await core("runs/signin.ts");

export default async function rerank(k, env, via = "") {
  const id = String(k.provider);
  if (!Q.RERANK_PROVIDERS.includes(id)) return { status: "unverifiable", detail: `rerank: provider ${Q.RERANK_PROVIDERS.join(", ")}` };
  const row = N.provider(id), name = row?.service?.name;
  const g = bin("gbrain");
  if (!g.includes("/")) return { status: "fail", detail: `the memory is not installed, so nothing ranks its search${via}` };
  const r = await run(g, ["config", "get", "search.reranker.enabled"], 10000);
  const set = r.ok ? String(r.out).split("\n").map(l => l.trim()).filter(Boolean).at(-1) ?? "" : "";
  if (set !== "true" && set !== "false") return { status: "fail", detail: `the memory does not say whether its search is ranked by a service${via}` };
  if (!name) return set === "false" ? { status: "pass", detail: `the memory keeps its own order${via}` } : { status: "fail", detail: `the memory's search is still ranked by a service${via}` };
  if (set !== "true") return { status: "fail", detail: `the ranking by ${name} is not turned on${via}` };
  const tool = S.signinTool(row.signins[0]?.args?.tool), kp = tool ? bin(tool.program) : "";
  if (!tool || !kp.includes("/")) return { status: "fail", detail: `no ${name} key can be read here: the ${tool?.program ?? "key"} command is not installed${via}` };
  return (await run(kp, [...tool.status.argv], 5000)).ok
    ? { status: "pass", detail: `${name} ranks what the memory finds, and its key is set${via}` }
    : { status: "fail", detail: `no ${name} key is set for the memory${via}` };
}

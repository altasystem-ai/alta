// alta-mcp { chart?, space? }: an instance's Alta server is connected (RFC 0020 §6): the owner's server holds a token for the
// instance (its record's shape only, never a token) and the bound runtime holds the server under the instance's runtime
// name (the runtime's own `mcp` check, from its config). `chart`: the chart, when the proof is not that chart's own
// (env.chart otherwise); the space is the check's own `space` (the instance's, RFC 0020 §5), else the step's
// (env.space), else the chart's scope. Read only.

import { HOME } from "../lib/paths.mjs";
import { routedCheck } from "../runtimes/route.mjs";
import { CHART_ID, scopeOf, serverName } from "./instance.mjs";
import { hasToken } from "./tokens.mjs";

export default async function altaMcp(k, env = {}, via = "") {
  const chart = k?.chart ?? env.chart;
  if (!CHART_ID.test(String(chart ?? ""))) return { status: "unverifiable", detail: `alta-mcp: no chart to read${via}` };
  const home = env.home ?? HOME;
  const { scope, found } = scopeOf(chart, k?.space ?? env.space, home);
  if (!found) return { status: "fail", detail: `the chart ${chart} is not installed in ${scope}${via}` };
  if (!hasToken(scope, chart, home)) return { status: "fail", detail: `no token of Alta's server for ${scope}/${chart}${via}` };
  const r = await routedCheck({ type: "mcp", server: serverName(scope, chart) }, { ...env, chart }, via);
  return r?.status === "pass" ? { status: "pass", detail: `Alta's tools connected for ${scope}/${chart}${via}` } : r;
}

// need { id, chart }: a need of an installed chart is met: the provider its release is bound to answers its own proof
// (docs/standards/alta-chart-extensions-0.2.md, "Needs": a signin, channel or model check of the provider table). The install
// plan and the guard loop already replace a chart's own `need` proofs with the provider's; this file answers one met
// elsewhere (a quest that names a chart's need). A provider with no proof (the local inbox, `inbox`) is always met. Read only.

import { readFileSync } from "node:fs";
import { HOME } from "../lib/paths.mjs";
import { releaseFile } from "../spaces/release-file.mjs";
import { core } from "../lib/core.mjs";

const N = await core("charts/needs.ts");
const ID = /^[a-z][a-z0-9-]{1,40}$/;
const NEED = /^[a-z][a-z0-9-]{0,31}$/;

export default async function need(k, env, via = "") {
  const id = String(k.id ?? ""), chart = String(k.chart ?? "");
  if (!NEED.test(id) || !ID.test(chart)) return { status: "unverifiable", detail: "need: the id of a need and the chart that declares it" };
  let r = null;
  try { r = JSON.parse(readFileSync(releaseFile(chart, { home: env?.home ?? HOME, space: k.space ?? env?.space, project: k.project ?? env?.project }), "utf8")); } catch { /* not installed or not JSON: no release */ }
  if (!r || r.chart !== chart) return { status: "fail", detail: `the chart ${chart} is not installed${via}` };
  const p = N.provider(r.bindings?.[id]);
  if (!p) return { status: "fail", detail: `the need ${id} of ${chart} is not bound${via}` };
  if (!p.proof) return { status: "pass", detail: `the need ${id} of ${chart} goes with ${p.id}${via}` };
  const { runCheck } = await import("./index.mjs");
  const res = await runCheck(p.proof, k.space ? { ...env, space: k.space } : env);
  return { ...res, detail: `${p.id}: ${res.detail ?? res.status}${via}` };
}

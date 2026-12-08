// chart { id, version? }: an Agent Chart is installed here: its release record ~/.local/state/alta/charts/<id>/
// release.json (docs/standards/alta-chart-0.1.md §14), at a version in the range when one is given.
// chart { id, value }: the release holds an answer to that value that passes the value's rules (a value step).
// chart { id, need }: the release holds a binding for that need; for a chart of kind system, the owner's default of the
// need's kind counts too (a need step, RFC 0003 §7).
// chart { id, options: true }: the release holds an answer of the step options (a list of chart ids, maybe empty).
// Read only; the result never carries a value.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { HOME } from "../lib/paths.mjs";

const CORE = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "core");
const semver = await import(pathToFileURL(join(CORE, "charts", "semver.ts")).href);
const { core } = await import("../lib/core.mjs");
const V = await core("charts/values.ts");
const N = await core("charts/needs.ts");
const ID = /^[a-z][a-z0-9-]{1,40}$/;
const KEY = /^[a-z][a-z0-9-]{0,31}$/;
const readJson = f => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };

export default async function chart(k, env, via = "") {
  const id = String(k.id ?? "");
  if (!ID.test(id)) return { status: "unverifiable", detail: "chart: not a chart id" };
  const home = env?.home ?? HOME;
  const r = readJson(join(home, ".local", "state", "alta", "charts", id, "release.json"));
  if (!r || r.chart !== id || typeof r.version !== "string") return { status: "fail", detail: `the chart ${id} is not installed${via}` };
  if (k.options !== undefined) {
    if (k.options !== true) return { status: "unverifiable", detail: "chart: options is true" };
    return Array.isArray(r.options) ? { status: "pass", detail: `${id}: the options are answered${via}` } : { status: "fail", detail: `${id}: the options are not answered yet${via}` };
  }
  if (k.value !== undefined || k.need !== undefined) {
    const c = typeof r.folder === "string" ? readJson(join(r.folder, "chart.json")) : null;
    if (!c || c.id !== id) return { status: "unverifiable", detail: `the files of ${id} are not here${via}` };
    if (k.value !== undefined) {
      const v = String(k.value);
      if (!KEY.test(v) || !Object.hasOwn(c.values ?? {}, v)) return { status: "unverifiable", detail: `${v} is not a value of ${id}${via}` };
      const has = Object.hasOwn(r.values ?? {}, v) && r.values[v] !== "" && r.values[v] !== null;
      if (!has || V.answerProblems(c.values, v, r.values[v]).length) return { status: "fail", detail: `${id}: ${v} is not answered yet${via}` };
      return { status: "pass", detail: `${id}: ${v} is answered${via}` };
    }
    const n = String(k.need);
    const need = N.needsOf(c)[n];
    if (!KEY.test(n) || !need) return { status: "unverifiable", detail: `${n} is not a need of ${id}${via}` };
    if (N.provider(r.bindings?.[n])) return { status: "pass", detail: `${id}: ${n} is bound${via}` };
    const own = c.kind === "system" ? N.ownerFromAnswers(readJson(join(home, ".config", "alta", "onboarding.json")))[need.kind] : undefined;
    if (own && N.candidates(need, [own]).some(p => p.id === own)) return { status: "pass", detail: `${id}: ${n} goes with your default${via}` };
    return { status: "fail", detail: `${id}: ${n} is not chosen yet${via}` };
  }
  if (k.version !== undefined && !semver.satisfies(r.version, String(k.version))) return { status: "fail", detail: `the chart ${id} is at ${r.version}, not ${k.version}${via}` };
  return { status: "pass", detail: `the chart ${id} ${r.version} is installed${via}` };
}

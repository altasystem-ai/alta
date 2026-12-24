// chart { id, version?, space? }: (`space`: the space whose instance is read, RFC 0020 §5; else env.space)
// chart { id, version? }: an Agent Chart is installed here: its release record (docs/standards/alta-chart-0.1.md §14),
// ~/.local/state/alta/charts/<id>/release.json for the machine scope, else the one of the space the check runs for
// (`env.space`, `default` when none: ~/.local/state/alta/spaces/<space>/charts/<id>/release.json, RFC 0020 §2), at a
// version in the range when one is given.
// chart { id, value }: the release holds an answer to that value that passes the value's rules (a value step); for an
// optional value (`required: false`) an empty answer counts: the owner left it out.
// chart { id, need }: the release holds a binding for that need (an optional need is never owed: it passes); for a
// chart of kind system, the owner's default of the need's kind counts too (a need step, RFC 0003 §7).
// chart { id, undone }: the release, being removed, notes that this step of its removal (`undo-…`) ran and ended well
// (written by the run engine, server/charts/conditions.mjs `undoEnded`): the proof of a step of the remove quest. With
// the chart gone (forgotten after the last step of its removal) every such step passes.
// chart { id, adding: true }: set by the engine on the steps of a chart being added (alta-chart §14, "Before the
// agreement"): the answers kept so far count as its release's would. Without it, a chart being added is not installed.
// Read only; the result never carries a value.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { HOME } from "../lib/paths.mjs";
import { addingFile, releaseFile } from "../spaces/release-file.mjs";
import { releaseChart } from "../lib/release-folder.mjs";

const CORE = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "core");
const semver = await import(pathToFileURL(join(CORE, "charts", "semver.ts")).href);
const { core } = await import("../lib/core.mjs");
const V = await core("charts/values.ts");
const N = await core("charts/needs.ts");
const ID = /^[a-z][a-z0-9-]{1,40}$/;
const KEY = /^[a-z][a-z0-9-]{0,31}$/;
const UNDO = /^undo-[a-z0-9][a-z0-9-]{0,63}$/;
const readJson = f => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };

export default async function chart(k, env, via = "") {
  const id = String(k.id ?? "");
  if (!ID.test(id)) return { status: "unverifiable", detail: "chart: not a chart id" };
  const home = env?.home ?? HOME;
  const at = { home, space: k.space ?? env?.space, project: k.project ?? env?.project };
  const kept = readJson(releaseFile(id, at));
  const r = kept?.chart !== id && k.adding === true ? readJson(addingFile(id, at)) : kept;
  // A step of a removal whose chart is gone: its removal ended (the server forgets a chart after its last step).
  if ((!r || r.chart !== id) && k.undone !== undefined && UNDO.test(String(k.undone))) return { status: "pass", detail: `${id} is removed${via}` };
  if (!r || r.chart !== id || typeof r.version !== "string") return { status: "fail", detail: `the chart ${id} is not installed${via}` };
  if (k.undone !== undefined) {
    const step = String(k.undone);
    if (!UNDO.test(step)) return { status: "unverifiable", detail: `chart: not a step of a removal${via}` };
    const at = r.removing === true && r.undone && typeof r.undone === "object" ? r.undone[step] : undefined;
    return typeof at === "string" ? { status: "pass", detail: `${id}: this step of its removal ran${via}` } : { status: "fail", detail: `${id}: this step of its removal has not run${via}` };
  }
  if (k.value !== undefined || k.need !== undefined) {
    const c = releaseChart(r);
    if (!c || c.id !== id) return { status: "unverifiable", detail: `the files of ${id} are not here${via}` };
    if (k.value !== undefined) {
      const v = String(k.value);
      if (!KEY.test(v) || !Object.hasOwn(c.values ?? {}, v)) return { status: "unverifiable", detail: `${v} is not a value of ${id}${via}` };
      // An optional value the owner left empty is answered too (its step kept "", or null): it was seen and left out.
      const has = Object.hasOwn(r.values ?? {}, v) && (c.values[v]?.required === false || (r.values[v] !== "" && r.values[v] !== null));
      if (!has || V.answerProblems(c.values, v, r.values[v]).length) return { status: "fail", detail: `${id}: ${v} is not answered yet${via}` };
      return { status: "pass", detail: `${id}: ${v} is answered${via}` };
    }
    const n = String(k.need);
    const need = N.needsOf(c)[n];
    if (!KEY.test(n) || !need) return { status: "unverifiable", detail: `${n} is not a need of ${id}${via}` };
    if (N.provider(r.bindings?.[n])) return { status: "pass", detail: `${id}: ${n} is bound${via}` };
    // An optional need is never owed: unticked (`none`) or left out until a provider is there, the chart works.
    if (need.optional) return { status: "pass", detail: `${id}: ${n} is not used${via}` };
    const own = c.kind === "system" ? N.ownerFromAnswers(readJson(join(home, ".config", "alta", "onboarding.json")))[need.kind] : undefined;
    if (own && N.candidates(need, [own]).some(p => p.id === own)) return { status: "pass", detail: `${id}: ${n} goes with your default${via}` };
    return { status: "fail", detail: `${id}: ${n} is not chosen yet${via}` };
  }
  if (k.version !== undefined && !semver.satisfies(r.version, String(k.version))) return { status: "fail", detail: `the chart ${id} is at ${r.version}, not ${k.version}${via}` };
  return { status: "pass", detail: `the chart ${id} ${r.version} is installed${via}` };
}

// A part of the Alta install is applied: the engine's own marker ~/.local/state/alta/steps/<part>.json, written by a
// successful `alta-step <part> apply` (engine/STEPS.md §4: what `blocked` and `alta-step list` read). Read only, no
// program run. Passes when the marker says status ok; the result says the day, never a path or the engine's folder.
// With `inputs` (`part { id, inputs: { channel: "telegram" } }`, a chart's "need:<id>" bound to its provider): only when
// the part was applied with them, as its marker keeps them (`inputs`). A part applied with another provider, or before
// the marker kept its inputs, is to apply again.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { HOME } from "../lib/paths.mjs";
import { core } from "../lib/core.mjs";

export const PARTS = ["machine", "mind", "tools", "memory", "agents", "map", "modules", "upkeep"];
const N = await core("charts/needs.ts");

export default async function part(k, env, via = "") {
  const id = String(k.id ?? "");
  if (!PARTS.includes(id)) return { status: "unverifiable", detail: `part: unknown part ${id.slice(0, 20)}` };
  let m = null;
  try { m = JSON.parse(readFileSync(join(env?.home ?? HOME, ".local", "state", "alta", "steps", `${id}.json`), "utf8")); } catch { /* no mark of the step yet */ }
  if (m?.status !== "ok") return { status: "fail", detail: `the part ${id} is not installed yet${via}` };
  // Each input in the engine's words: the same words the run passes to `alta-step` (resolveRefs, providerWord).
  const kept = m.inputs && typeof m.inputs === "object" ? m.inputs : {};
  for (const [name, want] of Object.entries(k.inputs && typeof k.inputs === "object" ? k.inputs : {})) {
    const now = N.providerWord(want) ?? String(want);
    const was = typeof kept[name] === "string" ? kept[name] : null;
    if (was === null) return { status: "fail", detail: `the part ${id} was applied before its ${name} was kept, now ${now}${via}` };
    if (was !== now) return { status: "fail", detail: `the part ${id} was applied with ${name} ${was}, now ${now}${via}` };
  }
  const at = typeof m.at === "string" && /^\d{4}-\d{2}-\d{2}/.test(m.at) ? m.at.slice(0, 10) : null;
  return { status: "pass", detail: `the part ${id} is installed${at ? ` (${at})` : ""}${via}` };
}

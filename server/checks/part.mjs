// A part of the Alta install is applied: the engine's own marker ~/.local/state/alta/steps/<part>.json, written by a
// successful `alta-step <part> apply` (engine/STEPS.md §4: what `blocked` and `alta-step list` read). Read only, no
// program run. Passes when the marker says status ok; the result says the day, never a path or the engine's folder.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { HOME } from "../lib/paths.mjs";

export const PARTS = ["machine", "mind", "memory", "agents", "map", "modules"];

export default async function part(k, env, via = "") {
  const id = String(k.id ?? "");
  if (!PARTS.includes(id)) return { status: "unverifiable", detail: `part: unknown part ${id.slice(0, 20)}` };
  let m = null;
  try { m = JSON.parse(readFileSync(join(env?.home ?? HOME, ".local", "state", "alta", "steps", `${id}.json`), "utf8")); } catch {}
  if (m?.status !== "ok") return { status: "fail", detail: `the part ${id} is not installed yet${via}` };
  const at = typeof m.at === "string" && /^\d{4}-\d{2}-\d{2}/.test(m.at) ? m.at.slice(0, 10) : null;
  return { status: "pass", detail: `the part ${id} is installed${at ? ` (${at})` : ""}${via}` };
}

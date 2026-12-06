// chart { id, version? }: an Agent Chart is installed here: its release record ~/.local/state/alta/charts/<id>/
// release.json (docs/standards/alta-chart-0.1.md §14), at a version in the range when one is given. Read only.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { HOME } from "../lib/paths.mjs";

const CORE = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "core");
const semver = await import(pathToFileURL(join(CORE, "charts", "semver.ts")).href);
const ID = /^[a-z][a-z0-9-]{1,40}$/;

export default async function chart(k, env, via = "") {
  const id = String(k.id ?? "");
  if (!ID.test(id)) return { status: "unverifiable", detail: "chart: not a chart id" };
  let r = null;
  try { r = JSON.parse(readFileSync(join(env?.home ?? HOME, ".local", "state", "alta", "charts", id, "release.json"), "utf8")); } catch {}
  if (!r || r.chart !== id || typeof r.version !== "string") return { status: "fail", detail: `the chart ${id} is not installed${via}` };
  if (k.version !== undefined && !semver.satisfies(r.version, String(k.version))) return { status: "fail", detail: `the chart ${id} is at ${r.version}, not ${k.version}${via}` };
  return { status: "pass", detail: `the chart ${id} ${r.version} is installed${via}` };
}

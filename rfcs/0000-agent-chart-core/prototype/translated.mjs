// The three charts of this repository written again in the short format (../translated/): what changed is there, what did
// not (skills, scripts, pictures) is copied from the chart as it is today.  node translated.mjs <out>
import { cpSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = join(import.meta.dirname, "../translated"), ROOT = join(import.meta.dirname, "../../..");
export const CHARTS = JSON.parse(readFileSync(join(HERE, "files.json"), "utf8"));

/** Puts one of them whole under `out`, and returns its folder. */
export function assemble(name, out) {
  const { from, copy } = CHARTS[name], dir = join(out, name);
  rmSync(dir, { recursive: true, force: true });
  cpSync(join(HERE, name), dir, { recursive: true });
  for (const [a, b] of Object.entries(copy)) { mkdirSync(dirname(join(dir, b)), { recursive: true }); cpSync(join(ROOT, from, a), join(dir, b), { recursive: true }); }
  return dir;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) for (const n of Object.keys(CHARTS)) console.log(assemble(n, resolve(process.argv[2] ?? ".")));

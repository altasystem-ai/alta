// What the CLI reads from this repository: the root, the charts of its catalog, the JSON files of a folder. The SDK
// stays pure; this is the CLI's side. What the World app reads (its content, the neutral words) is in
// world/repo.ts.

import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { LOCAL_REPO_FOLDERS } from "../../../core/charts/catalog";
import { enter, readChart, statOf } from "../../../packages/sdk/src/node";
import { CHART_SHAPE } from "../../../core/charts/short";

/** The repository root: ALTA_ROOT, else three folders above this file (tools/cli/src or tools/cli/dist). */
export function repoRoot(): string | undefined {
  const env = process.env.ALTA_ROOT;
  const guess = env ? resolve(env) : resolve(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
  return existsSync(join(guess, "core")) && existsSync(join(guess, "content")) ? guess : undefined;
}

export const readJson = (p: string): unknown => JSON.parse(readFileSync(p, "utf8"));
export const real = (p: string) => { try { return realpathSync(p); } catch { return resolve(p); } };
export const inside = (p: string, dir: string) => { const a = real(p), b = real(dir); return a === b || a.startsWith(b + sep); };

/** The charts of the build's catalog (the chart folders of modules/, agents/, engine/ and announced/, as the server offers them). */
export function repoCharts(root: string): { id: string }[] {
  const out = new Map<string, { id: string }>();
  const take = (d: string) => { try { const c = readChart(d) as { schema?: string; id?: unknown } | undefined; if (c?.schema === CHART_SHAPE && typeof c.id === "string" && !out.has(c.id)) out.set(c.id, c as { id: string }); } catch { /* reported when checked */ } };
  for (const f of LOCAL_REPO_FOLDERS) {
    const r = join(root, f);
    if (!existsSync(r)) continue;
    if (existsSync(join(r, "chart.json"))) take(r);
    for (const n of readdirSync(r)) { const d = join(r, n); try { if (statSync(d).isDirectory() && existsSync(join(d, "chart.json"))) take(d); } catch { /* not a folder */ } }
  }
  return [...out.values()];
}

/** JSON files under a path (a file is itself), without dependencies, version control and build output. */
export function jsonFiles(path: string, open: readonly string[] = []): string[] {
  const st = statOf(path);
  if (!st) return [];
  if (st.isFile()) return [path];
  const out: string[] = [], inside = enter(path, open);
  if (!inside) return out;
  for (const name of readdirSync(path).sort()) {
    // Left out of a folder walk: dependencies, builds, hidden files, and "_" folders (universes/_kit, examples/_wanted:
    // not content, or content kept invalid on purpose). Named explicitly, they are checked.
    if (name === "node_modules" || name === "dist" || name.startsWith(".")) continue;
    const p = join(path, name);
    const s = statOf(p);
    if (s?.isDirectory()) { if (!name.startsWith("_")) out.push(...jsonFiles(p, inside)); }
    else if (s?.isFile() && name.endsWith(".json")) out.push(p);
  }
  return out;
}

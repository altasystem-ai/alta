// What the install of a chart reads of the knowledge of its space (alta-knowledge-0.1 §1, §3): a space block another
// chart of the space declares with another `max` refuses the install (409 `BlockConflict`, naming the first chart), and
// the consent says what the chart reads, proposes and writes, in the space it goes to. Read only.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { core } from "../lib/core.mjs";
import { HOME } from "../lib/paths.mjs";
import { installedInSpace } from "./charts.mjs";

const K = await core("charts/knowledge.ts");
const S = await core("system/document.ts");

const readJson = f => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };

/** The space a chart goes to: its release's when installed, else its scope's (`default` for a chart of space scope); null for the machine. */
export function installSpace(chart, home = HOME) {
  const record = typeof chart?.id === "string" ? readJson(join(home, ".local/state/alta/charts", chart.id, "release.json")) : null;
  const scope = S.releaseScope(chart, record?.chart === chart?.id ? record : null);
  return scope === "machine" ? null : scope;
}

/** The refusal of an install whose space block disagrees with another chart's of the space, or null. */
export function blockConflictOf(chart, { home = HOME, space = installSpace(chart, home) } = {}) {
  if (!space || !K.knowledgeOf(chart)) return null;
  const others = installedInSpace(space, home).map(r => r.chart).filter(c => c.id !== chart.id);
  const hit = K.blockConflict(chart, others);
  if (!hit) return null;
  return {
    reason: "BlockConflict", chart: hit.chart, block: hit.block, max: hit.max,
    detail: `the block ${hit.block} is declared by ${hit.chart} with max ${hit.max} in the space ${space}: a chart that declares it too gives the same max`,
  };
}

/** The options of the install plan that make its consent's knowledge lines: the space, and the blocks a chart of it fills. */
export function knowledgePlanOptions(chart, { home = HOME, space = installSpace(chart, home) } = {}) {
  if (!space || !K.knowledgeOf(chart)) return {};
  const filled = new Set();
  for (const { chart: c } of installedInSpace(space, home)) for (const b of K.knowledgeOf(c)?.blocks ?? []) if (b?.scope === "space") filled.add(b.id);
  for (const b of K.knowledgeOf(chart)?.blocks ?? []) if (b?.scope === "space") filled.add(b.id);
  return { space, filledBlocks: [...filled] };
}

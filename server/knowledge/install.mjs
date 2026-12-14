// What the install of a chart reads of the knowledge of its space (alta-knowledge-0.1 §1, §3): a space block another
// chart of the space declares with another `max` refuses the install (409 `BlockConflict`, naming the first chart), and
// the consent says what the chart reads, proposes and writes, in the space it goes to. Read only.

import { core } from "../lib/core.mjs";
import { HOME } from "../lib/paths.mjs";
import { MACHINE, releaseScope } from "../lib/charts.mjs";
import { DEFAULT_SPACE } from "../spaces/paths.mjs";
import { installedInSpace } from "./charts.mjs";

const K = await core("charts/knowledge.ts");
const SP = await core("spaces/spaces.ts");

/**
 * The space a chart goes to when the caller names none: the space of its release when installed (the machine scope,
 * then `default`, server/lib/charts.mjs `releaseScope`), else `default` for a chart of space scope; null for the
 * machine scope. The install routes always name the space (server/lib/releases.mjs).
 */
export function installSpace(chart, home = HOME) {
  if (typeof chart?.id !== "string" || SP.chartScope(chart) === "machine") return null;
  const scope = releaseScope(chart.id, undefined, home) ?? DEFAULT_SPACE;
  return scope === MACHINE ? null : scope;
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

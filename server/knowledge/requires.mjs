// A flow or a step that requires blocks of its space (alta-knowledge-0.1 §7), as the flow engines read it: the space is
// the run's (`Run.space`, the space of the instance that added the flow), else the one the flow's chart is installed in, the profile is read through `blocksHold` (core/knowledge/profile.ts), the
// seal checked. Every engine (the local one, the Inngest runner, a start by an event) calls these two functions.

import { core } from "../lib/core.mjs";
import { HOME } from "../lib/paths.mjs";
import { spaceOfChart } from "./charts.mjs";
import { blocksWaiting, openSpace } from "./store.mjs";

const P = await core("knowledge/profile.ts");

/**
 * The names of `requires.blocks` that do not hold for a flow of the chart `chart`, in the requirement's order (empty:
 * it holds). `space`: the run's space. A chart installed in no space holds none of them.
 * @param {any} chart
 * @param {any} blocks
 * @param {{ home?: string, space?: string }} [opts]
 */
export function waitingBlocks(chart, blocks, { home = HOME, space: given } = {}) {
  const names = Object.keys(blocks ?? {});
  if (!names.length) return [];
  const space = typeof chart === "string" ? spaceOfChart(chart, home, given) : null;
  if (!space) return names;
  return blocksWaiting(openSpace(space, { home }), chart, blocks);
}

/** Why a flow does not start now: one line per block of its `requires` that does not hold, in each language. Empty: it starts. */
export function flowWaitLines(flow, opts = {}) {
  const blocks = flow?.requires?.blocks;
  return waitingBlocks(flow?.chart, blocks, opts).map(k => P.waitLine(k, blocks[k]));
}

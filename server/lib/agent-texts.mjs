// The text files an agent of a chart gets in its workspace (docs/standards/alta-chart-0.1.md §9), rendered: what the
// runtime's adapter writes at `agent.render` and what server/lib/releases.mjs compares a workspace with. Read only.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { inside } from "./charts.mjs";

/** A render mark of a chart's text: `{{name}}`. */
export const RENDER = /\{\{([a-z_]+)\}\}/g;

/**
 * `files` maps the path in the workspace to its text, `{{name}}` marks replaced by `render` (a release's render values);
 * `left` names the marks that had no value (kept as they were).
 */
export function agentTexts(folder, entry, render) {
  const files = {};
  const left = new Set();
  for (const rel of entry?.files ?? []) {
    const src = inside(join(folder, "agents", entry.id), rel) ?? inside(folder, rel);
    if (!src || !existsSync(src)) continue;
    files[rel.replace(/^agents\/[^/]+\//, "")] = readFileSync(src, "utf8").replace(RENDER, (m, n) => (typeof render[n] === "string" ? render[n] : (left.add(n), m)));
  }
  return { files, left: [...left] };
}

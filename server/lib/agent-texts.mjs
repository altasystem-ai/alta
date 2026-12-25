// The text files an agent of a chart gets in its workspace (docs/standards/alta-chart-extensions-0.2.md §9), rendered: what the
// runtime's adapter writes at `agent.render` and what server/lib/releases.mjs compares a workspace with. Read only.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { inside } from "./charts.mjs";
import { core } from "./core.mjs";

const { withDefaults } = await core("charts/values.ts");

/** A render mark of a chart's text: `{{name}}`, or `{{answers.<question>}}`. */
export const RENDER = /\{\{\s*([a-z_]+|answers\.[a-z0-9-]+)\s*\}\}/g;

/** The marks a chart's own questions add to the render values: each answer as a person reads it, empty when there is none. */
export function withAnswers(render, chart, values) {
  const chosen = withDefaults(chart?.values, values ?? {}), lang = /^fr/i.test(String(render.language ?? "")) ? "fr" : "en";
  const said = (v, x) => (x === undefined || x === null ? "" : v.kind === "boolean" ? (x ? "yes" : "no") : v.kind === "choice" ? v.choices?.find(o => o.id === x)?.label?.[lang] ?? String(x) : String(x));
  return { ...render, ...(render.owner_display !== undefined ? { owner: render.owner_display } : {}), ...Object.fromEntries(Object.entries(chart?.values ?? {}).map(([k, v]) => [`answers.${k}`, said(v, chosen[k])])) };
}

/**
 * `files` maps the path in the workspace to its text, `{{name}}` marks replaced by `render` (a release's render values);
 * `left` names the marks that had no value (kept as they were).
 */
export function agentTexts(folder, entry, render) {
  const files = {};
  const left = new Set();
  const put = text => text.replace(RENDER, (m, n) => (typeof render[n] === "string" ? render[n] : (left.add(n), m)));
  const lang = /^fr/i.test(String(render.language ?? "")) ? "fr" : "en", say = t => t?.[lang];
  for (const rel of entry?.files ?? []) {
    if (typeof rel === "object") {   // a file made of several of the chart's (core/charts/short.ts)
      const texts = rel.from.map(p => inside(folder, p)).filter(p => p && existsSync(p)).map(p => readFileSync(p, "utf8").trim());
      if (texts.length) files[rel.as] = `${put(texts.join("\n\n"))}\n`;
      // Without them a runtime writes its own: who the agent is would then be the runtime's to say.
      files["SOUL.md"] = `# ${say(entry.name) ?? entry.id}\n\n${say(entry.summary) ?? ""}\n\nHow you work is in AGENTS.md.\n`;
      files["IDENTITY.md"] = `# Identity\n\n- **Name:** ${say(entry.name) ?? entry.id}\n${entry.emoji ? `- **Emoji:** ${entry.emoji}\n` : ""}`;
      continue;
    }
    const src = inside(join(folder, "agents", entry.id), rel) ?? inside(folder, rel);
    if (!src || !existsSync(src)) continue;
    files[rel.replace(/^agents\/[^/]+\//, "")] = put(readFileSync(src, "utf8"));
  }
  return { files, left: [...left] };
}

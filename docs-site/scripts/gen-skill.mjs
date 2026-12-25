#!/usr/bin/env node
// The files and outputs the guide "Package a skill" shows (docs-site/charts/guides/skill.md), produced by running its
// commands with the real `alta` in a temporary folder: a new agent chart, the skill of examples/recipes/skill/ added
// to it, `alta lint` before and after an agent lists it, and `alta template`. Output: docs-site/.generated/skill/.
import { cpSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT, writeOrCheck } from "./lib.mjs";
import { alta } from "./gen-chart-quickstart.mjs";

const CHART = "note-writer", SKILL = "meeting-notes";

/** What the guide has the reader write: the plugin that holds the skill. */
export const PLUGIN = { $schema: "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json", name: SKILL, version: "1.0.0" };

export function generate() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "alta-skill-")));
  const home = mkdtempSync(join(tmpdir(), "alta-skill-home-"));
  try {
    const created = alta(["chart", "new", CHART, "--kind", "agent"], dir);
    const plugin = join(dir, CHART, "plugins", SKILL);
    cpSync(join(ROOT, "examples/recipes/skill", SKILL), join(plugin, "skills", SKILL), { recursive: true });
    writeFileSync(join(plugin, "plugin.json"), JSON.stringify(PLUGIN, null, 2) + "\n");
    const linted = alta(["lint", CHART], dir);
    const template = alta(["template", CHART], dir, { ALTA_USER_HOME: home });
    if (created.code || linted.code || template.code)
      throw new Error(`the skill guide does not run as written:\n${[created, linted, template].map(r => r.out).join("\n")}`);
    return {
      ".generated/skill/new.txt": created.out,
      ".generated/skill/plugin.json": JSON.stringify(PLUGIN, null, 2) + "\n",
      ".generated/skill/lint.txt": linted.out,
      ".generated/skill/template.txt": template.out,
    };
  } finally { for (const d of [dir, home]) rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) writeOrCheck(generate(), process.argv.includes("--check"), "skill");

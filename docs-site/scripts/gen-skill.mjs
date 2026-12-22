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

/** What the guide has the reader write in chart.json: the skill, then the agent that gets it. */
export const SKILLS = [{ slug: SKILL, path: `skills/${SKILL}`, title: { en: "Meeting notes", fr: "Comptes rendus de réunion" } }];

export function generate() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "alta-skill-")));
  const home = mkdtempSync(join(tmpdir(), "alta-skill-home-"));
  try {
    const created = alta(["chart", "new", CHART, "--kind", "agent"], dir);
    cpSync(join(ROOT, "examples/recipes/skill", SKILL), join(dir, CHART, "skills", SKILL), { recursive: true });
    const file = join(dir, CHART, "chart.json");
    const write = c => writeFileSync(file, JSON.stringify(c, null, 2) + "\n");
    const chart = JSON.parse(readFileSync(file, "utf8"));
    chart.skills = SKILLS;
    write(chart);
    const unlisted = alta(["lint", CHART], dir);
    chart.agents[0].skills = [SKILL];
    write(chart);
    const linted = alta(["lint", CHART], dir);
    const template = alta(["template", CHART], dir, { ALTA_USER_HOME: home });
    if (created.code || linted.code || template.code || unlisted.code !== 1 || !unlisted.out.includes("[chart.skill-unlisted]"))
      throw new Error(`the skill guide does not run as written:\n${[created, unlisted, linted, template].map(r => r.out).join("\n")}`);
    return {
      ".generated/skill/new.txt": created.out,
      ".generated/skill/chart.json": JSON.stringify(chart, null, 2) + "\n",
      ".generated/skill/lint-unlisted.txt": unlisted.out,
      ".generated/skill/lint.txt": linted.out,
      ".generated/skill/template.txt": template.out,
    };
  } finally { for (const d of [dir, home]) rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) writeOrCheck(generate(), process.argv.includes("--check"), "skill");

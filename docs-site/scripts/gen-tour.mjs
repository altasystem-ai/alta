#!/usr/bin/env node
// The outputs the team tutorial shows (docs-site/charts/tour.md), produced by running its commands with the real `alta`
// on a copy of examples/chart-team/support-desk in a temporary folder: `alta lint` (the example as it is, then its two
// mistakes), the consent step in both languages, the plan on Hermes Agent and `alta package`. Nothing on the machine is
// changed. Output: docs-site/.generated/tour/. With --check, fails if one is stale.
import { cpSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT, writeOrCheck } from "./lib.mjs";
import { alta } from "./gen-chart-quickstart.mjs";

const CHART = "support-desk";

/** The tutorial's two mistakes: the file, what the reader replaces and by what (the first place it is found). */
export const MISTAKES = {
  tool: { file: "chart.json", from: '"mcp.linear.get_issue"', to: '"linear__get_issue"', rule: "chart.tool" },
  event: { file: "flows/answer-ticket/flow.json", from: "chart.support-desk.reply.approved", to: "chart.support-desk.reply.sent", rule: "chart.flows" },
};

export function generate() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "alta-tour-")));
  const home = mkdtempSync(join(tmpdir(), "alta-tour-home-"));
  const run = (...args) => {
    const r = alta(args, dir, { ALTA_USER_HOME: home });
    if (r.code) throw new Error(`alta ${args.join(" ")} (${r.code}):\n${r.out}`);
    return r.out;
  };
  try {
    cpSync(join(ROOT, "examples/chart-team", CHART), join(dir, CHART), { recursive: true });
    const out = {};
    out["lint.txt"] = run("lint", CHART);
    for (const [name, m] of Object.entries(MISTAKES)) {
      const file = join(dir, CHART, m.file), good = readFileSync(file, "utf8");
      if (!good.includes(m.from)) throw new Error(`${m.file} no longer holds ${m.from}`);
      writeFileSync(file, good.replace(m.from, m.to));
      const broken = alta(["lint", CHART], dir);
      writeFileSync(file, good);
      if (broken.code !== 1 || !broken.out.includes(`[${m.rule}]`)) throw new Error(`the mistake "${name}" does not fail on ${m.rule}:\n${broken.out}`);
      out[`lint-${name}.txt`] = broken.out;
    }
    const { consent } = JSON.parse(run("template", CHART, "--json"));
    for (const lang of ["en", "fr"]) out[`consent.${lang}.txt`] = `${consent.title[lang]}\n\n${consent.text[lang]}\n`;
    out["plan-hermes.txt"] = run("chart", "plan", CHART, "--runtime", "hermes").split("\n").slice(0, 5).join("\n") + "\n";
    out["package.txt"] = run("package", CHART);
    return Object.fromEntries(Object.entries(out).map(([f, text]) => [`.generated/tour/${f}`, text]));
  } finally { for (const d of [dir, home]) rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) writeOrCheck(generate(), process.argv.includes("--check"), "tour");

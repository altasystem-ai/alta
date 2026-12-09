#!/usr/bin/env node
// The files and outputs of the Runtimes pages (docs-site/runtimes/), produced by running their commands with the real
// `alta` in a temporary folder (a temporary home: no release is read from this machine):
//   the concept page:   alta runtime list, then a chart from the skeleton, its lint ("runs on") and its plan on a runtime;
//   the adapter guide:  alta runtime new my-runtime, the files it writes, alta runtime test my-runtime, and the same
//                       test on the first adapter of the registry;
//   the reference page: that adapter's manifest and runtime chart, copied as they are, and the table of the Alta tools
//                       with each adapter's own units (tools-map.txt, from every runtimes/*/runtime.json).
// Output: docs-site/.generated/runtimes/. Nothing on the machine is changed; no adapter code runs (no sandbox here).
import { existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT, writeOrCheck } from "./lib.mjs";
import { alta } from "./gen-quickstart.mjs";
import { TOOLS, unitsOf } from "../../runtimes/lib/tools.mjs";

/** The first adapter of the registry, read from its manifest (the pages never hard-code it). */
export const FIRST = JSON.parse(readFileSync(join(ROOT, "runtimes", "openclaw", "runtime.json"), "utf8")).id;
export const CHART = "my-agent";
export const RUNTIME = "my-runtime";

/** The commands of each page, in order, as the page prints them. */
export const COMMANDS = {
  concept: ["alta runtime list", `alta chart new ${CHART}`, `alta lint ${CHART}`, `alta chart plan ${CHART} --runtime ${FIRST}`],
  guide: [`alta runtime new ${RUNTIME}`, `alta runtime test ${RUNTIME}`, `alta runtime test ${FIRST}`],
};

const ok = (r, where, code = 0) => { if (r.code !== code) throw new Error(`gen-runtimes: ${where} exited ${r.code}, not ${code}:\n${r.out}`); return r.out; };

/** The Alta tools (alta-runtime §6), one row each, with the units each adapter of the registry gives it. */
export function toolsMap() {
  const ids = readdirSync(join(ROOT, "runtimes")).filter(f => existsSync(join(ROOT, "runtimes", f, "runtime.json"))).sort();
  const ms = [...ids.filter(id => id === FIRST), ...ids.filter(id => id !== FIRST)].map(id => JSON.parse(readFileSync(join(ROOT, "runtimes", id, "runtime.json"), "utf8")));
  const cell = (tool, m) => { const us = unitsOf(tool, m); const always = (m.tools?.always ?? []).includes(tool); return [us.map(u => `\`${u}\``).join(", "), always ? "always" : ""].filter(Boolean).join(" · ") || "–"; };
  const cols = t => ["floor", "net", "multi", "inner"].filter(k => t[k]).join(", ");
  const rows = [...TOOLS.map(t => ({ id: t.id, cols: cols(t), tool: t.id })), { id: "mcp.<server>.<tool>", cols: "", tool: "mcp.server.tool" }];
  return [
    `| Alta tool | Kind | ${ms.map(m => m.title.en).join(" | ")} |`,
    `|---|---|${ms.map(() => "---").join("|")}|`,
    ...rows.map(r => `| \`${r.id}\` | ${r.cols} | ${ms.map(m => r.tool === "mcp.server.tool" ? (m.tools?.mcp ? `\`${m.tools.mcp}\`` : "–") : cell(r.tool, m)).join(" | ")} |`),
    "",
  ].join("\n");
}

export function generate() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "alta-runtimes-")));
  const home = process.env.ALTA_USER_HOME;
  process.env.ALTA_USER_HOME = dir;
  try {
    const run = c => alta(c.split(" ").slice(1), dir);
    const clean = s => s.split(dir + "/").join("");
    const out = {};
    const [list, newChart, lint, plan] = COMMANDS.concept;
    out[".generated/runtimes/list.txt"] = clean(ok(run(list), list));
    ok(run(newChart), newChart);
    out[".generated/runtimes/lint.txt"] = clean(ok(run(lint), lint));
    out[".generated/runtimes/plan.txt"] = clean(ok(run(plan), plan));
    const [rnew, rtest, ftest] = COMMANDS.guide;
    out[".generated/runtimes/new.txt"] = clean(ok(run(rnew), rnew));
    for (const f of ["runtime.json", "adapter.mjs", `runtime-${RUNTIME}/chart.json`]) out[`.generated/runtimes/skeleton/${f}`] = readFileSync(join(dir, "runtimes", RUNTIME, f), "utf8");
    out[".generated/runtimes/test-new.txt"] = clean(ok(run(rtest), rtest));
    out[".generated/runtimes/test-first.txt"] = clean(ok(run(ftest), ftest));
    // The first adapter's manifest and runtime chart, as the reference page shows them.
    out[".generated/runtimes/manifest.json"] = readFileSync(join(ROOT, "runtimes", FIRST, "runtime.json"), "utf8");
    out[".generated/runtimes/tools-map.txt"] = toolsMap();
    out[".generated/runtimes/runtime-chart.json"] = readFileSync(join(ROOT, "runtimes", FIRST, `runtime-${FIRST}`, "chart.json"), "utf8");
    return out;
  } finally {
    if (home === undefined) delete process.env.ALTA_USER_HOME; else process.env.ALTA_USER_HOME = home;
    rmSync(dir, { recursive: true, force: true });
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) writeOrCheck(generate(), process.argv.includes("--check"), "runtimes");

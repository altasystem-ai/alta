#!/usr/bin/env node
// The files and outputs of the guide "Sign in to a site for your agent" (docs-site/charts/guides/browser-signin.md),
// produced by running its steps with the real `alta` in a temporary folder, on the chart of the chart quickstart:
//   1. a browser need with no site: `alta lint` warns;
//   2. a site written as an address: `alta lint` refuses it;
//   3. the sites as host names: `alta lint` passes;
//   4. what the owner reads before installing on a Mac, then in a hosted world (`alta template [--host hosted]`).
// Output: docs-site/.generated/browser/. Nothing on the machine is changed.
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { writeOrCheck } from "./lib.mjs";
import { CHART, alta } from "./gen-chart-quickstart.mjs";

/** The commands of the guide, in order, as the page prints them. */
export const COMMANDS = [
  `alta lint ${CHART}`,
  `alta lint ${CHART}`,
  `alta lint ${CHART}`,
  `alta template ${CHART}`,
  `alta template ${CHART} --host hosted-paid`,
];
/** The edits of the guide: what the reader writes in chart.json at each step. */
export const NO_SITE = { browser: {} };
export const BAD_SITE = { browser: { sites: ["https://mail.google.com/mail"] } };
export const SITES = { browser: { sites: ["mail.google.com", "my.remarkable.com"] } };

const json = v => JSON.stringify(v, null, 2) + "\n";
const ok = (r, where, code = 0) => { if (r.code !== code) throw new Error(`gen-browser: ${where} exited ${r.code}, not ${code}:\n${r.out}`); return r.out; };
/** The parts of `alta template` the guide shows: the needs, the network lines and the sign-ins. */
const sections = (out, names) => {
  const lines = out.split("\n"), keep = [];
  let on = false;
  for (const l of lines) {
    if (/^[a-z-]+:$/.test(l)) on = names.includes(l.slice(0, -1));
    if (on) keep.push(l);
  }
  return keep.join("\n") + "\n";
};

export function generate() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "alta-browser-")));
  try {
    ok(alta(["chart", "new", CHART, "--kind", "agent"], dir), "alta chart new");
    const file = join(dir, CHART, "chart.json");
    const base = JSON.parse(readFileSync(file, "utf8"));
    // With sites, the chart needs them online: cloud (a browser alone keeps the skeleton's level).
    const write = needs => writeFileSync(file, json({ ...base, ...(needs.browser.sites ? { locality: "cloud" } : {}), needs: { ...base.needs, ...needs } }));
    const args = i => COMMANDS[i].split(" ").slice(1);
    const out = {};

    write(NO_SITE);
    out[".generated/browser/lint-no-site.txt"] = ok(alta(args(0), dir), "lint (no site)");
    write(BAD_SITE);
    out[".generated/browser/lint-bad-site.txt"] = ok(alta(args(1), dir), "lint (an address)", 1);
    write(SITES);
    out[".generated/browser/lint-ok.txt"] = ok(alta(args(2), dir), "lint (sites)");
    out[".generated/browser/needs.json"] = json({ locality: "cloud", needs: { ...base.needs, ...SITES } });
    out[".generated/browser/template-mac.txt"] = sections(ok(alta(args(3), dir), "template"), ["needs", "network", "sign-ins"]);
    out[".generated/browser/template-hosted.txt"] = sections(ok(alta(args(4), dir), "template --host hosted"), ["needs", "sign-ins"]);
    return out;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) writeOrCheck(generate(), process.argv.includes("--check"), "browser");

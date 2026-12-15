#!/usr/bin/env node
// The outputs of the guide "Bundle a whole service" (docs-site/charts/guides/bundle.md), produced by running its
// commands with the real `alta` in a temporary folder, on the bundle of the examples and its three members:
//   1. the bundle alone: `alta lint` passes;
//   2. one member left: `alta lint` refuses it (chart.bundle) and says how many it found;
//   3. the bundle with its members' folders: `alta lint` also checks what only they say (kinds, scopes, roles);
//   4. a member that requires a role listed before the member that gives it: a warning (chart.bundle-roles);
//   5. what an install would do (`alta template`), and the consent step of the folder alone (`alta template --json`).
// The first two commands of the page (the clone and the copy) are done here by copying the folders of this checkout.
// Output: docs-site/.generated/bundle/. Nothing on the machine is changed.
import { cpSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT, writeOrCheck } from "./lib.mjs";
import { alta } from "./gen-chart-quickstart.mjs";

export const BUNDLE = "space-starter";
/** The members, in the order the bundle lists them, with the folder of the examples each one comes from. */
export const MEMBERS = { "space-lead": "chart-agent/space-lead", "social-posts": "chart-agent/social-posts", "morning-brief": "chart-agent/morning-brief" };
const FOLDERS = [`chart-bundle/${BUNDLE}`, ...Object.values(MEMBERS)];
const ALL = `alta lint ${BUNDLE} ${Object.keys(MEMBERS).join(" ")}`;

/** The commands of the guide, in order, as the page prints them. */
export const COMMANDS = [
  "git clone https://github.com/altasystem-ai/alta.git",
  `cp -r ${FOLDERS.map(f => `alta/examples/${f}`).join(" ")} .`,
  `alta lint ${BUNDLE}`,
  `alta lint ${BUNDLE}`,
  ALL,
  ALL,
  `alta template ${BUNDLE}`,
];

const json = v => JSON.stringify(v, null, 2) + "\n";
const ok = (r, where, code = 0) => { if (r.code !== code) throw new Error(`gen-bundle: ${where} exited ${r.code}, not ${code}:\n${r.out}`); return r.out; };
const args = cmd => cmd.split(" ").slice(1);

export function generate() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "alta-bundle-")));
  const home = mkdtempSync(join(tmpdir(), "alta-bundle-home-"));
  try {
    for (const f of FOLDERS) cpSync(join(ROOT, "examples", f), join(dir, f.split("/")[1]), { recursive: true });
    const file = join(dir, BUNDLE, "chart.json");
    const text = readFileSync(file, "utf8");
    const chart = JSON.parse(text);
    const members = chart.requires.charts;
    const withMembers = list => json({ ...chart, requires: { ...chart.requires, charts: list } });
    const env = { ALTA_USER_HOME: home };
    const out = {};

    out[".generated/bundle/lint.txt"] = ok(alta(args(COMMANDS[2]), dir, env), "lint (alone)");

    writeFileSync(file, withMembers(members.slice(0, 1)));
    out[".generated/bundle/lint-one-member.txt"] = ok(alta(args(COMMANDS[3]), dir, env), "lint (one member)", 1);

    writeFileSync(file, text);
    out[".generated/bundle/lint-members.txt"] = ok(alta(args(COMMANDS[4]), dir, env), "lint (with its members)");

    // The member that requires the role `lead` listed before the member that gives it.
    writeFileSync(file, withMembers([members[1], members[0], ...members.slice(2)]));
    const order = ok(alta(args(COMMANDS[5]), dir, env), "lint (order)");
    if (!order.includes("[chart.bundle-roles]")) throw new Error(`gen-bundle: the order of the members is no longer a warning:\n${order}`);
    out[".generated/bundle/lint-order.txt"] = order;

    writeFileSync(file, text);
    out[".generated/bundle/template.txt"] = ok(alta(args(COMMANDS[6]), dir, env), "template");
    const consent = JSON.parse(ok(alta([...args(COMMANDS[6]), "--json"], dir, env), "template --json")).consent.text;
    out[".generated/bundle/consent.en.txt"] = consent.en + "\n";
    out[".generated/bundle/consent.fr.txt"] = consent.fr + "\n";
    return out;
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(home, { recursive: true, force: true });
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) writeOrCheck(generate(), process.argv.includes("--check"), "bundle");

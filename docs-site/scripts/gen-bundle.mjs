#!/usr/bin/env node
// The outputs of the guide "Bundle a whole service" (docs-site/charts/guides/bundle.md), produced by running its
// commands with the real `alta` in a temporary folder, on the bundle of the examples and its three members:
//   1. the bundle alone: `alta lint` passes;
//   2. one member left: `alta lint` refuses it (chart.bundle) and says how many it found;
//   3. the bundle with its members' folders: `alta lint` also checks what only they say (kinds, scopes, roles);
//   4. a member that requires a role listed before the member that gives it: a warning (chart.bundle-roles);
//   5. what an install would do (`alta template`);
//   6. the plan a machine prints (`alta install --space`, without --yes: nothing is written): a sandboxed server
//      (temporary home, fake programs) that has the three members, in a new space, then the first line of the same
//      plan on one that has the bundle alone (the bundle is greyed, RequiresMissing).
// The first two commands of the page (the clone and the copy) are done here by copying the folders of this checkout.
// Output: docs-site/.generated/bundle/. Nothing on the machine is changed.
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT, writeOrCheck } from "./lib.mjs";
import { alta, startServer } from "./gen-chart-quickstart.mjs";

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

/** The space of the page's install, added on the sandboxed machine before its plan is asked. */
export const SPACE = "acme";
/** The command whose plan the page prints. Without --yes: nothing is written. Not one of COMMANDS: it needs a machine. */
export const INSTALL = `alta install ${BUNDLE} --space ${SPACE}`;
/** The machine the test server answers as, whoever replays the page: a Mac with Apple silicon (a member's browser runs there). */
const MAC = { ALTA_HOST_OS: "macos", ALTA_HOST_ARCH: "arm64" };

const ENGINE = "ai.altasystem.engine";
const json = v => JSON.stringify(v, null, 2) + "\n";
const ok = (r, where, code = 0) => { if (r.code !== code) throw new Error(`gen-bundle: ${where} exited ${r.code}, not ${code}:\n${r.out}`); return r.out; };
const args = cmd => cmd.split(" ").slice(1);

/**
 * What INSTALL prints, run in `cwd` against a sandboxed machine whose catalog is the chart folders of `charts`, in a
 * space added just before. The port of the test server is written 8790, the engine's own.
 */
async function planOn(charts, cwd, code) {
  const home = mkdtempSync(join(tmpdir(), "alta-bundle-machine-"));
  try {
    const server = await startServer(home, charts, MAC);
    try {
      const env = { ALTA_USER_HOME: home, ALTA_TOKEN: "docs-token", ALTA_PORT: String(server.port) };
      ok(alta(["space", "add", SPACE, "--title", "Acme"], cwd, env), "space add");
      return ok(alta(args(INSTALL), cwd, env), `install (the charts of ${charts})`, code).split(String(server.port)).join("8790");
    } finally { server.stop(); }
  } finally { rmSync(home, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); }
}

export async function generate() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "alta-bundle-")));
  const home = mkdtempSync(join(tmpdir(), "alta-bundle-home-"));
  const alone = join(home, "catalog");   // the catalog of a machine that has the bundle and none of its members
  try {
    for (const f of FOLDERS) cpSync(join(ROOT, "examples", f), join(dir, f.split("/")[1]), { recursive: true });
    const file = join(dir, BUNDLE, "chart.json");
    const text = readFileSync(file, "utf8");
    const chart = JSON.parse(text);
    const members = chart.extensions[ENGINE].requires.charts;
    const withMembers = list => json({ ...chart, extensions: { ...chart.extensions, [ENGINE]: { ...chart.extensions[ENGINE], requires: { charts: list } } } });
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

    // The machine has the bundle and its three members: the plan, each member's state, the one consent.
    const plan = await planOn(dir, dir, 0);
    for (const word of ["members:", "consent:", "installed by this bundle, optional"]) if (!plan.includes(word)) throw new Error(`gen-bundle: the plan of the machine no longer says "${word}":\n${plan}`);
    out[".generated/bundle/install.txt"] = plan;

    // The machine has the bundle alone: no member is in its catalog, the bundle is greyed. The page prints the line that says so.
    mkdirSync(alone);
    cpSync(join(dir, BUNDLE), join(alone, BUNDLE), { recursive: true });
    const greyed = (await planOn(alone, dir, 1)).split("\n")[0];
    if (!greyed.includes("not installable") || !greyed.includes("(RequiresMissing)")) throw new Error(`gen-bundle: a bundle whose members are missing is no longer greyed on its first line:\n${greyed}`);
    out[".generated/bundle/install-greyed.txt"] = greyed + "\n";
    return out;
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    rmSync(home, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) writeOrCheck(await generate(), process.argv.includes("--check"), "bundle");

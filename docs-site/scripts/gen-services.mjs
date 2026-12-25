#!/usr/bin/env node
// The files and outputs of the guide "Declare online services" (docs-site/charts/guides/declare-services.md),
// produced by running its steps with the real `alta` in a temporary folder, on the chart of the chart quickstart:
//   1. say `local` while the agent may reach the network: `alta lint` refuses it and lists why;
//   2. give the agent a Telegram channel by name: `alta lint` asks for a service with the host it reaches;
//   3. declare that service: `alta lint` passes;
//   4. or let the owner choose: a channel need in place of the name and the service, `alta lint` passes;
//   5. what the owner reads before installing, with their own choices and with "100% local"
//      (`alta template [--local-only]`), and the same as the text of the consent step an app shows
//      (`alta world template --json [--local-only]`, read here, not printed by the guide).
// Output: docs-site/.generated/services/. Nothing on the machine is changed.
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
  `alta lint ${CHART}`,
  `alta template ${CHART}`,
  `alta template ${CHART} --local-only`,
];
/** The edits of the guide: what the reader changes in chart.json at each step, in the engine's extension or in the core. */
export const ENGINE = "ai.altasystem.engine";
export const SIGNINS = { github: { use: "signin.cli", args: { tool: "gh", flow: "device-code", hosts: "github.com" }, proof: { type: "signin", tool: "gh" }, why: { en: "To read the open pull requests.", fr: "Pour lire les demandes de fusion ouvertes." } } };
export const GITHUB = {
  id: "github", name: "GitHub",
  purpose: { en: "The agent reads the open pull requests.", fr: "L'agent lit les demandes de fusion ouvertes." },
  hosts: ["github.com", "api.github.com"], phase: ["run"], account: "free", signin: "github", data: ["identifiers"],
};
export const NEEDS = { channel: {} };

const json = v => JSON.stringify(v, null, 2) + "\n";
const ok = (r, where, code = 0) => { if (r.code !== code) throw new Error(`gen-services: ${where} exited ${r.code}, not ${code}:\n${r.out}`); return r.out; };
const consent = out => JSON.parse(out).game.quests[0].steps.find(s => s.id === "consent").hint;

export function generate() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "alta-services-")));
  try {
    ok(alta(["chart", "new", CHART, "--kind", "agent"], dir), "alta chart new");
    const file = join(dir, CHART, "chart.json");
    const base = JSON.parse(readFileSync(file, "utf8"));
    const write = c => writeFileSync(file, json(c));
    const args = i => COMMANDS[i].split(" ").slice(1);
    const out = {};

    const withEngine = (engine, core = {}) => ({ ...base, ...core, requires: [ENGINE], extensions: { [ENGINE]: engine } });

    // 1. A chart that says local while its agent searches the web.
    write(withEngine({ locality: "local" }, { agent: { ...base.agent, tools: ["web.search"] } }));
    out[".generated/services/lint-local.txt"] = ok(alta(args(0), dir), "lint (local)", 1);

    // 2. The owner signs in to GitHub, and the service written forgets a host the sign-in reaches.
    write(withEngine({ signins: SIGNINS, external: { services: [{ ...GITHUB, hosts: ["api.github.com"] }] } }));
    out[".generated/services/lint-signin.txt"] = ok(alta(args(1), dir), "lint (sign-in)", 1);
    out[".generated/services/signin.json"] = json({ requires: [ENGINE], extensions: { [ENGINE]: { signins: SIGNINS } } });

    // 3. The service declared.
    write(withEngine({ signins: SIGNINS, external: { services: [GITHUB] } }));
    out[".generated/services/lint-ok.txt"] = ok(alta(args(2), dir), "lint (declared)");
    out[".generated/services/external.json"] = json({ external: { services: [GITHUB] } });

    // 4. A channel need: the owner's own channel, with nothing to declare.
    write({ ...base, needs: NEEDS });
    out[".generated/services/lint-need.txt"] = ok(alta(args(3), dir), "lint (need)");
    out[".generated/services/needs.json"] = json({ needs: NEEDS });

    // 5. The install plan, with the owner's own choices, then with "100% local"; and the consent step's text.
    out[".generated/services/template.txt"] = ok(alta(args(4), dir), "template");
    out[".generated/services/template-local.txt"] = ok(alta(args(5), dir), "template --local-only");
    const def = consent(ok(alta(["world", "template", CHART, "--json"], dir), "world template"));
    const loc = consent(ok(alta(["world", "template", CHART, "--json", "--local-only"], dir), "world template --local-only"));
    for (const lang of ["en", "fr"]) {
      out[`.generated/services/consent.${lang}.txt`] = def[lang] + "\n";
      out[`.generated/services/consent-local.${lang}.txt`] = loc[lang] + "\n";
    }
    return out;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) writeOrCheck(generate(), process.argv.includes("--check"), "services");

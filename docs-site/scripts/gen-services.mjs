#!/usr/bin/env node
// The files and outputs of the guide "Say what your chart needs online" (docs-site/charts/guides/declare-services.md),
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
/** The edits of the guide: what the reader changes in chart.json at each step. */
export const CHANNEL = { kind: "telegram" };
export const TELEGRAM = {
  id: "telegram", name: "Telegram",
  purpose: { en: "The agent writes on Telegram.", fr: "L'agent écrit sur Telegram." },
  hosts: ["api.telegram.org"], phase: ["run"], account: "free", data: ["messages"],
};
export const NEEDS = { mind: {}, channel: {} };
export const NEED_CHANNEL = "need:channel";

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

    // 1. A chart that says local while it reaches the network.
    write({ ...base, locality: "local" });
    out[".generated/services/lint-local.txt"] = ok(alta(args(0), dir), "lint (local)", 1);

    // 2. The agent talks on Telegram, named, and no service says so.
    const withChannel = { ...base, agents: base.agents.map((a, i) => (i === 0 ? { ...a, channel: CHANNEL } : a)) };
    write(withChannel);
    out[".generated/services/lint-channel.txt"] = ok(alta(args(1), dir), "lint (channel)", 1);
    out[".generated/services/channel.json"] = json({ channel: CHANNEL });

    // 3. The service declared.
    const declared = { ...withChannel, locality: "cloud", external: { services: [TELEGRAM] } };
    write(declared);
    out[".generated/services/lint-ok.txt"] = ok(alta(args(2), dir), "lint (declared)");
    out[".generated/services/telegram.json"] = json(TELEGRAM);
    out[".generated/services/external.json"] = json({ locality: declared.locality, external: declared.external });

    // 4. A channel need in place of the name and the service: the owner's own channel.
    const needed = { ...base, needs: NEEDS, agents: base.agents.map((a, i) => (i === 0 ? { ...a, channel: NEED_CHANNEL } : a)) };
    write(needed);
    out[".generated/services/lint-need.txt"] = ok(alta(args(3), dir), "lint (need)");
    out[".generated/services/needs.json"] = json({ needs: NEEDS, channel: NEED_CHANNEL });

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

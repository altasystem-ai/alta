// `npm run forge -- "description"`: forges a world and writes it as a draft in the game's folder (the page
// "Create a world" then previews and activates it), or in --out <dir> as a pack folder.
//
// Offline by default (the offline forge, no network). With --allow-forge, the description is sent to the Claude API:
// the exact text is shown first and nothing leaves before "y" (or --yes). WORLD_FORGE_FAKE=1 keeps it offline anyway.
// The key is read from ANTHROPIC_API_KEY and is never printed.

import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { formatProblem } from "../../../packages/sdk/src/index";
import { forge, packFiles, ForgeInputError } from "./forge";
import { repoEnv } from "./check";
import { createStore } from "./store";
import { ForgeApiError, MODEL } from "./claude";
import { AXES } from "./spec";

const HELP = `usage: npm run forge -- "a description of the world" [options]

  --axes a,b      also write a guide variant per axis (${AXES.join(", ")})
  --out <dir>     write the pack folder there (default: the game's folder, as a draft)
  --allow-forge   send the description to the Claude API (${MODEL}); asks before sending
  --yes           with --allow-forge: send without asking (the text is still shown)
  --json          print the result as JSON

Without --allow-forge (or with WORLD_FORGE_FAKE=1) the world is made offline: nothing leaves this machine.`;

export async function main(argv: string[]): Promise<number> {
  const flags = new Set(argv.filter(a => a.startsWith("--")));
  const opt = (n: string) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
  const valued = new Set(["--axes", "--out"]);
  const pos = argv.filter((a, i) => !a.startsWith("--") && !valued.has(argv[i - 1] ?? ""));
  if (flags.has("--help") || !pos.length) { console.log(HELP); return pos.length ? 0 : 2; }
  const description = pos.join(" ");
  const axes = (opt("--axes") ?? "").split(",").map(s => s.trim()).filter(Boolean);
  const unknown = axes.filter(a => !(AXES as readonly string[]).includes(a));
  if (unknown.length) { console.error(`unknown axis: ${unknown.join(", ")} (one of ${AXES.join(", ")})`); return 2; }

  const online = flags.has("--allow-forge") && !process.env.WORLD_FORGE_FAKE;
  if (online) {
    console.log(`This exact text will be sent to the Claude API (Anthropic, model ${MODEL}):\n\n  ${description}\n`);
    if (!process.env.ANTHROPIC_API_KEY) { console.error("ANTHROPIC_API_KEY is not set: nothing was sent."); return 1; }
    if (!flags.has("--yes")) {
      if (!process.stdin.isTTY) { console.error("not sent: confirm with --yes"); return 1; }
      const rl = createInterface({ input: process.stdin, output: process.stdout });
      const a = (await rl.question("Send it? [y/N] ")).trim().toLowerCase();
      rl.close();
      if (a !== "y" && a !== "yes" && a !== "o" && a !== "oui") { console.log("Nothing was sent."); return 1; }
    }
  }

  const saveDir = process.env.WORLD_SAVE_DIR ?? join(process.env.WORLD_HOME ?? homedir(), ".local/share/world-of-claw");
  const out = opt("--out");
  const store = createStore(join(saveDir, "universes"));
  const env = await repoEnv(out ? [] : store.names());
  let r;
  try {
    r = await forge(description, { env, source: online ? "claude" : "fake", axes, apiKey: process.env.ANTHROPIC_API_KEY });
  } catch (e) {
    if (e instanceof ForgeInputError || e instanceof ForgeApiError) { console.error(e.message); return 1; }
    throw e;
  }
  if (!r.check.ok) {
    console.error(`refused: ${r.pack.manifest.name} does not pass the check`);
    for (const p of r.check.problems) console.error(`  ${formatProblem(p)}`);
    return 1;
  }
  let where: string;
  if (out) {
    where = resolve(out);
    if (existsSync(join(where, "universe.json"))) { console.error(`${where} already holds a world: nothing written`); return 1; }
    for (const [name, v] of Object.entries(packFiles(r.pack, r.variants))) {
      mkdirSync(join(where, name, ".."), { recursive: true });
      writeFileSync(join(where, name), JSON.stringify(v, null, 2) + "\n");
    }
  } else {
    store.saveDraft(r.pack, r.variants, r.by);
    where = join(store.dir, r.id);
  }
  if (flags.has("--json")) console.log(JSON.stringify({ id: r.id, name: r.pack.manifest.name, by: r.by, where, axes: Object.keys(r.variants), warnings: r.check.warnings.length }));
  else console.log(`${r.pack.manifest.name} (${r.id}), made ${r.by === "offline" ? "offline" : `by ${r.by}`}: ${where}\n${out ? "Check it with: npm run alta -- check " + where : "Open the game, window \"Create a world\" (key F), to preview and activate it."}`);
  return 0;
}

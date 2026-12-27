// The macOS services Alta declares: macOS keeps a `Background` service on the slow cores, last in line, and holds back
// the disk of one marked `LowPriorityIO`. On a busy Mac such a service gets almost nothing (seen: a guard round that
// did not end in 7 minutes, a flows queue silent for more than 10 s). Only upkeep nobody waits for may be slowed.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(__dirname, "..");
const AGENTS = join(ROOT, "engine", "launchagents");
/** Upkeep with nobody waiting for it: a night's backup, processes left behind, a drive's import, a page redrawn. */
const UPKEEP = ["backup", "gbrain-serve-reaper", "external-drive-ingest", "galaxy-status"];
const SLOWED = /<key>ProcessType<\/key>\s*<string>Background<\/string>|<key>LowPriorityIO<\/key>\s*<true\/>/;

describe("the macOS services: only upkeep is slowed on a busy machine", () => {
  for (const file of readdirSync(AGENTS).filter(f => f.endsWith(".plist"))) {
    const name = file.replace(/^ai\.altasystem\./, "").replace(/\.plist$/, "");
    if (UPKEEP.includes(name)) continue;
    it(name, () => expect(readFileSync(join(AGENTS, file), "utf8")).not.toMatch(SLOWED));
  }
  const modules = join(ROOT, "modules");
  for (const id of readdirSync(modules)) {
    let text: string;
    try { text = readFileSync(join(modules, id, "scripts", "install.sh"), "utf8"); } catch { continue; }
    if (text.includes("<key>KeepAlive</key>")) it(`the services of the module ${id}`, () => expect(text).not.toMatch(SLOWED));
  }
});

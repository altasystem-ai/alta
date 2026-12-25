// Indexes the memory in the brain of this machine (gbrain): the texts of the archive and the pages of the wiki, so the
// agents find the synthesis and the passage it comes from, in a source of the brain that is the memory's own.
// `gbrain import` reads the two folders and changes nothing
// in them; a page already imported and unchanged is skipped by gbrain itself.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { done, fail, folder, memoryHome, run, spaceOf, step, tool, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.indexed);
const home = memoryHome(input);
const gbrain = tool("gbrain") ?? fail("gbrain is not installed on this machine: the pages are written, but not indexed (the memory part of Alta OS installs it).");

// The memory has a source of its own in the brain, one per space: `gbrain sources remove <id>` takes it away whole,
// and nothing of it is mixed with what the brain held before. The memory of the first space is searched with the rest
// of the brain; the memory of another space only when its source is named.
const space = spaceOf(input);
const source = space === "default" ? "alta-memory" : `alta-memory-${space}`.slice(0, 48);
const added = run(gbrain, ["sources", "add", source, "--path", home, "--name", space === "default" ? "Alta Memory" : `Alta Memory (${space})`, space === "default" ? "--federated" : "--no-federated", "--force", "--json"], { timeout: 10 * 60_000 });
// A source that is already there is refused here and used below; any other failure shows at the import.
const counts = {};
for (const part of ["raw", "wiki"]) {
  const dir = join(home, part);
  if (!existsSync(dir)) continue;
  const r = run(gbrain, ["import", dir, "--source", source, "--allow-noncanonical-root", "--json"], { timeout: 4 * 60 * 60_000 });
  if (r.code !== 0) fail(`gbrain import ${part} into the source ${source} failed: ${(r.err.trim().split("\n").pop() ?? String(r.code)).slice(0, 200)}${added.code !== 0 ? ` (the source could not be added: ${(added.err.trim().split("\n").pop() ?? "").slice(0, 160)})` : ""}`);
  let j = {};
  for (const l of r.out.trim().split("\n").reverse()) { try { j = JSON.parse(l); break; } catch { /* a line of progress */ } }
  counts[part] = Object.fromEntries(Object.entries(j).filter(([, v]) => typeof v === "number").slice(0, 12));
}
writeJson(join(out, "indexed.json"), { source, counts });
done(`indexed in the source ${source}: ${Object.entries(counts).map(([k, c]) => `${k} ${c.imported ?? 0} imported, ${c.skipped ?? 0} unchanged`).join("; ")}`);

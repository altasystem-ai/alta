// Indexes the memory in the brain of this machine (gbrain): the texts of the archive and the pages of the wiki, so the
// agents find the synthesis and the passage it comes from. `gbrain import` reads the two folders and changes nothing
// in them; a page already imported and unchanged is skipped by gbrain itself.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { done, fail, folder, memoryHome, run, step, tool, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.indexed);
const home = memoryHome(input);
const gbrain = tool("gbrain") ?? fail("gbrain is not installed on this machine: the pages are written, but not indexed (the memory part of Alta OS installs it).");

const counts = {};
for (const part of ["raw", "wiki"]) {
  const dir = join(home, part);
  if (!existsSync(dir)) continue;
  const r = run(gbrain, ["import", dir, "--allow-noncanonical-root", "--json"], { timeout: 4 * 60 * 60_000 });
  if (r.code !== 0) fail(`gbrain import ${part} failed: ${r.err.trim().split("\n").pop()?.slice(0, 200) ?? r.code}`);
  let j = {};
  for (const l of r.out.trim().split("\n").reverse()) { try { j = JSON.parse(l); break; } catch { /* a line of progress */ } }
  counts[part] = Object.fromEntries(Object.entries(j).filter(([, v]) => typeof v === "number").slice(0, 12));
}
writeJson(join(out, "indexed.json"), { counts });
done(`indexed: ${Object.entries(counts).map(([k, c]) => `${k} ${c.imported ?? 0} imported, ${c.skipped ?? 0} unchanged`).join("; ")}`);

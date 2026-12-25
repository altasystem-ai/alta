// Indexes the memory in the brain of this machine (gbrain): the texts of the archive and the pages of the wiki, so the
// agents find the synthesis and the passage it comes from, in a source of the brain that is the memory's own.
// `gbrain import` reads the two folders and changes nothing
// in them; a page already imported and unchanged is skipped by gbrain itself.
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { done, fail, folder, memoryHome, run, spaceOf, step, tool, writeJson } from "./lib.mjs";

/**
 * The id of the memory's source for a space. gbrain takes 1 to 32 characters (a-z, 0-9, "-", none at an end): a space
 * whose name does not fit keeps its first letters and a mark of its whole name, so two spaces never share a source.
 */
function sourceId(space) {
  if (space === "default") return "alta-memory";
  const whole = `alta-memory-${space}`;
  if (whole.length <= 32 && !whole.endsWith("-")) return whole;
  return `alta-memory-${space.slice(0, 11).replace(/-+$/, "")}-${createHash("sha256").update(space).digest("hex").slice(0, 8)}`;
}

const input = step();
const out = folder(input.writes.indexed);
const home = memoryHome(input);
const gbrain = tool("gbrain") ?? fail("gbrain is not installed on this machine: the pages are written, but not indexed (the memory part of Alta OS installs it).");

// The memory has a source of its own in the brain, one per space: `gbrain sources remove <id>` takes it away whole,
// and nothing of it is mixed with what the brain held before. The memory of the first space is searched with the rest
// of the brain; the memory of another space only when its source is named.
const space = spaceOf(input);
const source = sourceId(space);
const last = r => ((r.err.trim() || r.out.trim()).split("\n").pop() ?? String(r.code)).slice(0, 200);

// gbrain sends a search that names no source to the only source it finds with a folder, when none is chosen as the
// brain's default: adding the memory's source would then take every such search away from what the brain held. So the
// default is read first, and when nothing is chosen, the source gbrain uses today is set. A default already chosen stays.
const chosen = run(gbrain, ["config", "get", "sources.default"], { timeout: 60_000 });
let pinned;
if (chosen.code !== 0) {
  if (!/not found/i.test(chosen.err)) fail(`gbrain did not say which source is its default, so nothing was indexed: ${last(chosen)}`);
  // Asked from the root of the disk: a folder could name a source of its own.
  const today = run(gbrain, ["sources", "current", "--json"], { timeout: 60_000, cwd: "/" });
  let used;
  try { used = JSON.parse(today.out).source_id; } catch { /* said below */ }
  if (typeof used !== "string" || !/^[a-z0-9][a-z0-9-]*$/.test(used)) fail(`gbrain did not say which source it uses, so nothing was indexed: ${last(today)}`);
  const pin = run(gbrain, ["sources", "default", used], { timeout: 60_000 });
  if (pin.code !== 0) fail(`gbrain did not keep the source ${used} as the default, so nothing was indexed: ${last(pin)}`);
  pinned = used;
}

const listed = run(gbrain, ["sources", "list", "--json"], { timeout: 60_000 });
let known;
try { known = (JSON.parse(listed.out).sources ?? []).find(x => x.id === source); } catch { /* read as not there: the add below says more */ }
// Taken back without --no-federate, gbrain searches a source with the rest of the brain: said for the memory of another space.
if (known?.archived) fail(`The source ${source} of the brain is archived: nothing was indexed. To take it back: gbrain sources restore ${source}${space === "default" ? "" : " --no-federate"}`);
if (known && space !== "default" && known.federated === true) fail(`The source ${source} of the brain is searched with the rest of the brain, and it is the memory of another space, searched only by name: nothing was indexed.`);
if (known && known.local_path !== home) fail(`The source ${source} of the brain is the folder ${known.local_path}, not ${home}: nothing was indexed.`);
if (!known) {
  // --force: the folder may be in a git repository that does not hold it (a home kept in git), which gbrain refuses.
  const added = run(gbrain, ["sources", "add", source, "--path", home, "--name", space === "default" ? "Alta Memory" : `Alta Memory (${space})`, space === "default" ? "--federated" : "--no-federated", "--force", "--json"], { timeout: 10 * 60_000 });
  if (added.code !== 0) fail(`gbrain did not add the source ${source}, so nothing was indexed: ${last(added)}`);
}
const counts = {};
let words = false;
for (const part of ["raw", "wiki"]) {
  const dir = join(home, part);
  if (!existsSync(dir)) continue;
  const bring = more => run(gbrain, ["import", dir, "--source", source, "--allow-noncanonical-root", ...more, "--json"], { timeout: 4 * 60 * 60_000 });
  let r = bring([]);
  // A brain set up to search by words only says so and names the option: the pages are then imported for the words.
  if (r.code !== 0 && /keyword-only/i.test(r.err + r.out) && /--no-embed/.test(r.err + r.out)) { r = bring(["--no-embed"]); words = true; }
  if (r.code !== 0) fail(`gbrain import ${part} into the source ${source} failed: ${last(r)}`);
  let j = {};
  for (const l of r.out.trim().split("\n").reverse()) { try { j = JSON.parse(l); break; } catch { /* a line of progress */ } }
  counts[part] = Object.fromEntries(Object.entries(j).filter(([, v]) => typeof v === "number").slice(0, 12));
}
writeJson(join(out, "indexed.json"), { source, counts, ...(pinned ? { pinned } : {}) });
done(`indexed in the source ${source}: ${Object.entries(counts).map(([k, c]) => `${k} ${c.imported ?? 0} imported, ${c.skipped ?? 0} unchanged`).join("; ")}${pinned ? `; the brain's default source was set to ${pinned}, the one it used` : ""}${words ? "; this brain searches by words only" : ""}`);

// Marks the rushes whose document was recorded (recorded/recorded.json): the others stay marked as not recorded, and
// the next run gives them again to the agent, without reading the videos again.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { done, folder, instanceHome, readJson, step, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.settled);
const store = join(instanceHome(input), "rushes");
const { indexed } = readJson(join(input.reads.index, "index.json"));
let said = [];
try { said = readJson(join(input.reads.recorded, "recorded.json")).documents ?? []; } catch { /* nothing readable: nothing is marked */ }
const recorded = new Set((Array.isArray(said) ? said : []).filter(d => typeof d?.document === "string" && d.document.trim()).map(d => d.rush));
const left = [];
for (const { id, name } of indexed) {
  const file = join(store, `${id}.json`);
  if (!existsSync(file)) continue;
  if (!recorded.has(id)) { left.push(name); continue; }
  const { unrecorded, ...rec } = readJson(file);
  if (unrecorded) writeJson(file, rec);
}
writeJson(join(out, "settled.json"), { recorded: indexed.length - left.length, left });
const n = indexed.length - left.length;
done(`${n} rushes recorded${left.length ? `, ${left.length} wait for the next run` : ""}`, `${n} rushes enregistrés${left.length ? `, ${left.length} attendent la prochaine exécution` : ""}`);

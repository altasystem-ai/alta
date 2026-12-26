// Writes the owner's word on one take seen on a page of the brain: the claim that holds that row is confirmed (keep),
// refuted (drop), or kept in the owner's own words (correct). Only the register of the memory is written here; the
// step that follows writes the brain (the row gets its weight, is removed, or is struck and written again, on every
// page that holds it). A row no claim of the memory holds is refused, and nothing is changed.
import { join } from "node:path";
import { done, fail, folder, locked, measureOf, memoryHome, now, settleTake, step, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.word);
const home = memoryHome(input);
const text = v => (typeof v === "string" ? v.trim() : "");
const page = text(input.inputs?.page), row = text(input.inputs?.row), decision = text(input.inputs?.decision);
if (!page || !/^[1-9][0-9]*$/.test(row)) fail("The page and the row of the take are missing: nothing is changed.");

const r = await locked(home, () => {
  const word = settleTake(home, { page, row, decision, said: text(input.inputs?.said) }, now());
  if (word.problem) return word;
  const measure = { schema: "memory-wiki.measure/1", at: now(), ...measureOf(home) };
  writeJson(join(home, "state/measure.json"), measure);
  return word;
});
if (r.problem) fail(`Nothing is changed: ${r.problem}.`);
writeJson(join(out, "word.json"), { page, row: Number(row), decision, ...r });
done(`row ${row} of ${page}: ${decision === "keep" ? "kept as true" : decision === "drop" ? "left out" : "kept in the owner's words"}`);

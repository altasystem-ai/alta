// Writes the owner's word on one fact seen on a page of the brain: the claim that gave that fact is confirmed (keep),
// refuted (drop), or kept in the owner's own words (correct). The fact is named by its page and its row in the table
// of facts of that page; the row is read in the brain, and the claim is found by the words of the fact, which the
// register keeps. Only the register of the memory is written here; the step that follows writes the brain (the fact
// is written again as confirmed or in the owner's words, or as the owner's word that it is false). A row that is not an active fact, or a fact
// no claim of the memory gave (an agent's, the owner's own), is refused, and nothing is changed.
import { join } from "node:path";
import { brainSource, done, fail, factRows, folder, locked, measureOf, memoryHome, now, run, settleFact, spaceOf, step, tool, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.word);
const home = memoryHome(input);
const text = v => (typeof v === "string" ? v.trim() : "");
const page = text(input.inputs?.page), row = text(input.inputs?.row), decision = text(input.inputs?.decision);
if (!page || !/^[1-9][0-9]*$/.test(row)) fail("The page and the row of the fact are missing: nothing is changed.", "La page et la ligne du fait manquent : rien n'est changé.");

const gbrain = tool("gbrain");
if (!gbrain) fail("Nothing is changed: gbrain is not installed on this machine.", "Rien n'est changé : gbrain n'est pas installé sur cette machine.");
const got = run(gbrain, ["get", page, "--source-id", brainSource(spaceOf(input)), "--include-content", "--json"], { timeout: 5 * 60_000 });
let held;
try { held = JSON.parse(got.out); } catch { /* not an answer */ }
if (!held || held.error || typeof held.content !== "string") fail(`Nothing is changed: the page ${page} is not in the brain.`, `Rien n'est changé : la page ${page} n'est pas dans le cerveau.`);
const fact = factRows(held.content).find(f => f.row === Number(row));
if (!fact || !fact.active) fail(`Nothing is changed: row ${row} of ${page} is not a fact of the page any more.`, `Rien n'est changé : la ligne ${row} de ${page} n'est plus un fait de la page.`);

const r = await locked(home, () => {
  const word = settleFact(home, { page, text: fact.text, decision, said: text(input.inputs?.said) }, now());
  if (word.problem) return word;
  const measure = { schema: "memory-wiki.measure/1", at: now(), ...measureOf(home) };
  writeJson(join(home, "state/measure.json"), measure);
  return word;
});
if (r.problem) fail(`Nothing is changed: ${r.problem.en}.`, `Rien n'est changé : ${r.problem.fr}.`);
writeJson(join(out, "word.json"), { page, row: Number(row), decision, ...r });
done(`row ${row} of ${page}: ${decision === "keep" ? "kept as true" : decision === "drop" ? "said false" : "kept in the owner's words"}`, `ligne ${row} de ${page} : ${decision === "keep" ? "gardée comme vraie" : decision === "drop" ? "dite fausse" : "gardée dans les mots du propriétaire"}`);

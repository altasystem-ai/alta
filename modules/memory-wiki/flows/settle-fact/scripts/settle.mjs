// Writes the owner's word on one fact seen on a page of the brain: the claim that gave that fact is confirmed (keep),
// refuted (drop), or kept in the owner's own words (correct). The fact is named by its page and its row in the table
// of facts of that page; the row is read in the brain, and the claim is found by the words of the fact, which the
// register keeps. Only the register of the memory is written here, and the list of the pages whose text an agent
// writes again because what the owner said is false about them changed; the steps that follow write the brain (the
// fact is written again as confirmed or in the owner's words, or as the owner's word that it is false). A fact the
// owner added by hand, which no claim gave, is the owner's to take back or to say again: left out, the brain forgets
// it; corrected, the words given take its place, by `gbrain forget_fact` and `gbrain remember` with constant
// arguments; no text is written again for it. A row that is not an active fact, or a fact of an agent that no claim
// of the memory gave, is refused, and nothing is changed.
import { join } from "node:path";
import { OWNER_SAID, brainSource, done, fail, factRows, falseByPage, folder, line, locked, measureOf, memoryHome, now, planPages, run, settleFact, spaceOf, step, tool, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.word), pagesDir = folder(input.writes.held);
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
  const before = falseByPage(home);
  const word = settleFact(home, { page, text: fact.text, decision, said: text(input.inputs?.said) }, now());
  if (word.problem) return word;
  const measure = { schema: "memory-wiki.measure/1", at: now(), ...measureOf(home) };
  writeJson(join(home, "state/measure.json"), measure);
  // The pages for which what the owner said is false is not the same after this word: their text is written again.
  const after = falseByPage(home), turned = new Set([...before.keys(), ...after.keys()].filter(id => JSON.stringify(before.get(id) ?? []) !== JSON.stringify(after.get(id) ?? [])));
  return { ...word, pages: planPages(home, pagesDir, turned) };
});
if (r.unclaimed && fact.source === OWNER_SAID) {
  // The owner's own line: nothing of the register holds it, the brain alone does.
  const source = brainSource(spaceOf(input)), said = line(text(input.inputs?.said), 500);
  const call = (op, args) => {
    const a = run(gbrain, ["call", op, JSON.stringify({ ...args, source_id: source })], { timeout: 5 * 60_000 });
    let j;
    try { j = JSON.parse(a.out.split("\n[AGENT]")[0]); } catch { /* not an answer */ }
    return j && !j.error && a.code === 0 ? j : undefined;
  };
  if (decision === "keep") fail("Nothing is changed: this line is already the owner's own.", "Rien n'est changé : cette ligne est déjà celle du propriétaire.");
  if (decision !== "drop" && decision !== "correct") fail("Nothing is changed: the decision is not keep, drop or correct.", "Rien n'est changé : la décision n'est pas keep, drop ou correct.");
  if (decision === "correct" && !said) fail("Nothing is changed: the words to keep in its place are missing.", "Rien n'est changé : les mots à garder à sa place manquent.");
  const known = call("recall", { entity: page, limit: 200 });
  const mine = (known?.facts ?? []).find(f => f.fact === fact.text && !f.valid_until && !f.expired_at && !f.superseded_by);
  if (!mine) fail(`Nothing is changed: the brain did not give the fact of row ${row} of ${page}.`, `Rien n'est changé : le cerveau n'a pas rendu le fait de la ligne ${row} de ${page}.`);
  const did = decision === "drop" ? call("forget_fact", { id: Number(mine.id) })
    : call("remember", { fact: said, entity: page, provenance: OWNER_SAID, content_origin: "user_said", replaces: String(mine.id) });
  if (!did || (decision === "correct" && !/^(inserted|superseded|duplicate)$/.test(did.status ?? ""))) fail(`Nothing is sure: the brain did not say it ${decision === "drop" ? "forgot" : "replaced"} the fact of row ${row} of ${page}.`, `Rien n'est sûr : le cerveau n'a pas dit avoir ${decision === "drop" ? "oublié" : "remplacé"} le fait de la ligne ${row} de ${page}.`);
  // No text of a page changes for it: the steps that write pages again are given none.
  writeJson(join(pagesDir, "items.json"), { items: [] });
  writeJson(join(out, "word.json"), { page, row: Number(row), decision, own: true });
  done(`row ${row} of ${page}, the owner's own line: ${decision === "drop" ? "forgotten" : "said again in the owner's words"}`, `ligne ${row} de ${page}, ligne du propriétaire : ${decision === "drop" ? "oubliée" : "redite dans les mots du propriétaire"}`);
}
if (r.problem) fail(`Nothing is changed: ${r.problem.en}.`, `Rien n'est changé : ${r.problem.fr}.`);
writeJson(join(out, "word.json"), { page, row: Number(row), decision, ...r });
const what = { keep: ["kept as true", "gardée comme vraie"], drop: ["said false", "dite fausse"], correct: ["kept in the owner's words", "gardée dans les mots du propriétaire"] }[decision];
done(`row ${row} of ${page}: ${what[0]}, ${r.pages.items} pages to write again`, `ligne ${row} de ${page} : ${what[1]}, ${r.pages.items} pages à réécrire`);

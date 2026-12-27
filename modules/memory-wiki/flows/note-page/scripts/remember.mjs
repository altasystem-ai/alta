// Keeps a sentence the owner says of a page of the memory, in the brain of this machine (gbrain), as the owner's own
// words: `gbrain remember` on that page, with `user_said` as where it comes from. gbrain writes it in the table of
// facts of the page, which the memory never writes and keeps when it writes the page again. The sentence is given to
// gbrain as one argument of a constant argv (a JSON document), never through a shell.
import { join } from "node:path";
import { brainSource, done, fail, folder, line, memoryHome, readJsonOr, run, spaceOf, step, tool, writeJson } from "./lib.mjs";

/** The longest sentence kept. */
const MAX_SAID = 500;

const input = step();
const out = folder(input.writes.noted);
const home = memoryHome(input);
const page = String(input.inputs?.page ?? "").trim();
const said = line(String(input.inputs?.said ?? ""), MAX_SAID + 1);
if (!said) fail("No sentence was given: nothing was kept.", "Aucune phrase n'a été donnée : rien n'a été gardé.");
if (said.length > MAX_SAID) fail(`The sentence is longer than ${MAX_SAID} characters: nothing was kept.`, `La phrase dépasse ${MAX_SAID} caractères : rien n'a été gardé.`);

// The page is one the memory wrote in its source of the brain, and not the page of a source.
const source = brainSource(spaceOf(input));
const kept = readJsonOr(join(home, "state", "brain.json"), undefined);
if (!kept || kept.source !== source) fail("The memory has no page in the brain of this machine yet: nothing was kept.", "La mémoire n'a encore aucune page dans le cerveau de cette machine : rien n'a été gardé.");
if (!Object.hasOwn(kept.pages ?? {}, page) || page.startsWith("sources/")) fail(`${page || "(no page)"} is not a page of the memory: nothing was kept.`, `${page || "(aucune page)"} n'est pas une page de la mémoire : rien n'a été gardé.`);

const gbrain = tool("gbrain") ?? fail("gbrain is not installed on this machine: nothing was kept (the memory part of Alta OS installs it).", "gbrain n'est pas installé sur cette machine : rien n'a été gardé (la partie mémoire d'Alta OS l'installe).");
const r = run(gbrain, ["call", "remember", JSON.stringify({ fact: said, entity: page, provenance: "user_said", content_origin: "user_said", source_id: source })], { timeout: 5 * 60_000 });
let answer;
try { answer = JSON.parse(r.out); } catch { /* said below */ }
const last = ((r.err.trim() || r.out.trim()).split("\n").pop() ?? String(r.code)).slice(0, 200);
if (r.code !== 0 || !answer || answer.error) fail(`gbrain did not keep the sentence (${answer?.error ?? last}).`, `gbrain n'a pas gardé la phrase (${answer?.error ?? last}).`);
// gbrain keeps a fact of a page it does not find in its base only: the page would not show it.
if (answer.entity_slug !== page || answer.write_through?.written !== true) fail(`gbrain kept the sentence but did not write it on the page ${page} (${answer.write_through?.skipped ?? answer.status ?? "no reason given"}).`, `gbrain a gardé la phrase mais ne l'a pas écrite sur la page ${page} (${answer.write_through?.skipped ?? answer.status ?? "aucune raison donnée"}).`);

writeJson(join(out, "noted.json"), { schema: "memory-wiki.noted/1", source, page, fact: String(answer.id ?? ""), status: String(answer.status ?? "") });
done(`kept on the page ${page} of the brain, as the owner's own words`, `gardé sur la page ${page} du cerveau, comme les mots du propriétaire`);

// Writes the memory in the brain of this machine (gbrain), where it lives: one page per idea, project, person,
// experience and book, and one per source they come from, in a source of the brain that is the memory's own. Each
// page is written with `gbrain put` (its text on stdin, never in the arguments); a page that did not change is not
// written again, and a page written again keeps what the brain holds for it that the memory did not write: its tables
// of facts and of takes, the sections and the moments an agent or the owner added.
import { join } from "node:path";
import { brainPages, brainSource, done, fail, fencesOf, folder, languageOf, memoryHome, readJsonOr, run, sha, spaceOf, step, tool, withFences, writeJson } from "./lib.mjs";
import { writeView } from "./view.mjs";

const input = step();
const out = folder(input.writes.inbrain);
const home = memoryHome(input);
const gbrain = tool("gbrain") ?? fail("gbrain is not installed on this machine: nothing was written in its brain (the memory part of Alta OS installs it).", "gbrain n'est pas installé sur cette machine : rien n'a été écrit dans son cerveau (la partie mémoire d'Alta OS l'installe).");

// The memory has a source of its own in the brain, one per space: `gbrain sources remove <id>` takes it away whole,
// and nothing of it is mixed with what the brain held before. Its folder holds the pages only (brain/): the archive
// of the sources (raw/) is never given to the brain, which writes in the folders it is given. The memory of the first
// space is searched with the rest of the brain; the memory of another space only when its source is named.
const space = spaceOf(input);
const source = brainSource(space);
const dir = folder(join(home, "brain"));
const last = r => ((r.err.trim() || r.out.trim()).split("\n").pop() ?? String(r.code)).slice(0, 200);
/** The answer of a command of gbrain, as JSON; undefined when it is not one. */
const answer = r => { try { return JSON.parse(r.out); } catch { return undefined; } };

// gbrain sends a search that names no source to the only source it finds with a folder, when none is chosen as the
// brain's default: adding the memory's source would then take every such search away from what the brain held. So the
// default is read first, and when nothing is chosen, the source gbrain uses today is set. A default already chosen stays.
const chosen = run(gbrain, ["config", "get", "sources.default"], { timeout: 60_000 });
let pinned;
if (chosen.code !== 0) {
  if (!/not found/i.test(chosen.err)) fail(`gbrain did not say which source is its default, so nothing was written: ${last(chosen)}`, `gbrain n'a pas dit quelle source il prend par défaut, donc rien n'a été écrit : ${last(chosen)}`);
  // Asked from the root of the disk: a folder could name a source of its own.
  const used = answer(run(gbrain, ["sources", "current", "--json"], { timeout: 60_000, cwd: "/" }))?.source_id;
  if (typeof used !== "string" || !/^[a-z0-9][a-z0-9-]*$/.test(used)) fail("gbrain did not say which source it uses, so nothing was written.", "gbrain n'a pas dit quelle source il utilise, donc rien n'a été écrit.");
  const pin = run(gbrain, ["sources", "default", used], { timeout: 60_000 });
  if (pin.code !== 0) fail(`gbrain did not keep the source ${used} as the default, so nothing was written: ${last(pin)}`, `gbrain n'a pas gardé la source ${used} par défaut, donc rien n'a été écrit : ${last(pin)}`);
  pinned = used;
}

const known = (answer(run(gbrain, ["sources", "list", "--json"], { timeout: 60_000 }))?.sources ?? []).find(x => x.id === source);
// Taken back without --no-federate, gbrain searches a source with the rest of the brain: said for the memory of another space.
if (known?.archived) fail(`The source ${source} of the brain is archived: nothing was written. To take it back: gbrain sources restore ${source}${space === "default" ? "" : " --no-federate"}`, `La source ${source} du cerveau est archivée : rien n'a été écrit. Pour la reprendre : gbrain sources restore ${source}${space === "default" ? "" : " --no-federate"}`);
if (known && space !== "default" && known.federated === true) fail(`The source ${source} of the brain is searched with the rest of the brain, and it is the memory of another space, searched only by name: nothing was written.`, `La source ${source} du cerveau est cherchée avec le reste du cerveau, alors que c'est la mémoire d'un autre espace, cherchée par son nom seulement : rien n'a été écrit.`);
if (known && known.local_path !== dir) fail(`The source ${source} of the brain is the folder ${known.local_path}, not ${dir}: nothing was written.`, `La source ${source} du cerveau est le dossier ${known.local_path}, pas ${dir} : rien n'a été écrit.`);
if (!known) {
  // --force: the folder may be in a git repository that does not hold it (a home kept in git), which gbrain refuses.
  const added = run(gbrain, ["sources", "add", source, "--path", dir, "--name", space === "default" ? "Alta Memory" : `Alta Memory (${space})`, space === "default" ? "--federated" : "--no-federated", "--force", "--json"], { timeout: 10 * 60_000 });
  if (added.code !== 0) fail(`gbrain did not add the source ${source}, so nothing was written: ${last(added)}`, `gbrain n'a pas ajouté la source ${source}, donc rien n'a été écrit : ${last(added)}`);
}

// What this memory wrote in the brain, and from what text: state/brain.json. A page whose text is the same is left.
const file = join(home, "state/brain.json");
const kept = readJsonOr(file, undefined);
const before = kept?.schema === "memory-wiki.brain/1" && kept.source === source && kept.pages ? kept.pages : {};
const pages = brainPages(home, languageOf(input));
const after = {}, failed = [];
let written = 0, same = 0, removed = 0;
/** The page as the brain holds it: `{ content, revision }`, or undefined when it has none. */
const held = slug => { const j = answer(run(gbrain, ["get", slug, "--source-id", source, "--include-content", "--json"], { timeout: 5 * 60_000 })); return j && !j.error && typeof j.revision === "string" ? j : undefined; };
/** gbrain answers a refusal as JSON with `error`, sometimes with the code 0. */
const refused = r => (r.code !== 0 ? last(r) : answer(r)?.error ? String(answer(r).message ?? answer(r).error).slice(0, 200) : undefined);

for (const p of pages) {
  const hash = sha(p.content);
  if (before[p.slug] === hash) { after[p.slug] = hash; same++; continue; }
  const there = held(p.slug);
  // A source's page is its text, written whole; what the readings keep of it (its table of facts) stays with it.
  const content = !there ? p.content : p.kind === "source" ? withFences(p.content, { facts: fencesOf(there.content).facts }) : withFences(p.content, fencesOf(there.content));
  const r = run(gbrain, ["put", p.slug, "--source-id", source, ...(there ? ["--expected-revision", there.revision] : []), ...(p.origin ? ["--content-origin", p.origin] : []), "--json"], { timeout: 10 * 60_000, input: content });
  const why = refused(r);
  if (why) { failed.push(`${p.slug}: ${why}`); if (before[p.slug]) after[p.slug] = before[p.slug]; continue; }
  after[p.slug] = hash;
  written++;
}
// A page the memory no longer has (two names became one page, a source no page speaks of any more) leaves the brain.
const now = new Set(pages.map(p => p.slug));
for (const slug of Object.keys(before)) {
  if (now.has(slug)) continue;
  const there = held(slug);
  const why = there ? refused(run(gbrain, ["call", "delete_page", JSON.stringify({ slug, source_id: source, expected_revision: there.revision })], { timeout: 5 * 60_000 })) : undefined;
  if (why) { failed.push(`${slug}: ${why}`); after[slug] = before[slug]; continue; }
  if (there) removed++;
}
writeJson(file, { schema: "memory-wiki.brain/1", source, pages: after });
// The page Memory of the app learns from the state which source holds the pages.
writeView(input, home);
writeJson(join(out, "inbrain.json"), { source, written, same, removed, failed, ...(pinned ? { pinned } : {}) });
if (failed.length && !written && !same) fail(`gbrain kept no page of the memory in the source ${source}: ${failed[0]}`, `gbrain n'a gardé aucune page de la mémoire dans la source ${source} : ${failed[0]}`);
done(`in the source ${source} of the brain: ${written} pages written, ${same} unchanged${removed ? `, ${removed} removed` : ""}${failed.length ? `, ${failed.length} refused (${failed[0]})` : ""}${pinned ? `; the brain's default source was set to ${pinned}, the one it used` : ""}`, `dans la source ${source} du cerveau : ${written} pages écrites, ${same} inchangées${removed ? `, ${removed} retirées` : ""}${failed.length ? `, ${failed.length} refusées (${failed[0]})` : ""}${pinned ? ` ; la source par défaut du cerveau est maintenant ${pinned}, celle qu'il utilisait` : ""}`);

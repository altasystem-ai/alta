// Keeps what the second reading said. Each verdict is checked (it names a claim of that source, it is one of the two
// words) and written with the claim; a claim both models agree on is `agreed`, the other `disputed`. What the reviewer
// found that the first reading missed is checked against the source like any claim, then added. A source read in parts
// is settled once every part was reviewed. Nothing is decided for the owner: `confirmed` and `refuted` are theirs.
import { join } from "node:path";
import { REVIEW_VERSION, done, folder, keptClaims, line, locked, memoryHome, now, readJsonOr, reviewProblems, reviewedClaims, sources, spend, step, turnsOfSource, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.settled);
const home = memoryHome(input);
const lotsDir = input.reads.lots, read = input.reads.reviewed ?? {};

const r = await locked(home, () => {
  const records = new Map(sources(home).map(s => [s.id, s]));
  const refused = [], readings = new Map();
  for (const [lot, dir] of Object.entries(read)) {
    const listed = new Map((readJsonOr(join(lotsDir, lot, "lot.json"), { sources: [] }).sources ?? []).map(s => [s.id, s]));
    const x = readJsonOr(join(dir, "review.json"), undefined);
    if (!Array.isArray(x?.sources)) { refused.push(`${lot}: review.json holds no list of sources`); continue; }
    for (const s of x.sources) {
      const entry = listed.get(s?.id), record = entry && records.get(entry.of ?? entry.id);
      if (!record) { refused.push(`${lot}: ${line(s?.id, 40)} is not a source of this lot`); continue; }
      const problems = reviewProblems(s);
      if (problems.length) { refused.push(`${s.id}: ${problems[0]}`); continue; }
      const g = readings.get(record.id) ?? { parts: new Map(), total: entry.parts ?? 1 };
      g.parts.set(entry.part ?? 1, { s, model: line(x.reader?.model, 80) });
      readings.set(record.id, g);
    }
  }
  let sourcesDone = 0, agreed = 0, disputed = 0, added = 0, proposed = 0, same = 0, unknown = 0, chars = 0;
  for (const [id, g] of readings) {
    const record = records.get(id), file = join(home, "state/claims", `${id}.json`), kept = readJsonOr(file, undefined);
    if (!Array.isArray(kept?.claims)) { refused.push(`${id}: its claims are not in the memory`); continue; }
    if (g.parts.size < g.total) { refused.push(`${id}: ${g.parts.size} of its ${g.total} parts were reviewed, it waits for the next run`); continue; }
    const parts = [...g.parts.values()], reviewer = { model: parts[0].model || "unknown", brief: REVIEW_VERSION };
    const ids = new Set(kept.claims.map(c => c.id));
    const verdicts = parts.flatMap(p => p.s.verdicts).filter(v => { if (ids.has(v.claim)) return true; unknown++; return false; });
    const missed = keptClaims(id, turnsOfSource(home, record), parts.flatMap(p => p.s.missed ?? []), reviewer);
    const res = reviewedClaims(kept.claims, verdicts, missed, reviewer);
    writeJson(file, { ...kept, claims: res.claims, reviews: [...(kept.reviews ?? []), { ...reviewer, at: now() }] });
    sourcesDone++; agreed += res.agreed; disputed += res.disputed; added += res.added; proposed += res.proposed; same += res.same; chars += record.chars ?? 0;
  }
  if (chars) spend(home, chars);
  return { sources: sourcesDone, agreed, disputed, added, proposed, same, unknown, refused };
});

writeJson(join(out, "settle.json"), { ...r, refused: r.refused.slice(0, 200) });
done(`${r.sources} sources read again: ${r.agreed} claims agreed, ${r.disputed} disputed, ${r.added} added${r.proposed ? `, ${r.proposed} said otherwise` : ""}${r.same ? `; ${r.same} verdicts by the model that read them, not counted` : ""}${r.unknown ? `; ${r.unknown} verdicts about no claim left out` : ""}${r.refused.length ? `; ${r.refused.length} reviews refused` : ""}`, `${r.sources} sources relues : ${r.agreed} affirmations acceptées, ${r.disputed} contestées, ${r.added} ajoutées${r.proposed ? `, ${r.proposed} dites autrement` : ""}${r.same ? ` ; ${r.same} avis du modèle qui les avait lues, non comptés` : ""}${r.unknown ? ` ; ${r.unknown} avis sur aucune affirmation laissés de côté` : ""}${r.refused.length ? ` ; ${r.refused.length} relectures refusées` : ""}`);

// Keeps what the third reading said. Each verdict is checked (it names a claim of that source, it is one of the two
// words) and written with the claim, when the claim is still disputed and the third model neither read the source nor
// reviewed the claim: the claim becomes `agreed` or `rejected`, with the third reader's version beside it when it
// gave one. A verdict about a claim both readings agreed on is a control: it is counted and changes nothing. Each part of a source is settled on its own. Nothing is decided for the owner: `confirmed` and `refuted`
// are theirs.
import { join } from "node:path";
import { ARBITRATION_VERSION, arbitratedClaims, arbitrationProblems, done, folder, line, locked, memoryHome, now, readJsonOr, sources, spend, step, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.settled);
const home = memoryHome(input);
const lotsDir = input.reads.lots, read = input.reads.arbitrated ?? {};

const r = await locked(home, () => {
  const records = new Map(sources(home).map(s => [s.id, s]));
  const refused = [], readings = new Map();
  let chars = 0;
  for (const [lot, dir] of Object.entries(read)) {
    const listed = new Map((readJsonOr(join(lotsDir, lot, "lot.json"), { sources: [] }).sources ?? []).map(s => [s.id, s]));
    const x = readJsonOr(join(dir, "arbitration.json"), undefined);
    if (!Array.isArray(x?.sources)) { refused.push(`${lot}: arbitration.json holds no list of sources`); continue; }
    for (const s of x.sources) {
      const entry = listed.get(s?.id), record = entry && records.get(entry.of ?? entry.id);
      if (!record) { refused.push(`${lot}: ${line(s?.id, 40)} is not a source of this lot`); continue; }
      const problems = arbitrationProblems(s);
      if (problems.length) { refused.push(`${s.id}: ${problems[0]}`); continue; }
      const g = readings.get(record.id) ?? { verdicts: [], model: line(x.reader?.model, 80) };
      g.verdicts.push(...s.verdicts);
      readings.set(record.id, g);
      chars += entry.chars ?? 0;
    }
  }
  let sourcesDone = 0, upheld = 0, reworded = 0, rejected = 0, same = 0, settled = 0, controls = 0, strict = 0, unknown = 0;
  for (const [id, g] of readings) {
    const file = join(home, "state/claims", `${id}.json`), kept = readJsonOr(file, undefined);
    if (!Array.isArray(kept?.claims)) { refused.push(`${id}: its claims are not in the memory`); continue; }
    const arbiter = { model: g.model || "unknown", brief: ARBITRATION_VERSION };
    const ids = new Set(kept.claims.map(c => c.id));
    const verdicts = g.verdicts.filter(v => { if (ids.has(v.claim)) return true; unknown++; return false; });
    const res = arbitratedClaims(kept.claims, verdicts, arbiter);
    writeJson(file, { ...kept, claims: res.claims, reviews: [...(kept.reviews ?? []), { ...arbiter, as: "third", at: now() }] });
    sourcesDone++; upheld += res.upheld; reworded += res.reworded; rejected += res.rejected; same += res.same; settled += res.settled; controls += res.controls; strict += res.strict;
  }
  if (chars) spend(home, chars);
  return { sources: sourcesDone, upheld, reworded, rejected, same, settled, controls, strict, unknown, refused };
});

writeJson(join(out, "settle.json"), { ...r, refused: r.refused.slice(0, 200) });
done(`${r.sources} sources read a third time: ${r.upheld} claims agreed${r.reworded ? ` (${r.reworded} with better words)` : ""}, ${r.rejected} rejected${r.controls ? `; of ${r.controls} claims both readings agreed on, ${r.strict} disputed by the third` : ""}${r.same ? `; ${r.same} verdicts by a model that read or reviewed them, not counted` : ""}${r.settled ? `; ${r.settled} verdicts about a claim no longer disputed left out` : ""}${r.unknown ? `; ${r.unknown} verdicts about no claim left out` : ""}${r.refused.length ? `; ${r.refused.length} readings refused` : ""}`, `${r.sources} sources lues une troisième fois : ${r.upheld} affirmations confirmées${r.reworded ? ` (${r.reworded} avec de meilleurs mots)` : ""}, ${r.rejected} rejetées${r.controls ? ` ; sur ${r.controls} affirmations acceptées par les deux lectures, ${r.strict} contestées par la troisième` : ""}${r.same ? ` ; ${r.same} avis d'un modèle qui les avait lues ou relues, non comptés` : ""}${r.settled ? ` ; ${r.settled} avis sur une affirmation qui n'est plus contestée laissés de côté` : ""}${r.unknown ? ` ; ${r.unknown} avis sur aucune affirmation laissés de côté` : ""}${r.refused.length ? ` ; ${r.refused.length} lectures refusées` : ""}`);

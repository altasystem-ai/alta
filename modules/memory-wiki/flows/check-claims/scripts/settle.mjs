// Writes the owner's word on each claim that was shown: kept is `confirmed`, left is `refuted`, with the day it was
// said. Then counts the measure of the memory from every claim the owner settled, and keeps it (state/measure.json).
// A run where nothing was answered (the step skipped) changes nothing: no answer file, no word.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { done, fail, folder, locked, measureOf, memoryHome, now, readJsonOr, step, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.measure);
const home = memoryHome(input);
const shown = Object.entries(readJsonOr(join(input.reads.shown, "claims.json"), {})).map(([id, c]) => ({ id, claim: c?.claim, source: c?.source }));
const file = join(input.reads.answers, "picked.json");
if (!existsSync(file)) fail("No answer was given: nothing is changed.", "Aucune réponse n'a été donnée : rien n'est changé.");
const answer = readJsonOr(file, { picked: [] });
const yes = new Set((answer.picked ?? []).map(p => p.id));

const bySource = new Map();
for (const i of shown) if (typeof i.claim === "string" && typeof i.source === "string") bySource.set(i.source, [...(bySource.get(i.source) ?? []), i]);

const r = await locked(home, () => {
  let confirmed = 0, refuted = 0;
  for (const [source, list] of bySource) {
    const path = join(home, "state/claims", `${source}.json`);
    const kept = readJsonOr(path, undefined);
    if (kept?.schema !== "memory-wiki.claims/1" || !Array.isArray(kept.claims)) continue;
    const word = new Map(list.map(i => [i.claim, yes.has(i.id) ? "confirmed" : "refuted"]));
    kept.claims = kept.claims.map(c => {
      const w = word.get(c.id);
      if (!w || c.review === "confirmed" || c.review === "refuted") return c;
      if (w === "confirmed") confirmed++; else refuted++;
      return { ...c, review: w, reviews: [...(c.reviews ?? []), { by: "owner", verdict: w, at: now() }] };
    });
    writeJson(path, kept);
  }
  const measure = { schema: "memory-wiki.measure/1", at: now(), ...measureOf(home) };
  writeJson(join(home, "state/measure.json"), measure);
  return { confirmed, refuted, measure };
});
writeJson(join(out, "measure.json"), r.measure);
const share = (g, none = "none yet") => (g.asked ? `${g.right}/${g.asked}` : none);
done(`${r.confirmed} claims confirmed, ${r.refuted} refuted; right so far: ${share(r.measure.all)} of all, ${share(r.measure.owner)} of the owner's decisions, ${share(r.measure.agreed)} of what a second AI agreed, ${share(r.measure.disputed)} of what it disputed`,
  `${r.confirmed} affirmations confirmées, ${r.refuted} réfutées ; justes jusqu'ici : ${share(r.measure.all, "aucune")} de toutes, ${share(r.measure.owner, "aucune")} des décisions du propriétaire, ${share(r.measure.agreed, "aucune")} de celles qu'une seconde IA acceptait, ${share(r.measure.disputed, "aucune")} de celles qu'elle contestait`);

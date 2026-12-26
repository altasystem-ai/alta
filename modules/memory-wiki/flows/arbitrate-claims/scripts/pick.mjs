// Chooses what a third model reads: the sources that hold a claim the first two readings do not agree on (`disputed`)
// and no third reading yet, the oldest first, within what the day may still read. Each source is given whole (a long
// one in parts, each with the disputed claims that are in it), with the objection made to each claim and the other
// version when one was given, never who said which. 100 lots at most in a run.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { budget, done, folder, memoryHome, partOfClaim, partsOf, readJsonOr, sources, step, writeJson, writeText } from "./lib.mjs";

const input = step();
const out = folder(input.writes.lots);
const home = memoryHome(input);

const MAX_LOTS = 100, MAX_SOURCES = 30, MAX_CHARS = 120_000, MAX_SOURCE = 40_000;
const today = budget(home, input);
let left = today.left;

const waiting = [];
for (const s of sources(home).filter(s => s.state === "extracted" && s.text).sort((a, b) => a.created.localeCompare(b.created) || a.id.localeCompare(b.id))) {
  const kept = readJsonOr(join(home, "state/claims", `${s.id}.json`), undefined);
  if (kept?.schema !== "memory-wiki.claims/1" || !Array.isArray(kept.claims)) continue;
  const due = kept.claims.filter(c => c.review === "disputed" && !(c.reviews ?? []).some(r => r.as === "third"));
  if (due.length) waiting.push({ s, due });
}

/** What the third reader needs of a claim: the claim, the objection, the other version. Nothing about who read it. */
const shown = c => {
  const no = (c.reviews ?? []).filter(r => r.by !== "owner" && r.verdict === "disputed").at(-1);
  return { id: c.id, text: c.text, kind: c.kind, speaker: c.speaker, ...(c.person ? { person: c.person } : {}), ...(c.voice ? { voice: c.voice } : {}), basis: c.basis,
    ...(c.quote ? { quote: c.quote } : {}), ...(c.at ? { at: c.at } : {}), ...(c.date ? { date: c.date } : {}), ...(c.accepts ? { accepts: c.accepts } : {}),
    objection: { why: no?.why ?? "other", ...(no?.note ? { note: no.note } : {}) }, ...(c.proposed ? { other: { text: c.proposed.text, kind: c.proposed.kind } } : {}) };
};

const lots = [];
let lot = null, taken = 0, claims = 0;
const close = () => { if (lot?.sources.length) lots.push(lot); lot = null; };
for (const { s, due } of waiting) {
  if (left <= 0 || lots.length >= MAX_LOTS) break;
  const text = readFileSync(join(home, s.text), "utf8"), parts = partsOf(text, MAX_SOURCE), where = partOfClaim(parts);
  taken++;
  claims += due.length;
  parts.forEach((part, i) => {
    const mine = due.filter(c => where(c) === i);
    // A part with no disputed claim is not read again.
    if (!mine.length) return;
    left -= part.length;
    const many = parts.length > 1, id = many ? `${s.id}.p${i + 1}` : s.id;
    const body = many ? `[Part ${i + 1} of ${parts.length} of this source; the other parts are read on their own.]\n\n${part}` : part;
    if (lot && (lot.sources.length >= MAX_SOURCES || lot.chars + body.length > MAX_CHARS)) close();
    lot ??= { sources: [], chars: 0, files: [] };
    lot.sources.push({ id, kind: s.kind, title: many ? `${s.title} (${i + 1}/${parts.length})` : s.title, date: s.created, file: `${id}.md`, claims: `${id}.claims.json`, chars: part.length, ...(s.kind === "photo" || s.author === "owner" ? { author: "owner" } : {}), ...(many ? { of: s.id } : {}) });
    lot.files.push([`${id}.md`, body], [`${id}.claims.json`, `${JSON.stringify({ claims: mine.map(shown) }, null, 2)}\n`]);
    lot.chars += body.length;
  });
}
close();

const items = [];
lots.forEach((l, i) => {
  const id = `lot-${String(i + 1).padStart(3, "0")}`, dir = folder(join(out, id));
  for (const [name, body] of l.files) writeText(join(dir, name), body);
  writeJson(join(dir, "lot.json"), { lot: id, sources: l.sources });
  items.push({ id, title: `${new Set(l.sources.map(x => x.of ?? x.id)).size} sources, ${l.sources[0].date}${l.sources.at(-1).date !== l.sources[0].date ? ` → ${l.sources.at(-1).date}` : ""}`, file: `${id}/lot.json` });
});
writeText(join(out, "owner-notes.md"), readJsonOr(join(home, "state/notes.json"), { notes: [] }).notes.map(n => `- ${n.at.slice(0, 10)}: ${n.text}`).join("\n") || "(none)\n");
writeJson(join(out, "items.json"), { items });

const stopped = Number.isFinite(today.limit) && left <= 0;
done(`${items.length} lots, ${claims} disputed claims of ${taken} sources to read a third time${waiting.length > taken ? `; ${waiting.length - taken} sources wait for ${stopped ? "another day (what a day may read is reached)" : "the next run"}` : ""}`);

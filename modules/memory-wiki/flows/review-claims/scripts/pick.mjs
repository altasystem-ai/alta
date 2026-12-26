// Chooses what a second model reads again: the sources whose claims no other model than their reader has reviewed yet,
// the oldest first, within what the day may still read. Each source is given whole (a long one in parts, each with the
// claims whose quote it holds), packed so that one lot fits in one reading. 100 lots at most in a run.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { budget, done, folder, memoryHome, norm, partsOf, readJsonOr, sources, step, writeJson, writeText } from "./lib.mjs";

const input = step();
const out = folder(input.writes.lots);
const home = memoryHome(input);

const MAX_LOTS = 100, MAX_SOURCES = 30, MAX_CHARS = 120_000, MAX_SOURCE = 40_000;
const today = budget(home, input);
let left = today.left;

const waiting = [];
for (const s of sources(home).filter(s => s.state === "extracted" && s.text).sort((a, b) => a.created.localeCompare(b.created) || a.id.localeCompare(b.id))) {
  const kept = readJsonOr(join(home, "state/claims", `${s.id}.json`), undefined);
  if (kept?.schema !== "memory-wiki.claims/1" || !Array.isArray(kept.claims) || !kept.claims.length) continue;
  // Reviewed already: taken again only for the claims a later reading of the source added (`found: "reread"`).
  const reviewed = Array.isArray(kept.reviews) && kept.reviews.length > 0;
  const due = reviewed ? kept.claims.filter(c => c.found === "reread" && !c.reviews?.length) : kept.claims;
  if (!due.length) continue;
  waiting.push({ s, kept: { ...kept, claims: due } });
}

const lots = [];
let lot = null, taken = 0;
const close = () => { if (lot?.sources.length) lots.push(lot); lot = null; };
/** What a reviewer needs of a claim, and nothing about who read it. */
const shown = c => ({ id: c.id, text: c.text, kind: c.kind, speaker: c.speaker, ...(c.person ? { person: c.person } : {}), ...(c.voice ? { voice: c.voice } : {}), basis: c.basis,
  ...(c.quote ? { quote: c.quote } : {}), ...(c.at ? { at: c.at } : {}), ...(c.date ? { date: c.date } : {}), ...(c.accepts ? { accepts: c.accepts } : {}) });
for (const { s, kept } of waiting) {
  if (left <= 0 || lots.length >= MAX_LOTS) break;
  const text = readFileSync(join(home, s.text), "utf8"), parts = partsOf(text, MAX_SOURCE);
  left -= text.length;
  taken++;
  // A claim goes with the part that holds its quote. One with no quote, or whose quote is in no part, goes with the
  // part its place (`at`) is in: the time of a line of a recording, the number of a turn of a conversation; else the first.
  const words = parts.map(p => ` ${norm(p)} `);
  const seconds = t => String(t).split(":").reduce((n, x) => n * 60 + Number(x), 0);
  // Where each part starts: its first time, and the number of its first turn.
  let turn = 1;
  const starts = parts.map(p => {
    const time = /^\[(\d{2,}:\d{2}(?::\d{2})?)\] /m.exec(p)?.[1], from = turn;
    turn += (p.match(/^\*\*[^*:\n]{1,40}:\*\* /gm) ?? []).length;
    return { time: time === undefined ? undefined : seconds(time), turn: from };
  });
  const placed = c => {
    const at = String(c.at ?? "").trim();
    const key = /^\d{2,}:\d{2}(?::\d{2})?$/.test(at) ? "time" : /^\d+$/.test(at) ? "turn" : undefined;
    if (!key) return 0;
    const v = key === "time" ? seconds(at) : Number(at);
    let i = 0;
    starts.forEach((s, j) => { if (s[key] !== undefined && s[key] <= v) i = j; });
    return i;
  };
  const where = c => { const first = norm(String(c.quote ?? "").split(/…|\.{3}/)[0]); const i = first ? words.findIndex(w => w.includes(` ${first} `)) : -1; return i < 0 ? placed(c) : i; };
  parts.forEach((part, i) => {
    const many = parts.length > 1, id = many ? `${s.id}.p${i + 1}` : s.id;
    const body = many ? `[Part ${i + 1} of ${parts.length} of this source; the other parts are read on their own.]\n\n${part}` : part;
    if (lot && (lot.sources.length >= MAX_SOURCES || lot.chars + body.length > MAX_CHARS)) close();
    lot ??= { sources: [], chars: 0, files: [] };
    lot.sources.push({ id, kind: s.kind, title: many ? `${s.title} (${i + 1}/${parts.length})` : s.title, date: s.created, file: `${id}.md`, claims: `${id}.claims.json`, ...(s.kind === "photo" || s.author === "owner" ? { author: "owner" } : {}), ...(many ? { of: s.id, part: i + 1, parts: parts.length } : {}) });
    lot.files.push([`${id}.md`, body], [`${id}.claims.json`, `${JSON.stringify({ claims: kept.claims.filter(c => where(c) === i).map(shown) }, null, 2)}\n`]);
    lot.chars += body.length;
  });
}
close();

const items = [];
lots.slice(0, MAX_LOTS).forEach((l, i) => {
  const id = `lot-${String(i + 1).padStart(3, "0")}`, dir = folder(join(out, id));
  for (const [name, body] of l.files) writeText(join(dir, name), body);
  writeJson(join(dir, "lot.json"), { lot: id, sources: l.sources });
  items.push({ id, title: `${new Set(l.sources.map(x => x.of ?? x.id)).size} sources, ${l.sources[0].date}${l.sources.at(-1).date !== l.sources[0].date ? ` → ${l.sources.at(-1).date}` : ""}`, file: `${id}/lot.json` });
});
writeText(join(out, "owner-notes.md"), readJsonOr(join(home, "state/notes.json"), { notes: [] }).notes.map(n => `- ${n.at.slice(0, 10)}: ${n.text}`).join("\n") || "(none)\n");
writeJson(join(out, "items.json"), { items });

const stopped = Number.isFinite(today.limit) && left <= 0;
done(`${items.length} lots, ${taken} sources to read again${waiting.length > taken ? `; ${waiting.length - taken} wait for ${stopped ? "another day (what a day may read is reached)" : "the next run"}` : ""}`);

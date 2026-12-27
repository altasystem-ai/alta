// Makes the lots the agents read: the sources of the archive that have a text (and the photos, which an agent reads)
// and were not read yet, the oldest first, packed so that one lot fits in one reading. Each lot is a folder with its
// texts and a lot.json that lists them; known.json holds the pages the memory already has, so a name already known is
// written the same way. A long text is given in parts, each one read, so nothing of it is left out. 100 lots at most in
// a run: the other sources wait for the next one.
import { copyFileSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { awaitsHearing, budget, claims, done, entities, extOf, folder, memoryHome, momentsOf, partsOf, readJsonOr, run, sources, step, tool, writeJson, writeText } from "./lib.mjs";

const input = step();
const out = folder(input.writes.lots);
const home = memoryHome(input);

const MAX_LOTS = 100, MAX_SOURCES = 30, MAX_CHARS = 120_000, MAX_SOURCE = 40_000, MAX_PHOTOS = 6, PHOTO_CHARS = 2_000;
// What today may still read. A source is taken whole while something is left, so a long one never waits forever.
const today = budget(home, input);
let left = today.left;

// What was never read comes first; a source marked to be read again for a subject (`reread`) comes after.
const again = s => (s.reread && s.text ? 1 : 0);
// A recording about to be listened to (the flow hear-voices) is read once it is known who speaks in it.
const unheard = awaitsHearing(home), every = sources(home).filter(s => s.state !== "extracted" && (s.text || s.kind === "photo"));
const pending = every.filter(s => !unheard(s)).sort((a, b) => again(a) - again(b) || a.created.localeCompare(b.created) || a.id.localeCompare(b.id));
const texts = pending.filter(s => s.text), photos = pending.filter(s => !s.text && s.kind === "photo");

const lots = [];
let lot = null;
const close = () => { if (lot?.sources.length) lots.push(lot); lot = null; };
for (const s of texts) {
  if (left <= 0) break;
  const parts = partsOf(readFileSync(join(home, s.text), "utf8"), MAX_SOURCE);
  left -= parts.reduce((n, p) => n + p.length, 0);
  parts.forEach((text, i) => {
    const many = parts.length > 1, id = many ? `${s.id}.p${i + 1}` : s.id;
    const body = many ? `[Part ${i + 1} of ${parts.length} of this source; the other parts are read on their own.]\n\n${text}` : text;
    if (lot && (lot.sources.length >= MAX_SOURCES || lot.chars + body.length > MAX_CHARS)) close();
    lot ??= { sources: [], chars: 0, files: [] };
    lot.sources.push({ id, kind: s.kind, title: many ? `${s.title} (${i + 1}/${parts.length})` : s.title, date: s.created, dated: s.dated, file: `${id}.md`, ...(many ? { of: s.id, part: i + 1, parts: parts.length } : {}), ...(s.reread?.for?.length ? { focus: s.reread.for, kept: claims(home, s.id).map(c => c.text) } : {}) });
    lot.files.push([`${id}.md`, body]);
    lot.chars += body.length;
  });
}
close();
for (let i = 0; i < photos.length && left > 0; i += MAX_PHOTOS, left -= MAX_PHOTOS * PHOTO_CHARS) {
  lots.push({ sources: photos.slice(i, i + MAX_PHOTOS).map(s => ({ id: s.id, kind: "photo", title: s.title, date: s.created, dated: s.dated, file: `${s.id}.${extOf(s.file) === "heic" ? "jpg" : extOf(s.file)}`, from: s.file })), chars: 0, files: [] });
}

const kept = lots.slice(0, MAX_LOTS), items = [];
kept.forEach((l, i) => {
  const id = `lot-${String(i + 1).padStart(3, "0")}`, dir = folder(join(out, id));
  for (const [name, body] of l.files) writeText(join(dir, name), body);
  for (const s of l.sources) {
    if (!s.from) continue;
    const src = join(home, s.from), dst = join(dir, s.file);
    // A HEIC photo is given as a JPEG, which every reader opens (sips is part of macOS).
    if (extOf(src) === "heic" && tool("sips")) run(tool("sips"), ["-s", "format", "jpeg", src, "--out", dst], { timeout: 120_000 });
    if (!existsSync(dst)) copyFileSync(src, extOf(src) === "heic" ? dst.replace(/\.jpg$/, ".heic") : dst);
    if (!existsSync(dst)) s.file = s.file.replace(/\.jpg$/, ".heic");
    delete s.from;
  }
  writeJson(join(dir, "lot.json"), { lot: id, sources: l.sources });
  const first = l.sources[0].date, last = l.sources.at(-1).date;
  items.push({ id, title: `${new Set(l.sources.map(x => x.of ?? x.id)).size} ${l.sources[0].kind === "photo" ? "photos" : "sources"}, ${first}${last !== first ? ` → ${last}` : ""}`, file: `${id}/lot.json` });
});

// What the memory already knows, the most spoken-of first: an agent writes a known name as it is written here.
const all = entities(home), { moments } = momentsOf(home, all);
const known = Object.values(all).map(e => ({ title: e.title, kind: e.kind, about: e.about ?? "", moments: (moments[e.id] ?? []).length }))
  .sort((a, b) => b.moments - a.moments).slice(0, 400).map(({ moments: _n, ...e }) => e);
writeJson(join(out, "known.json"), { known });
writeText(join(out, "owner-notes.md"), readJsonOr(join(home, "state/notes.json"), { notes: [] }).notes.map(n => `- ${n.at.slice(0, 10)}: ${n.text}`).join("\n") || "(none)\n");
writeJson(join(out, "items.json"), { items });

const taken = new Set(kept.flatMap(l => l.sources.map(x => x.of ?? x.id))).size;
// The day's count is kept when a reading comes back (gather): a lot the model could not read costs nothing of the day.
const given = kept.reduce((n, l) => n + (l.chars || l.sources.length * PHOTO_CHARS), 0);
const stopped = Number.isFinite(today.limit) && today.spent + given >= today.limit;
done(`${items.length} lots, ${taken} sources${pending.length > taken ? `; ${pending.length - taken} wait for ${today.choice === "stop" ? "the owner to choose how much is read in a day (reading is stopped)" : stopped ? "another day (what a day may read is reached)" : "the next run"}` : ""}${every.length > pending.length ? `; ${every.length - pending.length} wait to be listened to` : ""}`, `${items.length} lots, ${taken} sources${pending.length > taken ? ` ; ${pending.length - taken} attendent ${today.choice === "stop" ? "que le propriétaire choisisse combien lire par jour (la lecture est arrêtée)" : stopped ? "un autre jour (la limite de lecture du jour est atteinte)" : "la prochaine exécution"}` : ""}${every.length > pending.length ? ` ; ${every.length - pending.length} attendent d'être écoutées` : ""}`);

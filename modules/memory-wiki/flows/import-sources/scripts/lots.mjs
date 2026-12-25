// Makes the lots the agents read: the sources of the archive that have a text (and the photos, which an agent reads)
// and were not read yet, the oldest first, packed so that one lot fits in one reading. Each lot is a folder with its
// texts and a lot.json that lists them; known.json holds the pages the memory already has, so a name already known is
// written the same way. 100 lots at most in a run: the other sources wait for the next one.
import { copyFileSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { done, entities, extOf, folder, memoryHome, momentsOf, readJsonOr, run, sources, step, tool, writeJson, writeText } from "./lib.mjs";

const input = step();
const out = folder(input.writes.lots);
const home = memoryHome(input);

const MAX_LOTS = 100, MAX_SOURCES = 30, MAX_CHARS = 120_000, MAX_SOURCE = 40_000, MAX_PHOTOS = 6;

const pending = sources(home).filter(s => s.state !== "extracted" && (s.text || s.kind === "photo")).sort((a, b) => a.created.localeCompare(b.created) || a.id.localeCompare(b.id));
const texts = pending.filter(s => s.text), photos = pending.filter(s => !s.text && s.kind === "photo");

const lots = [];
let lot = null;
const close = () => { if (lot?.sources.length) lots.push(lot); lot = null; };
for (const s of texts) {
  let body = readFileSync(join(home, s.text), "utf8");
  const cut = body.length > MAX_SOURCE;
  // A very long text is read by its start and its end; the whole of it stays in the archive.
  if (cut) body = `${body.slice(0, 30_000)}\n\n[… ${body.length - MAX_SOURCE} characters left out here; the whole text is in the archive …]\n\n${body.slice(-10_000)}`;
  if (lot && (lot.sources.length >= MAX_SOURCES || lot.chars + body.length > MAX_CHARS)) close();
  lot ??= { sources: [], chars: 0, files: [] };
  lot.sources.push({ id: s.id, kind: s.kind, title: s.title, date: s.created, dated: s.dated, file: `${s.id}.md`, ...(cut ? { cut: true } : {}) });
  lot.files.push([`${s.id}.md`, body]);
  lot.chars += body.length;
}
close();
for (let i = 0; i < photos.length; i += MAX_PHOTOS) {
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
  items.push({ id, title: `${l.sources.length} ${l.sources[0].kind === "photo" ? "photos" : "sources"}, ${first}${last !== first ? ` → ${last}` : ""}`, file: `${id}/lot.json` });
});

// What the memory already knows, the most spoken-of first: an agent writes a known name as it is written here.
const all = entities(home), { moments } = momentsOf(home, all);
const known = Object.values(all).map(e => ({ title: e.title, kind: e.kind, about: e.about ?? "", moments: (moments[e.id] ?? []).length }))
  .sort((a, b) => b.moments - a.moments).slice(0, 400).map(({ moments: _n, ...e }) => e);
writeJson(join(out, "known.json"), { known });
writeText(join(out, "owner-notes.md"), readJsonOr(join(home, "state/notes.json"), { notes: [] }).notes.map(n => `- ${n.at.slice(0, 10)}: ${n.text}`).join("\n") || "(none)\n");
writeJson(join(out, "items.json"), { items });

const taken = kept.reduce((n, l) => n + l.sources.length, 0);
done(`${items.length} lots, ${taken} sources${pending.length > taken ? `; ${pending.length - taken} wait for the next run` : ""}`);

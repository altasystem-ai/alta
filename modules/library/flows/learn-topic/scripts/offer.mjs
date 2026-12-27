// The list an agent wrote from the web, checked before anyone is asked and before anything is fetched: the ids, the
// titles, the kinds this run may use, and public https addresses only. What does not hold is left out and said.
import { join } from "node:path";
import { done, fail, folder, mark, publicUrl, readJson, slugOf, step, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.offered);
const known = readJson(join(input.reads.known, "known.json"));
const given = input.reads.stocked ? readJson(join(input.reads.stocked, "stocked.json")).files.map(f => f.name) : [];
// A file the owner has, when the list names one that is there: in the folder they named, else in the library's inbox.
const copyOf = asked => {
  const has = names => names.find(n => n.normalize("NFC") === asked.normalize("NFC"));
  const own = has(known.folder), sent = own ? null : has([...given, ...known.inbox]);
  return own ? { from: "folder", name: own } : sent ? { from: "inbox", name: sent } : null;
};
let found;
try { found = readJson(join(input.reads.found, "sources.json")).items; } catch { fail("the list of sources is missing or is not JSON (sources.json)", "la liste des sources manque ou n'est pas du JSON (sources.json)"); }
if (!Array.isArray(found)) fail('sources.json is { "items": [ … ] }', 'sources.json a la forme { "items": [ … ] }');

const KIND = { article: "articles", podcast: "podcasts", video: "videos" };
const LABEL = { article: "Article", podcast: "Podcast", video: "Video" };
const named = String(input.inputs.books ?? "").trim() !== "";
const line = (v, n) => String(v ?? "").replace(/[\u0000-\u001f\u007f\s]+/g, " ").trim().slice(0, n);
const sources = [], left = [], seen = new Set();
for (const x of found.slice(0, 100)) {
  // An id that is too long or badly written is written again; the source is not lost for it.
  const title = line(x?.title, 120), asked = String(x?.id ?? "");
  const id = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(asked) && asked.length <= 32 ? asked : asked || title ? slugOf(asked || title) : "";
  const no = why => left.push({ id: id.slice(0, 40), title, why, ...(x?.copy ? { copy: String(x.copy).slice(0, 300) } : {}) });
  if (!id || !title) { no("no id or no title"); continue; }
  if (seen.has(id)) { no("listed twice"); continue; }
  if (known.books.some(b => b.id === id)) { no("already noted"); continue; }
  const form = Object.hasOwn(KIND, x.form) ? x.form : "book";
  const copy = form === "book" && x.copy ? copyOf(String(x.copy)) : null;
  if (x.copy && !copy) { no("no such file among the owner's books"); continue; }
  if (!copy && !known.sources.includes(form === "book" ? "books" : KIND[form]) && !(named && form === "book")) { no("a kind of source not chosen"); continue; }
  // A book may come with the file its author, its publisher or a public library gives freely, and the right to read it.
  const licence = form === "book" ? line(x.licence, 120) : "";
  const url = form !== "book" ? publicUrl(x.url) : licence ? publicUrl(x.url) : null;   // the library checks that the file is a book
  if (form !== "book" && !url) { no("no public https address"); continue; }
  if (form === "video" && !/^(www\.|m\.)?youtube\.com$|^youtu\.be$/.test(new URL(url).hostname)) { no("a video that is not on YouTube"); continue; }
  if (sources.length === 50) { no("more than 50 sources"); continue; }
  seen.add(id);
  sources.push({ id, title, author: line(x.author, 120), ...(Number.isInteger(x.year) ? { year: x.year } : {}), form, ...(url ? { url, ...(licence ? { licence } : {}) } : {}), ...(copy ? { copy } : {}),
    by: x.by === "others" ? "others" : "person", kind: line(x.kind, 20), part: line(x.part, 60), why: line(x.why, 300) });
}
// Every file sent with the run is read, even when the list forgot one. With titles named, a file is the copy of one of
// them, and the search looks in the inbox first. One that is not read is named, with the reason.
for (const name of named ? [] : given) if (!sources.some(s => s.copy?.name === name) && !left.some(l => l.why === "already noted" && l.copy === name)) {
  const words = name.replace(/\.[^.]+$/, ""), title = line(words, 120);
  let id = slugOf(words);
  const no = why => left.push({ id, title, why, copy: name });
  if (known.books.some(b => b.id === id)) { no("already noted"); continue; }
  if (sources.some(s => s.copy?.from === "inbox" && s.copy.name.replace(/\.[^.]+$/, "") === words)) { no("the same book in another format"); continue; }
  if (sources.length === 50) { no("more than 50 sources"); continue; }
  if (seen.has(id)) id = `${id.slice(0, 25).replace(/-+$/, "")}-${mark(name)}`;
  seen.add(id);
  sources.push({ id, title, author: "", form: "book", copy: { from: "inbox", name }, by: "person", kind: "", part: "", why: "sent with this run" });
}
// Why a source is left out: the list, which the agents read, keeps the English words; the note gives both.
const WHY_FR = {
  "no id or no title": "sans identifiant ou sans titre",
  "listed twice": "dans la liste deux fois",
  "already noted": "déjà noté",
  "no such file among the owner's books": "aucun fichier de ce nom parmi les livres du propriétaire",
  "a kind of source not chosen": "un type de source non choisi",
  "no public https address": "pas d'adresse https publique",
  "a video that is not on YouTube": "une vidéo qui n'est pas sur YouTube",
  "more than 50 sources": "plus de 50 sources",
  "the same book in another format": "le même livre dans un autre format",
};
const leftOut = lang => (left.length ? `${lang === "fr" ? " :" : ":"} ${left.slice(0, 5).map(l => `${l.id || l.title} (${lang === "fr" ? WHY_FR[l.why] : l.why})`).join(", ")}` : "");
if (!sources.length) fail(`no source to read${leftOut("en")}`, `aucune source à lire${leftOut("fr")}`);
// A book of the folder in a format that is not read is named, with the reason.
for (const name of known.unread) left.push({ id: "", title: line(name, 120), why: /\.(azw|kfx|acsm)$/i.test(name) ? "a store's format, usually protected" : `a format that is not read (${name.split(".").pop().toLowerCase()})` });
writeJson(join(out, "sources.json"), { sources, left });
// What a person chooses among: the kind first, so that a book is told from a video at a glance.
writeJson(join(out, "items.json"), { items: sources.map(s => ({ id: s.id, title: line(`${LABEL[s.form] ?? (s.copy ? "Book, owned" : "Book")} · ${s.title}${s.author ? ` · ${s.author}` : ""}`, 120) })) });
done(`${sources.length} sources${left.length ? `, ${left.length} left out` : ""}`, `${sources.length} sources${left.length ? `, ${left.length} laissées de côté` : ""}`);

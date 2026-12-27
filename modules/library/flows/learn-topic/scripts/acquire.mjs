// One book of the list: a copy is looked for (the owner's files first, then the public sources), split into chapters,
// and the chapters are copied into the run for the reader. A book with no copy that may be read is not a failure:
// the step says so in source.json, and its note is written from what is public about the book.
import { cpSync, existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { done, fail, folder, library, libraryRoot, mark, ownCopy, readJson, step, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.source);
const { items } = readJson(join(input.reads.list, "items.json"));
const book = items.find(i => i.id === input.item);
if (!book) fail(`the list has no item ${input.item}`, `la liste n'a pas d'élément ${input.item}`);
const { slug: topic } = readJson(join(input.reads.known, "known.json"));
const root = libraryRoot();
const sourceOf = slug => { try { return readJson(join(root, "_sources", slug, "source.json")); } catch { return {}; } };
// With no network nothing is known of a source: the step fails and is tried again, it never says "no text".
const OFFLINE = { en: "this machine has no network: the source could not be reached", fr: "cette machine n'a pas de réseau : la source n'a pas pu être atteinte" };
// Why a source gives no text, in the two languages: source.json, which the agents read, keeps the English one.
const reasonOf = (en, fr = en) => ({ en, fr });
const given = (line, from, to) => (line ? reasonOf(line.slice(from, to)) : undefined);
const recording = book.form === "podcast" || book.form === "video";
// A page or a recording is known by its address: another source kept under the same name is not read in its place.
const kept = existsSync(join(root, "books", book.id, "chapters", "INDEX.md")) ? sourceOf(book.id) : null;
const slug = kept && (book.form === "article" || recording) && (kept.asked ?? kept.origin) !== book.url ? `${book.id}-${mark(book.url)}` : book.id;
const chapters = join(root, "books", slug, "chapters");
const have = () => existsSync(join(chapters, "INDEX.md"));

// The words of a web page are kept as they are (alta-library page). When the site does not give them to a program, the
// page is known by what the step `survey`, which has the web, wrote of it, and source.json says why.
let refused;
if (book.form === "article" && !have()) {
  const args = ["page", book.url, "--slug", slug, "--title", String(book.title)];
  if (book.author) args.push("--author", String(book.author));
  const r = library(...args);
  if (r.code === 127) fail(r.out);
  if (r.code === 3) fail(OFFLINE.en, OFFLINE.fr);
  refused = given(r.out.split("\n").find(l => l.startsWith("REASON ")), 7) ?? reasonOf("the page could not be kept", "la page n'a pas pu être gardée");
}
if (book.form === "article" && !have()) {
  writeJson(join(out, "source.json"), { id: book.id, title: book.title, author: book.author ?? "", state: "page", reason: refused.en, url: book.url, by: book.by });
  done(`a page of ${new URL(book.url).hostname}, by summary: ${refused.en}`, `une page de ${new URL(book.url).hostname}, par résumé : ${refused.fr}`);
  process.exit(0);
}
let state = "text", reason, lines = [];
if (!have() && recording) {
  // Its words are written on this machine (alta-library listen); the sound is not kept.
  const args = ["listen", book.url, "--slug", slug, "--title", String(book.title)];
  if (book.author) args.push("--author", String(book.author));
  const r = library(...args);
  lines = r.out.split("\n").filter(l => /^(INSTALL|UPDATE|REASON|FAIL|OK) /.test(l)).slice(0, 40);
  if (r.code === 127) fail(r.out);
  if (r.code === 3) fail(OFFLINE.en, OFFLINE.fr);
  if (r.code !== 0 || !have()) {
    state = "none";
    reason = given(lines.find(l => l.startsWith("REASON ")), 7) ?? reasonOf("the recording could not be transcribed", "l'enregistrement n'a pas pu être transcrit");
  }
} else if (!have() && book.copy) {
  // The owner's own file is read where it is: nothing is moved, changed or copied beside it.
  const file = ownCopy(book.copy, input.inputs.folder);
  const r = file ? library("extract", file, "--slug", book.id) : { code: 1, out: "FAIL the file is no longer there" };
  lines = r.out.split("\n").filter(l => /^(INSTALL|OCR|SKIP|WARN|FAIL|ALERT|OK) /.test(l)).slice(0, 40);
  if (r.code === 127) fail(r.out);
  if (r.code !== 0 || !have()) {
    state = "none";
    reason = lines.some(l => l.startsWith("ALERT ocr-needed")) ? reasonOf("a scan with no text", "un scan sans texte")
      : lines.some(l => l.startsWith("FAIL DRM")) ? reasonOf("a protected copy (DRM)", "une copie protégée (DRM)")
      : given(lines.find(l => l.startsWith("FAIL ")), 5, 200) ?? reasonOf("the file could not be read", "le fichier n'a pas pu être lu");
  }
} else if (!have()) {
  const query = [book.title, book.author].filter(Boolean).join(" ");
  const args = ["get", query, "--topic", topic, "--slug", book.id];
  if (book.title) args.push("--title", String(book.title));
  if (book.author) args.push("--author", String(book.author));
  const said = r => r.out.split("\n").filter(l => /^(CHOSEN|NEEDS_PURCHASE|BORROW|SKIP|WARN|FAIL|ALERT|OK) /.test(l)).slice(0, 40);
  let r = library(...args);
  lines = said(r);
  // No copy in the library's sources: the free file the list gives for it, when it gives one.
  if (r.code !== 127 && (r.code !== 0 || !have()) && book.url && book.licence) {
    r = library("get", `oa:${book.url}`, ...args.slice(2), "--licence", String(book.licence));
    lines = [...said(r), ...lines].slice(0, 40);
  }
  if (r.code === 127) fail(r.out);
  if (r.code !== 0 || !have()) {
    state = "none";
    reason = lines.some(l => l.startsWith("NEEDS_PURCHASE")) ? reasonOf("on sale only", "en vente seulement")
      : lines.some(l => l.startsWith("BORROW")) ? reasonOf("lending only", "en prêt seulement")
      : lines.some(l => /DRM-protected/.test(l)) ? reasonOf("protected copy only", "copie protégée seulement")
      : lines.some(l => l.startsWith("ALERT ocr-needed")) ? reasonOf("a scan with no text", "un scan sans texte")
      : reasonOf("no copy found", "aucune copie trouvée");
  }
}
let count = 0, words = 0;
if (state === "text") {
  cpSync(chapters, folder(join(out, "chapters")), { recursive: true });
  count = readdirSync(chapters).filter(f => /^\d+\.txt$/.test(f)).length;
  words = Number(/words: (\d+)/.exec(readFileSync(join(chapters, "INDEX.md"), "utf8"))?.[1] ?? 0);
}
const meta = sourceOf(slug);
// The parts of a guide its site did not give: the note must not pass for one of the whole.
const missing = state === "text" ? meta.missing ?? [] : [];
writeJson(join(out, "source.json"), {
  id: book.id, title: book.title, author: book.author ?? "", state, ...(reason ? { reason: reason.en } : {}),
  ...(state === "text" ? { chapters: count, words, licence: meta.licence ?? "", origin: meta.channel ?? (book.copy ? "owned" : "") } : {}),
  ...(book.url ? { url: book.url, by: book.by } : {}), ...(missing.length ? { missing } : {}), log: lines,
});
done(...(state === "text" ? [`${count} chapters, ${words} words${missing.length ? `, ${missing.length} ${missing.length > 1 ? "parts" : "part"} not read` : ""}`, `${count} chapitres, ${words} mots${missing.length ? `, ${missing.length} ${missing.length > 1 ? "parties non lues" : "partie non lue"}` : ""}`] : [`no text: ${reason.en}`, `pas de texte : ${reason.fr}`]));

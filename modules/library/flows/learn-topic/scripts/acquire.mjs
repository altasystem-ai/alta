// One book of the list: a copy is looked for (the owner's files first, then the public sources), split into chapters,
// and the chapters are copied into the run for the reader. A book with no copy that may be read is not a failure:
// the step says so in source.json, and its note is written from what is public about the book.
import { cpSync, existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { done, fail, folder, library, libraryRoot, readJson, step, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.source);
const { items } = readJson(join(input.reads.list, "items.json"));
const book = items.find(i => i.id === input.item);
if (!book) fail(`the list has no item ${input.item}`);
const { slug: topic } = readJson(join(input.reads.known, "known.json"));
const root = libraryRoot();
const chapters = join(root, "books", book.id, "chapters");
const have = () => existsSync(join(chapters, "INDEX.md"));

let state = "text", reason = "", lines = [];
if (!have()) {
  const query = [book.title, book.author].filter(Boolean).join(" ");
  const args = ["get", query, "--topic", topic, "--slug", book.id];
  if (book.title) args.push("--title", String(book.title));
  if (book.author) args.push("--author", String(book.author));
  const r = library(...args);
  lines = r.out.split("\n").filter(l => /^(CHOSEN|NEEDS_PURCHASE|BORROW|SKIP|WARN|FAIL|ALERT|OK) /.test(l)).slice(0, 40);
  if (r.code === 127) fail(r.out);
  if (r.code !== 0 || !have()) {
    state = "none";
    reason = lines.some(l => l.startsWith("NEEDS_PURCHASE")) ? "on sale only"
      : lines.some(l => l.startsWith("BORROW")) ? "lending only"
      : lines.some(l => /DRM-protected/.test(l)) ? "protected copy only"
      : lines.some(l => l.startsWith("ALERT ocr-needed")) ? "a scan with no text"
      : "no copy found";
  }
}
let count = 0, words = 0;
if (state === "text") {
  cpSync(chapters, folder(join(out, "chapters")), { recursive: true });
  count = readdirSync(chapters).filter(f => /^\d+\.txt$/.test(f)).length;
  words = Number(/words: (\d+)/.exec(readFileSync(join(chapters, "INDEX.md"), "utf8"))?.[1] ?? 0);
}
const meta = existsSync(join(root, "_sources", book.id, "source.json")) ? readJson(join(root, "_sources", book.id, "source.json")) : {};
writeJson(join(out, "source.json"), {
  id: book.id, title: book.title, author: book.author ?? "", state, ...(reason ? { reason } : {}),
  ...(state === "text" ? { chapters: count, words, licence: meta.licence ?? "", origin: meta.channel ?? "" } : {}),
  log: lines,
});
done(state === "text" ? `${count} chapters, ${words} words` : `no text: ${reason}`);

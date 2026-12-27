// The owner's own copies go to the library's inbox, where the search for a book looks first. Copied, never moved;
// a file already there is kept as it is, and another one of the same name gets a name of its own.
import { copyFileSync, existsSync, readFileSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { done, folder, libraryRoot, mark, step, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.stocked);
const inbox = folder(join(libraryRoot(), "inbox"));
const files = [];
for (const file of input.reads.copies ?? []) {
  const bytes = readFileSync(file), same = name => existsSync(join(inbox, name)) && readFileSync(join(inbox, name)).equals(bytes);
  let name = basename(file).normalize("NFC").replace(/[^\p{L}\p{N}_.\- ]+/gu, "_");
  if (existsSync(join(inbox, name)) && !same(name)) name = `${name.slice(0, name.length - extname(name).length)}-${mark(bytes)}${extname(name)}`;
  const kept = same(name);
  if (!kept) copyFileSync(file, join(inbox, name));
  if (!files.some(f => f.name === name)) files.push({ name, kept });
}
writeJson(join(out, "stocked.json"), { files });
done(`${files.length} files in the library's inbox`, `${files.length} fichiers dans la boîte de réception de la bibliothèque`);

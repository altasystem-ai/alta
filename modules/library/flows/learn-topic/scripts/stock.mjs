// The owner's own copies go to the library's inbox, where the search for a book looks first. Copied, never moved;
// a file already there under the same name is kept as it is.
import { copyFileSync, existsSync } from "node:fs";
import { basename, join } from "node:path";
import { done, folder, libraryRoot, step, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.stocked);
const inbox = folder(join(libraryRoot(), "inbox"));
const files = [];
for (const file of input.reads.copies ?? []) {
  const name = basename(file).replace(/[^\w.\- ]+/g, "_");
  const kept = existsSync(join(inbox, name));
  if (!kept) copyFileSync(file, join(inbox, name));
  files.push({ name, kept });
}
writeJson(join(out, "stocked.json"), { files });
done(`${files.length} files in the library's inbox`);

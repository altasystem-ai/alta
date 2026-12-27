// Writes the list: one item per text given, its id made from the file's name, and a copy of the text beside it.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const input = JSON.parse(readFileSync(0, "utf8"));
const out = input.writes.list;
mkdirSync(out, { recursive: true });
const items = [];
for (const file of input.reads.texts ?? []) {
  const title = basename(file).replace(/\.[^.]+$/, "");
  let id = title.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^[^a-z]+|-+$/g, "").slice(0, 32).replace(/-+$/, "") || "text";
  while (items.some(i => i.id === id)) id = `${id.slice(0, 29)}-${items.length}`;
  copyFileSync(file, join(out, `${id}.txt`));
  items.push({ id, title: title.slice(0, 120) });
}
writeFileSync(join(out, "items.json"), JSON.stringify({ items }, null, 2));
console.log(JSON.stringify({ note: { en: `${items.length} texts`, fr: `${items.length} textes` } }));

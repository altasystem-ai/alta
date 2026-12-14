// The notes of every item, in the list's order, in one file.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const input = JSON.parse(readFileSync(0, "utf8"));
const { items } = JSON.parse(readFileSync(join(input.reads.list, "items.json"), "utf8"));
const out = input.writes.digest;
mkdirSync(out, { recursive: true });
const parts = items.map(i => readFileSync(join(input.reads.notes[i.id], "note.md"), "utf8"));
writeFileSync(join(out, "digest.md"), parts.join("\n"));
console.log(JSON.stringify({ note: `${items.length} notes` }));

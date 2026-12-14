// One note for one text of the list: its first line and how many words it holds.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const input = JSON.parse(readFileSync(0, "utf8"));
const text = readFileSync(join(input.reads.list, `${input.item}.txt`), "utf8");
const out = input.writes.notes;
mkdirSync(out, { recursive: true });
const first = text.split("\n").find(l => l.trim()) ?? "";
writeFileSync(join(out, "note.md"), `# ${input.item}\n\n- First line: ${first.trim()}\n- Words: ${text.split(/\s+/).filter(Boolean).length}\n`);

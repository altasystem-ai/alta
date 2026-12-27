// Reads the step's JSON on standard input, counts the words of the source, writes stats/words.json.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const step = JSON.parse(readFileSync(0, "utf8"));
const text = readFileSync(step.reads.source, "utf8");
const words = text.split(/\s+/).filter(Boolean).length;
writeFileSync(join(step.writes.stats, "words.json"), JSON.stringify({ words }) + "\n");
console.log(JSON.stringify({ note: { en: `${words} words`, fr: `${words} mots` } }));

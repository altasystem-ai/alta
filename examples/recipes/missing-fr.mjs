// Lists every text of a content file that has English but no French, with where it is.
// Usage: node missing-fr.mjs my-pack/quests.json
import { readFileSync } from "node:fs";

const file = process.argv[2] ?? "my-pack/quests.json";
const missing = [];

(function walk(value, at) {
  if (Array.isArray(value)) return value.forEach((v, i) => walk(v, `${at}[${i}]`));
  if (!value || typeof value !== "object") return;
  if (typeof value.en === "string" && typeof value.fr !== "string") missing.push(`${at}: "${value.en}"`);
  for (const [k, v] of Object.entries(value)) walk(v, at ? `${at}.${k}` : k);
})(JSON.parse(readFileSync(file, "utf8")), "");

console.log(missing.length ? missing.join("\n") : `every text of ${file} has its French`);
process.exitCode = missing.length ? 1 : 0;

// Checks one content file from a Node script and prints each problem with its rule and the page that explains it.
// Usage: node validate-file.mjs my-pack/quests.json
import { readFileSync } from "node:fs";
import { ruleInfo, ruleUrl, validate } from "@altasystem/sdk";

const file = process.argv[2] ?? "my-pack/quests.json";
const result = validate(JSON.parse(readFileSync(file, "utf8")));

for (const p of result.problems) {
  console.log(`${file} › ${p.field ?? "(file)"}: ${p.message} [${p.rule}]`);
  console.log(`  fix: ${ruleInfo(p.rule)?.fix}`);
  console.log(`  docs: ${ruleUrl(p.rule)}`);
}
console.log(result.ok ? `ok ${file} (${result.kind})` : `${result.problems.length} problem(s) in ${file}`);
process.exitCode = result.ok ? 0 : 1;

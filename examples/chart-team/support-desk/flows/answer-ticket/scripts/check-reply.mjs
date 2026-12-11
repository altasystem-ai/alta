// Reads the step's JSON on stdin, checks the draft, and ends with a verdict line.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const step = JSON.parse(readFileSync(0, "utf8"));
const folder = step.reads.reply;
const file = readdirSync(folder).find(f => f.endsWith(".md"));
const text = file ? readFileSync(join(folder, file), "utf8") : "";

const problems = [];
if (!text.trim()) problems.push("the reply is empty");
if (text.length > 1500) problems.push("the reply is longer than 1500 characters");
if (/\b(api[_-]?key|password|token)\b/i.test(text)) problems.push("the reply names a secret");

console.log(JSON.stringify(problems.length
  ? { verdict: "no", comment: problems.join("; ") }
  : { verdict: "yes", note: `${text.length} characters` }));

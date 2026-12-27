#!/usr/bin/env node
// tools/check-pages.mjs: the inline script and style of pages/index.html are the ones the Content-Security-Policy of
// pages/_headers allows. The policy names them by their sha256: when one changes alone, the served page shows nothing.
// index.yml runs it before it publishes.
//
// usage: node tools/check-pages.mjs [--write]    --write: puts the digests of the page in pages/_headers
// exit 0: both are allowed, and nothing else is; 1: the list says what differs.

import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const pages = join(dirname(fileURLToPath(import.meta.url)), "..", "pages"), headers = join(pages, "_headers");
const page = readFileSync(join(pages, "index.html"), "utf8");
let text = readFileSync(headers, "utf8");
const problems = new Set();
for (const tag of ["script", "style"]) {
  const want = [...page.matchAll(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "g"))].map((m) => `'sha256-${createHash("sha256").update(m[1]).digest("base64")}'`).join(" ");
  const directive = new RegExp(`${tag}-src [^;\\n]*`, "g");
  if (process.argv.includes("--write")) text = text.replace(directive, `${tag}-src ${want}`);
  const found = text.match(directive) ?? [];
  if (!found.length) problems.add(`pages/_headers has no ${tag}-src`);
  for (const d of found) if (d.trim() !== `${tag}-src ${want}`) problems.add(`the ${tag} of pages/index.html is ${want}, pages/_headers says ${d}`);
}
if (process.argv.includes("--write")) writeFileSync(headers, text);
for (const p of problems) console.log(p);
console.log(problems.size ? "Refused: run node tools/check-pages.mjs --write" : "The page's script and style are allowed.");
process.exit(problems.size ? 1 : 0);

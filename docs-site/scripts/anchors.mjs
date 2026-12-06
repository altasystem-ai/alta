#!/usr/bin/env node
// Published anchors that must never disappear (DOCS-V2 §6.3): the rules of the errors page (alta lint prints them),
// the fields of each standard, the executors and the check types. docs-site/anchors.lock.json holds them; the test
// fails when one of them is gone. `node docs-site/scripts/anchors.mjs` adds the new ones (it never removes one:
// removing an anchor is a decision, made by editing the lock by hand).
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { SITE } from "./lib.mjs";

export const LOCK = join(SITE, "anchors.lock.json");
const ids = file => [...readFileSync(join(SITE, file), "utf8").matchAll(/\{#([\w-]+)\}/g)].map(m => m[1]);

/** The anchors published today, by page. */
export function currentAnchors() {
  const out = {
    "reference/errors": ids("reference/errors.md").filter(a => !a.startsWith("standard-")),
    "reference/standards/executors": ids("reference/standards/executors.md"),
    "reference/standards/checks": ids("reference/standards/checks.md"),
  };
  const fields = join(SITE, ".generated/fields");
  for (const f of readdirSync(fields).filter(f => f.endsWith(".json") && !f.startsWith("_"))) {
    const doc = JSON.parse(readFileSync(join(fields, f), "utf8"));
    out[`fields/${doc.schema}`] = doc.objects.flatMap(o => [o.anchor, ...o.fields.map(x => x.anchor)]).filter(Boolean);
  }
  for (const k of Object.keys(out)) out[k] = [...new Set(out[k])].sort();
  return out;
}

/** Anchors of the lock that are no longer published. */
export function missingAnchors() {
  const lock = existsSync(LOCK) ? JSON.parse(readFileSync(LOCK, "utf8")) : {};
  const now = currentAnchors();
  return Object.entries(lock).flatMap(([page, list]) => list.filter(a => !(now[page] ?? []).includes(a)).map(a => `${page}#${a}`));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const lock = existsSync(LOCK) ? JSON.parse(readFileSync(LOCK, "utf8")) : {};
  const now = currentAnchors();
  for (const [page, list] of Object.entries(now)) lock[page] = [...new Set([...(lock[page] ?? []), ...list])].sort();
  writeFileSync(LOCK, JSON.stringify(Object.fromEntries(Object.entries(lock).sort()), null, 1) + "\n");
  console.log(`anchors.lock.json: ${Object.values(lock).flat().length} anchors; missing now: ${missingAnchors().length}`);
}

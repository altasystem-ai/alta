#!/usr/bin/env node
// Published anchors that must never disappear (DOCS-V2 §6.3), for each space of the documentation (sites.mjs). The
// global space: the protocol's rules on its errors page (alta lint prints them), the executors, the check types, the
// fields of the standards it holds, and the fields a page of it shows from a game format (<FieldTable>). The World
// space: World's rules on its own errors page, the check types the game registers, and the fields of the game's formats (WORLD_SCHEMAS). A space that publishes none yet has an empty lock. Each space's
// anchors.lock.json holds them; the test fails when one of them is gone.
// `node docs-site/scripts/anchors.mjs` adds the new ones to every lock (it never removes one: removing an anchor is a
// decision, made by editing a lock by hand).
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT, SITE, walk } from "./lib.mjs";
import { SPACES, WORLD_SCHEMAS } from "./sites.mjs";

const SITES = Object.fromEntries(SPACES.map(s => [s.id, join(ROOT, s.dir)]));
export const lockOf = (site = "docs") => join(SITES[site], "anchors.lock.json");
export const LOCK = lockOf("docs");
const ids = (file, site = SITE) => [...readFileSync(join(site, file), "utf8").matchAll(/\{#([\w-]+)\}/g)].map(m => m[1]);
const attr = (tag, name) => new RegExp(`${name}="([^"]*)"`).exec(tag)?.[1];

/** The anchors published today by a site, by page (or by schema for the fields). */
export function currentAnchors(site = "docs") {
  const out = site === "docs" ? {
    "reference/errors": ids("reference/errors.md").filter(a => !a.startsWith("standard-")),
    "reference/standards/executors": ids("reference/standards/executors.md"),
    "reference/standards/checks": ids("reference/standards/checks.md"),
  } : site === "world" ? {
    "reference/errors": ids("reference/errors.md", SITES.world).filter(a => !a.startsWith("standard-")),
    "reference/standards/checks": ids("reference/standards/checks.md", SITES.world),
  } : {};
  // The objects of a game format that a page of the Alta OS docs shows.
  const shown = site === "docs"
    ? walk(SITE, n => n.endsWith(".md")).filter(f => !f.startsWith("node_modules/")).flatMap(f => [...readFileSync(join(SITE, f), "utf8").matchAll(/<FieldTable\b[^>]*>/g)].map(m => `${attr(m[0], "schema")}#${attr(m[0], "object")}`))
    : [];
  const fields = join(SITE, ".generated/fields");
  for (const f of readdirSync(fields).filter(f => f.endsWith(".json") && !f.startsWith("_"))) {
    const doc = JSON.parse(readFileSync(join(fields, f), "utf8"));
    const world = WORLD_SCHEMAS.includes(doc.schema);
    const objects = site === "world" ? (world ? doc.objects : []) : site !== "docs" ? [] : world ? doc.objects.filter(o => shown.includes(`${doc.schema}#${o.object}`)) : doc.objects;
    if (objects.length) out[`fields/${doc.schema}`] = objects.flatMap(o => [o.anchor, ...o.fields.map(x => x.anchor)]).filter(Boolean);
  }
  for (const k of Object.keys(out)) out[k] = [...new Set(out[k])].sort();
  return out;
}

/** Anchors of a site's lock that are no longer published. */
export function missingAnchors(site = "docs") {
  const lock = existsSync(lockOf(site)) ? JSON.parse(readFileSync(lockOf(site), "utf8")) : {};
  const now = currentAnchors(site);
  return Object.entries(lock).flatMap(([page, list]) => list.filter(a => !(now[page] ?? []).includes(a)).map(a => `${page}#${a}`));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  for (const site of Object.keys(SITES)) {
    const lock = existsSync(lockOf(site)) ? JSON.parse(readFileSync(lockOf(site), "utf8")) : {};
    const now = currentAnchors(site);
    for (const [page, list] of Object.entries(now)) lock[page] = [...new Set([...(lock[page] ?? []), ...list])].sort();
    writeFileSync(lockOf(site), JSON.stringify(Object.fromEntries(Object.entries(lock).sort()), null, 1) + "\n");
    console.log(`${site}: anchors.lock.json: ${Object.values(lock).flat().length} anchors; missing now: ${missingAnchors(site).length}`);
  }
}

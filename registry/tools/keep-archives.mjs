#!/usr/bin/env node
// tools/keep-archives.mjs: the archives of the older versions an index still lists, copied from where they are served
// now into the folder about to be published. `alta repo index` packs the current version of each chart only, and a
// publication replaces the whole site: without this, a listed version could no longer be downloaded.
//
// usage: node tools/keep-archives.mjs <site folder> --archives <base url>
//   reads <site folder>/index.json, writes <site folder>/archives/<name>, each checked against the index's sha256
// exit 0: every listed version that is not withdrawn has its archive; 1: one is missing (nothing should be published:
// withdraw that version in moderation.json, or publish a new one); 64: usage.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/** Every archive the index lists under `base` that the folder does not hold yet: { name, url, sha256, what }. */
export function missingArchives(index, site, base) {
  const root = `${base.replace(/\/+$/, "")}/`;
  return Object.entries(index.charts ?? {}).flatMap(([id, c]) => (c.versions ?? []).flatMap(v => {
    const url = v.archive?.url;
    if (v.withdrawn || typeof url !== "string" || !url.startsWith(root)) return [];
    const name = url.slice(root.length);
    if (!/^[a-z0-9][A-Za-z0-9.+-]*\.alta\.tar$/.test(name) || existsSync(join(site, "archives", name))) return [];
    return [{ name, url, sha256: v.archive.sha256, what: `${id}@${v.version}` }];
  }));
}

/** Copies them; the problems, one line each. */
export async function keepArchives(site, base, get = fetch) {
  const index = JSON.parse(readFileSync(join(site, "index.json"), "utf8")), problems = [];
  mkdirSync(join(site, "archives"), { recursive: true });
  for (const a of missingArchives(index, site, base)) {
    try {
      const r = await get(a.url, { redirect: "error", signal: AbortSignal.timeout(60000) });
      if (!r.ok) throw new Error(`answered ${r.status}`);
      const bytes = Buffer.from(await r.arrayBuffer());
      if (createHash("sha256").update(bytes).digest("hex") !== a.sha256) throw new Error("is not the file the index lists");
      writeFileSync(join(site, "archives", a.name), bytes);
    } catch (e) { problems.push(`${a.what}: its archive ${a.url}: ${e.message}`); }
  }
  return problems;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [site, flag, base] = process.argv.slice(2);
  if (!site || flag !== "--archives" || !base) { console.error("usage: node tools/keep-archives.mjs <site folder> --archives <base url>"); process.exit(64); }
  const problems = await keepArchives(site, base);
  if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
}

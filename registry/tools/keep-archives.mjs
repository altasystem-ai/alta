#!/usr/bin/env node
// tools/keep-archives.mjs: every version the index lists keeps its archive. `alta repo index` writes the archives of
// the versions on main only, and a deploy replaces the whole site: without this step, the archive of every earlier
// version (still listed, so a machine can pin it or roll back to it) would be gone after the next publish.
//
// usage: node tools/keep-archives.mjs --index <site/index.json> --repo <folder> --alta <alta program>
//
// For each version whose archive is not in <site>/archives/ yet:
//   1. its archive as served now (the address the index lists), kept when its sha256 is the one the index lists;
//   2. else, for a chart kept in this repository (its source is this repository's git), the chart folder at the
//      version's commit (one commit fetched, depth 1), packaged again with `alta package` (deterministic), kept when
//      its sha256 is the one the index lists.
// Git and alta run with constant arguments (never a shell string); nothing fetched is run. An archive found nowhere is
// printed and the step goes on (the index stays as it is): exit 0, or 1 when an argument is missing.

import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";

const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
const indexFile = arg("--index"), repo = arg("--repo"), alta = arg("--alta");
if (!indexFile || !repo || !alta) { console.error("usage: node tools/keep-archives.mjs --index <site/index.json> --repo <folder> --alta <alta program>"); process.exit(1); }

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const index = JSON.parse(readFileSync(indexFile, "utf8"));
const own = JSON.parse(readFileSync(join(repo, "repo.json"), "utf8")).git;
const dir = join(dirname(resolve(indexFile)), "archives");
mkdirSync(dir, { recursive: true });
const COMMIT = /^[0-9a-f]{40}$/, SAFE = /^[a-z0-9][a-z0-9-]*(\/[a-z0-9][a-z0-9-]*)*$/;

async function served(url, want) {
  try {
    const r = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(30000) });
    if (!r.ok) return undefined;
    const bytes = Buffer.from(await r.arrayBuffer());
    return sha256(bytes) === want ? bytes : undefined;   // a page served in place of a missing file is not taken
  } catch { return undefined; }
}

function packedAgain(source, want) {
  if (source?.git !== own || !COMMIT.test(source?.commit ?? "") || !SAFE.test(source?.path ?? "")) return undefined;
  const tmp = mkdtempSync(join(tmpdir(), "keep-archive-"));
  try {
    execFileSync("git", ["-C", repo, "fetch", "--quiet", "--depth", "1", "origin", source.commit], { stdio: "ignore" });
    const tar = execFileSync("git", ["-C", repo, "archive", source.commit, source.path], { maxBuffer: 64 * 1024 * 1024 });
    writeFileSync(join(tmp, "tree.tar"), tar);
    execFileSync("tar", ["-x", "-f", join(tmp, "tree.tar"), "-C", tmp], { stdio: "ignore" });
    const out = join(tmp, "packed.alta.tar");
    execFileSync(alta, ["package", join(tmp, source.path), "--out", out], { stdio: "ignore" });
    const bytes = readFileSync(out);
    return sha256(bytes) === want ? bytes : undefined;
  } catch { return undefined; } finally { rmSync(tmp, { recursive: true, force: true }); }
}

let kept = 0, missing = 0;
for (const [id, chart] of Object.entries(index.charts ?? {})) {
  for (const v of chart.versions ?? []) {
    const a = v.archive;
    if (!a?.url || !a?.sha256) continue;
    const name = basename(new URL(a.url).pathname);
    if (!/^[a-z0-9][a-z0-9.-]*\.alta\.tar$/.test(name) || existsSync(join(dir, name))) continue;
    const bytes = (await served(a.url, a.sha256)) ?? packedAgain(v.source, a.sha256);
    if (bytes) { writeFileSync(join(dir, name), bytes); kept++; console.log(`kept ${id} ${v.version}`); }
    else { missing++; console.log(`::warning::${id} ${v.version}: its archive was found nowhere with the sha256 the index lists`); }
  }
}
console.log(`earlier versions: ${kept} archive${kept === 1 ? "" : "s"} kept, ${missing} found nowhere`);

#!/usr/bin/env node
// tools/checkout-sources.mjs: fetches the content of the pointers of sources/ at their pinned commit, for the checks
// and for `alta repo index --checkouts`. Runs git with constant arguments (never a shell string), fetches one commit
// with depth 1, keeps only the pointer's `path`, and never runs anything from what it fetched.
//
// usage: node tools/checkout-sources.mjs --repo <folder> --out <dir> [--only <id,id>] [--changed-from <base folder>]
//   --only           these ids only
//   --changed-from   only the pointers that differ from (or are missing in) that folder's sources/
// A pointer is { git: https address, commit: 40 hex, ref?, path?, sha256 }. https only; a test sets ALTA_TEST_GIT=1 to
// also accept file:// addresses. Exit 0 when every pointer was fetched, 1 otherwise (each failure is printed).

import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, resolve, normalize, isAbsolute } from "node:path";
import { pathToFileURL } from "node:url";
import { isPlugin } from "./read-chart.mjs";

const readJson = (p) => { try { return JSON.parse(readFileSync(p, "utf8")); } catch { return undefined; } };

/** Problems of a pointer (empty: it can be fetched). */
export function pointerProblems(ptr, env = process.env) {
  const out = [];
  if (!ptr || typeof ptr !== "object") return ["not a pointer"];
  let url;
  try { url = new URL(ptr.git); } catch { out.push("git: not an address"); }
  if (url) {
    const testFile = env.ALTA_TEST_GIT === "1" && url.protocol === "file:";
    if (url.protocol !== "https:" && !testFile) out.push("git: https only");
    if (url.username || url.password) out.push("git: no user name or password in the address");
  }
  if (typeof ptr.commit !== "string" || !/^[0-9a-f]{40}$/.test(ptr.commit)) out.push("commit: a full commit (40 hex characters)");
  if (typeof ptr.sha256 !== "string" || !/^[0-9a-f]{64}$/.test(ptr.sha256)) out.push("sha256: the tree digest (64 hex characters)");
  if (ptr.path !== undefined && (typeof ptr.path !== "string" || isAbsolute(ptr.path) || normalize(ptr.path).startsWith(".."))) out.push("path: a folder inside the repository");
  return out;
}

export function checkoutOne(id, ptr, out) {
  const problems = pointerProblems(ptr);
  if (problems.length) return problems;
  const tmp = mkdtempSync(join(tmpdir(), `alta-src-${id}-`));
  const git = (...a) => execFileSync("git", ["-c", "protocol.file.allow=" + (process.env.ALTA_TEST_GIT === "1" ? "always" : "never"), "-c", "core.symlinks=false", ...a], { cwd: tmp, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, GIT_TERMINAL_PROMPT: "0", GIT_LFS_SKIP_SMUDGE: "1" } });
  try {
    git("init", "-q");
    git("fetch", "-q", "--depth", "1", "--no-tags", "--", ptr.git, ptr.commit);
    git("checkout", "-q", "--detach", "FETCH_HEAD");
    const got = String(git("rev-parse", "HEAD")).trim();
    if (got !== ptr.commit) return [`fetched ${got}, the pointer says ${ptr.commit}`];
  } catch (e) {
    return [`git could not fetch ${ptr.commit}: ${String(e.stderr ?? e.message).split("\n")[0]}`];
  }
  const from = join(tmp, ptr.path ?? ".");
  if (!existsSync(join(from, "chart.json")) && !isPlugin(from)) return [`no chart.json, and no plugin.json, at ${ptr.path ?? "the root"} of that commit`];
  const dest = join(out, id);
  if (existsSync(dest)) renameSync(dest, `${dest}.previous-${Date.now()}`);
  mkdirSync(out, { recursive: true });
  cpSync(from, dest, { recursive: true, filter: (p) => !p.split(/[\\/]/).includes(".git") });
  return [];
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const args = process.argv.slice(2);
  const opt = (name) => { const i = args.indexOf(name); return i < 0 ? undefined : args[i + 1]; };
  const repo = opt("--repo"), out = opt("--out");
  if (!repo || !out) { console.error("usage: node tools/checkout-sources.mjs --repo <folder> --out <dir> [--only <id,id>] [--changed-from <base folder>]"); process.exit(64); }
  const only = opt("--only")?.split(",").filter(Boolean);
  const from = opt("--changed-from");
  const dir = join(resolve(repo), "sources");
  const ids = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).sort() : [];
  let failed = 0, fetched = 0;
  for (const id of ids) {
    if (only && !only.includes(id)) continue;
    const ptr = readJson(join(dir, `${id}.json`));
    if (from && JSON.stringify(readJson(join(resolve(from), "sources", `${id}.json`))) === JSON.stringify(ptr)) continue;
    const p = checkoutOne(id, ptr, resolve(out));
    if (p.length) { failed++; console.log(`sources/${id}.json: ${p.join("; ")}`); } else { fetched++; console.log(`sources/${id}.json: fetched`); }
  }
  console.log(`${fetched} fetched, ${failed} failed.`);
  process.exit(failed ? 1 : 0);
}

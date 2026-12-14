// Copies the text of the site's pages from its git folder into the run, for the audit to read. Reads only the files
// git tracks, of the kinds a page is made of; writes nothing in the site's folder. No network.
import { copyFileSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, extname, join } from "node:path";
import { done, fail, fileIn, folder, git, inside, readJson, siteFolder, step, writeJson } from "./lib.mjs";

const KINDS = new Set([".html", ".htm", ".md", ".mdx", ".markdown", ".astro", ".njk", ".liquid", ".hbs", ".vue", ".svelte", ".jsx", ".tsx", ".php", ".twig", ".erb", ".json", ".yml", ".yaml", ".toml", ".xml", ".txt"]);
const SKIP = /(^|\/)(node_modules|vendor|\.git|dist|build|\.next|\.cache|coverage)\//;
const MAX_FILES = 400, MAX_FILE = 256 * 1024, MAX_TOTAL = 24 * 1024 * 1024;

const input = step();
const target = readJson(fileIn(input.reads.target, "target.json") ?? fail("target.json is missing: the step locate wrote no target."));
const site = siteFolder(target);
const out = folder(input.writes.pages);

const listed = git(site, "ls-files", "-z");
if (listed.code !== 0) fail(`git could not list the site's files: ${listed.out}`);
const files = listed.out.split("\0").filter(f => f && !SKIP.test(f) && KINDS.has(extname(f).toLowerCase()));
const index = [];
let total = 0, left = 0;
for (const rel of files) {
  const from = inside(site, rel);
  if (!from) continue;
  let size;
  try { const s = statSync(from); if (!s.isFile()) continue; size = s.size; } catch { continue; }
  if (size > MAX_FILE || index.length >= MAX_FILES || total + size > MAX_TOTAL) { left++; continue; }
  const to = join(out, "files", rel);
  folder(dirname(to));
  copyFileSync(from, to);
  total += size;
  index.push({ path: rel, bytes: size });
}

const given = [].concat(input.reads.export ?? []);
for (const csv of given) {
  folder(join(out, "search-console"));
  copyFileSync(csv, join(out, "search-console", basename(csv)));
}
const head = git(site, "rev-parse", "--short", "HEAD");
writeJson(join(out, "index.json"), { site: target.address ?? null, commit: head.code === 0 ? head.out : null, files: index, left, searchConsole: given.map(f => basename(f)) });
if (!index.length) fail("The site's git folder holds no page this audit can read.");
done(`${index.length} files of the site read${left ? `, ${left} left out (too many or too large)` : ""}${given.length ? `, ${given.length} Search Console files` : ", no Search Console export"}`);

// Copies the text of the site's pages from its git folder into the run, for the audit to read. Reads only the files
// git tracks, of the kinds a page is made of; writes nothing in the site's folder. No network. Lays out Google's
// figures beside them in search-console/: those the step read-google read through the machine's Google connection.
import { copyFileSync, readdirSync, statSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { done, fail, fileIn, folder, git, inside, readJson, siteFolder, step, writeJson } from "./lib.mjs";

const KINDS = new Set([".html", ".htm", ".md", ".mdx", ".markdown", ".astro", ".njk", ".liquid", ".hbs", ".vue", ".svelte", ".jsx", ".tsx", ".php", ".twig", ".erb", ".json", ".yml", ".yaml", ".toml", ".xml", ".txt"]);
const SKIP = /(^|\/)(node_modules|vendor|\.git|dist|build|\.next|\.cache|coverage)\//;
const MAX_FILES = 400, MAX_FILE = 256 * 1024, MAX_TOTAL = 24 * 1024 * 1024;

const input = step();
const target = readJson(fileIn(input.reads.target, "target.json") ?? fail("target.json is missing: the step locate wrote no target.", "target.json manque : l'étape locate n'a écrit aucune cible."));
const site = siteFolder(target);
const out = folder(input.writes.pages);

const listed = git(site, "ls-files", "-z");
if (listed.code !== 0) fail(`git could not list the site's files: ${listed.out}`, `git n'a pas pu lister les fichiers du site : ${listed.out}`);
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

// Google's figures: read through the machine's Google connection when read-google could; else none, and the audit
// says why and what unblocks it.
const sourceFile = fileIn(input.reads.google, "source.json");
let google = { used: "none", why: "not-run" };
try { if (sourceFile) google = readJson(sourceFile); } catch {}
const fromGoogle = google.used === "search-console";
const sc = folder(join(out, "search-console"));
if (fromGoogle) for (const f of readdirSync(input.reads.google)) if (/^[a-z-]+\.(csv|json)$/.test(f)) copyFileSync(join(input.reads.google, f), join(sc, f));
const from = fromGoogle ? "google" : "none";
const head = git(site, "rev-parse", "--short", "HEAD");
writeJson(join(out, "index.json"), { site: target.address ?? null, commit: head.code === 0 ? head.out : null, files: index, left,
  searchConsoleFrom: from, google: { used: google.used, why: google.why ?? null, detail: google.detail ?? null, property: google.property ?? null } });
if (!index.length) fail("The site's git folder holds no page this audit can read.", "Le dossier git du site ne contient aucune page que cet audit sache lire.");
const figures = fromGoogle ? { en: `Search Console read from Google (${google.property})`, fr: `Search Console lue chez Google (${google.property})` }
  : { en: `no Search Console figures (Google not read: ${google.why ?? "unknown"})`, fr: `aucun chiffre de Search Console (Google n'a pas été lu : ${google.why ?? "inconnu"})` };
done(`${index.length} files of the site read${left ? `, ${left} left out (too many or too large)` : ""}, ${figures.en}`, `${index.length} fichiers du site lus${left ? `, ${left} laissés de côté (trop nombreux ou trop gros)` : ""}, ${figures.fr}`);

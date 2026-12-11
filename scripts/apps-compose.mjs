#!/usr/bin/env node
// Puts the apps built elsewhere into the Mac app (rfcs/0017): each folder of ALTA_APPS (`:`-separated, an app folder
// with its alta-app.json and its built page, such as Alta Company's) is checked with `checkApp` and copied, links
// followed, to build/apps/<app id>/, which electron-builder.yml packs (extraResources) into the app's apps/ next to this
// repository's.
// Two apps with one id, or an app that fails its checks, stop the build. Run by scripts/dist-mac.mjs before
// electron-builder (extraResources); build/apps/ is emptied first, so an app left out of ALTA_APPS is not carried.
//
// Usage: ALTA_APPS=../company/app node scripts/apps-compose.mjs
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import "../server/lib/core.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "build", "apps");
const { checkApp, checkApps } = await import(pathToFileURL(join(ROOT, "core", "apps", "app.ts")).href);

function filesOf(dir) {
  const out = {};
  const walk = d => { for (const e of readdirSync(d)) { const a = join(d, e); const st = statSync(a); if (st.isDirectory()) walk(a); else out[relative(dir, a).split(sep).join("/")] = st.size; } };
  walk(dir);
  return out;
}
const read = dir => JSON.parse(readFileSync(join(dir, "alta-app.json"), "utf8"));

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const own = readdirSync(join(ROOT, "apps")).map(e => join(ROOT, "apps", e)).filter(d => existsSync(join(d, "alta-app.json")));
const extra = (process.env.ALTA_APPS ?? "").split(":").map(s => s.trim()).filter(Boolean).map(s => resolve(s));
const problems = [];
const all = [];
for (const dir of [...own, ...extra]) {
  if (!existsSync(join(dir, "alta-app.json"))) { problems.push(`${dir}: no alta-app.json`); continue; }
  let m;
  try { m = read(dir); } catch { problems.push(`${dir}/alta-app.json: not JSON`); continue; }
  problems.push(...checkApp(m, { files: filesOf(dir) }).map(p => `${dir}: ${p}`));
  all.push({ id: m.id, where: dir });
}
problems.push(...checkApps(all));
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
for (const dir of extra) {
  const id = read(dir).id;
  cpSync(dir, join(OUT, id), { recursive: true, dereference: true, filter: src => !["node_modules", ".git", ".DS_Store"].includes(basename(src)) });
}
console.log(`Apps: ${all.map(a => a.id).join(", ") || "none"}${extra.length ? ` (${extra.length} from ALTA_APPS)` : ""}.`);

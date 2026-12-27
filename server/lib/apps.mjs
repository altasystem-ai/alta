// The apps of this server (rfcs/0017, docs/standards/alta-app-0.1.md): the folders of `apps/` next to the server (the
// apps built into Alta OS), and each folder given with `--app DIR` (repeatable: development and tests). Each folder
// holds an alta-app.json (alta.app/0.1) and the static page it names. Read once when the server starts; a manifest that
// fails `checkApp` is left out and said in the log; two apps with one id stop the start (server.mjs).
//
// Nothing here is run: a manifest is data, a view is static files served like `/`.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { ROOT } from "./paths.mjs";
import { PACKAGED } from "./args.mjs";
import { core } from "./core.mjs";

const A = await core("apps/app.ts");

/** Folders given with --app (each an absolute or relative path), in order. The Mac app's server (--packaged) reads only
 *  the apps inside the app. */
export function appArgs(argv = process.argv) {
  const out = [];
  if (PACKAGED) return out;
  for (let i = 0; i < argv.length; i++) if (argv[i] === "--app" && argv[i + 1]) out.push(resolve(argv[++i]));
  return out;
}

/** The files of a folder, by path relative to it, with their sizes (links followed, at most 4000 files). */
function filesOf(dir) {
  const out = {};
  let n = 0;
  const walk = d => {
    for (const e of readdirSync(d)) {
      if (++n > 4000) return;
      const abs = join(d, e);
      let st; try { st = statSync(abs); } catch { continue; }
      if (st.isDirectory()) walk(abs);
      else if (st.isFile()) out[relative(dir, abs).split(sep).join("/")] = st.size;
    }
  };
  walk(dir);
  return out;
}

/**
 * Reads the apps: `{ apps, problems, fatal }`. `apps`: [{ id, dir, viewDir, entry, manifest }], in the order of the
 * left bar (by English name). `problems`: what left an app out. `fatal`: two apps with one id (the server does not start).
 */
export function readApps({ root = join(ROOT, "apps"), extra = appArgs() } = {}) {
  const dirs = [];
  if (existsSync(root)) for (const e of readdirSync(root).sort()) {
    const d = join(root, e);
    if (existsSync(join(d, "alta-app.json"))) dirs.push(d);
  }
  dirs.push(...extra);
  const apps = [], problems = [];
  for (const dir of dirs) {
    const file = join(dir, "alta-app.json");
    let manifest;
    try { manifest = JSON.parse(readFileSync(file, "utf8")); } catch (e) { problems.push(`${file}: ${e.code === "ENOENT" ? "no alta-app.json" : "not JSON"} (app.schema)`); continue; }
    const p = A.checkApp(manifest, { files: filesOf(dir) });
    if (p.length) { problems.push(...p.map(x => `${file}: ${x}`)); continue; }
    const entry = join(dir, manifest.view);
    apps.push({ id: manifest.id, dir, viewDir: dirname(entry), entry, manifest });
  }
  const fatal = A.checkApps(apps.map(a => ({ id: a.id, where: a.dir })));
  apps.sort((a, b) => a.manifest.name.en.localeCompare(b.manifest.name.en));
  return { apps, problems, fatal };
}

/** An app as GET /api/apps shows it: its manifest's public fields and where its page is. */
export const publicApp = a => {
  const m = a.manifest;
  const view = relative(a.viewDir, a.entry).split(sep).join("/");
  return {
    id: m.id, name: m.name, summary: m.summary, version: m.version, nav: m.nav, register: m.register ?? "impersonal",
    ...(m.docs ? { docs: m.docs } : {}), ...(m.icon ? { icon: `/apps/${m.id}/~icon` } : {}),
    href: `/apps/${m.id}/${view === "index.html" ? "" : view}`,
  };
};

/** The apps of this server, read once. */
export const APPS = readApps();

/**
 * The file an address under /apps/ names, or a status: { file } | { status }. `/apps/<id>/` is the view's entry,
 * `/apps/<id>/~icon` the app's icon; anything else is a file of the view's folder, never outside it.
 */
export function appFile(pathname, apps = APPS.apps) {
  const m = /^\/apps\/([a-z][a-z0-9.-]{0,130})(\/.*)?$/.exec(pathname);
  if (!m) return { status: 404 };
  const app = apps.find(a => a.id === m[1]);
  if (!app) return { status: 404 };
  const rest = m[2] ?? "";
  if (rest === "") return { redirect: `/apps/${app.id}/` };
  if (rest === "/~icon") return app.manifest.icon ? { file: join(app.dir, app.manifest.icon) } : { status: 404 };
  if (rest === "/") return { file: app.entry };
  let path;
  try { path = decodeURIComponent(rest); } catch { return { status: 400 }; }   // a malformed %
  const file = resolve(app.viewDir, "." + path);
  if (!file.startsWith(app.viewDir + sep)) return { status: 403 };
  return { file };
}

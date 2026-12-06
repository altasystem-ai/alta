#!/usr/bin/env node
// Builds the forge into tools/forge/dist/: `lib.js` (used by the game's server) and `main.js` (the command), one ES
// module each, the SDK and core/ bundled in, Node's modules left out, no runtime dependency. `ensureForge()` builds
// only when a source (this folder, the SDK, core/, the CLI's repo helpers, content/) is newer than the build.
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");
const DIST = join(HERE, "dist");
const OUT = ["lib.js", "main.js"];
const SOURCES = [join(HERE, "src"), join(HERE, "denylist.json"), join(ROOT, "packages", "sdk", "src"), join(ROOT, "core"), join(ROOT, "tools", "cli", "src"), join(ROOT, "content", "onboarding.json"), join(ROOT, "content", "cinematics.json")];

function newest(p) {
  if (!existsSync(p)) return 0;
  const s = statSync(p);
  if (!s.isDirectory()) return s.mtimeMs;
  let t = 0;
  for (const name of readdirSync(p)) t = Math.max(t, newest(join(p, name)));
  return t;
}

export async function buildForge({ quiet = true } = {}) {
  const { build } = await import(pathToFileURL(join(ROOT, "node_modules", "vite", "dist", "node", "index.js")).href);
  // Built aside, then moved in place: two builds at once never leave a half-written file.
  const tmp = join(DIST, `.tmp-${process.pid}-${Date.now()}`);
  await build({
    configFile: false, root: HERE, logLevel: quiet ? "error" : "info",
    build: {
      outDir: tmp, emptyOutDir: true, target: "node20", minify: false, sourcemap: false, copyPublicDir: false,
      lib: { entry: { lib: join(HERE, "src/lib.ts"), main: join(HERE, "src/main.ts") }, formats: ["es"] },
      rolldownOptions: { external: [/^node:/] },
    },
  });
  mkdirSync(DIST, { recursive: true });
  for (const f of readdirSync(tmp)) renameSync(join(tmp, f), join(DIST, f));
  rmSync(tmp, { recursive: true, force: true });
}

/** The path of the built library, built first when stale. */
export async function ensureForge() {
  const built = Math.min(...OUT.map(f => (existsSync(join(DIST, f)) ? statSync(join(DIST, f)).mtimeMs : 0)));
  if (!built || Math.max(...SOURCES.map(newest)) > built) await buildForge();
  return { lib: join(DIST, "lib.js"), main: join(DIST, "main.js") };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  buildForge({ quiet: false }).catch(e => { console.error(e.message ?? e); process.exit(1); });
}

#!/usr/bin/env node
// Builds the `alta` command into tools/cli/dist/alta.js: one ES module, the SDK and core/ bundled in, Node's own
// modules left out, no runtime dependency. bin/alta.mjs calls it by itself when the sources are newer.
import { mkdirSync, renameSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");
export const OUT = join(HERE, "dist", "alta.js");

export async function buildCli({ quiet = true } = {}) {
  const { build } = await import(join(ROOT, "node_modules", "vite", "dist", "node", "index.js"));
  // Built aside, then moved in place: two builds at once never leave a half-written file.
  const tmp = join(HERE, "dist", `.tmp-${process.pid}-${Date.now()}`);
  await build({
    configFile: false, root: HERE, logLevel: quiet ? "error" : "info",
    build: {
      outDir: tmp, emptyOutDir: true, target: "node20", minify: false, sourcemap: false, copyPublicDir: false,
      lib: { entry: { alta: join(HERE, "src/world/cli.ts") }, formats: ["es"] },
      rolldownOptions: { external: [/^node:/] },
    },
  });
  mkdirSync(dirname(OUT), { recursive: true });
  renameSync(join(tmp, "alta.js"), OUT);
  rmSync(tmp, { recursive: true, force: true });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  buildCli({ quiet: false }).catch(e => { console.error(e.message ?? e); process.exit(1); });
}

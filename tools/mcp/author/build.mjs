#!/usr/bin/env node
// Builds the author profile's tools into tools/mcp/author/dist/author.js: one ES module with the SDK, the check of the
// `alta` command and core/ bundled in, Node's own modules left out, no runtime dependency (same recipe as tools/cli).
// bin/alta-mcp-author.mjs calls it by itself when the sources are newer than the build.
import { mkdirSync, renameSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..", "..");
export const OUT = join(HERE, "dist", "author.js");

export async function buildAuthor({ quiet = true } = {}) {
  const { build } = await import(join(ROOT, "node_modules", "vite", "dist", "node", "index.js"));
  // Built aside, then moved in place: two builds at once never leave a half-written file.
  const tmp = join(HERE, "dist", `.tmp-${process.pid}-${Date.now()}`);
  await build({
    configFile: false, root: HERE, logLevel: quiet ? "error" : "info",
    build: {
      outDir: tmp, emptyOutDir: true, target: "node20", minify: false, sourcemap: false, copyPublicDir: false,
      lib: { entry: { author: join(HERE, "src/tools.ts") }, formats: ["es"] },
      rolldownOptions: { external: [/^node:/] },
    },
  });
  mkdirSync(dirname(OUT), { recursive: true });
  renameSync(join(tmp, "author.js"), OUT);
  rmSync(tmp, { recursive: true, force: true });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  buildAuthor({ quiet: false }).catch(e => { console.error(e.message ?? e); process.exit(1); });
}

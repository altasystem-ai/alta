#!/usr/bin/env node
// Builds registry/tools/needs.mjs: the needs of a chart (core/charts/needs.ts and what it imports), as one plain ES
// module, so that the charts repository's tools run with Node alone once registry/ is copied into its own repository
// (no core/ there). `node scripts/registry-needs.mjs` writes it; `--check` fails when the file is stale
// (tests/registry-audit.test.ts runs the check).
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const OUT = join(ROOT, "registry", "tools", "needs.mjs");
const HEADER = "// Generated from core/charts/needs.ts by scripts/registry-needs.mjs in altasystem-ai/alta. Do not edit: change the\n" +
  "// core there and run the script again. Pure: no disk, no network.\n";

export async function buildNeeds() {
  const { build } = await import(join(ROOT, "node_modules", "vite", "dist", "node", "index.js"));
  const tmp = mkdtempSync(join(tmpdir(), "registry-needs-"));
  try {
    await build({
      configFile: false, root: ROOT, logLevel: "error",
      build: {
        outDir: tmp, emptyOutDir: true, target: "node20", minify: false, sourcemap: false, copyPublicDir: false,
        lib: { entry: { needs: join(ROOT, "core/charts/needs.ts") }, formats: ["es"] },
        rolldownOptions: { external: [/^node:/] },
      },
    });
    return HEADER + readFileSync(join(tmp, "needs.js"), "utf8");
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const text = await buildNeeds();
  if (process.argv.includes("--check")) {
    const same = existsSync(OUT) && readFileSync(OUT, "utf8") === text;
    console.log(same ? "registry/tools/needs.mjs: up to date" : "registry/tools/needs.mjs is stale: node scripts/registry-needs.mjs");
    process.exit(same ? 0 : 1);
  }
  writeFileSync(OUT, text);
  console.log(`wrote ${OUT}`);
}

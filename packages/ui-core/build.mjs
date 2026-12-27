#!/usr/bin/env node
// Builds @altasystem/ui-core into packages/ui-core/dist: one ES module per entry (index: the machines, the client and
// the words; testing: the fake client and its scenarios), core/ bundled in, no runtime dependency; then the type
// declarations. A copy of packages/sdk/build.mjs. Usage: node packages/ui-core/build.mjs [--no-types]
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { explicitImports } from "../../scripts/oss/dts-imports.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");

export async function buildUiCore({ types = true, quiet = true } = {}) {
  const { build } = await import(join(ROOT, "node_modules", "vite", "dist", "node", "index.js"));
  const entry = { index: join(HERE, "src/index.ts") };
  if (existsSync(join(HERE, "src/testing/fake-client.ts"))) entry.testing = join(HERE, "src/testing/fake-client.ts");
  await build({
    configFile: false, root: HERE, logLevel: quiet ? "error" : "info",
    build: {
      outDir: join(HERE, "dist"), emptyOutDir: true, target: "es2022", minify: false, sourcemap: false,
      lib: { entry, formats: ["es"] },
    },
  });
  if (types) {
    const tsc = join(ROOT, "node_modules", "typescript", "bin", "tsc");
    const r = spawnSync(process.execPath, [tsc, "-p", join(HERE, "tsconfig.build.json")], { stdio: quiet ? "pipe" : "inherit", encoding: "utf8" });
    if (r.status !== 0) throw new Error(`ui-core: type declarations failed\n${r.stdout ?? ""}${r.stderr ?? ""}`);
    explicitImports(join(HERE, "dist", "types"));
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  buildUiCore({ types: !process.argv.includes("--no-types"), quiet: false }).catch(e => { console.error(e.message ?? e); process.exit(1); });
}

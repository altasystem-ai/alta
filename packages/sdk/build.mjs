#!/usr/bin/env node
// Builds @altasystem/sdk into packages/sdk/dist: one ES module per entry (index: the protocol, pure; world: Alta World's formats, registered when imported; node: reads folders), shared code in shared chunks, core/
// bundled in, no runtime dependency; then the type declarations. Usage: node packages/sdk/build.mjs [--no-types]
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { explicitImports } from "../../scripts/oss/dts-imports.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");

export async function buildSdk({ types = true, quiet = true } = {}) {
  const { build } = await import(join(ROOT, "node_modules", "vite", "dist", "node", "index.js"));
  await build({
    configFile: false, root: HERE, logLevel: quiet ? "error" : "info",
    build: {
      outDir: join(HERE, "dist"), emptyOutDir: true, target: "node20", minify: false, sourcemap: false,
      lib: { entry: { index: join(HERE, "src/index.ts"), world: join(HERE, "src/world/index.ts"), node: join(HERE, "src/node.ts") }, formats: ["es"] },
      rolldownOptions: { external: [/^node:/] },
    },
  });
  if (types) {
    const tsc = join(ROOT, "node_modules", "typescript", "bin", "tsc");
    const r = spawnSync(process.execPath, [tsc, "-p", join(HERE, "tsconfig.build.json")], { stdio: quiet ? "pipe" : "inherit", encoding: "utf8" });
    if (r.status !== 0) throw new Error(`sdk: type declarations failed\n${r.stdout ?? ""}${r.stderr ?? ""}`);
    explicitImports(join(HERE, "dist", "types"));
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  buildSdk({ types: !process.argv.includes("--no-types"), quiet: false }).catch(e => { console.error(e.message ?? e); process.exit(1); });
}

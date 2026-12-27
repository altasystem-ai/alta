#!/usr/bin/env node
// Builds @altasystem/ui into packages/ui/dist: ES modules (index: the elements' classes and `configure`; register:
// defines every element), core/ bundled in, @altasystem/ui-core kept external (a peer dependency, so a page never
// loads two copies of the machines); then the type declarations. The CSS ships as it is, from styles/.
// A copy of packages/sdk/build.mjs. Usage: node packages/ui/build.mjs [--no-types]
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { explicitImports } from "../../scripts/oss/dts-imports.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");
const CORE_SRC = join(ROOT, "packages", "ui-core", "src") + sep;

/** Every import that lands in packages/ui-core/src becomes the package's own name. */
const uiCoreExternal = {
  name: "ui-core-external",
  resolveId(source, importer) {
    if (!importer || !source.startsWith(".")) return null;
    const p = resolve(dirname(importer), source);
    return p.startsWith(CORE_SRC) || p + sep === CORE_SRC ? { id: "@altasystem/ui-core", external: true } : null;
  },
};

export async function buildUi({ types = true, quiet = true } = {}) {
  const { build } = await import(join(ROOT, "node_modules", "vite", "dist", "node", "index.js"));
  const entry = { index: join(HERE, "src/index.ts"), register: join(HERE, "src/register.ts") };
  await build({
    configFile: false, root: HERE, logLevel: quiet ? "error" : "info", plugins: [uiCoreExternal],
    build: {
      outDir: join(HERE, "dist"), emptyOutDir: true, target: "es2022", minify: false, sourcemap: false,
      lib: { entry, formats: ["es"] },
      rolldownOptions: { external: ["@altasystem/ui-core"] },
    },
  });
  if (existsSync(join(HERE, "gen.mjs"))) {
    const { generate } = await import(join(HERE, "gen.mjs"));
    await generate();
  }
  if (types) {
    const tsc = join(ROOT, "node_modules", "typescript", "bin", "tsc");
    const r = spawnSync(process.execPath, [tsc, "-p", join(HERE, "tsconfig.build.json")], { stdio: quiet ? "pipe" : "inherit", encoding: "utf8" });
    if (r.status !== 0) throw new Error(`ui: type declarations failed\n${r.stdout ?? ""}${r.stderr ?? ""}`);
    explicitImports(join(HERE, "dist", "types"));
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  buildUi({ types: !process.argv.includes("--no-types"), quiet: false }).catch(e => { console.error(e.message ?? e); process.exit(1); });
}

// Loads TypeScript sources for the generators: the SDK (packages/sdk/src) and the examples of the SDK pages
// (examples/sdk/*.mjs, which import "@altasystem/sdk" as a reader does). Each entry is bundled with the repository's
// own Vite into a temporary ES module (the SDK and core/ inlined, Node's modules left out), then imported or run.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT } from "./lib.mjs";

const SDK = join(ROOT, "packages/sdk/src/index.ts");
const SDK_NODE = join(ROOT, "packages/sdk/src/node.ts");

/** Bundles `entry` into one ES module in a temporary folder; returns its path and a cleanup. */
export async function bundle(entry, name = "entry") {
  const { build } = await import(join(ROOT, "node_modules", "vite", "dist", "node", "index.js"));
  const out = mkdtempSync(join(tmpdir(), "alta-docs-bundle-"));
  await build({
    configFile: false, root: ROOT, logLevel: "error",
    resolve: { alias: [{ find: /^@altasystem\/sdk\/node$/, replacement: SDK_NODE }, { find: /^@altasystem\/sdk$/, replacement: SDK }] },
    build: {
      outDir: out, emptyOutDir: true, target: "node20", minify: false, sourcemap: false, copyPublicDir: false,
      lib: { entry: { [name]: entry }, formats: ["es"] }, rolldownOptions: { external: [/^node:/] },
    },
  });
  return { file: join(out, `${name}.js`), done: () => rmSync(out, { recursive: true, force: true }) };
}

let sdk;
/** The SDK, as a module (cached). */
export async function loadSdk() {
  if (sdk) return sdk;
  const b = await bundle(SDK, "sdk");
  try { sdk = await import(pathToFileURL(b.file).href); } finally { b.done(); }
  return sdk;
}

/** Runs an example of examples/sdk/ as a reader would (`node example.mjs`), and returns what it prints. */
export async function runExample(path) {
  const b = await bundle(join(ROOT, path), "example");
  try { return execFileSync(process.execPath, [b.file], { cwd: ROOT, encoding: "utf8", env: { ...process.env, NO_COLOR: "1" } }); }
  finally { b.done(); }
}

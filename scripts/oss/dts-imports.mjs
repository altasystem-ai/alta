// The type declarations of the published packages, readable by every module resolution of TypeScript. The sources import
// without an extension ("./chart"), and tsc copies that into the .d.ts files; under "moduleResolution": "nodenext" such
// a path resolves to nothing, and the package seems to export nothing. After tsc, each relative path of a declaration
// is written in full: "./chart.js", or "./world/index.js" for a folder. Used by packages/*/build.mjs.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

/** Every relative path of a declaration: `from "./x"`, `import "./x"`, `import("./x")`, `declare module "./x"`. */
const RELATIVE = /(\bfrom\s+|\bimport\s+|\bimport\(\s*|\bdeclare module\s+)(["'])(\.{1,2}(?:\/[^"']*)?)\2/g;

/** The path with its extension, from the declaration `file`; throws when no declaration is there. */
function explicit(file, path) {
  if (/\.(c|m)?js$|\.json$/.test(path)) return path;
  const bare = path.replace(/\.ts$/, ""), at = resolve(dirname(file), bare);
  if (existsSync(`${at}.d.ts`)) return `${bare}.js`;
  if (existsSync(join(at, "index.d.ts"))) return `${bare.replace(/\/$/, "")}/index.js`;
  throw new Error(`${file}: ${path} has no declaration`);
}

/** Rewrites the declarations under `dir`; answers how many files changed. */
export function explicitImports(dir) {
  let changed = 0;
  for (const name of readdirSync(dir, { recursive: true, encoding: "utf8" })) {
    if (!name.endsWith(".d.ts")) continue;
    const file = join(dir, name), was = readFileSync(file, "utf8");
    const now = was.replace(RELATIVE, (_, before, q, path) => `${before}${q}${explicit(file, path)}${q}`);
    if (now !== was) { writeFileSync(file, now); changed++; }
  }
  return changed;
}

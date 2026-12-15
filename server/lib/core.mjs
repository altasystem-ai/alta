// The core's TypeScript, read by Node itself (type stripping), for the server's own modules. The core's relative imports
// name no extension (the bundler's rule): the hook adds `.ts` for them, only for a module of core/ that imports another
// (the same hook as server/runs/engine.mjs, registered once).

import nodeModule from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// Type stripping is on by default from Node 22.18 (and 23.6): an older Node says so in one line, not with a stack.
if (!process.features?.typescript) throw new Error(`Node ${process.versions.node} cannot read the engine's TypeScript: Node 22.18 or later is needed (node --version)`);

export const CORE = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "core");
const CORE_URL = pathToFileURL(CORE).href;
if (typeof nodeModule.registerHooks === "function" && !globalThis.__worldCoreHook) {
  globalThis.__worldCoreHook = true;
  nodeModule.registerHooks({
    resolve(spec, ctx, next) {
      if (spec.startsWith(".") && !/\.[cm]?[jt]s$/.test(spec) && ctx.parentURL?.startsWith(CORE_URL) && ctx.parentURL.endsWith(".ts")) {
        try { return next(spec + ".ts", ctx); } catch { /* no such .ts file: resolved as written below */ }
      }
      return next(spec, ctx);
    },
  });
}

/** A module of core/, by its path under core/ ("charts/chart.ts"). */
export const core = rel => import(pathToFileURL(join(CORE, rel)).href);

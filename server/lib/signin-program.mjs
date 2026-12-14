// The program of a sign-in tool (core/runs/signin.ts): the one on the search path, else, for the engine's own programs,
// the one of the engine this server runs (lib/alta-os.mjs). Alta's install puts the engine's programs in ~/.local/bin;
// a key asked before that install is taken by the same program, run from the engine itself.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { programPath } from "../exec/terminal.mjs";
import { engineRoots } from "./alta-os.mjs";
import { SANDBOX } from "./sandbox.mjs";

/** The engine's programs a sign-in runs that need nothing installed, by their path in the repository. */
const ENGINE = { "alta-memory-key": "engine/scripts/brain/alta-memory-key", "alta-mind-key": "engine/scripts/brain/alta-mind-key" };

/** Full path of the tool's program, or null. In the test sandbox, only the one on the search path (the fake). */
export function signinProgram(tool) {
  const found = programPath(tool.program);
  if (found || SANDBOX || !Object.hasOwn(ENGINE, tool.program)) return found;
  return engineRoots().map(r => join(r, ENGINE[tool.program])).find(existsSync) ?? null;
}

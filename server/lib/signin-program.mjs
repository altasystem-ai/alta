// The program of a sign-in tool (core/runs/signin.ts): the one on the search path, else, for the engine's own programs,
// the one of the engine this server runs (lib/alta-os.mjs). Alta's install puts the engine's programs in ~/.local/bin;
// a key asked before that install is taken by the same program, run from the engine itself.
import { existsSync, mkdirSync, renameSync, rmSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { join } from "node:path";
import { programPath } from "../exec/terminal.mjs";
import { engineRoots } from "./alta-os.mjs";
import { SANDBOX } from "./sandbox.mjs";
import { HOME } from "./paths.mjs";

/** The engine's programs a sign-in runs that need nothing installed, by their path in the repository. */
const ENGINE = { "alta-memory-key": "engine/scripts/brain/alta-memory-key", "alta-mind-key": "engine/scripts/brain/alta-mind-key", "alta-voice-key": "engine/scripts/brain/alta-voice-key" };

/** Full path of the tool's program, or null. In the test sandbox, only the one on the search path (the fake). */
export function signinProgram(tool) {
  const found = programPath(tool.program);
  if (found || SANDBOX || !Object.hasOwn(ENGINE, tool.program)) return found;
  return engineRoots().map(r => join(r, ENGINE[tool.program])).find(existsSync) ?? null;
}

/**
 * Another account for a tool that keeps the one there in a file (`replace.config`): the sign-in is made in a new file
 * beside it, which takes its place only once the sign-in ended well. Until then, and when it fails, the account there
 * stays as it was. Null when there is none to replace.
 */
export function freshConfig(t) {
  if (!t.replace?.config) return null;
  const file = (t.status.files ?? []).map(f => (f.startsWith("~/") ? join(HOME, f.slice(2)) : f)).find(f => existsSync(f));
  if (!file) return null;
  const dir = `${file}.${randomBytes(4).toString("hex")}`, made = join(dir, "new.conf");
  mkdirSync(dir, { mode: 0o700 });
  return {
    env: { [t.replace.config]: made },
    end(r) {
      try {
        if (!r.ok) return r;
        if (!existsSync(made)) return { ok: false, error: `Error: ${t.product} kept no new sign-in: the account there was not changed` };
        renameSync(made, file);
        return r;
      } finally { rmSync(dir, { recursive: true, force: true }); }
    },
  };
}

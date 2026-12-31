// Where the programs the server runs are found. An app started from the Finder gets PATH=/usr/bin:/bin:/usr/sbin:/sbin,
// where the programs of /opt/homebrew/bin cannot be found (PLAN-DMG §2.7). The search keeps the PATH the server was
// started with first, so a server started from a terminal finds the very same programs as before, then adds a fixed
// list of folders. In the Mac app (--packaged) the fixed list comes first: a Mac without the Command Line Tools has
// /usr/bin/git and /usr/bin/python3, which only open Apple's "install the tools" dialog, and they must not hide the
// real ones in /opt/homebrew/bin. ALTA_BIN_PATH replaces the whole list (tests). The runtime's own program is found
// by its adapter (runtimes/<id>/), through `bin`; the folders where a runtime's installer puts its programs come from
// its manifest (`bin`, server/runtimes/manifests.mjs), first.
// Children get the same PATH, so a program they run in turn is found the same way.

import { accessSync, constants, statSync } from "node:fs";
import { delimiter, dirname, join } from "node:path";
import { HOME, RUNTIME_PROFILE } from "./paths.mjs";
import { PACKAGED } from "./args.mjs";
import { SANDBOX, assertSandbox } from "./sandbox.mjs";
import { profileEnvs, runtimeBins } from "../runtimes/manifests.mjs";

// ~/.bun/bin: gbrain (the memory part installs it with Bun).
// A program a desktop app brings with it, in /Applications or ~/Applications, searched last: Codex comes with the
// ChatGPT app (ChatGPT.app/Contents/Resources/codex-cli/bin/codex), and a Mac that has the app has Codex.
// Tailscale's app is its own command line (Tailscale.app/Contents/MacOS/Tailscale; a Mac's disk tells no case apart).
export const APP_BINS = ["/Applications", join(HOME, "Applications")].flatMap(d => [join(d, "ChatGPT.app/Contents/Resources/codex-cli/bin"), join(d, "Tailscale.app/Contents/MacOS")]);
export const EXTRA = [...new Set([...runtimeBins(HOME), join(HOME, ".local/bin"), join(HOME, ".bun/bin"), "/opt/homebrew/bin", "/opt/homebrew/sbin", "/usr/local/bin", ...APP_BINS])];
const split = s => String(s ?? "").split(delimiter).filter(Boolean);

/** The folders searched, in order. */
export const BIN_PATH = process.env.ALTA_BIN_PATH !== undefined
  ? split(process.env.ALTA_BIN_PATH)
  : [...new Set(PACKAGED ? [...EXTRA, ...split(process.env.PATH)] : [...split(process.env.PATH), ...EXTRA])];

const executable = p => { try { accessSync(p, constants.X_OK); return statSync(p).isFile(); } catch { return false; } };

const found = new Map();
/** Full path of a program, or its bare name when it is nowhere (running it then fails as it did before). */
export function bin(name) {
  const kept = found.get(name);
  if (kept && executable(kept)) return kept;
  found.delete(name);   // removed since: looked for again, never said to be there
  for (const dir of BIN_PATH) {
    const p = join(dir, name);
    // In the test sandbox (ALTA_SANDBOX=1) a program outside tests/fakes/ throws instead of running.
    if (executable(p)) { assertSandbox({ home: HOME, programs: [p] }); found.set(name, p); return p; }
  }
  return name;
}

/** The variables that select the owner's runtime profile (manifests' `profile.env`), set on every child. */
export const PROFILE_ENV = Object.freeze(profileEnvs(RUNTIME_PROFILE));

/** Environment for a child process: the parent's, with the same PATH as the search and the runtime's profile. */
// The folder of the node running the server comes last, so a node script among the programs (the test fakes) runs.
// In the Mac app the server runs on Electron, which is no `node`: a test of the built app names the folder of a real
// node for the fakes (ALTA_NODE_DIR, read only with the sandbox on).
const NODE_DIR = SANDBOX && process.env.ALTA_NODE_DIR ? process.env.ALTA_NODE_DIR : dirname(process.execPath);
/**
 * @param {Record<string, string | undefined>} [extra]
 * @returns {NodeJS.ProcessEnv}
 */
export const childEnv = (extra = {}) => ({ ...process.env, PATH: [...new Set([...BIN_PATH, NODE_DIR])].join(delimiter), ...PROFILE_ENV, ...extra });

// Apple's Command Line Tools, for Hermes' installer: it clones Hermes with git, and a new Mac has only /usr/bin/git, a
// stand-in that opens Apple's dialog. Run without a terminal, the installer stops there after 4 seconds (seen on a
// blank macOS 27.2.1). So the adapter asks for the tools first: `xcode-select --install` opens Apple's own window, and
// the install goes on when git is there. A Mac with Homebrew needs none of it: the installer takes git from there.

import { execFile } from "node:child_process";
import { accessSync, constants } from "node:fs";
import { join } from "node:path";
import { bin, childEnv } from "../../../server/lib/bins.mjs";
import { HOME } from "../../../server/lib/paths.mjs";
import { assertSandbox, SANDBOX } from "../../../server/lib/sandbox.mjs";

/** Apple's program, on a Mac; in the test sandbox, the fake one a test names (ALTA_XCODE_SELECT), else none. */
const program = () => (SANDBOX ? process.env.ALTA_XCODE_SELECT ?? null : process.platform === "darwin" ? "/usr/bin/xcode-select" : null);
const WAIT = 60 * 60 * 1000, EVERY = SANDBOX ? 50 : 5000, GONE = 6;

/** @param {string} file @param {string[]} argv */
const run = (file, argv) => new Promise(resolve => execFile(file, argv, { env: childEnv({ HOME }), timeout: 30000, encoding: "utf8" }, (e, out) => resolve({ ok: !e, out: String(out ?? "").trim() })));
const executable = p => { try { accessSync(p, constants.X_OK); return true; } catch { return false; } };

export const appleTools = {
  /** Is git missing for want of Apple's tools: only on a Mac whose git is Apple's stand-in, with no Homebrew. */
  async missing() {
    const x = program();
    if (!x) return false;
    if (SANDBOX) assertSandbox({ home: HOME, programs: [x] });
    else if (bin("git") !== "/usr/bin/git" || bin("brew") !== "brew") return false;
    const dev = await run(x, ["-p"]);
    return !(dev.ok && executable(join(dev.out, "usr/bin/git")));
  },
  /** Opens Apple's window when the tools are missing and waits for them: { ok } or { ok: false, error }. @param {{ log?: (line: string) => void }} [ctx] */
  async install({ log } = {}) {
    if (!(await this.missing())) return { ok: true };
    log?.("Apple's window installs the command line tools");
    if (!(await run(program(), ["--install"])).ok) return { ok: false, error: "macOS did not open its window for Apple's command line tools" };
    // Apple's window is a program of its own: closed before the tools are there, the install was given up.
    // With nobody signed in on the screen (SSH), `--install` answers all the same and no window ever shows.
    for (let t = 0, gone = 0, seen = false; t < WAIT; t += EVERY) {
      await new Promise(r => setTimeout(r, EVERY));
      if (!(await this.missing())) return { ok: true };
      const open = (await run(SANDBOX ? join(program(), "../pgrep") : "/usr/bin/pgrep", ["-f", "^/.*/Install Command Line Developer Tools"])).ok;
      if (open) { seen = true; gone = 0; } else gone++;
      if (gone >= GONE) return { ok: false, error: seen ? "Apple's command line tools were not installed: their window was closed"
        : "macOS showed no window for Apple's command line tools: the Mac's session must be open on its screen" };
    }
    return { ok: false, error: "Apple's command line tools are not there after an hour" };
  },
};

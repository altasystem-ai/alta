// Test sandbox. When WORLD_SANDBOX=1 (every test server and test helper sets it), the server refuses to start on the
// real home folder or to run any program that is not one of the fakes of tests/fakes/. No test reads the developer's
// home or calls a real program (the runtime's included).

import { realpathSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, isAbsolute, join, sep } from "node:path";
import { ROOT } from "./paths.mjs";

export const SANDBOX = process.env.WORLD_SANDBOX === "1";
// The built Mac app does not carry tests/: its test run names the fakes of the checkout (WORLD_FAKES_DIR, an absolute
// folder named "fakes"; read only with the sandbox on).
const FAKES_DIR = process.env.WORLD_FAKES_DIR;
export const FAKES = SANDBOX && FAKES_DIR && isAbsolute(FAKES_DIR) && basename(FAKES_DIR) === "fakes" ? FAKES_DIR : join(ROOT, "tests", "fakes");

const real = p => { try { return realpathSync(p); } catch { return p; } };
const inside = (p, dir) => { const a = real(p), b = real(dir); return a === b || a.startsWith(b + sep); };

/** Throws when the sandbox is on and `home` or a program is real. `programs`: full paths (bare names are not found). */
export function assertSandbox({ home, programs = [] }) {
  if (!SANDBOX) return;
  const realHome = homedir();
  if (!home || inside(home, realHome) && !inside(home, tmpdir())) throw new Error(`sandbox: the home folder ${home} is the real one`);
  if (!inside(home, tmpdir())) throw new Error(`sandbox: the home folder ${home} is not a temporary folder`);
  for (const p of programs) if (p.includes(sep) && !inside(p, FAKES)) throw new Error(`sandbox: ${p} is not a fake program`);
}

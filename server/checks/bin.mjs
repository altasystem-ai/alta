// bin { name }: a program is installed on this machine. Read only:
//   1. the program is looked up the way the server finds every program (lib/bins.mjs: the server's PATH, then
//      ~/.openclaw/bin, ~/.local/bin, /opt/homebrew/bin, /usr/local/bin), like `which`;
//   2. for a program of the closed table below, its own version command must also answer (exit 0, 5 s at most), so
//      a broken install does not pass. Its output is not read and never returned.
// A program outside the table is only looked up, never run: a quest file names the program, the game never runs a
// name it does not know. The result says installed or not, never a path or a version.

import { programPath } from "../exec/terminal.mjs";
import { run } from "./run.mjs";

const NAME = /^[a-z0-9][a-z0-9._+-]{0,63}$/;

/**
 * Programs whose version or help command is run to prove they work (constant argv, each one read only). `rmapi` is
 * not here: without a known subcommand it opens its own interactive shell, so it is only looked up.
 */
export const VERSION = {
  brew: ["--version"], claude: ["--version"], codex: ["--version"], ollama: ["--help"], "whisper-cli": ["--help"],
  gog: ["--help"], ffmpeg: ["-version"], openclaw: ["--version"], git: ["--version"],
};

export default async function bin(k) {
  const name = String(k.name ?? "");
  if (!NAME.test(name)) return { status: "unverifiable", detail: "bin: not a program name" };
  const path = programPath(name);
  if (!path) return { status: "fail", detail: `${name} is not installed on this machine (no ${name} command)`, reason: "not-installed" };
  if (!Object.hasOwn(VERSION, name)) return { status: "pass", detail: `${name} is installed` };
  const r = await run(path, VERSION[name], 5000);
  return r.ok ? { status: "pass", detail: `${name} is installed` } : { status: "fail", detail: `${name} is installed but does not answer` };
}

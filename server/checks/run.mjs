// Runs a program for a read-only check: a timeout, no colours, the server's PATH (lib/bins.mjs); never a shell.

import { execFile } from "node:child_process";
import { childEnv } from "../lib/bins.mjs";

export const run = (bin, args, timeout = 10000) => new Promise(resolve => {
  execFile(bin, args, { timeout, maxBuffer: 4 * 1024 * 1024, env: childEnv({ NO_COLOR: "1" }) }, (err, stdout) =>
    resolve({ ok: !err, out: String(stdout ?? "") }));
});

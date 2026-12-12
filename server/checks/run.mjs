// Runs a program for a read-only check: a timeout, no colours, the server's PATH (lib/bins.mjs); never a shell.

import { execFile } from "node:child_process";
import { childEnv } from "../lib/bins.mjs";

/**
 * How much longer a check may wait in this process. The guard job runs in the background (launchd `Background`, nice
 * 10), where the same program takes up to ten times longer: with the app's own timeouts its readings were cut short,
 * so it gets six times the time. Nobody waits for a guard round.
 */
export const patience = (argv = process.argv) => (argv.includes("--guard-once") ? 6 : 1);
const PATIENCE = patience();

export const run = (bin, args, timeout = 10000) => new Promise(resolve => {
  execFile(bin, args, { timeout: timeout * PATIENCE, maxBuffer: 4 * 1024 * 1024, env: childEnv({ NO_COLOR: "1" }) }, (err, stdout) =>
    resolve({ ok: !err, out: String(stdout ?? "") }));
});

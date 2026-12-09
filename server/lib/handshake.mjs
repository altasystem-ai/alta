// How `alta` finds the server of this Mac without being told: while a local server listens, it keeps its port and
// token in ~/.local/share/alta/server.json, readable by this user only (0600, folder 0700), and removes the file when it
// stops. The Mac app starts its server on a free port with a fresh token and prints neither (server.mjs), so without
// this file `alta install` could not reach the game a player has open. Same trust as the user's own files: anything
// that can read this file can already read the save and the agents. Never written by a hosted machine.

import { chmodSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

export const handshakeFile = home => join(home, ".local/share/alta/server.json");

/** Write the file for this process; returns a function that removes it (only if it is still ours). */
export function writeHandshake(home, { port, token }) {
  const file = handshakeFile(home);
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify({ schema: "alta.server/0.1", url: `http://127.0.0.1:${port}`, token, pid: process.pid }) + "\n", { mode: 0o600 });
  chmodSync(tmp, 0o600);
  renameSync(tmp, file);
  let removed = false;
  const remove = () => {
    if (removed) return;
    removed = true;
    try { if (JSON.parse(readFileSync(file, "utf8")).pid === process.pid) rmSync(file, { force: true }); } catch { /* gone */ }
  };
  process.on("exit", remove);
  // A signal ends the process as before (the same signal again, now without this listener), after the file is gone.
  for (const sig of ["SIGINT", "SIGTERM", "SIGHUP"]) process.once(sig, () => { remove(); if (process.listenerCount(sig) === 0) process.kill(process.pid, sig); });
  return remove;
}

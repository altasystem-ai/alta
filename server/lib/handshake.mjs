// How `alta` finds the server of this Mac without being told: while a local server listens, it keeps its port and
// token in ~/.local/share/alta/server.json, readable by this user only (0600, folder 0700), and removes the file when it
// stops. The Mac app starts its server on a free port with a fresh token and prints neither (server.mjs), so without
// this file `alta install` could not reach the game a player has open. Same trust as the user's own files: anything
// that can read this file can already read the save and the agents. Never written by a hosted machine.
//
// One owner at a time (docs/standards/alta-server-0.1.md, "The file"): a server never replaces the file of another
// server that is alive and answers on another port (the Mac app's, while a development server starts from a checkout),
// and never removes a file it did not write: it removes the file only when it still holds its own pid, address and
// token (compared by a digest kept in memory, never logged).

import { createHash } from "node:crypto";
import { chmodSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

export const handshakeFile = home => join(home, ".local/share/alta/server.json");

const digest = token => createHash("sha256").update(String(token)).digest("hex");
const readFile = file => { try { return JSON.parse(readFileSync(file, "utf8")); } catch { return null; } };
const alive = pid => { if (!Number.isInteger(pid) || pid <= 0) return false; try { process.kill(pid, 0); return true; } catch (e) { return e?.code === "EPERM"; } };
const portOf = url => { const m = /^http:\/\/127\.0\.0\.1:(\d{1,5})$/.exec(String(url ?? "")); return m ? Number(m[1]) : null; };

/** Does a server answer at this loopback address (any HTTP answer, within `ms`)? */
async function answers(url, ms = 1500) {
  try { await fetch(`${url}/`, { signal: AbortSignal.timeout(ms), redirect: "manual" }); return true; } catch { return false; }
}

/**
 * The server another live process keeps in the file, when this one must leave the file alone: { pid, port }, or null.
 * It is another server's when its pid is alive and not this process, its address answers, and its port is not `port`
 * (the same port: that server cannot be listening there any more, so the file is stale).
 */
export async function otherOwner(home, port) {
  const j = readFile(handshakeFile(home));
  const theirs = portOf(j?.url);
  if (!j || j.schema !== "alta.server/0.1" || theirs === null || j.pid === process.pid || theirs === port || !alive(j.pid)) return null;
  return (await answers(j.url)) ? { pid: j.pid, port: theirs } : null;
}

/** The words a server says when another live server already owns the file, in English and French. */
export const ownedWords = (home, other, port) => ({
  en: `Another Alta server (process ${other.pid}, port ${other.port}) already owns ${handshakeFile(home).replace(home, "~")}: this server on port ${port} leaves it as it is, so \`alta\` keeps finding that one. To reach this one, give \`alta\` its address and token (ALTA_PORT=${port}, ALTA_TOKEN).`,
  fr: `Un autre serveur Alta (processus ${other.pid}, port ${other.port}) tient déjà ${handshakeFile(home).replace(home, "~")} : ce serveur sur le port ${port} le laisse tel quel, donc \`alta\` continue de trouver l'autre. Pour joindre celui-ci, donner à \`alta\` son adresse et son jeton (ALTA_PORT=${port}, ALTA_TOKEN).`,
});

/**
 * Writes the file for this process, unless another live server owns it (otherOwner): `{ written: true, remove }`, or
 * `{ written: false, owner, words }` with nothing written. `remove` takes the file away only while it is still the one
 * this process wrote (its pid, its address, its token); it is also called when the process exits.
 */
export async function writeHandshake(home, { port, token }) {
  const owner = await otherOwner(home, port);
  if (owner) return { written: false, owner, words: ownedWords(home, owner, port) };
  const file = handshakeFile(home);
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const tmp = `${file}.${process.pid}.tmp`;
  const url = `http://127.0.0.1:${port}`, mine = digest(token);
  writeFileSync(tmp, JSON.stringify({ schema: "alta.server/0.1", url, token, pid: process.pid }) + "\n", { mode: 0o600 });
  chmodSync(tmp, 0o600);
  renameSync(tmp, file);
  let removed = false;
  const remove = () => {
    if (removed) return;
    removed = true;
    const j = readFile(file);
    if (j && j.pid === process.pid && j.url === url && typeof j.token === "string" && digest(j.token) === mine) rmSync(file, { force: true });
  };
  process.on("exit", remove);
  // A signal ends the process as before (the same signal again, now without this listener), after the file is gone.
  for (const sig of ["SIGINT", "SIGTERM", "SIGHUP"]) process.once(sig, () => { remove(); if (process.listenerCount(sig) === 0) process.kill(process.pid, sig); });
  return { written: true, remove };
}

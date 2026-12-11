// What is found on this machine (core/platform `FOUND`, `Host.found`): today one word, `postgres`, a Postgres that is
// not Alta's own and answers on the loopback (RFC 0015). A provider may ask for it (`Provider.found`: the Postgres
// "already there" is a candidate only where one was found), so the owner is asked which one to use.
//
// Read only, with no program: a TCP connection to 127.0.0.1 on each port from 5432 to 5442 and the eight bytes of
// Postgres's SSLRequest, to which a Postgres answers one byte (`S` or `N`) and nothing else does. No sign-in is tried,
// nothing is sent after that byte. Alta's own Postgres is left out: its port is in the address file
// (~/.config/alta/database.toml, written by `alta-database`; no secret is in it), or in its service file while an
// install is half way.
//
// The answer is kept 30 seconds; `foundOf()` never waits (it starts a new read when the answer is old and gives the
// last one). ALTA_HOST_FOUND replaces it ("postgres", or "" for nothing: tests). In the sandbox (ALTA_SANDBOX=1)
// and in the demo (--demo reads nothing of the owner's) nothing of the real machine is probed: only ALTA_HOST_FOUND
// counts, and in the sandbox the stand-in file ~/.fake-host-found.json (`{ "found": ["postgres"] }`, read at each call:
// a test changes what the machine holds while the server runs).

import { readFileSync } from "node:fs";
import { connect } from "node:net";
import { join } from "node:path";
import { DEMO } from "./args.mjs";
import { HOME } from "./paths.mjs";
import { SANDBOX } from "./sandbox.mjs";

export const FOUND_WORDS = ["postgres"];
export const PG_PORTS = { first: 5432, last: 5442 };
const SSL_REQUEST = Buffer.from([0, 0, 0, 8, 4, 210, 22, 47]);
const TTL_MS = 30000;

/** Does a Postgres answer on 127.0.0.1:<port>? One byte `S` or `N` to an SSLRequest; anything else, or silence: no. */
export const isPostgres = (port, timeoutMs = 700) => new Promise(resolve => {
  const s = connect({ host: "127.0.0.1", port });
  const done = v => { s.destroy(); resolve(v); };
  s.setTimeout(timeoutMs, () => done(false));
  s.once("error", () => done(false));
  s.once("connect", () => s.write(SSL_REQUEST));
  s.once("data", d => done(d.length === 1 && (d[0] === 0x53 || d[0] === 0x4e)));
});

/** The port of Alta's own Postgres, when this machine has one: the address file, else its service file. */
export function ownPort(home = HOME) {
  try {
    const t = readFileSync(join(home, ".config", "alta", "database.toml"), "utf8");
    if (/^\s*provider\s*=\s*"own"\s*$/m.test(t)) { const m = /^\s*port\s*=\s*(\d{4,5})\s*$/m.exec(t); if (m) return Number(m[1]); }
  } catch { /* none */ }
  try {
    const m = /<string>-p<\/string>\s*<string>(\d{4,5})<\/string>/.exec(readFileSync(join(home, "Library", "LaunchAgents", "ai.altasystem.postgres.plist"), "utf8"));
    if (m) return Number(m[1]);
  } catch { /* none */ }
  return null;
}

/** The ports from 5432 to 5442 where a Postgres that is not Alta's own answers. */
export async function postgresPorts({ home = HOME, first = PG_PORTS.first, last = PG_PORTS.last, probe = isPostgres } = {}) {
  const own = ownPort(home), ports = [];
  for (let p = first; p <= last; p++) if (p !== own) ports.push(p);
  const hits = await Promise.all(ports.map(p => probe(p)));
  return ports.filter((_, i) => hits[i]);
}

const kept = { at: 0, list: [], pending: null };
const fromEnv = () => String(process.env.ALTA_HOST_FOUND ?? "").split(",").filter(w => FOUND_WORDS.includes(w));

/** The sandbox's stand-in for the machine (tests): ~/.fake-host-found.json. */
function fromFile() {
  try {
    const f = JSON.parse(readFileSync(join(HOME, ".fake-host-found.json"), "utf8")).found;
    return Array.isArray(f) ? f.filter(w => FOUND_WORDS.includes(w)) : [];
  } catch { return []; }
}

/** Reads the machine again (one read at a time). Resolves when the answer is kept. */
export function refreshFound() {
  if (process.env.ALTA_HOST_FOUND !== undefined || SANDBOX || DEMO) return Promise.resolve();
  kept.pending ??= postgresPorts()
    .then(ports => { kept.list = ports.length ? ["postgres"] : []; }, () => { kept.list = []; })
    .finally(() => { kept.at = Date.now(); kept.pending = null; });
  return kept.pending;
}

/** What was found, as last read. Never waits. */
export function foundOf() {
  if (process.env.ALTA_HOST_FOUND !== undefined) return fromEnv();
  if (SANDBOX) return fromFile();
  if (DEMO) return [];
  if (Date.now() - kept.at > TTL_MS) void refreshFound();
  return kept.list;
}

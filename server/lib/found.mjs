// What is found on this machine (core/platform `FOUND`, `Host.found`): today one word, `postgres`, a Postgres that is
// not Alta's own and answers on the loopback (RFC 0015). A provider may ask for it (`Provider.found`: the Postgres
// "already there" is a candidate only where one was found), so the owner is asked which one to use.
//
// Read only: a TCP connection to 127.0.0.1 on each port from 5432 to 5442 and the eight bytes of
// Postgres's SSLRequest, to which a Postgres answers one byte (`S` or `N`) and nothing else does. No sign-in is tried,
// nothing is sent after that byte. What is said of it on the choice (`factsOf`: its port, its version, what installed
// it) comes from the list of the machine's processes (`lsof` for the port, then `ps`); no path and no user is kept.
// Alta's own Postgres is left out: its port is in the address file
// (~/.config/alta/database.toml, written by `alta-database`; no secret is in it), or in its service file while an
// install is half way.
//
// The answer is kept 30 seconds; `foundOf()` never waits (it starts a new read when the answer is old and gives the
// last one). ALTA_HOST_FOUND replaces it ("postgres", or "" for nothing: tests). In the sandbox (ALTA_SANDBOX=1)
// and in the demo (--demo reads nothing of the owner's) nothing of the real machine is probed: only ALTA_HOST_FOUND
// counts, and in the sandbox the stand-in file ~/.fake-host-found.json (`{ "found": ["postgres"], "facts": { "postgres":
// { "port": 5432, "version": "18", "by": "Homebrew" } } }`, read at each call: a test changes what the machine holds while the server runs).

import { execFile } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { connect } from "node:net";
import { join } from "node:path";
import { DEMO } from "./args.mjs";
import { HOME } from "./paths.mjs";
import { SANDBOX } from "./sandbox.mjs";

export const FOUND_WORDS = ["postgres"];
export const PG_PORTS = { first: 5432, last: 5442 };
const SSL_REQUEST = Buffer.from([0, 0, 0, 8, 4, 210, 22, 47]);
const TTL_MS = 30000;

/**
 * Does a Postgres answer on 127.0.0.1:<port>? True: one byte `S` or `N` to an SSLRequest. False: nothing listens there,
 * or something else answers. Null: silence, which says nothing. A server busy for a second lets its timers end before it
 * reads an answer that already came, so one silence is not the end: it waits again, `WAITS` times in all.
 */
const WAITS = 3;
export const isPostgres = (port, timeoutMs = 700) => new Promise(resolve => {
  const s = connect({ host: "127.0.0.1", port });
  const done = v => { clearTimeout(timer); s.destroy(); resolve(v); };
  let left = WAITS, timer;
  const wait = () => { timer = setTimeout(() => (--left > 0 ? wait() : done(null)), timeoutMs); };
  wait();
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

/**
 * The ports from 5432 to 5442 where a Postgres that is not Alta's own answers. `known`: those of the last read; one that
 * says nothing this time (it is there, too busy to answer) is still one.
 */
export async function postgresPorts({ known = [], home = HOME, first = PG_PORTS.first, last = PG_PORTS.last, probe = isPostgres } = {}) {
  const own = ownPort(home), ports = [];
  for (let p = first; p <= last; p++) if (p !== own) ports.push(p);
  const hits = await Promise.all(ports.map(p => probe(p)));
  return ports.filter((p, i) => hits[i] ?? known.includes(p));
}

const out = (bin, argv) => new Promise(resolve => {
  execFile(bin, argv, { encoding: "utf8", timeout: 5000, maxBuffer: 4 << 20 }, (_e, text) => resolve(String(text ?? "")));
});
/** The command line of each process, and the ones that listen on a port of the loopback. */
const readProcesses = {
  listening: async port => {
    const lsof = ["/usr/sbin/lsof", "/usr/bin/lsof"].find(existsSync);
    return lsof ? (await out(lsof, ["-nP", `-iTCP:${port}`, "-sTCP:LISTEN", "-t"])).split("\n").map(Number).filter(Boolean) : [];
  },
  commands: async () => (await out("/bin/ps", ["-axo", "pid=,command="])).split("\n").map(l => /^\s*(\d+)\s+(.+)$/.exec(l)).filter(Boolean).map(m => ({ pid: Number(m[1]), command: m[2] })),
};
/** Where each maker puts its Postgres, the version in the path when it is there. */
/** @type {[string | undefined, RegExp][]} */
const MAKERS = [
  ["Homebrew", /\/(?:homebrew|linuxbrew|Cellar|usr\/local\/opt)\b.*?\/postgresql(?:@(\d+))?\//],
  ["Postgres.app", /\/Postgres\.app\/.*?\/Versions\/(\d+)\//],
  ["EDB", /\/Library\/PostgreSQL\/(\d+)\//],
  ["Docker", /com\.docker|\/Docker\.app\/|docker-proxy/],
  ["OrbStack", /\/OrbStack\.app\//],
  [undefined, /\/usr\/(?:lib\/postgresql\/|pgsql-)(\d+)\//],
];
/** What a Postgres's command line says of it: its version and what installed it, each when it is known. */
export function postgresOf(command) {
  for (const [by, re] of MAKERS) {
    const m = re.exec(command);
    if (m) return { ...(m[1] ? { version: m[1] } : {}), ...(by ? { by } : {}) };
  }
  return {};
}
/** What is known of the Postgres on this port. */
export async function postgresFacts(port, read = readProcesses) {
  const [pids, all] = await Promise.all([read.listening(port), read.commands()]);
  const p = all.find(x => pids.includes(x.pid));
  return { port, ...(p ? postgresOf(p.command) : {}) };
}

const kept = { at: 0, ports: [], list: [], facts: {}, pending: null };
const fromEnv = () => String(process.env.ALTA_HOST_FOUND ?? "").split(",").filter(w => FOUND_WORDS.includes(w));

/** The sandbox's stand-in for the machine (tests): ~/.fake-host-found.json. */
const standIn = () => { try { return JSON.parse(readFileSync(join(HOME, ".fake-host-found.json"), "utf8")); } catch { return {}; } };
function fromFile() {
  const f = standIn().found;
  return Array.isArray(f) ? f.filter(w => FOUND_WORDS.includes(w)) : [];
}

/** Reads the machine again (one read at a time). Resolves when the answer is kept. */
export function refreshFound() {
  if (process.env.ALTA_HOST_FOUND !== undefined || SANDBOX || DEMO) return Promise.resolve();
  kept.pending ??= postgresPorts({ known: kept.ports })
    // The lowest port is the one the engine uses (`alta-database use existing`).
    .then(async ports => {
      kept.ports = ports;
      kept.list = ports.length ? ["postgres"] : [];
      kept.facts = ports.length ? { postgres: await postgresFacts(ports[0]).catch(() => ({ port: ports[0] })) } : {};
    })
    .catch(() => { /* not read: what was known stands */ })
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

/** What is known of each thing found (`Host.facts`), as last read. Never waits. */
export function factsOf() {
  if (process.env.ALTA_HOST_FOUND !== undefined) return {};
  if (SANDBOX) return standIn().facts ?? {};
  return DEMO ? {} : kept.facts;
}

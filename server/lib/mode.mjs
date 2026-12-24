// Local or hosted: one switch, `--hosted` (or ALTA_MODE=hosted), read here only. No other "cloud"
// branch lives outside server/host/ and client/features/hosted/.
//
// Local (play.sh, the Mac app): bound to 127.0.0.1, a random token in a header, exact Host and Origin.
// Hosted (one VM per player, behind the gateway): bound to the VM's private interface, no token in the browser; every
// request carries a header signed by the gateway with a secret of this VM (ALTA_HOST_SECRET), and Origin must be the
// public origin of the machine (ALTA_PUBLIC_ORIGIN, e.g. https://w-abc.example-hosts.net).
//
// Signed header: `X-Alta-Auth: v1.<unix seconds>.<hex hmac-sha256(secret, "<seconds>\n<METHOD>\n<path with query>")>`,
// valid 60 s either way. The host's gateway signs (alta.hosted contract, docs/standards/hosted-mode.md); sign() below
// is the reference.

import { createHmac, timingSafeEqual } from "node:crypto";
import { existsSync, statfsSync } from "node:fs";
import { availableParallelism, release, totalmem } from "node:os";
import { flag, PORT } from "./args.mjs";
import { HOME } from "./paths.mjs";
import { ARCH, PLATFORM } from "./sandbox.mjs";
import { DEMO } from "./args.mjs";
import { factsOf, foundOf } from "./found.mjs";
import { holdsOf } from "./holds.mjs";

export const HOSTED = flag("--hosted") || process.env.ALTA_MODE === "hosted";
export const MODE = HOSTED ? "hosted" : "local";
export const PUBLIC_ORIGIN = HOSTED ? (process.env.ALTA_PUBLIC_ORIGIN ?? "") : "";
const SECRET = HOSTED ? (process.env.ALTA_HOST_SECRET ?? "") : "";
/** Where the server listens: loopback in local mode; the VM's private interface in hosted mode. */
export const BIND = HOSTED ? (process.env.ALTA_BIND ?? "0.0.0.0") : "127.0.0.1";
export const SKEW_S = 60;

/** Problems that keep a hosted server from starting (empty in local mode). */
export function modeProblems() {
  if (!HOSTED) return [];
  const p = [];
  if (!/^https:\/\/[a-z0-9.-]+(:\d+)?$/.test(PUBLIC_ORIGIN)) p.push("ALTA_PUBLIC_ORIGIN must be the https origin of the machine");
  if (SECRET.length < 32) p.push("ALTA_HOST_SECRET must hold at least 32 characters");
  return p;
}

export function sign(secret, seconds, method, path) {
  const mac = createHmac("sha256", secret).update(`${seconds}\n${method}\n${path}`).digest("hex");
  return `v1.${seconds}.${mac}`;
}

/** Is this request signed by the gateway? `now` in ms (injected by tests). */
export function signedOk(req, now = Date.now(), secret = SECRET) {
  const m = /^v1\.(\d{1,12})\.([0-9a-f]{64})$/.exec(String(req.headers["x-alta-auth"] ?? ""));
  if (!m || !secret) return false;
  if (Math.abs(now / 1000 - Number(m[1])) > SKEW_S) return false;
  const want = Buffer.from(sign(secret, m[1], req.method, req.url));
  const got = Buffer.from(m[0]);
  return got.length === want.length && timingSafeEqual(got, want);
}

// The port is known once the server listens: `--port 0` (the Mac app) lets the system pick a free one.
let LOCAL_HOSTS = new Set([`127.0.0.1:${PORT}`, `localhost:${PORT}`]);
let LISTEN_PORT = PORT, LISTENING = false;
/** Called by server.mjs after listen(), with the port the server really got. */
export function setListenPort(port) { LOCAL_HOSTS = new Set([`127.0.0.1:${port}`, `localhost:${port}`]); LISTEN_PORT = port; LISTENING = true; }
/** The port the server listens on (the address of Alta's own MCP server, server/alta-mcp/). */
export const listenPort = () => LISTEN_PORT;
/** Does this process listen (false in a guard round, `--guard-once`, which reads the kept port instead)? */
export const isListening = () => LISTENING;
export function hostOk(host) {
  if (!HOSTED) return LOCAL_HOSTS.has(String(host));
  try { return String(host) === new URL(PUBLIC_ORIGIN).host; } catch { return false; }
}
export function originOk(origin, host) {
  return HOSTED ? origin === PUBLIC_ORIGIN : origin === `http://${host}`;
}

/** The tier of a hosted machine (ALTA_TIER: free or paid, set by the control plane); absent when unknown or local. */
export function tierOf(env = process.env, hosted = HOSTED) {
  return hosted && (env.ALTA_TIER === "free" || env.ALTA_TIER === "paid") ? env.ALTA_TIER : undefined;
}
/** The marketing axis the machine was opened from (ALTA_AXIS); ignored when malformed. */
export function axisOf(env = process.env) {
  return /^[a-z][a-z0-9-]{0,31}$/.test(env.ALTA_AXIS ?? "") ? env.ALTA_AXIS : undefined;
}

/** The experiment arm (ALTA_ARM) and the store item (ALTA_ITEM) the machine was opened with; same shape as the axis. */
export function armOf(env = process.env) {
  return /^[a-z][a-z0-9-]{0,31}$/.test(env.ALTA_ARM ?? "") ? env.ALTA_ARM : undefined;
}
export function itemOf(env = process.env) {
  return /^[a-z0-9][a-z0-9-]{0,47}$/.test(env.ALTA_ITEM ?? "") ? env.ALTA_ITEM : undefined;
}

const QTY = /^(\d+(?:\.\d+)?)(Ki|Mi|Gi|Ti|k|K|M|G|T)?$/;
const UNIT = { Ki: 2 ** 10, Mi: 2 ** 20, Gi: 2 ** 30, Ti: 2 ** 40, k: 1e3, K: 1e3, M: 1e6, G: 1e9, T: 1e12 };
const bytesOf = v => { const m = QTY.exec(String(v).trim()); return m ? Number(m[1]) * (m[2] ? UNIT[m[2]] : 1) : null; };

/**
 * What the machine has, measured read only (core/platform/resources.ts `Measured`): cores (os.availableParallelism),
 * total memory in bytes (os.totalmem), free disk in bytes on the home's volume (fs.statfs, what df shows as available),
 * and a GPU the models can use (Apple Silicon's unified memory; on Linux an NVIDIA device). A measure that fails is left
 * out (never refused on a guess). ALTA_HOST_MACHINE replaces what it names, the same way `?machine=` does on the demo
 * state: `memory:8Gi,disk:5Gi,cpu:2,gpu:0` (the control plane, the tests).
 */
export function machineOf(env = process.env, home = HOME, read = { cpus: availableParallelism, totalmem, statfs: statfsSync, arm: ARCH === "arm64", os: PLATFORM, exists: existsSync }) {
  const m = {};
  try { const n = read.cpus(); if (n > 0) m.cpu = n; } catch { /* unknown */ }
  try { const n = read.totalmem(); if (n > 0) m.memory = n; } catch { /* unknown */ }
  try { const s = read.statfs(home); m.disk = Number(s.bavail) * Number(s.bsize); } catch { /* unknown */ }
  m.gpu = read.os === "darwin" ? read.arm : read.os === "linux" ? read.exists("/dev/nvidia0") : false;
  for (const [k, v] of String(env.ALTA_HOST_MACHINE ?? "").split(",").filter(Boolean).map(p => p.split(":"))) {
    if (k === "cpu") { const n = /^\d+(\.\d+)?m$/.test(v ?? "") ? Number(v.slice(0, -1)) / 1000 : Number(v); if (n > 0) m.cpu = n; }
    else if (k === "memory" || k === "disk") { const n = v === "0" ? 0 : bytesOf(v ?? ""); if (n !== null) m[k] = n; }
    else if (k === "gpu" && (v === "0" || v === "1")) m.gpu = v === "1";
  }
  return m;
}

/** What this host offers (core/platform Host), and what was found on it (lib/found.mjs: local only). ALTA_HOST_HAS replaces the list, ALTA_HOST_OS and ALTA_HOST_ARCH the system (tests). */
export function describeHost() {
  const os = PLATFORM === "darwin" ? "macos" : PLATFORM === "win32" ? "windows" : "linux";
  const dflt = HOSTED ? [] : os === "macos" ? ["gui", "audio", "keychain", "terminal", "local-device", "sudo"] : ["gui", "audio", "terminal", "local-device", "sudo"];
  const has = process.env.ALTA_HOST_HAS !== undefined ? process.env.ALTA_HOST_HAS.split(",").filter(Boolean) : dflt;
  const tier = tierOf(), axis = axisOf(), arm = armOf(), item = itemOf();
  const found = HOSTED ? [] : foundOf(), facts = found.length ? factsOf() : {};
  return { os, arch: ARCH === "arm64" ? "arm64" : "x64", version: os === "macos" ? undefined : release(), mode: MODE, has, ...(found.length ? { found } : {}), ...(Object.keys(facts).length ? { facts } : {}), ...(HOSTED || DEMO ? {} : { holds: holdsOf() }), ...(tier ? { tier } : {}), ...(axis ? { axis } : {}), ...(arm ? { arm } : {}), ...(item ? { item } : {}), machine: machineOf() };
}

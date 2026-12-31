// The address devices come through (alta-devices-0.1 §1): the one given at the start (`--device-origin`, or
// ALTA_DEVICE_ORIGIN), else the one the owner turned on from the page (the executor `devices.access`), kept with the
// port it leads to:
//
//   ~/.local/state/alta/device-access.json   { schema: "alta.device-access/0.1", origin, port }, mode 600
//
// It holds only for a server on that port: another one (a development server beside the app) takes no device through it.

import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { DEMO, opt } from "../lib/args.mjs";
import { HOSTED, listenPort } from "../lib/mode.mjs";
import { HOME } from "../lib/paths.mjs";

const SCHEMA = "alta.device-access/0.1";
export const accessPath = (home = HOME) => join(home, ".local/state/alta/device-access.json");

/** An https origin with a real host name, as a browser writes it; anything else is null. */
export function deviceOrigin(value) {
  try {
    const u = new URL(String(value ?? ""));
    return u.protocol === "https:" && u.origin === value && u.hostname.includes(".") && !/^[\d.]+$/.test(u.hostname) ? u.origin : null;
  } catch { return null; }
}

const GIVEN = opt("--device-origin", process.env.ALTA_DEVICE_ORIGIN);
export const deviceProblems = () => (GIVEN && !deviceOrigin(GIVEN) ? ["--device-origin must be an https origin, such as https://mac.example.ts.net"] : []);
/** Was the address given at the start? The page then neither turns it on nor off. */
export const originGiven = !!GIVEN;

let kept;
function read() {
  if (kept !== undefined) return kept;
  kept = null;
  try {
    const d = JSON.parse(readFileSync(accessPath(), "utf8"));
    if (d?.schema === SCHEMA && deviceOrigin(d.origin) && Number.isInteger(d.port)) kept = { origin: d.origin, port: d.port };
  } catch { /* none, or not readable: no device comes */ }
  return kept;
}
/** The address now, or null: none, a malformed one, a demo server, a hosted one, or one kept for another port. */
export function originNow() {
  if (DEMO || HOSTED) return null;
  if (GIVEN) return deviceOrigin(GIVEN);
  const k = read();
  return k && k.port === listenPort() ? k.origin : null;
}
/** Keeps the address (null forgets it). */
export function keepAccess(origin, port) {
  const path = accessPath();
  if (origin === null) rmSync(path, { force: true });
  else {
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    const tmp = `${path}.${randomBytes(3).toString("hex")}`;
    writeFileSync(tmp, JSON.stringify({ schema: SCHEMA, origin, port }) + "\n", { mode: 0o600 });
    renameSync(tmp, path);
  }
  kept = origin === null ? null : { origin, port };
}

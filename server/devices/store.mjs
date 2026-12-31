// The devices paired with this server (alta-devices-0.1, RFC 0098): each has a token of its own, which the owner can
// withdraw alone. The file holds a digest of each token, never the token, and lives with the machine's state:
//
//   devicesPath(home)   ~/.local/state/alta/devices.json   { schema, devices: [{ id, name, platform, digest, at }] }, mode 600
//
// A pairing is a code shown once by the owner's page: 24 random bytes, one use, five minutes, kept in memory only (a
// server that restarts forgets it). A file that cannot be read pairs nobody: it is never replaced by an empty one.

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { HOME } from "../lib/paths.mjs";

export const SCHEMA = "alta.devices/0.1";
export const PAIRING_MS = 5 * 60_000;
export const MAX_PAIRINGS = 5;
export const MAX_DEVICES = 32;
export const PLATFORMS = Object.freeze(["android", "ios", "web", "desktop"]);
export const devicesPath = (home = HOME) => join(home, ".local/state/alta/devices.json");

const digestOf = secret => createHash("sha256").update(secret).digest();
/** A device's name: one line of 1 to 60 characters, no control character. */
export const nameOk = n => typeof n === "string" && n.trim() === n && n.length >= 1 && n.length <= 60 && !/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/.test(n);
const refuse = (status, error) => Object.assign(new Error(error), { status });
const rowOk = d => d && typeof d === "object" && /^d-[0-9a-f]{16}$/.test(d.id) && nameOk(d.name) && PLATFORMS.includes(d.platform) && /^[0-9a-f]{64}$/.test(d.digest) && typeof d.at === "string";
const publicOf = ({ id, name, platform, at }) => ({ id, name, platform, at });

export function deviceStore({ home = HOME, now = Date.now } = {}) {
  const path = devicesPath(home);
  const pairings = new Map(); // hex digest of the code -> when it ends

  function read() {
    let text;
    try { text = readFileSync(path, "utf8"); } catch (e) { if (e?.code === "ENOENT") return []; throw refuse(500, "devices: the file cannot be read"); }
    let doc;
    try { doc = JSON.parse(text); } catch { doc = null; }
    if (doc?.schema !== SCHEMA || !Array.isArray(doc.devices) || !doc.devices.every(rowOk)) throw refuse(500, "devices: the file cannot be read");
    return doc.devices;
  }
  function write(devices) {
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    const tmp = `${path}.${randomBytes(3).toString("hex")}`;
    writeFileSync(tmp, JSON.stringify({ schema: SCHEMA, devices }) + "\n", { mode: 0o600 });
    renameSync(tmp, path);
  }
  const sweep = () => { for (const [k, end] of pairings) if (end <= now()) pairings.delete(k); };

  return {
    list: () => read().map(publicOf),
    /** A new code. The oldest one gives way when too many wait. */
    open() {
      sweep();
      while (pairings.size >= MAX_PAIRINGS) pairings.delete(pairings.keys().next().value);
      const code = randomBytes(24).toString("base64url"), end = now() + PAIRING_MS;
      pairings.set(digestOf(code).toString("hex"), end);
      return { code, expiresAt: new Date(end).toISOString() };
    },
    /** Exchanges a code for a token, once. The token is in this answer only. */
    pair({ code, name, platform }) {
      if (!nameOk(name)) throw refuse(400, "name: one line of 1 to 60 characters");
      if (!PLATFORMS.includes(platform)) throw refuse(400, `platform: ${PLATFORMS.join(", ")}`);
      sweep();
      const key = typeof code === "string" ? digestOf(code).toString("hex") : "";
      if (!pairings.has(key)) throw refuse(403, "code");
      const devices = read();
      if (devices.length >= MAX_DEVICES) throw refuse(409, "too many devices");
      const token = randomBytes(32).toString("base64url");
      const row = { id: `d-${randomBytes(8).toString("hex")}`, name, platform, digest: digestOf(token).toString("hex"), at: new Date(now()).toISOString() };
      write([...devices, row]);
      pairings.delete(key);
      return { device: publicOf(row), token };
    },
    /** The device a token belongs to, or null. Read from the file each time: a withdrawn device is out at once. */
    who(token) {
      if (typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
      const got = digestOf(token);
      let found = null;
      for (const d of read()) if (timingSafeEqual(got, Buffer.from(d.digest, "hex"))) found = d;
      return found && publicOf(found);
    },
    revoke(id) {
      const devices = read(), left = devices.filter(d => d.id !== id);
      if (left.length === devices.length) return false;
      write(left);
      return true;
    },
  };
}

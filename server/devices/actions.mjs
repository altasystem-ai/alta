// An action a device asks for runs once (alta-devices-0.1 §6, RFC 0098). The device makes a key for each press and sends
// it again as long as it has no answer; the machine keeps the key before it acts, then the answer:
//
//   ~/.local/state/alta/device-actions/<device id>/<sha256 of the key>.json   { at, digest, state, answer? }, mode 600
//
// The same key again gives the same answer and does nothing. The same key with something else in it is refused. A key
// kept with no answer (the machine stopped while it acted) is never tried again: the answer says `ToCheck`. Kept 30
// days: a key older than that is not known any more, so a device gives up a press well before (§6).

import { createHash } from "node:crypto";
import { closeSync, fsyncSync, mkdirSync, openSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeSync } from "node:fs";
import { join } from "node:path";
import { HOME } from "../lib/paths.mjs";

export const KEY = /^[A-Za-z0-9_-]{22,64}$/;
export const KEPT_MS = 30 * 24 * 3600_000;
export const actionsDir = (home = HOME) => join(home, ".local/state/alta/device-actions");
const sha = s => createHash("sha256").update(s).digest("hex");
/** The same value gives the same text, whatever the order of its keys. */
const canon = v => (Array.isArray(v) ? `[${v.map(canon).join(",")}]` : v && typeof v === "object" ? `{${Object.keys(v).sort().map(k => `${JSON.stringify(k)}:${canon(v[k])}`).join(",")}}` : JSON.stringify(v) ?? "null");

function put(path, value, flag) {
  const fd = openSync(path, flag, 0o600);
  try { writeSync(fd, JSON.stringify(value) + "\n"); fsyncSync(fd); } finally { closeSync(fd); }
}

export function actionLedger({ home = HOME, now = Date.now } = {}) {
  const running = new Map(); // path -> the answer being made
  const toCheck = { status: 409, body: { error: "the machine stopped while it did this: to check", reason: "ToCheck" } };

  function sweep(dir) {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f);
      try { if (!running.has(p) && now() - statSync(p).mtimeMs > KEPT_MS) rmSync(p, { force: true }); } catch { /* gone already */ }
    }
  }
  return {
    /** Runs `act` for this device and key, once. `act` returns `{ status, body }`. */
    async once(deviceId, key, asked, act) {
      if (typeof key !== "string" || !KEY.test(key)) return { status: 400, body: { error: "key: 22 to 64 letters, digits, - or _" } };
      const dir = join(actionsDir(home), deviceId), path = join(dir, `${sha(key)}.json`), digest = sha(canon(asked));
      mkdirSync(dir, { recursive: true, mode: 0o700 });
      const claim = { at: new Date(now()).toISOString(), digest, state: "started" };
      try { put(path, claim, "wx"); } catch (e) {
        if (e?.code !== "EEXIST") throw e;
        let was = null;
        try { was = JSON.parse(readFileSync(path, "utf8")); } catch { /* cut while written: nothing says it was done */ }
        if (!was) return running.get(path) ?? toCheck;
        if (was.digest !== digest) return { status: 422, body: { error: "this key was used for something else", reason: "KeyReused" } };
        return was.state === "done" ? was.answer : running.get(path) ?? toCheck;
      }
      const made = (async () => {
        const answer = await act();
        const tmp = `${path}.tmp`;
        put(tmp, { ...claim, state: "done", answer }, "w");
        renameSync(tmp, path);
        return answer;
      })().catch(() => toCheck);
      running.set(path, made);
      try { return await made; } finally { running.delete(path); try { sweep(dir); } catch { /* the next one sweeps */ } }
    },
  };
}

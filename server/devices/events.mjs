// The events a paired device follows (alta-devices-0.1 §5, RFC 0098): a numbered log on the machine, so that a phone
// that was away takes up where it stopped.
//
//   ~/.local/state/alta/device-events.jsonl   { log } on the first line, then { n, at, type, data }, mode 600
//
// An event's id is `<log>-<n>`. `after(id)` gives what came next, or null when it cannot say so without a gap (another
// log, a number no longer kept, a number not reached yet): the device then reads everything again. Events are kept 30
// days, 10,000 at most. The types are a closed list, in code. A line cut by a crash is dropped with what follows it,
// and the log takes a new name: a number is never given twice.

import { randomBytes } from "node:crypto";
import { appendFileSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { HOME } from "../lib/paths.mjs";

export const KEPT_MS = 30 * 24 * 3600_000;
export const MAX_EVENTS = 10_000;
export const TYPES = Object.freeze(["device.paired", "device.revoked", "decisions.changed"]);
export const eventsPath = (home = HOME) => join(home, ".local/state/alta/device-events.jsonl");

export function eventLog({ home = HOME, now = Date.now, max = MAX_EVENTS } = {}) {
  const path = eventsPath(home), listeners = new Set();
  let log = "", events = [], last = 0, loaded = false;

  function rewrite() {
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    const tmp = `${path}.${randomBytes(3).toString("hex")}`;
    writeFileSync(tmp, [{ log, last }, ...events].map(e => JSON.stringify(e) + "\n").join(""), { mode: 0o600 });
    renameSync(tmp, path);
  }
  function load() {
    if (loaded) return;
    let text = null;
    try { text = readFileSync(path, "utf8"); } catch (e) { if (e?.code !== "ENOENT") throw e; }
    let whole = text !== null && text.endsWith("\n");
    const kept = [];
    let head = null;
    for (const line of (text ?? "").split("\n").slice(0, -1)) {
      let v; try { v = JSON.parse(line); } catch { whole = false; break; }
      if (!head) {
        if (!/^[0-9a-f]{12}$/.test(v?.log) || !Number.isSafeInteger(v.last)) { whole = false; break; }
        head = v; continue;
      }
      if (!Number.isSafeInteger(v?.n) || (kept.length && v.n !== kept.at(-1).n + 1) || typeof v.at !== "string" || !TYPES.includes(v.type)) { whole = false; break; }
      kept.push(v);
    }
    if (!head) whole = false;
    events = kept;
    last = Math.max(head?.last ?? 0, kept.at(-1)?.n ?? 0);
    log = whole ? head.log : randomBytes(6).toString("hex");
    if (!whole) rewrite();
    loaded = true;
  }
  function trim() {
    const from = now() - KEPT_MS;
    let cut = 0;
    while (cut < events.length && Date.parse(events[cut].at) < from) cut++;
    // Past the limit a tenth goes at once, so that the file is not written again at each event.
    if (events.length - cut > max) cut = events.length - Math.floor(max * 0.9);
    if (cut) { events = events.slice(cut); rewrite(); }
  }
  const idOf = n => `${log}-${n}`;
  const publicOf = e => ({ id: idOf(e.n), at: e.at, type: e.type, data: e.data });

  return {
    /** Keeps an event, then tells who listens. */
    say(type, data = {}) {
      if (!TYPES.includes(type)) throw new Error(`devices: no event ${type}`);
      load();
      const e = { n: last + 1, at: new Date(now()).toISOString(), type, data };
      appendFileSync(path, JSON.stringify(e) + "\n", { mode: 0o600 });
      last = e.n; events.push(e); trim();
      const out = publicOf(e);
      for (const f of [...listeners]) { try { f(out); } catch { listeners.delete(f); } }
      return out;
    },
    /** The id a device that reads everything now takes up from. */
    here() { load(); return idOf(last); },
    /** What came after `id`, or null when there may be a gap. */
    after(id) {
      load(); trim();
      const m = /^([0-9a-f]{12})-(\d{1,15})$/.exec(String(id ?? ""));
      if (!m || m[1] !== log) return null;
      const n = Number(m[2]), first = events[0]?.n ?? last + 1;
      if (n > last || n < first - 1) return null;
      return events.filter(e => e.n > n).map(publicOf);
    },
    listen(f) { listeners.add(f); return () => listeners.delete(f); },
  };
}

export const BEAT_MS = 25_000;
export const MAX_STREAMS = 4;
const MAX_WAITING = 1024 * 1024;

/**
 * The streams open now (Server-Sent Events). `open` first sends `reset` with the id to take up from when the device
 * gave no id or one with a gap, else what it missed. A withdrawn device's streams end at once; a device that no longer
 * reads is cut, and takes up later.
 */
export function eventStreams(log, { beatMs = BEAT_MS } = {}) {
  const open = new Map(); // device id -> Set of ends
  return {
    open(req, res, deviceId, from) {
      const mine = open.get(deviceId) ?? new Set();
      if (mine.size >= MAX_STREAMS) mine.values().next().value();
      const missed = log.after(from), here = log.here();
      res.writeHead(200, { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff", "X-Accel-Buffering": "no" });
      const put = text => { res.write(text); if (res.writableLength > MAX_WAITING) end(true); };
      const one = e => put(`id: ${e.id}\nevent: ${e.type}\ndata: ${JSON.stringify({ at: e.at, ...e.data })}\n\n`);
      const beat = setInterval(() => put(": beat\n\n"), beatMs);
      beat.unref?.();
      let off = () => {};
      let ended = false;
      function end(cut = false) {
        if (ended) return;
        ended = true;
        clearInterval(beat); off(); mine.delete(end);
        if (!mine.size && open.get(deviceId) === mine) open.delete(deviceId);
        if (cut) res.destroy(); else res.end();
      }
      mine.add(end); open.set(deviceId, mine);
      res.on("close", () => end()); res.on("error", () => end(true));
      if (missed === null) put(`id: ${here}\nevent: reset\ndata: {}\n\n`);
      else for (const e of missed) { if (ended) return; one(e); }
      if (!ended) off = log.listen(one);
    },
    close(deviceId) { for (const end of [...(open.get(deviceId) ?? [])]) end(); },
    count: deviceId => open.get(deviceId)?.size ?? 0,
  };
}

// The plugin's own folder in OpenClaw's home, `<state>/alta/` (mode 700, files 600):
//
//   events.jsonl     the facts, one per line, newest last, each with a number that only grows (`seq`); turned over at
//                    1 MB (events.1.jsonl, one older file kept)
//   limits.json      Alta's caps (cap.mjs), written by the adapter
//   link.json        the plugin loaded in the Gateway now: { version, pid, at }
//
// The adapter reads the first and the last, and writes the second. A write that fails never reaches OpenClaw's turn.

import { appendFileSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const MAX = 1024 * 1024;

export function spool(state) {
  const dir = join(state, "alta"), at = f => join(dir, f);
  let last = 0, limits = { key: "", value: null };
  const ready = () => mkdirSync(dir, { recursive: true, mode: 0o700 });
  const read = f => { try { return readFileSync(at(f), "utf8").split("\n").filter(Boolean).flatMap(l => { try { return [JSON.parse(l)]; } catch { return []; } }); } catch { return []; } };
  return {
    /** Writes one fact down; returns its number, or null when it could not be written. */
    add(fact, now = Date.now()) {
      last = Math.max(last + 1, now * 1000);
      try {
        ready();
        try { if (statSync(at("events.jsonl")).size > MAX) renameSync(at("events.jsonl"), at("events.1.jsonl")); } catch { /* no file yet */ }
        appendFileSync(at("events.jsonl"), JSON.stringify({ seq: last, at: now, ...fact }) + "\n", { mode: 0o600 });
        return last;
      } catch { return null; }
    },
    /** The facts still kept, oldest first. */
    all: () => [...read("events.1.jsonl"), ...read("events.jsonl")],
    /** Alta's limits, read again only when the file changed. */
    limits() {
      try {
        const s = statSync(at("limits.json")), key = `${s.mtimeMs}:${s.size}:${s.ino}`;
        if (key !== limits.key) limits = { key, value: JSON.parse(readFileSync(at("limits.json"), "utf8")) };
      } catch { limits = { key: "", value: null }; }
      return limits.value;
    },
    linked(version) { try { ready(); writeFileSync(at("link.json"), JSON.stringify({ version, pid: process.pid, at: new Date().toISOString() }) + "\n", { mode: 0o600 }); } catch { /* the check says it is not linked */ } },
  };
}

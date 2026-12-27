// The plugin's own folder in OpenClaw's home, `<state>/alta/` (mode 700, files 600):
//
//   events.jsonl     the facts, one per line, newest last, each with a number that only grows (`seq`); turned over at
//                    1 MB (events.1.jsonl, one older file kept)
//   limits.json      Alta's caps (cap.mjs), written by the adapter
//   alerts.json      the owner's modes for the days ahead (alerts.mjs), written by the adapter
//   quiet.jsonl      what left without a sound, with its words, for the engine and the brief; turned over the same way
//   link.json        the plugin loaded in the Gateway now: { version, pid, at }
//
// The adapter reads the facts, what left without a sound and the last, and writes the two others. A write that fails never reaches OpenClaw's turn.

import { appendFileSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const MAX = 1024 * 1024;

export function spool(state) {
  const dir = join(state, "alta"), at = f => join(dir, f);
  let last = 0;
  const ready = () => mkdirSync(dir, { recursive: true, mode: 0o700 });
  const read = f => { try { return readFileSync(at(f), "utf8").split("\n").filter(Boolean).flatMap(l => { try { return [JSON.parse(l)]; } catch { return []; } }); } catch { return []; } };
  /** A line at the end of a file kept in two parts, with its number; null when it could not be written. */
  const append = (name, line, now) => {
    last = Math.max(last + 1, now * 1000);
    try {
      ready();
      try { if (statSync(at(`${name}.jsonl`)).size > MAX) renameSync(at(`${name}.jsonl`), at(`${name}.1.jsonl`)); } catch { /* no file yet */ }
      appendFileSync(at(`${name}.jsonl`), JSON.stringify({ seq: last, at: now, ...line }) + "\n", { mode: 0o600 });
      return last;
    } catch { return null; }
  };
  /** A file Alta writes, read again only when it changed. */
  const given = name => {
    let kept = { key: "", value: null };
    return () => {
      try {
        const s = statSync(at(name)), key = `${s.mtimeMs}:${s.size}:${s.ino}`;
        if (key !== kept.key) kept = { key, value: JSON.parse(readFileSync(at(name), "utf8")) };
      } catch { kept = { key: "", value: null }; }
      return kept.value;
    };
  };
  return {
    /** Writes one fact down; returns its number, or null when it could not be written. */
    add: (fact, now = Date.now()) => append("events", fact, now),
    /** Writes down a message that leaves without a sound. */
    quiet: (message, now = Date.now()) => append("quiet", message, now),
    /** The facts still kept, oldest first. */
    all: () => [...read("events.1.jsonl"), ...read("events.jsonl")],
    /** Alta's limits. */
    limits: given("limits.json"),
    /** The owner's modes for the days ahead. */
    plan: given("alerts.json"),
    linked(version) { try { ready(); writeFileSync(at("link.json"), JSON.stringify({ version, pid: process.pid, at: new Date().toISOString() }) + "\n", { mode: 0o600 }); } catch { /* the check says it is not linked */ } },
  };
}

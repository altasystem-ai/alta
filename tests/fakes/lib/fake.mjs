// Shared by the fake programs of the tests: one line per call in a journal (calls.jsonl), delays and failures set by
// environment variables. The journal holds the program, its argv and the size of stdin, never stdin itself.
//
//   FAKE_LOG                    journal file (default: $ALTA_USER_HOME/calls.jsonl when ALTA_USER_HOME is set, else none)
//   FAKE_<BIN>_DELAY_MS         delay of every command of this program (BIN: OPENCLAW, CLAUDE, BREW…)
//   FAKE_<BIN>_<CMD>_DELAY_MS   delay of one command (CMD: AGENT, CONFIG, SKILLS…)
//   FAKE_<BIN>_FAIL             comma list of commands that fail (exit 1), or "all"

import { appendFileSync } from "node:fs";
import { join } from "node:path";

const up = s => s.toUpperCase().replace(/[^A-Z0-9]/g, "_");

export async function readStdin() {
  if (process.stdin.isTTY) return "";
  const parts = [];
  for await (const c of process.stdin) parts.push(c);
  return Buffer.concat(parts).toString("utf8");
}

export function logCall(bin, argv, extra = {}) {
  const file = process.env.FAKE_LOG ?? (process.env.ALTA_USER_HOME ? join(process.env.ALTA_USER_HOME, "calls.jsonl") : null);
  if (file) appendFileSync(file, JSON.stringify({ at: new Date().toISOString(), bin, argv, ...extra }) + "\n");
}

export const delayOf = (bin, cmd) => Number(process.env[`FAKE_${up(bin)}_${up(cmd)}_DELAY_MS`] ?? process.env[`FAKE_${up(bin)}_DELAY_MS`] ?? 0);
export function fails(bin, cmd) {
  const list = String(process.env[`FAKE_${up(bin)}_FAIL`] ?? "").split(",").map(s => s.trim()).filter(Boolean);
  return list.includes("all") || list.includes(cmd);
}
export const sleep = ms => new Promise(r => setTimeout(r, ms));

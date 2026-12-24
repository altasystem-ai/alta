// Who is paired on each channel (RFC 0041): the address of the person whose pairing code the owner approved, as the
// runtime's verb `bind { kind: "channel", args: { code } }` answered it (`who`, alta-runtime §3). Alta keeps it, never
// the runtime: the runtime is told where to send the messages no conversation asked for (`runtime.bind` of a system
// chart's channel need with `primary`), and a runtime changed later is told the same. Not a secret, but the owner's own
// identity on the channel: one file of the machine's state, mode 600, never in the machine's document, a log, the run
// journal or an answer to the page.
//
//   pairedPath(home)            ~/.local/state/alta/paired.json   { <channel>: { who, at, group? } }
//   keepPaired(channel, who)    after an approved pairing
//   whoOn(channel)              the address kept, or undefined
//   keepGroup(channel, chat)    the owner's own group on that channel (channel.topics), beside who is paired: `group`
//   groupOn(channel)            its id, or undefined

import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { randomBytes } from "node:crypto";
import { HOME } from "./paths.mjs";

export const pairedPath = (home = HOME) => join(home, ".local/state/alta/paired.json");
/** A channel's address as runtimes write it: a user id, a phone number, `user:<id>`; never a space or a control character. */
export const WHO = /^[A-Za-z0-9+:@._-]{1,128}$/;
const CHANNEL = /^[a-z][a-z0-9-]{0,31}$/;

const GROUP = /^-?[A-Za-z0-9:._-]{1,128}$/;

function read(home) {
  try { const d = JSON.parse(readFileSync(pairedPath(home), "utf8")); return d && typeof d === "object" && !Array.isArray(d) ? d : {}; } catch { return {}; }
}

export function whoOn(channel, home = HOME) {
  const w = read(home)[channel]?.who;
  return typeof w === "string" && WHO.test(w) ? w : undefined;
}

export function groupOn(channel, home = HOME) {
  const g = read(home)[channel]?.group;
  return typeof g === "string" && GROUP.test(g) ? g : undefined;
}

function write(home, doc) {
  const path = pairedPath(home);
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const tmp = `${path}.${randomBytes(3).toString("hex")}`;
  writeFileSync(tmp, JSON.stringify(doc) + "\n", { mode: 0o600 });
  renameSync(tmp, path);
}

/** Keeps who is paired on a channel; the last pairing wins, and somebody else's group is not kept. Returns false (nothing written) for a malformed value. */
export function keepPaired(channel, who, { home = HOME, now = new Date() } = {}) {
  if (!CHANNEL.test(String(channel)) || typeof who !== "string" || !WHO.test(who)) return false;
  const was = read(home), group = was[channel]?.who === who ? was[channel].group : undefined;
  write(home, { ...was, [channel]: { who, at: now.toISOString(), ...(group ? { group } : {}) } });
  return true;
}

/** Keeps the owner's group on a channel, or forgets it (null). Nothing when nobody is paired there. */
export function keepGroup(channel, chat, { home = HOME } = {}) {
  const was = read(home);
  if (!was[channel]?.who || (chat !== null && !GROUP.test(String(chat)))) return false;
  const { group: _g, ...rest } = was[channel];
  write(home, { ...was, [channel]: { ...rest, ...(chat ? { group: String(chat) } : {}) } });
  return true;
}

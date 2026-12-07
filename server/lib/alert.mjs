// The owner's alert channel (alta-chart §13, "Telling"; RFC 0004 §5h): ~/.config/alta/alert.json, mode 600, what the
// engine's sender `pulse.py tell` reads to tell the owner with no runtime (direct HTTPS). Its shape is pulse.py's
// (`load_alert`, the same rules here):
//
//   { "channel": "telegram-bot" | "ntfy",
//     "telegram-bot": { "chat_id": "<chat>", "thread_id"?: "<topic>", "token_source": "<scheme>:<ref>" },
//     "ntfy": { "server"?: "https://…", "topic": "<topic>", "token_source"?: "<scheme>:<ref>" } }
//
// It never holds a token: `token_source` says where the token is kept (`keychain:<service>/<account>`, the login
// keychain on macOS, the Secret Service on Linux; `file:<path>` mode 600; `env:<NAME>`), resolved by pulse.py at send
// time only. The chart `alta-os` writes it from the binding of its need `alert` (executor `alert.connect`).
//
// This module reads the channel and whether the file is usable; it never returns the destination (a chat id, a topic)
// nor a token reference's value beyond its scheme. Pure reading, no program run.

import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { dirname, join } from "node:path";
import { HOME } from "./paths.mjs";

/** The channels pulse.py can send to (its SENDERS). */
export const ALERT_CHANNELS = ["telegram-bot", "ntfy"];
export const alertPath = (home = HOME) => join(home, ".config", "alta", "alert.json");

/**
 * The alert channel of a home: `{ channel: "telegram-bot" | "ntfy" | null, problem?: string }`. `channel` null and no
 * problem: there is no alert.json (no alert channel). A problem (not mode 600, unreadable, an unknown channel, an
 * inline token, a field missing): the file is there but pulse.py would refuse it; `channel` is what it names, if any.
 */
export function readAlert(home = HOME) {
  const p = alertPath(home);
  if (!existsSync(p)) return { channel: null };
  let mode;
  try { mode = statSync(p).mode & 0o777; } catch { return { channel: null, problem: "unreadable" }; }
  if (mode & 0o077) return { channel: null, problem: `mode ${mode.toString(8)}, must be 600` };
  let conf;
  try { conf = JSON.parse(readFileSync(p, "utf8")); } catch { return { channel: null, problem: "unreadable" }; }
  if (!conf || typeof conf !== "object" || Array.isArray(conf)) return { channel: null, problem: "unreadable" };
  const ch = conf.channel ?? "telegram-bot";
  if (!ALERT_CHANNELS.includes(ch)) return { channel: null, problem: "unknown channel" };
  const sub = conf[ch] && typeof conf[ch] === "object" ? conf[ch] : {};
  if ("token" in sub) return { channel: ch, problem: "inline token not allowed, use token_source" };
  if (ch === "telegram-bot" && (!sub.chat_id || !sub.token_source)) return { channel: ch, problem: "telegram-bot needs chat_id and token_source" };
  if (ch === "ntfy" && !sub.topic) return { channel: ch, problem: "ntfy needs a topic" };
  return { channel: ch };
}

/** Writes a home's alert.json (mode 600, atomically, its folder 700). The caller never puts a token in `conf`. */
export function writeAlert(conf, home = HOME) {
  const p = alertPath(home);
  mkdirSync(dirname(p), { recursive: true, mode: 0o700 });
  const tmp = `${p}.${randomBytes(3).toString("hex")}`;
  writeFileSync(tmp, JSON.stringify(conf, null, 2) + "\n", { mode: 0o600 });
  renameSync(tmp, p);
  return p;
}

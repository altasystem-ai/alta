// The server's side of telemetry (docs/oss/TELEMETRY.md): off until the owner answers, through the shared module
// core/telemetry/telemetry.ts (the only network code of telemetry). Fire and forget: a count never delays or fails
// what the owner asked for.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { core } from "./core.mjs";
import { HOME } from "./paths.mjs";

const T = await core("telemetry/telemetry.ts");
const PKG = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "package.json");
const VERSION = (() => { try { return String(JSON.parse(readFileSync(PKG, "utf8")).version ?? "unknown"); } catch { return "unknown"; } })();
/** The server's home is the one of its paths (ALTA_USER_HOME in tests). */
const env = () => ({ ...process.env, ALTA_HOME: HOME });

/** Events the page may report itself (the game's own count); the others come from the server's own work. */
export const PAGE_EVENTS = ["quest.completed"];
/** What a finished run counts: the base install and the Alta OS install. */
export const RUN_EVENTS = { "setup.base": "install.completed", "setup.alta-os": "install.completed" };

export const telemetryStatus = () => {
  const s = T.status(env());
  return { answered: !!s.answer, answer: s.answer ?? null, enabled: s.enabled, reason: s.reason };
};
export const setTelemetry = answer => { T.writeAnswer(answer, env()); return telemetryStatus(); };

/** Counts one event if telemetry is on. Returns the promise (tests await it); callers do not wait. Never throws. */
export function count(event, props = {}) {
  return Promise.resolve().then(() => T.track(event, props, { app: "server", version: VERSION, env: env() })).catch(() => ({ sent: false, reason: "failed" }));
}

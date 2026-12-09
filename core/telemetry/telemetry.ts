// Telemetry (docs/oss/TELEMETRY.md): opt-in, off until the person answers, minimal. The only network code of the CLI
// and the server that is not a command the person typed. Shared by `alta` (bundled) and the server (type stripping):
// erasable TypeScript only. The one module of core/ that uses Node (fs, fetch): the packages leave it out of their
// type checks (packages/*/tsconfig*.json), and none of them imports it.
//
// Nothing is sent unless ALL of these hold:
//   - the person answered "yes" (`alta telemetry on`, an app's question or its setting); no answer = off;
//   - DO_NOT_TRACK is not set (any value but "", "0" or "false" turns telemetry off, whatever the answer);
//   - a project key is configured: ALTA_TELEMETRY_KEY, or `projectKey` in ~/.config/alta/telemetry.json. No key is
//     committed anywhere; without one, this module sends nothing;
//   - the event is in the closed list below, with only its allowed properties.
//
// The payload holds: a random install id (made when the person says yes, dropped when they say no), the app ("cli",
// "server"), its version, the OS family, the event, and for chart.installed the chart's locality. Never a chart id,
// an id of an app's content, a path, a name, a prompt, a secret, an address or the machine's name. PostHog is told not to look up
// the address ($geoip_disable) and not to build a person profile; the project must also discard client IPs.

import { randomUUID } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

export const TELEMETRY_SCHEMA = "alta.telemetry/0.1";
/** PostHog's EU cloud. ALTA_TELEMETRY_HOST replaces it (https only; http://127.0.0.1 only with ALTA_TEST_HTTP=1). */
export const DEFAULT_HOST = "https://eu.i.posthog.com";
export const CAPTURE_PATH = "/i/v0/e/";
export const TIMEOUT_MS = 3000;

/** The closed list of events, and the properties each may carry with their allowed values. */
export const TELEMETRY_EVENTS: Record<string, Record<string, readonly string[]>> = {
  "install.completed": {},
  "quest.completed": {},
  "chart.installed": { locality: ["local", "local-first", "cloud"] },
};
export const APPS = ["cli", "server"] as const;
/** Every key a payload's properties may hold: the base fields, the events' own fields, PostHog's two switches. */
export const ALLOWED_PROPERTIES = ["app", "version", "os", "locality", "$geoip_disable", "$process_person_profile"];

export type Env = Record<string, string | undefined>;
export type Answer = "yes" | "no";
export interface TelemetryState { schema: string; answer?: Answer; installId?: string; answeredAt?: string; projectKey?: string }
export type Reason = "sent" | "not-answered" | "off" | "do-not-track" | "no-key" | "bad-host" | "unknown-event" | "failed";
export interface Status { enabled: boolean; answer?: Answer; reason: Reason; host: string; file: string }

const home = (env: Env) => env.ALTA_HOME || env.ALTA_USER_HOME || env.HOME || homedir();
export const telemetryFile = (env: Env = process.env) => join(home(env), ".config", "alta", "telemetry.json");

export function readState(env: Env = process.env): TelemetryState {
  try {
    const s = JSON.parse(readFileSync(telemetryFile(env), "utf8"));
    if (!s || typeof s !== "object") return { schema: TELEMETRY_SCHEMA };
    const out: TelemetryState = { schema: TELEMETRY_SCHEMA };
    if (s.answer === "yes" || s.answer === "no") out.answer = s.answer;
    if (typeof s.installId === "string" && /^[0-9a-f-]{36}$/.test(s.installId)) out.installId = s.installId;
    if (typeof s.answeredAt === "string") out.answeredAt = s.answeredAt;
    if (typeof s.projectKey === "string" && /^[A-Za-z0-9_-]{8,128}$/.test(s.projectKey)) out.projectKey = s.projectKey;
    return out;
  } catch { return { schema: TELEMETRY_SCHEMA }; }
}

/** Records the person's answer. "yes" makes an install id if none; "no" drops it (no identifier is kept). */
export function writeAnswer(answer: Answer, env: Env = process.env, now = new Date()): TelemetryState {
  const prev = readState(env);
  const next: TelemetryState = { schema: TELEMETRY_SCHEMA, answer, answeredAt: now.toISOString() };
  if (answer === "yes") next.installId = prev.installId ?? randomUUID();
  if (prev.projectKey) next.projectKey = prev.projectKey;
  const f = telemetryFile(env);
  mkdirSync(dirname(f), { recursive: true });
  const tmp = `${f}.tmp-${process.pid}`;
  writeFileSync(tmp, JSON.stringify(next, null, 2) + "\n", { mode: 0o600 });
  renameSync(tmp, f);
  try { chmodSync(f, 0o600); } catch {}
  return next;
}

export const answered = (env: Env = process.env) => existsSync(telemetryFile(env)) && readState(env).answer !== undefined;

/** DO_NOT_TRACK=1 (https://consoledonottrack.com): any value but "", "0" or "false" turns telemetry off. */
export function doNotTrack(env: Env = process.env): boolean {
  const v = (env.DO_NOT_TRACK ?? "").trim().toLowerCase();
  return v !== "" && v !== "0" && v !== "false";
}

export function hostOf(env: Env = process.env): string | null {
  const h = env.ALTA_TELEMETRY_HOST || DEFAULT_HOST;
  let u: URL;
  try { u = new URL(h); } catch { return null; }
  if (u.username || u.password || u.search || u.hash) return null;
  if (u.protocol === "https:") return u.origin;
  if (u.protocol === "http:" && u.hostname === "127.0.0.1" && env.ALTA_TEST_HTTP === "1") return u.origin;
  return null;
}

const keyOf = (env: Env, s: TelemetryState) => {
  const k = env.ALTA_TELEMETRY_KEY;
  return k && /^[A-Za-z0-9_-]{8,128}$/.test(k) ? k : s.projectKey;
};

export function status(env: Env = process.env): Status {
  const s = readState(env);
  const base = { answer: s.answer, host: env.ALTA_TELEMETRY_HOST || DEFAULT_HOST, file: telemetryFile(env) };
  if (doNotTrack(env)) return { ...base, enabled: false, reason: "do-not-track" };
  if (!s.answer) return { ...base, enabled: false, reason: "not-answered" };
  if (s.answer !== "yes" || !s.installId) return { ...base, enabled: false, reason: "off" };
  if (!keyOf(env, s)) return { ...base, enabled: false, reason: "no-key" };
  if (!hostOf(env)) return { ...base, enabled: false, reason: "bad-host" };
  return { ...base, enabled: true, reason: "sent" };
}

export function osFamily(platform: string = process.platform): string {
  return platform === "darwin" ? "macos" : platform === "linux" ? "linux" : platform === "win32" ? "windows" : "other";
}

/** The properties an event may carry: only those of its row, only their allowed values; anything else is dropped. */
export function cleanProps(event: string, props: Record<string, unknown> = {}): Record<string, string> | null {
  const row = TELEMETRY_EVENTS[event];
  if (!row || !Object.prototype.hasOwnProperty.call(TELEMETRY_EVENTS, event)) return null;
  const out: Record<string, string> = {};
  for (const [k, allowed] of Object.entries(row)) {
    const v = props[k];
    if (typeof v === "string" && allowed.includes(v)) out[k] = v;
  }
  return out;
}

export interface Payload {
  api_key: string; event: string; distinct_id: string; timestamp: string;
  properties: Record<string, string | boolean>;
}

/** The exact body that would be sent, or why nothing would be. */
export function payloadFor(event: string, props: Record<string, unknown>, ctx: { app: (typeof APPS)[number]; version: string; env?: Env; now?: Date }):
  { payload: Payload; url: string } | { reason: Reason } {
  const env = ctx.env ?? process.env;
  const st = status(env);
  if (!st.enabled) return { reason: st.reason };
  const clean = cleanProps(event, props);
  if (!clean) return { reason: "unknown-event" };
  const s = readState(env);
  const version = /^[0-9A-Za-z.+-]{1,32}$/.test(ctx.version) ? ctx.version : "unknown";
  const app = APPS.includes(ctx.app) ? ctx.app : "cli";
  return {
    url: hostOf(env) + CAPTURE_PATH,
    payload: {
      api_key: keyOf(env, s)!, event, distinct_id: s.installId!,
      // The day only: no time of day that could match a person's activity.
      timestamp: (ctx.now ?? new Date()).toISOString().slice(0, 10) + "T00:00:00.000Z",
      properties: { app, version, os: osFamily(), ...clean, $geoip_disable: true, $process_person_profile: false },
    },
  };
}

/** Sends one event if telemetry is on. Never throws, never waits more than TIMEOUT_MS, never retries. */
export async function track(event: string, props: Record<string, unknown>, ctx: { app: (typeof APPS)[number]; version: string; env?: Env; now?: Date; fetchImpl?: typeof fetch }):
  Promise<{ sent: boolean; reason: Reason }> {
  const p = payloadFor(event, props, ctx);
  if ("reason" in p) return { sent: false, reason: p.reason };
  try {
    const r = await (ctx.fetchImpl ?? fetch)(p.url, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { "Content-Type": "application/json", "User-Agent": "alta-telemetry" },
      body: JSON.stringify(p.payload),
    });
    return r.ok ? { sent: true, reason: "sent" } : { sent: false, reason: "failed" };
  } catch { return { sent: false, reason: "failed" }; }
}

// Compatibility by operating system: one type and one decision function for steps, charts, an
// app's content and server executors. A value is either the same for every system or given per system (PerOS); a thing says
// which systems it supports (Support); the server describes the machine it runs on (Host).

import type { Text } from "../steps/text";
import type { Measured } from "./resources";

export type OS = "macos" | "linux" | "windows";
export const OSES: readonly OS[] = ["macos", "linux", "windows"];
export type Arch = "arm64" | "x64";
export const ARCHES: readonly Arch[] = ["arm64", "x64"];
export interface Platform { os: OS; arch?: Arch[]; min?: string /* minimal OS version, dotted */ }
/** One value for every system, or one value per system. */
export type PerOS<T> = T | Partial<Record<OS, T>>;
export type Need = "gui" | "audio" | "gpu" | "keychain" | "sudo" | "terminal" | "local-device";
export const NEEDS: readonly Need[] = ["gui", "audio", "gpu", "keychain", "sudo", "terminal", "local-device"];
/** What a machine may be found to hold (closed). `postgres`: a Postgres that is not Alta's own answers on the loopback (RFC 0015). */
export type Found = "postgres";
export const FOUND: readonly Found[] = ["postgres"];
/** What the machine is asked for by name (closed): commands, then models of Ollama. */
export const HOLDS: readonly string[] = ["brew", "node", "python3.13", "ollama", "ffmpeg", "whisper-cli", "restic", "claude", "codex", "qwen3-embedding:0.6b", "qwen3:4b", "qwen3:8b", "qwen3:14b"];
/** What is known of something found, for the words that name it (never a path, a user or a password). `by`: what installed it. */
export interface FoundFacts { port?: number; version?: string; by?: string }
/** Needs a hosted machine can never offer: a thing that has one of them cannot be "ok" when hosted. */
export const LOCAL_ONLY_NEEDS: readonly Need[] = ["keychain", "gui", "audio", "local-device"];

export interface Support {
  /** Not empty; a single element means "only on this system", and is shown as such. */
  platforms: Platform[];
  /** Default: "ok" when linux is listed and needs is empty, else "no". */
  hosted?: "ok" | "limited" | "no";
  needs?: Need[];
  notes?: Partial<Record<OS, Text>>;
}

/** The machine the server runs on, as the server describes it. */
export interface Host {
  os: OS; arch: Arch; version?: string; mode: "local" | "hosted"; has: Need[];
  /** What was found on this machine, read only (closed, `FOUND`): a provider may ask for one (`Provider.found`). Absent: nothing. */
  found?: Found[];
  /** What is known of each thing found: its port, its version, what installed it. Each one absent when it is not known. */
  facts?: Partial<Record<Found, FoundFacts>>;
  /** The programs and local AI models an install line may name that are there already (`HOLDS`): not downloaded again. Absent: unknown. */
  holds?: string[];
  /** The providers something installed here goes with already (`hostHolding`, core/charts/needs.ts): their `resources` are not asked again. */
  kept?: string[];
  /** Hosted only: the trial ("free") or a kept machine ("paid"). Absent: unknown. */
  tier?: "free" | "paid";
  /** The marketing axis this machine was opened from (a closed list, checked by core/axes once it exists). */
  axis?: string;
  /** Hosted: the experiment arm drawn by the control plane (ALTA_ARM), "control" by default. */
  arm?: string;
  /** Hosted: the store item of a store landing (ALTA_ITEM): the machine opens on that item. */
  item?: string;
  /** What the server measured of the machine (core/platform/resources.ts): cores, memory, free disk, GPU. Absent: unknown. */
  machine?: Measured;
}

/**
 * Where a step, a choice or an app's own item applies. Absent = everywhere.
 * `hosted-free` holds only when the tier is known to be "free", `hosted-paid` only when it is "paid": an unknown tier
 * shows neither the trial's text nor the kept machine's.
 */
export type HostCond = "local" | "hosted" | "hosted-free" | "hosted-paid";
export const HOST_CONDS: readonly HostCond[] = ["local", "hosted", "hosted-free", "hosted-paid"];
export const isHostCond = (x: unknown): x is HostCond => (HOST_CONDS as readonly unknown[]).includes(x);

/** Does this condition hold on this host? No host described = local (the 0.1 default host). */
export function onHost(c: HostCond | undefined | null, h: Host | undefined | null): boolean {
  if (c === undefined || c === null) return true;
  const mode = h?.mode ?? "local";
  if (c === "local") return mode === "local";
  if (mode !== "hosted") return false;
  if (c === "hosted") return true;
  if (c === "hosted-free") return h?.tier === "free";
  if (c === "hosted-paid") return h?.tier === "paid";
  return false;
}

/** The reference hosts, shared by the client (?host=), the validators and the tests. */
export type RefHostId = "local" | "hosted-free" | "hosted-paid";
export const REF_HOST_IDS: readonly RefHostId[] = ["local", "hosted-free", "hosted-paid"];
export const REF_HOSTS: Readonly<Record<RefHostId, Host>> = {
  local: { os: "macos", arch: "arm64", mode: "local", has: ["gui", "audio", "keychain", "terminal", "local-device", "sudo"] },
  "hosted-free": { os: "linux", arch: "x64", mode: "hosted", tier: "free", has: [] },
  "hosted-paid": { os: "linux", arch: "x64", mode: "hosted", tier: "paid", has: [] },
};
/** `?host=` values of the demo and the tests: "hosted" is the free tier. */
export function refHost(id: string | null | undefined): Host | undefined {
  if (id === "local" || id === "hosted-free" || id === "hosted-paid") return REF_HOSTS[id];
  if (id === "hosted") return REF_HOSTS["hosted-free"];
  return undefined;
}

export type Unsupported = { ok: false; reason: "os" | "arch" | "version" | "hosted" | "needs"; detail: string };
export type Supported = { ok: true } | Unsupported;

const isOS = (x: unknown): x is OS => (OSES as readonly unknown[]).includes(x);

/** Compares dotted versions: negative when a < b. Missing parts count as 0; non-numeric parts as 0. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split(".").map(n => parseInt(n, 10) || 0), pb = b.split(".").map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

/** The hosted level of a support, with its default. */
export function hostedLevel(s: Support): "ok" | "limited" | "no" {
  if (s.hosted) return s.hosted;
  return s.platforms.some(p => p.os === "linux") && !(s.needs?.length) ? "ok" : "no";
}

/** Can this thing run on this host? No support declared means "everywhere" (0.1 behaviour). */
export function supports(s: Support | undefined | null, h: Host): Supported {
  if (!s) return { ok: true };
  const p = s.platforms.find(x => x.os === h.os);
  if (!p) return { ok: false, reason: "os", detail: `only on ${s.platforms.map(x => x.os).join(", ")}` };
  if (p.arch?.length && !p.arch.includes(h.arch)) return { ok: false, reason: "arch", detail: `only on ${p.arch.join(", ")}` };
  if (p.min && h.version && compareVersions(h.version, p.min) < 0) return { ok: false, reason: "version", detail: `needs ${h.os} ${p.min} or later` };
  if (h.mode === "hosted" && hostedLevel(s) === "no") return { ok: false, reason: "hosted", detail: "not available on a hosted machine" };
  const missing = (s.needs ?? []).filter(n => !h.has.includes(n));
  if (missing.length) return { ok: false, reason: "needs", detail: `needs ${missing.join(", ")}` };
  return { ok: true };
}

/** True when a PerOS value is written as a table by system (and not as one value for all). */
export function isPerOSTable(v: unknown): v is Partial<Record<OS, unknown>> {
  if (!v || typeof v !== "object" || Array.isArray(v)) return false;
  const keys = Object.keys(v);
  return keys.length > 0 && keys.every(isOS);
}

/** The value for this system: the single value, or the one of its row. Generalises command() of 0.1. */
export function pick<T>(v: PerOS<T> | null | undefined, os: OS): T | null {
  if (v === null || v === undefined) return null;
  if (isPerOSTable(v)) return ((v as Partial<Record<OS, T>>)[os] ?? null) as T | null;
  return v as T;
}

/**
 * Problems of a support declaration (empty = valid). `perOS` lists the PerOS values of the same thing (install,
 * verify, scripts…): written as a table, each must cover exactly the declared systems.
 */
export function checkSupport(s: unknown, perOS: Record<string, unknown> = {}): string[] {
  const p: string[] = [];
  const o = s as Support;
  if (!o || typeof o !== "object") return ["support missing"];
  if (!Array.isArray(o.platforms) || !o.platforms.length) return ["support.platforms must not be empty"];
  const seen = new Set<string>();
  for (const pl of o.platforms) {
    if (!isOS(pl?.os)) { p.push(`support.platforms: unknown os ${String(pl?.os)}`); continue; }
    if (seen.has(pl.os)) p.push(`support.platforms: ${pl.os} listed twice`);
    seen.add(pl.os);
    if (pl.arch !== undefined && (!Array.isArray(pl.arch) || !pl.arch.length || pl.arch.some(a => !ARCHES.includes(a)))) p.push(`support.platforms.${pl.os}.arch malformed`);
    if (pl.min !== undefined && !/^\d+(\.\d+){0,3}$/.test(String(pl.min))) p.push(`support.platforms.${pl.os}.min must be a dotted version`);
  }
  if (o.hosted !== undefined && !["ok", "limited", "no"].includes(o.hosted)) p.push(`support.hosted unknown: ${o.hosted}`);
  if (o.needs !== undefined && (!Array.isArray(o.needs) || o.needs.some(n => !NEEDS.includes(n)))) p.push("support.needs: unknown need");
  if (o.hosted === "ok" && (o.needs ?? []).some(n => LOCAL_ONLY_NEEDS.includes(n))) p.push("support.hosted cannot be ok with a local-only need (keychain, gui, audio, local-device)");
  if (o.hosted === "ok" && !seen.has("linux")) p.push("support.hosted cannot be ok without linux");
  if (o.hosted === "limited" && !o.notes?.linux) p.push("support.hosted limited needs notes.linux");
  for (const k of Object.keys(o.notes ?? {})) if (!isOS(k) || !seen.has(k)) p.push(`support.notes.${k}: not a declared system`);
  for (const [name, v] of Object.entries(perOS)) {
    if (!isPerOSTable(v)) continue;
    const keys = Object.keys(v);
    for (const os of seen) if (!keys.includes(os)) p.push(`${name}: missing ${os}`);
    for (const k of keys) if (!seen.has(k)) p.push(`${name}: ${k} is not a declared system`);
  }
  return p;
}

/** The host of a Node process (used by the server and by tests). */
export function hostOf(platform: string, arch: string, mode: "local" | "hosted", has: Need[], version?: string): Host {
  const os: OS = platform === "darwin" ? "macos" : platform === "win32" ? "windows" : "linux";
  return { os, arch: arch === "arm64" ? "arm64" : "x64", mode, has, ...(version ? { version } : {}) };
}

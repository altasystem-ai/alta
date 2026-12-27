// Phones (RFC 0036): a device paired to the runtime whose screen an agent of a flow's step may see and act on, through
// the engine's guards only. Pure: the words of a step's `phone` (alta-flow-0.1 §4), the file of the texts the owner
// agreed (`covers.json`), the lease a step lends its agent (written and removed by the engine, server/phones/lease.mjs),
// and the rules that let one act through or refuse it (`actRefusal`), used by Alta's own MCP server
// (server/alta-mcp/tools/phone.mjs). The protocol names no app and no network: apps are Android package ids a chart
// writes as values.

/** A phone as a step names it: the runtime's id of the device, or its name (as the runtime resolves it). */
export const PHONE_NODE = /^[A-Za-z0-9][A-Za-z0-9 ._:-]{0,63}$/;
/** An Android package id: two words or more, joined by dots (`com.example.app`). */
export const ANDROID_PACKAGE = /^[a-zA-Z][a-zA-Z0-9_]{0,63}(\.[a-zA-Z][a-zA-Z0-9_]{0,63}){1,7}$/;
/** How many apps a step may name; how many acts it lends by default, and at most. */
export const MAX_PHONE_APPS = 8;
export const DEFAULT_PHONE_ACTS = 40;
export const MAX_PHONE_ACTS = 200;
/** The file of a name `covers` reads: the texts the owner agreed, the only ones an act may type. */
export const COVERS_FILE = "covers.json";
export const MAX_COVERS = 20;
export const MAX_COVER_TEXT = 2200;
/** The most nodes of one screen given to an agent. */
export const MAX_SCREEN_NODES = 400;
export const LEASE_FORMAT = "alta.phone-lease/0.1";
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);

/** A key of a list's item that names the phone (`node: { item: "phone" }`): a key of items.json, never `id` or `title`. */
export const ITEM_KEY = /^[a-z][a-zA-Z0-9_-]{0,31}$/;

// ---------------------------------------------------------------- files put on a phone (RFC 0036 §7)

/** Where a file goes on the phone: a folder of the gallery, the same on every phone. */
export const PHONE_FILES_DIR = "/sdcard/Movies/Alta";
/** How many files one step puts on its phone, and how large each may be. */
export const MAX_PHONE_FILES = 4;
export const MAX_PHONE_FILE_BYTES = 4 * 1024 ** 3;
/** The kinds of file a phone's gallery shows: a video or a picture, by extension. */
export const PHONE_FILE_EXT = /\.(mp4|mov|m4v|webm|jpg|jpeg|png|webp)$/i;
/** The serial adb knows a phone by: its USB serial, or the address of its wireless debugging (`192.168.1.20:37211`). */
export const ADB_SERIAL = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,63}$/;
/** The file of the links between a phone of the runtime and adb (mode 600, never in the machine's document). */
export const ADB_LINKS_FORMAT = "alta.phone-links/0.1";

/**
 * The name a file takes on the phone: the run's id (so two runs never write the same file), then the file's own name
 * with only letters, digits, dots, dashes and underscores (its end, when it is long); null when the file is not a video
 * or a picture. `n`: the number a second file of the same name takes before its extension (`clip-2.mp4`).
 */
export function phoneFileName(run: string, name: string, n = 1): string | null {
  const base = String(name ?? "").split(/[\\/]/).pop() ?? "";
  if (!PHONE_FILE_EXT.test(base)) return null;
  const clean = (s: string) => s.replace(/[^A-Za-z0-9._-]+/g, "_");
  const head = `${clean(run).replace(/^[._-]+/, "")}-`, dot = base.lastIndexOf(".");
  const tail = `${n > 1 ? `-${n}` : ""}${base.slice(dot)}`;
  return `${head}${clean(base.slice(0, dot)).slice(-Math.max(1, 120 - head.length - tail.length))}${tail}`;
}

/** The links of `alta.phone-links/0.1`: `{ format, phones: { <node>: { serial, at } } }`, or a problem. */
export function linksOf(doc: unknown): { phones: Record<string, { serial: string; at: string }> } | { problem: string } {
  if (!isObj(doc) || doc.format !== ADB_LINKS_FORMAT || !isObj(doc.phones)) return { problem: `not ${ADB_LINKS_FORMAT}` };
  const phones: Record<string, { serial: string; at: string }> = {};
  for (const [node, v] of Object.entries(doc.phones)) {
    if (!PHONE_NODE.test(node) || !isObj(v) || typeof v.serial !== "string" || !ADB_SERIAL.test(v.serial)) return { problem: `the link of ${node} is malformed` };
    phones[node] = { serial: v.serial, at: typeof v.at === "string" ? v.at : "" };
  }
  return { phones };
}

/** A step's `phone` (alta-flow-0.1 §4). */
export interface FlowPhone {
  /**
   * The phone: its id or name; `{ from: <input> }`, a text or choice input of the run; or `{ item: <key> }`, a key of
   * the step's item in the list its `each` names (the phone of each account).
   */
  node: string | { from: string } | { item: string };
  /** The Android packages the agent may act in (and, to reach them, the home screen). */
  apps: string[];
  /** How many acts the step lends (default 40, at most 200). */
  acts?: number;
  /** A name of the step's `reads` whose folder holds `covers.json` (or a file input that is one): the texts it may type. */
  covers?: string;
  /**
   * A name of the step's `reads` (a file input, or a folder) whose videos and pictures the engine puts in the phone's
   * gallery before the agent is asked (RFC 0036 §7): only to a phone the owner linked to adb.
   */
  files?: string;
}

/** The closed list of acts (the phone's own command, alta-runtime §3.3). */
export const ACT_TYPES = ["activate", "set_text", "scroll", "tap", "swipe", "global_action", "wait"] as const;
export type ActType = (typeof ACT_TYPES)[number];
export const GLOBAL_ACTIONS = ["back", "home", "recents", "notifications"] as const;
export interface PhoneAction {
  type: ActType; ref?: string; text?: string; direction?: "forward" | "backward";
  x?: number; y?: number; x1?: number; y1?: number; x2?: number; y2?: number; durationMs?: number;
  name?: (typeof GLOBAL_ACTIONS)[number]; ms?: number;
}

/** What the lease keeps of the last screen the agent saw: never its texts. */
export interface LeaseSnapshot {
  id: string;
  package: string | null;
  at: string;
  /** The refs of the screen's nodes. */
  refs: string[];
  /** The refs of the nodes that look like a secret's field (a password, a code). */
  secret: string[];
  /** An act was done on it: the next act needs a new look. */
  used?: true;
}

/** What a step lends its agent while it runs (RFC 0036 §4): the engine writes it at start and removes it at the end. */
export interface PhoneLease {
  format: typeof LEASE_FORMAT;
  /** The scope of the instance: its space, or `machine`. */
  scope: string;
  chart: string;
  agent: string;
  node: string;
  apps: string[];
  acts: number;
  left: number;
  covers?: { texts: string[] };
  run: string;
  /** The step's instance (`post`, `post@first`). */
  step: string;
  /** Where the engine keeps the run's `run.json` (out of its agents' reach): the lease holds while it says the instance runs. */
  dir: string;
  /** The run's journal of the phone (`logs/<instance>.r<round>.phone.jsonl`), absolute. */
  journal: string;
  startedAt: string;
  expires: string;
  /** The home screen, learnt from the first look after a `home` act. */
  launcher?: string;
  /** The last act was `home`: the next look tells the launcher. */
  homed?: true;
  snapshot?: LeaseSnapshot;
  /** The step stopped on a screen it did not expect: no act goes through, the step fails and the owner is told. */
  stopped?: { code: string; reason: string; at: string };
  /** The names of the files the engine put in the phone's gallery for this step (`phone.files`). */
  files?: string[];
}


/** The texts of a `covers.json` (`{ texts: [..] }`, 1 to 20 texts of 2200 characters at most), or a problem. */
export function coversOf(doc: unknown): { texts: string[] } | { problem: string } {
  if (!isObj(doc) || Object.keys(doc).some(k => k !== "texts" && k !== "$comment")) return { problem: `${COVERS_FILE} is { "texts": [ … ] }` };
  const t = doc.texts;
  if (!Array.isArray(t) || !t.length || t.length > MAX_COVERS) return { problem: `${COVERS_FILE}: texts is a list of 1 to ${MAX_COVERS} texts` };
  if (t.some(x => typeof x !== "string" || !x.length || x.length > MAX_COVER_TEXT)) return { problem: `${COVERS_FILE}: each text is 1 to ${MAX_COVER_TEXT} characters` };
  return { texts: [...t] as string[] };
}

/**
 * The phone a step names, resolved against the run's inputs, or the step's item (the entry of the list its `each`
 * names, as items.json holds it): the node's word, or null when it cannot be (an input left out, an item without it).
 */
export function phoneNode(phone: FlowPhone, inputs: Record<string, unknown> = {}, item?: Record<string, unknown> | null): string | null {
  const n = phone?.node as unknown;
  const v = typeof n === "string" ? n
    : isObj(n) && typeof n.from === "string" ? inputs[n.from]
    : isObj(n) && typeof n.item === "string" && isObj(item) ? item[n.item]
    : undefined;
  return typeof v === "string" && PHONE_NODE.test(v) ? v : null;
}

// Words between letters only: `pin_code` and `account-password` name one, `spinner` and `compass` do not.
const SECRET_WORDS = /(?<![a-z])(pass(word|wd|code|phrase)?|mot.de.passe|pin|otp|cvv|cvc)(?![a-z])|one.time|verification.code|code.de.v[ée]rification|security.code/i;

/**
 * Does a node of a screen look like a secret's field? Its flags say so (`password`), its role does, or, when the phone
 * says neither, its view id, its description or its hint name a password, a PIN or a one-time code. A field that looks
 * like one is never typed into, and its text never leaves the engine.
 */
export function secretNode(n: unknown): boolean {
  if (!isObj(n)) return false;
  const flags = isObj(n.flags) ? n.flags : {};
  if (flags.password === true || flags.isPassword === true || flags.secure === true) return true;
  if (typeof n.role === "string" && /password|secure/i.test(n.role)) return true;
  return [n.viewId, n.contentDescription, n.hint].some(v => typeof v === "string" && SECRET_WORDS.test(v));
}

/** The screen as the agent gets it: 400 nodes at most, a secret field's text left out. */
export function screenForAgent(screen: unknown): Record<string, unknown> {
  const s = isObj(screen) ? screen : {};
  const nodes = (Array.isArray(s.nodes) ? s.nodes : []).filter(isObj).slice(0, MAX_SCREEN_NODES)
    .map(n => (secretNode(n) ? Object.fromEntries(Object.entries(n).filter(([k]) => k !== "text")) : n));
  return { snapshotId: s.snapshotId, package: typeof s.package === "string" ? s.package : null, windowTitle: typeof s.windowTitle === "string" ? s.windowTitle : null, nodes };
}

/** What the lease keeps of a screen. */
export function snapshotOf(screen: unknown, at: string): LeaseSnapshot | null {
  const s = isObj(screen) ? screen : {};
  if (typeof s.snapshotId !== "string" || !s.snapshotId) return null;
  const nodes = (Array.isArray(s.nodes) ? s.nodes : []).filter(isObj).slice(0, MAX_SCREEN_NODES);
  return {
    id: s.snapshotId, package: typeof s.package === "string" ? s.package : null, at,
    refs: nodes.map(n => String(n.ref)), secret: nodes.filter(secretNode).map(n => String(n.ref)),
  };
}

/**
 * Is a package the phone's home screen? The one the lease learnt from the first look after a `home` act, else a
 * package whose id says `launcher` (most Android home screens: `com.android.launcher3`, `…nexuslauncher`).
 */
export const isLauncher = (pkg: string | null | undefined, lease: Pick<PhoneLease, "launcher">): boolean =>
  typeof pkg === "string" && (pkg === lease.launcher || /launcher/i.test(pkg));

/** The problem of an act's shape, or null. */
export function actionProblem(a: unknown): string | null {
  if (!isObj(a) || !(ACT_TYPES as readonly unknown[]).includes(a.type)) return `action.type is one of ${ACT_TYPES.join(", ")}`;
  const int = (v: unknown, min = 0, max = 100_000) => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;
  const ref = typeof a.ref === "string" && a.ref.length > 0 && a.ref.length <= 128;
  const keys = (...ks: string[]) => Object.keys(a).every(k => k === "type" || ks.includes(k));
  switch (a.type) {
    case "activate": return ref && keys("ref") ? null : "activate is { type, ref }";
    case "set_text": return ref && typeof a.text === "string" && a.text.length <= MAX_COVER_TEXT && keys("ref", "text") ? null : "set_text is { type, ref, text }";
    case "scroll": return ref && (a.direction === "forward" || a.direction === "backward") && keys("ref", "direction") ? null : "scroll is { type, ref, direction: forward | backward }";
    case "tap": return int(a.x) && int(a.y) && keys("x", "y") ? null : "tap is { type, x, y }";
    case "swipe": return int(a.x1) && int(a.y1) && int(a.x2) && int(a.y2) && int(a.durationMs, 1, 10_000) && keys("x1", "y1", "x2", "y2", "durationMs") ? null : "swipe is { type, x1, y1, x2, y2, durationMs (1 to 10000) }";
    case "global_action": return (GLOBAL_ACTIONS as readonly unknown[]).includes(a.name) && keys("name") ? null : `global_action is { type, name: ${GLOBAL_ACTIONS.join(" | ")} }`;
    case "wait": return int(a.ms, 1, 10_000) && keys("ms") ? null : "wait is { type, ms (1 to 10000) }";
  }
  return "unknown action";
}

/** The acts that only move toward an app from the home screen. */
const NAVIGATION = new Set(["activate", "tap", "scroll", "swipe", "wait"]);

export interface Refusal { code: string; message: string; stop?: true }

/**
 * Why one act does not go through (null: it does), RFC 0036 §5. In order: no live lease, the step stopped, no look
 * yet, an old look (every act needs a look of its own), no act left, a malformed act; then where the phone is: in one
 * of the step's apps, anything of the closed list; on the home screen, only what moves toward an app (open an icon, go
 * back, go home, scroll, wait), never typing; anywhere else, the step stops (`stop`). Typing needs the texts the owner
 * agreed: exactly one of them, never into a secret's field.
 */
export function actRefusal(lease: PhoneLease | null, snapshotId: unknown, action: unknown, now: string): Refusal | null {
  if (!lease || Date.parse(lease.expires) <= Date.parse(now)) return { code: "NoLease", message: "no step lends this agent a phone now" };
  if (lease.stopped) return { code: "Stopped", message: `the step stopped: ${lease.stopped.reason}` };
  const snap = lease.snapshot;
  if (!snap) return { code: "NotSeen", message: "see the screen first (phone_see)" };
  if (snapshotId !== snap.id || snap.used) return { code: "StaleSnapshot", message: "the act names an old look: see the screen again (phone_see)" };
  if (lease.left <= 0) return { code: "NoActsLeft", message: `the step's ${lease.acts} acts are used` };
  const bad = actionProblem(action);
  if (bad) return { code: "BadAction", message: bad };
  const a = action as PhoneAction;
  const pkg = snap.package;
  if (!(typeof pkg === "string" && lease.apps.includes(pkg))) {
    if (!isLauncher(pkg, lease)) return { code: "UnexpectedScreen", message: `the phone shows ${pkg ?? "a screen with no app"}, not an app of the step: the step stops and the owner is asked`, stop: true };
    const nav = NAVIGATION.has(a.type) || (a.type === "global_action" && (a.name === "home" || a.name === "back"));
    if (!nav) return { code: "AppNotAllowed", message: "on the home screen, only acts that open an app of the step" };
  }
  if (a.type === "set_text") {
    if (!lease.covers) return { code: "NotCovered", message: "this step types nothing: the owner agreed no text" };
    if (!lease.covers.texts.includes(a.text as string)) return { code: "NotCovered", message: "only a text the owner agreed, exactly as written, may be typed" };
    if (snap.secret.includes(a.ref as string)) return { code: "SecretField", message: "this field takes a secret: nothing is typed into it" };
  }
  if ((a.type === "activate" || a.type === "set_text" || a.type === "scroll") && !snap.refs.includes(a.ref as string)) return { code: "UnknownTarget", message: `no node ${String(a.ref)} in the last look` };
  return null;
}

/**
 * The line of the run's journal for one act: what was done, never a text typed (only which agreed text, by its index)
 * nor a coordinate's meaning.
 */
export function actLine(lease: Pick<PhoneLease, "covers">, a: PhoneAction): Record<string, unknown> {
  const { text, ...rest } = a;
  return a.type === "set_text" ? { ...rest, covers: lease.covers?.texts.indexOf(text as string) ?? -1 } : rest;
}

// ---------------------------------------------------------------- the machine's document (alta-system-1 §3e)

/** A phone of the machine's document: what the runtime says of a device paired to it, never its address. */
/** `files`: the owner linked the phone to adb on this machine, so a step may put files in its gallery (RFC 0036 §7). */
export interface SystemPhone { id: string; name: string; model?: string; connected: boolean; accessibility: boolean; files?: true; lastSeen?: string }
export const PHONE_KEYS = ["id", "name", "model", "connected", "accessibility", "files", "lastSeen"] as const;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;
const short = (v: unknown, n: number) => typeof v === "string" && v.trim().length > 0 && v.length <= n && !/[\u0000-\u001f]/.test(v);

/**
 * The rows of the document from the adapter's answer to `phones` (alta-runtime §3.3), or undefined when it cannot tell.
 * `linked`: the phones the owner linked to adb (their ids or names), said as `files: true`, never their serial.
 */
export function phoneRows(answer: unknown, linked: readonly string[] = []): SystemPhone[] | undefined {
  const list = isObj(answer) ? answer.phones : undefined;
  if (!Array.isArray(list)) return undefined;
  const seen = new Set<string>();
  return list.filter(isObj).flatMap(p => {
    if (!short(p.id, 128) || seen.has(p.id as string) || typeof p.connected !== "boolean" || typeof p.accessibility !== "boolean") return [];
    seen.add(p.id as string);
    const name = short(p.name, 64) ? (p.name as string) : (p.id as string).slice(0, 64);
    return [{ id: p.id as string, name, ...(short(p.model, 64) ? { model: p.model as string } : {}), connected: p.connected, accessibility: p.accessibility, ...(linked.includes(p.id as string) || linked.includes(name) ? { files: true as const } : {}), ...(typeof p.lastSeen === "string" && ISO.test(p.lastSeen) ? { lastSeen: p.lastSeen } : {}) }];
  });
}

/** Problems of the document's `phones` (rule system.phone; an unknown key system.key). */
export function phonesProblems(phones: unknown): { rule: string; field: string; msg: string }[] {
  const out: { rule: string; field: string; msg: string }[] = [];
  if (phones === undefined) return out;
  if (!Array.isArray(phones)) return [{ rule: "system.phone", field: "phones", msg: "a list" }];
  const ids = new Set<string>();
  phones.forEach((p, i) => {
    const at = `phones[${i}]`;
    if (!isObj(p)) { out.push({ rule: "system.phone", field: at, msg: "an object" }); return; }
    for (const k of Object.keys(p)) if (!(PHONE_KEYS as readonly string[]).includes(k)) out.push({ rule: "system.key", field: `${at}.${k}`, msg: `unknown key ${k}` });
    if (!short(p.id, 128)) out.push({ rule: "system.phone", field: `${at}.id`, msg: "the runtime's id of the phone" });
    else if (ids.has(p.id as string)) out.push({ rule: "system.phone", field: `${at}.id`, msg: `${String(p.id)} is listed twice` });
    else ids.add(p.id as string);
    if (!short(p.name, 64)) out.push({ rule: "system.phone", field: `${at}.name`, msg: "a name of 64 characters at most" });
    if (p.model !== undefined && !short(p.model, 64)) out.push({ rule: "system.phone", field: `${at}.model`, msg: "a model of 64 characters at most" });
    for (const k of ["connected", "accessibility"]) if (typeof p[k] !== "boolean") out.push({ rule: "system.phone", field: `${at}.${k}`, msg: "true or false" });
    if (p.files !== undefined && p.files !== true) out.push({ rule: "system.phone", field: `${at}.files`, msg: "true, or left out" });
    if (p.lastSeen !== undefined && !(typeof p.lastSeen === "string" && ISO.test(p.lastSeen))) out.push({ rule: "system.phone", field: `${at}.lastSeen`, msg: "an ISO date and time" });
  });
  return out;
}

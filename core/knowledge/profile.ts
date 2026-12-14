// alta.profile/0.1: the profile of a space (docs/standards/alta-knowledge-0.1.md §1). A few short blocks about the
// space (or about one chart's work in it), each empty, proposed by an agent, or confirmed by the owner. The file is
// written by the owner's server only; this module says what the file may hold (`checkProfile`), what state a block is
// in (`blockState`, the one function every page and engine reads), whether a flow's or a step's requirement holds
// (`blocksHold`), and what a gesture does to a block (`applyGesture`). Pure: no disk, no clock, no keychain (the key of
// the seal is a parameter).

import { CHART_ID } from "../charts/catalog";
import { looksSecret } from "../runs/inputs";
import { isSpaceId } from "../spaces/space-id";
import { sealHolds, sealOf, SEAL } from "./seal";

export const PROFILE_SCHEMA = "alta.profile/0.1";

/** The id of a block in a chart: a plain word. */
export const BLOCK_ID = /^[a-z][a-z0-9-]{0,31}$/;
/** The key of a block in a space: its id (a `space` block), or `<chart id>/<id>` (a `chart` block). */
export const BLOCK_KEY = /^(?:[a-z][a-z0-9-]{1,40}\/)?[a-z][a-z0-9-]{0,31}$/;
/** How long a block's text may be, in characters: the declaration's `max`, 100 to 4000, 1500 when it says none. */
export const BLOCK_MAX = { min: 100, max: 4000, default: 1500 } as const;
export const WHY_MAX = 300;
export const FROM_MAX = 8;
/** A proposal of one block by one chart is accepted this many times in 7 days at most. */
export const PROPOSALS_PER_WEEK = 3;
export const WEEK_MS = 7 * 24 * 3600_000;

export const BLOCK_STATES = ["empty", "proposed", "confirmed"] as const;
export type BlockState = (typeof BLOCK_STATES)[number];
/** Why a block reads otherwise than its file says (the machine's document says it). */
export const BLOCK_REASONS = ["SealInvalid", "NoDeclarer"] as const;
export type BlockReason = (typeof BLOCK_REASONS)[number];

/** `rev`: the revision the text was confirmed at (a later proposal raises the block's `rev`, never this one). */
export interface Confirmed { text: string; at: string; by: "owner"; rev: number; seal: string }
export interface Proposed { text: string; by: string; agent?: string; at: string; why?: string; from?: string[] }
export interface Declined { at: string; by: string }
export interface Block { rev: number; confirmed?: Confirmed; proposed?: Proposed; declined?: Declined }
export interface Profile { schema: typeof PROFILE_SCHEMA; space: string; blocks: Record<string, Block> }

const DOC_ID = /^d-[0-9]{8}-[a-z0-9]{6}$/;
const AGENT_ID = /^[a-z][a-z0-9-]{0,31}$/;
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const isDate = (s: unknown) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}T/.test(s) && !Number.isNaN(Date.parse(s));
const chars = (s: string) => [...s].length;

/** The key of a block a chart declares: its id for a `space` block, `<chart id>/<id>` for a `chart` block. */
export const blockKey = (chart: string, decl: { id: string; scope: string }) => (decl.scope === "chart" ? `${chart}/${decl.id}` : decl.id);
/** The chart a block belongs to (a `chart` block), or undefined (a `space` block). */
export const chartOfBlock = (key: string): string | undefined => (key.includes("/") ? key.split("/")[0] : undefined);

/** A block's text: Markdown, 1 to `max` characters, never something that looks like a key or a token. Empty: it fits. */
export function textProblem(text: unknown, max: number = BLOCK_MAX.default): string | undefined {
  if (typeof text !== "string" || !text.trim()) return "a text of 1 character or more";
  if (chars(text) > max) return `${chars(text)} characters, more than the block's max ${max}`;
  if (looksSecret(text)) return "it looks like a key or a token: a secret goes in a connection, never in the profile";
  return undefined;
}

export interface ProfileEnv {
  /** The `max` of each block's declaration, by key. A block not listed is checked against the widest max (4000). */
  max?: Readonly<Record<string, number>>;
}

/** Problems of a profile file (empty = valid). Each message ends with its rule, `(profile.format)`. */
export function checkProfile(doc: unknown, env: ProfileEnv = {}): string[] {
  const p: string[] = [];
  const say = (field: string, msg: string) => p.push(`${field}: ${msg} (profile.format)`);
  if (!isObj(doc)) return ["profile: a JSON object (profile.format)"];
  for (const k of Object.keys(doc)) if (!["$comment", "schema", "space", "blocks"].includes(k)) say(k, "unknown key; a profile has schema, space, blocks");
  if (doc.schema !== PROFILE_SCHEMA) say("schema", `must be ${PROFILE_SCHEMA}`);
  if (!isSpaceId(doc.space)) say("space", "the id of the space: 2 to 32 lower-case letters, digits and dashes, not a reserved word");
  if (!isObj(doc.blocks)) { say("blocks", "an object of blocks, by key"); return p; }
  for (const [key, b] of Object.entries(doc.blocks)) {
    const at = `blocks.${key}`;
    if (!BLOCK_KEY.test(key) || (key.includes("/") && !CHART_ID.test(key.split("/")[0]))) say(at, "a key is a block id (offer), or <chart id>/<block id> (marketing/channels)");
    if (!isObj(b)) { say(at, "an object: { rev, confirmed?, proposed?, declined? }"); continue; }
    for (const k of Object.keys(b)) if (!["rev", "confirmed", "proposed", "declined"].includes(k)) say(`${at}.${k}`, "unknown key; a block has rev, confirmed, proposed, declined");
    if (!Number.isInteger(b.rev) || (b.rev as number) < 0) say(`${at}.rev`, "a whole number, 0 or more");
    const max = env.max?.[key] ?? BLOCK_MAX.max;
    if (b.confirmed !== undefined) {
      const c = b.confirmed;
      if (!isObj(c)) say(`${at}.confirmed`, "an object: { text, at, by, rev, seal }");
      else {
        for (const k of Object.keys(c)) if (!["text", "at", "by", "rev", "seal"].includes(k)) say(`${at}.confirmed.${k}`, "unknown key; a confirmed text has text, at, by, rev, seal");
        if (!Number.isInteger(c.rev) || (c.rev as number) < 1 || (Number.isInteger(b.rev) && (c.rev as number) > (b.rev as number))) say(`${at}.confirmed.rev`, "the revision it was confirmed at: 1 or more, and not above the block's rev");
        const t = textProblem(c.text, max);
        if (t) say(`${at}.confirmed.text`, t);
        if (!isDate(c.at)) say(`${at}.confirmed.at`, "a date and time (ISO 8601)");
        if (c.by !== "owner") say(`${at}.confirmed.by`, "owner: only the owner confirms");
        if (typeof c.seal !== "string" || !SEAL.test(c.seal)) say(`${at}.confirmed.seal`, "a confirmed text is sealed by the owner's server (hs256:<64 hex digits>)");
      }
    }
    if (b.proposed !== undefined) {
      const x = b.proposed;
      if (!isObj(x)) say(`${at}.proposed`, "an object: { text, by, agent?, at, why?, from? }");
      else {
        for (const k of Object.keys(x)) if (!["text", "by", "agent", "at", "why", "from"].includes(k)) say(`${at}.proposed.${k}`, "unknown key; a proposal has text, by, agent, at, why, from");
        const t = textProblem(x.text, max);
        if (t) say(`${at}.proposed.text`, t);
        if (typeof x.by !== "string" || !CHART_ID.test(x.by)) say(`${at}.proposed.by`, "the chart whose agent proposed it");
        else if (chartOfBlock(key) && chartOfBlock(key) !== x.by) say(`${at}.proposed.by`, `a block of the chart ${chartOfBlock(key)} is proposed by that chart only`);
        if (x.agent !== undefined && (typeof x.agent !== "string" || !AGENT_ID.test(x.agent))) say(`${at}.proposed.agent`, "an agent id of that chart");
        if (!isDate(x.at)) say(`${at}.proposed.at`, "a date and time (ISO 8601)");
        if (x.why !== undefined && (typeof x.why !== "string" || chars(x.why) > WHY_MAX)) say(`${at}.proposed.why`, `a text of ${WHY_MAX} characters at most`);
        if (x.from !== undefined && (!Array.isArray(x.from) || x.from.length > FROM_MAX || x.from.some(d => typeof d !== "string" || !DOC_ID.test(d)))) say(`${at}.proposed.from`, `1 to ${FROM_MAX} document ids (d-<yyyymmdd>-<6 letters or digits>)`);
      }
    }
    if (b.declined !== undefined) {
      const d = b.declined;
      if (!isObj(d) || Object.keys(d).some(k => k !== "at" && k !== "by") || !isDate(d.at) || typeof d.by !== "string" || !CHART_ID.test(d.by)) say(`${at}.declined`, "{ at, by }: when the owner declined the last proposal, and the chart that made it");
    }
  }
  return p;
}

/** What the server knows to check a seal: the space, and the key it keeps in the owner's keychain. */
export interface SealCheck { space: string; secret: Uint8Array | string }

/** What a page shows of a block: its state, whether a change waits beside a confirmed text, and why it reads so. */
export interface BlockView { state: BlockState; change?: true; reason?: BlockReason }

/**
 * The state of a block (§1). `empty`: nothing written; `proposed`: an agent proposed a text; `confirmed`: the owner
 * confirmed one (with `change` when a newer proposal waits beside it). With `seal` given, a confirmed text whose seal
 * does not hold is read as proposed (reason `SealInvalid`). `declared`: false when no chart of the space declares the
 * block any more (reason `NoDeclarer`; the block stays, it is the owner's data).
 */
export function blockState(block: Block | undefined, key: string, opts: { seal?: SealCheck; declared?: boolean } = {}): BlockView {
  const reason = opts.declared === false ? { reason: "NoDeclarer" as const } : {};
  if (!block) return { state: "empty", ...reason };
  const c = block.confirmed;
  if (c) {
    const holds = !opts.seal || sealHolds(opts.seal.secret, { space: opts.seal.space, key, rev: confirmedRev(block), text: c.text, at: c.at }, c.seal);
    if (holds) return { state: "confirmed", ...(block.proposed ? { change: true as const } : {}), ...reason };
    return { state: "proposed", reason: "SealInvalid" };
  }
  if (block.proposed) return { state: "proposed", ...reason };
  return { state: "empty", ...reason };
}

/**
 * The revision a confirmed text was sealed at. A proposal made after the confirmation raises the block's `rev` without
 * touching the confirmed text, so the seal names the revision of the confirmation itself, kept beside the text.
 */
const confirmedRev = (b: Block): number => b.confirmed?.rev ?? b.rev;

/** At least: `proposed` holds for a proposed or confirmed block, `confirmed` for a confirmed one. */
export type BlockNeed = "proposed" | "confirmed";
export const BLOCK_NEEDS: readonly BlockNeed[] = ["proposed", "confirmed"];

/**
 * Whether a flow's or a step's `requires.blocks` holds (§7): every block named is at least in the state it needs. `keyOf`
 * turns a key written in the flow into the key in the profile (a chart block written by its id). Returns the keys that
 * do not hold, in the order of the requirement: empty means it holds.
 */
export function blocksHold(requires: Readonly<Record<string, BlockNeed>> | undefined, profile: Pick<Profile, "blocks"> | undefined, opts: { keyOf?: (k: string) => string; seal?: SealCheck } = {}): string[] {
  const waiting: string[] = [];
  for (const [k, need] of Object.entries(requires ?? {})) {
    const key = opts.keyOf ? opts.keyOf(k) : k;
    const { state } = blockState(profile?.blocks?.[key], key, { seal: opts.seal });
    const ok = need === "confirmed" ? state === "confirmed" : state === "proposed" || state === "confirmed";
    if (!ok) waiting.push(k);
  }
  return waiting;
}

/** The line a person's refused start shows, one per block, in each language (§7). */
export const waitLine = (key: string, need: BlockNeed) => need === "confirmed"
  ? { en: `Waits for the block ${key} to be confirmed.`, fr: `Attend que le bloc ${key} soit confirmé.` }
  : { en: `Waits for the block ${key} to be proposed.`, fr: `Attend que le bloc ${key} soit proposé.` };

/**
 * Whether a chart may propose a block again (§1): fewer than 3 proposals of that block by that chart in the 7 days
 * before `now`. `times`: when its earlier proposals of that block were accepted (ISO 8601).
 */
export function proposalAllowed(times: readonly string[], now: string): boolean {
  const t = Date.parse(now);
  return times.filter(x => { const d = Date.parse(x); return !Number.isNaN(d) && t - d < WEEK_MS && d <= t; }).length < PROPOSALS_PER_WEEK;
}

/** A gesture on a block (§1): an agent's proposal, or one of the owner's four. `rev`: the revision the gesture saw. */
export type Gesture =
  | { do: "propose"; rev?: number; text: string; by: string; agent?: string; why?: string; from?: string[] }
  | { do: "confirm"; rev: number }
  | { do: "write"; rev: number; text: string }
  | { do: "decline"; rev: number; disputedBy?: string }
  | { do: "clear"; rev: number };

/** Why a gesture is refused. */
export type GestureRefusal = "StaleRev" | "NothingProposed" | "BadText";
export type GestureResult = { ok: true; block: Block; event: { name: string; data: Record<string, string | number | boolean> } } | { ok: false; reason: GestureRefusal; detail?: string };

/**
 * What a gesture does to a block (§1), as the server applies it: the block after it, and the event it says. A gesture
 * of the owner names the `rev` it saw; an older one is refused (`StaleRev`), so no change is lost. A proposal raises
 * the revision and keeps a confirmed text; a confirmation seals the proposal's text with the server's key. `max`: the
 * block's declared max. Pure: the time is given.
 */
export function applyGesture(block: Block | undefined, key: string, g: Gesture, ctx: { at: string; seal: SealCheck; max?: number }): GestureResult {
  const b: Block = block ? structuredClone(block) : { rev: 0 };
  if (g.do !== "propose" && g.rev !== b.rev) return { ok: false, reason: "StaleRev", detail: `the block is at rev ${b.rev}` };
  const rev = b.rev + 1;
  const sealed = (text: string) => {
    const at = ctx.at;
    return { text, at, by: "owner" as const, seal: sealOf(ctx.seal.secret, { space: ctx.seal.space, key, rev, text, at }), rev };
  };
  const block_ = key;
  switch (g.do) {
    case "propose": {
      const t = textProblem(g.text, ctx.max);
      if (t) return { ok: false, reason: "BadText", detail: t };
      const change = !!b.confirmed;
      const next: Block = { ...b, rev, proposed: { text: g.text, by: g.by, ...(g.agent ? { agent: g.agent } : {}), at: ctx.at, ...(g.why ? { why: g.why } : {}), ...(g.from?.length ? { from: g.from } : {}) } };
      return { ok: true, block: next, event: { name: "knowledge.block.proposed", data: { block: block_, chart: g.by, rev, ...(change ? { change: true } : {}) } } };
    }
    case "confirm": {
      if (!b.proposed) return { ok: false, reason: "NothingProposed" };
      const { proposed, ...rest } = b;
      return { ok: true, block: { ...rest, rev, confirmed: sealed(proposed.text) }, event: { name: "knowledge.block.confirmed", data: { block: block_, rev } } };
    }
    case "write": {
      const t = textProblem(g.text, ctx.max);
      if (t) return { ok: false, reason: "BadText", detail: t };
      const { proposed: _p, ...rest } = b;
      return { ok: true, block: { ...rest, rev, confirmed: sealed(g.text) }, event: { name: "knowledge.block.confirmed", data: { block: block_, rev, written: true } } };
    }
    case "decline": {
      // A decline with no proposal answers a dispute (§5): the confirmed text stays, the revision moves; the event
      // names the chart whose document disputed it.
      const { proposed, ...rest } = b;
      const by = proposed?.by ?? g.disputedBy;
      if (!by) return { ok: false, reason: "NothingProposed" };
      return { ok: true, block: { ...rest, rev, ...(proposed ? { declined: { at: ctx.at, by } } : {}) }, event: { name: "knowledge.block.declined", data: { block: block_, chart: by, rev } } };
    }
    case "clear":
      return { ok: true, block: { rev }, event: { name: "knowledge.block.cleared", data: { block: block_, rev } } };
  }
}

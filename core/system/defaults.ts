// The machine's default provider of each kind of account, in alta.system/1 (docs/standards/alta-system-1.md §3d,
// RFC 0031 §6): which provider a kind goes to by default (the owner's answer, else the default space's binding, else
// what the machine's charts are bound to already), the
// instances whose need follows it, and those that keep their own, with why. Pure: the shapes, the closed lists, the
// rows the server builds from the release records, the answers file and the spaces file (`defaultRows`), what a
// change of the default can be changed to on this host (`bindingChoices`) and the problems (`defaultsProblems`, called
// by `systemProblems`). A page reads these rows; it never computes who follows what.

import {
  besideReason, candidates, DEFAULT_TIER, MIND_TIERS, NEED_CONNECTION, NEED_ID, NEED_KINDS, PROVIDERS, provider, providersOf, worksBeside,
  type Beside, type MindTier, type NeedKind, type Provider,
} from "../charts/needs";
import type { Host } from "../platform/platform";
import { missing, shortText } from "../platform/resources";
import { INSTANCE_REF, instanceRef } from "./connections";

type Text = { en: string; fr: string };

/**
 * The kinds a machine has a default of: those of the `account` section, and the channel (RFC 0040): the channels
 * connected add up, and the default channel is where an agent writes when nobody wrote to it first.
 */
export const DEFAULT_KINDS: readonly NeedKind[] = NEED_KINDS.filter(k => NEED_CONNECTION[k] === "account" || k === "channel");
/**
 * Why a need keeps its own provider instead of the default (closed): `pinned` (its chart allows one provider, or pins
 * a model), `ask` (its chart says `reuse: "ask"`), `space` (its space has its own default of the kind), `picked` (bound to
 * another provider than the default: the owner picked it for this instance).
 */
export const OWN_REASONS = ["pinned", "ask", "space", "picked"] as const;
export type OwnReason = (typeof OWN_REASONS)[number];

/** A need of an instance and the provider it is bound to (with the tier it asks for, for a mind). */
export interface DefaultUse { instance: string; need: string; provider: string; tier?: MindTier }
export interface DefaultOwn extends DefaultUse { why: OwnReason }
export interface SystemDefault {
  kind: NeedKind;
  /** The machine's default of the kind (`machineDefault`). Absent: none chosen yet. */
  provider?: string;
  /** A mind: the tier every need that follows the default asks for, when they all ask for one tier. */
  tier?: MindTier;
  /** The needs that follow the default: a change of the default changes them. */
  follow: DefaultUse[];
  /** The needs that keep their own provider, and why. */
  own: DefaultOwn[];
}

/** A need as `defaultRows` reads it: its chart's declaration (`needsOf`). */
export interface DefaultNeed { kind: NeedKind; reuse?: "owner" | "ask"; model?: unknown; tier?: unknown; accept?: unknown; features?: unknown }
export interface DefaultsInput {
  /** The owner's default of each kind, from the answers file (`ownerFromAnswers`). */
  owner: Partial<Record<NeedKind, string>>;
  /** The spaces file's spaces and their own defaults (`bindings`). */
  spaces: readonly { id: string; bindings?: Partial<Record<NeedKind, string>> }[];
  /** Each instance: its needs, as its chart declares them, and its release's bindings; `system`: the system chart's. */
  releases: readonly { chart: string; space: string; project?: string; system?: boolean; needs: Readonly<Record<string, DefaultNeed>>; bindings?: Readonly<Record<string, string>> }[];
}

const ofKind = (id: unknown, kind: NeedKind): string | undefined => { const p = provider(id); return p && p.kind === kind ? p.id : undefined; };

/** The providers the needs of a kind are bound to in the machine scope and `default`, the system chart's first. */
function boundOf(kind: NeedKind, releases: DefaultsInput["releases"]): { system: string[]; all: string[] } {
  const system: string[] = [], all: string[] = [];
  for (const r of releases) {
    if (r.project || (r.space !== "machine" && r.space !== "default")) continue;
    for (const [id, n] of Object.entries(r.needs)) {
      const p = n.kind === kind ? ofKind(r.bindings?.[id], kind) : undefined;
      if (!p) continue;
      all.push(p);
      if (r.system) system.push(p);
    }
  }
  return { system: [...new Set(system)], all: [...new Set(all)] };
}

/**
 * The machine's default of a kind: the owner's answer (the answers file), else the default space's binding, else what
 * is bound already: the one provider the system chart's needs of the kind are bound to (the setup's choice), else the
 * one provider every need of the kind of the machine scope and `default` is bound to. A machine set up never says
 * "not chosen yet" of a kind its charts all use the same way.
 */
export function machineDefault(kind: NeedKind, input: Pick<DefaultsInput, "owner" | "spaces"> & Partial<Pick<DefaultsInput, "releases">>): string | undefined {
  const space = ofKind(input.spaces.find(s => s.id === "default")?.bindings?.[kind], kind);
  // A channel's default is kept by the default space first: the engine's answers file has no word for every channel
  // (WhatsApp, Slack and Discord are the runtime's), so the space says it for all of them (RFC 0040 §2).
  const said = kind === "channel" ? space ?? ofKind(input.owner[kind], kind) : ofKind(input.owner[kind], kind) ?? space;
  if (said) return said;
  const { system, all } = boundOf(kind, input.releases ?? []);
  return system.length === 1 ? system[0] : all.length === 1 ? all[0] : undefined;
}

/** Does a need pin its provider: one candidate in the whole table, or a pinned model? */
export const pinsProvider = (n: DefaultNeed): boolean =>
  typeof n.model === "string" || candidates({ kind: n.kind, accept: n.accept as string[] | undefined, model: n.model as string | undefined, features: n.features as string[] | undefined }).length === 1;

/**
 * The document's `defaults` (§3d): one row per kind of account that has a default or a need bound on this machine, in
 * the order of the need kinds. A need bound to a provider (never `none`) is `own` when its chart pins its provider
 * (`pinned`), says `reuse: "ask"` (`ask`), when its space other than the machine and `default` has its own default of
 * the kind, or `default`'s differs from the machine's (`space`), or when it is bound to another provider than the
 * default (`picked`); a kind the other defaults leave one provider of has no row. Else it `follow`s (with no default yet: every such need, which a default would bind).
 */
export function defaultRows(input: DefaultsInput): SystemDefault[] {
  const out: SystemDefault[] = [];
  for (const kind of DEFAULT_KINDS) {
    const def = machineDefault(kind, input);
    const follow: DefaultUse[] = [], own: DefaultOwn[] = [];
    for (const r of input.releases) {
      for (const [id, n] of Object.entries(r.needs)) {
        if (n.kind !== kind) continue;
        const bound = ofKind(r.bindings?.[id], kind);
        if (!bound) continue;
        const tier = kind === "mind" && typeof n.model !== "string" ? ((MIND_TIERS as readonly unknown[]).includes(n.tier) ? n.tier as MindTier : DEFAULT_TIER) : undefined;
        const use: DefaultUse = { instance: instanceRef(r), need: id, provider: bound, ...(tier ? { tier } : {}) };
        const spaceOwn = r.space !== "machine" ? ofKind(input.spaces.find(s => s.id === r.space)?.bindings?.[kind], kind) : undefined;
        const why: OwnReason | undefined = pinsProvider(n) ? "pinned" : n.reuse === "ask" ? "ask"
          : spaceOwn && (r.space !== "default" || spaceOwn !== def) ? "space"
          : def && bound !== def ? "picked" : undefined;
        if (why) own.push({ ...use, why }); else follow.push(use);
      }
    }
    if (!def && !follow.length && !own.length) continue;
    // A kind the defaults leave one provider of (the ranking of a memory indexed on this machine): nothing to choose.
    const owner = Object.fromEntries(out.flatMap(r => (r.provider ? [[r.kind, r.provider]] : [])));
    if (providersOf(kind).some(p => p.beside) && providersOf(kind).filter(p => worksBeside(p, owner)).length < 2) continue;
    const tiers = [...new Set(follow.map(f => f.tier).filter((x): x is MindTier => !!x))];
    out.push({ kind, ...(def ? { provider: def } : {}), ...(kind === "mind" && tiers.length === 1 ? { tier: tiers[0] } : {}), follow, own });
  }
  return out;
}

// ---------------------------------------------------------------- what a default can be changed to

/** Why this host cannot take a provider, in words, or undefined when it can (`hostCarries`, said). */
export function refusedOn(p: Provider, host: Host | undefined): Text | undefined {
  if (!host) return undefined;
  if (p.optIn) return { en: "Turned on only from a chart's own step.", fr: "Activé seulement depuis l'étape d'un chart." };
  if (host.mode === "hosted" && p.hosted === false) return { en: "Not on a hosted machine.", fr: "Pas sur une machine hébergée." };
  if (host.mode !== "hosted" && p.hostedOnly) return { en: "Only on a hosted machine.", fr: "Seulement sur une machine hébergée." };
  if (p.os && !p.os.includes(host.os)) return { en: "Not on this system.", fr: "Pas sur ce système." };
  if (p.has?.includes("gui") && !(host.has as readonly string[] ?? []).includes("gui")) return { en: "Needs a screen.", fr: "Demande un écran." };
  if (p.has && p.has.some(x => !(host.has as readonly string[] ?? []).includes(x))) return { en: "This machine cannot run it.", fr: "Cette machine ne peut pas le faire tourner." };
  if (p.found && p.found.some(x => !((host.found as readonly string[] | undefined) ?? []).includes(x))) return { en: "Needs one already on this machine.", fr: "Demande qu'il soit déjà sur cette machine." };
  const short = shortText(missing(p.resources, host as never));
  return short?.en && short.fr ? { en: short.en, fr: short.fr } : undefined;
}

/** A provider a default can be changed to: the current one marked, connected or not, refused with why on this host. */
export interface BindingChoice { provider: string; current?: true; connected: boolean; refused?: Text }

/**
 * The providers of a kind a default can be changed to, in the table's order: each with `current` (the default now),
 * `connected` (its sign-ins hold, or it has none, or a connected provider shares its tool) and, when this host cannot
 * take it, or when it works beside other providers than the machine's defaults (`owner`), `refused` with why.
 */
export function bindingChoices(kind: NeedKind, current: string | undefined, o: { host?: Host; connected?: readonly string[]; owner?: Beside } = {}): BindingChoice[] {
  const on = new Set(o.connected ?? []);
  const toolOf = (s: Provider["signins"][number]) => String((s.args as { tool?: unknown } | undefined)?.tool ?? "");
  const tools = new Set(PROVIDERS.filter(p => on.has(p.id)).flatMap(p => p.signins.map(toolOf)).filter(Boolean));
  return providersOf(kind).filter(p => !p.optIn || p.id === current).map(p => {
    const refused = p.id === current ? undefined : !worksBeside(p, o.owner ?? {}) ? besideReason(p) as Text : refusedOn(p, o.host);
    const connected = on.has(p.id) || !p.signins.length || p.signins.every(s => tools.has(toolOf(s)));
    return { provider: p.id, ...(p.id === current ? { current: true as const } : {}), connected, ...(refused ? { refused } : {}) };
  });
}

// ---------------------------------------------------------------- problems

export interface DefaultsProblem { rule: "system.defaults" | "system.key" | "system.status"; field: string; msg: string }
const ROW_KEYS = ["kind", "provider", "tier", "follow", "own"] as const;
const USE_KEYS = ["instance", "need", "provider", "tier", "why"] as const;
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);

/** The problems of the document's `defaults` (rule `system.defaults`). `instances`: its releases' references. */
export function defaultsProblems(list: unknown, ctx: { instances: ReadonlySet<string> }): DefaultsProblem[] {
  const out: DefaultsProblem[] = [];
  const say = (rule: DefaultsProblem["rule"], field: string, msg: string) => out.push({ rule, field, msg });
  if (!Array.isArray(list)) { say("system.defaults", "defaults", "a list of the machine's defaults, possibly empty"); return out; }
  const kinds = new Set<string>();
  list.forEach((d, i) => {
    const at = `defaults[${i}]`;
    if (!isObj(d)) { say("system.defaults", at, "{ kind, provider?, tier?, follow, own }"); return; }
    for (const k of Object.keys(d)) if (!(ROW_KEYS as readonly string[]).includes(k)) say("system.key", `${at}.${k}`, "unknown key");
    const kind = (DEFAULT_KINDS as readonly unknown[]).includes(d.kind) ? d.kind as NeedKind : undefined;
    if (!kind) say("system.status", `${at}.kind`, DEFAULT_KINDS.join(", "));
    else if (kinds.has(kind)) say("system.defaults", `${at}.kind`, `${kind} is listed twice`);
    else kinds.add(kind);
    const ofThis = (p: unknown) => !kind || ofKind(p, kind) !== undefined;
    if (d.provider !== undefined && !ofThis(d.provider)) say("system.defaults", `${at}.provider`, `${String(d.provider)} is not a provider of ${String(d.kind)}`);
    const tierOk = (t: unknown, f: string) => {
      if (t === undefined) return;
      if (!(MIND_TIERS as readonly unknown[]).includes(t)) say("system.status", f, MIND_TIERS.join(", "));
      else if (kind && kind !== "mind") say("system.defaults", f, "only a mind has a tier");
    };
    tierOk(d.tier, `${at}.tier`);
    const seen = new Set<string>();
    for (const side of ["follow", "own"] as const) {
      const xs = d[side];
      if (!Array.isArray(xs)) { say("system.defaults", `${at}.${side}`, "a list, possibly empty"); continue; }
      xs.forEach((u, j) => {
        const f = `${at}.${side}[${j}]`;
        if (!isObj(u)) { say("system.defaults", f, "{ instance, need, provider, tier? }"); return; }
        for (const k of Object.keys(u)) if (!(USE_KEYS as readonly string[]).includes(k) || (k === "why" && side === "follow")) say("system.key", `${f}.${k}`, "unknown key");
        if (typeof u.instance !== "string" || !INSTANCE_REF.test(u.instance)) say("system.defaults", `${f}.instance`, "<space or machine>/<chart>[@<project>]");
        else if (!ctx.instances.has(u.instance)) say("system.defaults", `${f}.instance`, `${u.instance} is not a release of the document`);
        if (typeof u.need !== "string" || !NEED_ID.test(u.need)) say("system.defaults", `${f}.need`, "a need id");
        const key = `${String(u.instance)}#${String(u.need)}`;
        if (seen.has(key)) say("system.defaults", f, `${String(u.instance)} ${String(u.need)} is listed twice`);
        seen.add(key);
        if (!ofThis(u.provider) || typeof u.provider !== "string") say("system.defaults", `${f}.provider`, `a provider of ${String(d.kind)}`);
        else if (side === "follow" && d.provider !== undefined && u.provider !== d.provider) say("system.defaults", `${f}.provider`, `a need that follows the default is bound to it (${String(d.provider)})`);
        tierOk(u.tier, `${f}.tier`);
        if (side === "own" && !(OWN_REASONS as readonly unknown[]).includes(u.why)) say("system.status", `${f}.why`, OWN_REASONS.join(", "));
      });
    }
  });
  return out;
}

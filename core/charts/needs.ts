// Needs of alta.chart/0.1 (docs/standards/alta-chart-0.1.md, "Needs"): a chart says it needs "a mind" or "a channel"
// instead of naming Claude or Telegram. The player binds each kind once to a provider (their onboarding choices) and
// every chart reuses that binding unless it says otherwise. Agents, parts and proofs name the need ("need:mind"); the
// engine binds. Providers are a closed table here (like the sign-in tools): their services, sign-ins, proofs and
// repairs come from their row, never from a chart. Pure: no disk, no network.

import type { Check, Text } from "../quests/standard";
import type { Host } from "../platform/platform";
import { missing, type Resources } from "../platform/resources";

export const NEED_KINDS = ["mind", "channel"] as const;
export type NeedKind = (typeof NEED_KINDS)[number];
/** What a provider of each kind may offer (closed): a need asks for some with `features`. */
export const NEED_FEATURES: Readonly<Record<NeedKind, readonly string[]>> = {
  mind: ["tools", "vision", "long-context", "json"],
  channel: ["push", "reply", "files", "voice", "buttons"],
};
export const NEED_ID = /^[a-z][a-z0-9-]{0,31}$/;
export const NEED_KEYS = ["$comment", "kind", "why", "accept", "model", "features", "prefer", "reuse", "optional"] as const;

/** A need as written: `{}` or `true` is broad (any provider of its kind, the player's own choice). */
export interface Need {
  kind?: NeedKind;
  why?: Text;
  accept?: string[];
  model?: string;
  features?: string[];
  prefer?: string[];
  reuse?: "owner" | "ask";
  optional?: boolean;
}
export type NeedDecl = Need | true;
/** A need with its kind known and its defaults filled. */
export interface NeedOf extends Need { id: string; kind: NeedKind; why: Text; reuse: "owner" | "ask"; optional: boolean }

/** The sentence the consent screen shows when a need has no `why`. */
export const NEED_WHY: Readonly<Record<NeedKind, Text>> = {
  mind: { en: "It needs a mind to think with.", fr: "Il a besoin d'un esprit pour penser." },
  channel: { en: "It needs a way to write to you.", fr: "Il a besoin d'un moyen de t'écrire." },
};

/** What leaves the machine through a provider of each kind (external.services `data`). */
export const NEED_DATA: Readonly<Record<NeedKind, "prompts" | "messages">> = { mind: "prompts", channel: "messages" };

export interface ProviderSignin { id: string; use: "signin.cli" | "channel.connect" | "channel.pair-approve"; args: Record<string, string>; proof: Check; why: Text; requires?: string[] }
export interface Provider {
  id: string;
  kind: NeedKind;
  label: Text;
  features: readonly string[];
  /** Runs on the machine (or in the game itself): nothing leaves it. */
  local: boolean;
  /** The engine's word for it (`alta-step --model` / `--channel`, the answers `default_model` and `channel`). */
  word: string;
  /** Mind: the providers of a "provider/model" id it serves (a pinned `model`). */
  models?: readonly string[];
  /** Not local: the online service, generated in `external.services` when it is bound. */
  service?: { name: string; hosts: readonly string[]; account: "none" | "free" | "paid"; homepage?: string };
  /** What connects it, in order (each a generated sign-in step). Empty: nothing to connect. */
  signins: readonly ProviderSignin[];
  /** The read-only proof that it still works (cheap): the `need` proof becomes this one. Absent: always met. */
  proof?: Check;
  /** The repairs of that proof, from the closed list of repair kinds. */
  repairs: readonly { id: string; kind: string; args: Record<string, string> }[];
  resources?: Resources;
  /** Can it be bound in a hosted world? Default yes. */
  hosted?: boolean;
  /** How the consent step names the binding: "will think with <this>", "will write to you <this>". */
  phrase: Text;
}

type T2 = { en: string; fr: string };
const t = (en: string, fr: string): T2 => ({ en, fr });

/** The closed table of providers. Order is the engine's recommendation order. */
export const PROVIDERS: readonly Provider[] = [
  {
    id: "claude", kind: "mind", label: t("Claude", "Claude"), features: ["tools", "vision", "long-context", "json"], local: false, word: "claude",
    models: ["anthropic"], service: { name: "Claude", hosts: ["claude.ai", "api.anthropic.com"], account: "paid", homepage: "https://claude.ai" },
    signins: [{ id: "need-claude", use: "signin.cli", args: { tool: "claude", flow: "link-code", hosts: "claude.ai" }, proof: { type: "signin", tool: "claude" } as Check,
      why: t("Connect your Claude subscription.", "Connecte ton abonnement Claude.") }],
    proof: { type: "signin", tool: "claude" } as Check,
    repairs: [{ id: "need-claude-again", kind: "signin.again", args: { signin: "need-claude" } }],
    phrase: t("your Claude subscription", "ton abonnement Claude"),
  },
  {
    id: "codex", kind: "mind", label: t("ChatGPT", "ChatGPT"), features: ["tools", "vision", "long-context", "json"], local: false, word: "codex",
    models: ["openai", "openai-codex"], service: { name: "ChatGPT", hosts: ["auth.openai.com", "chatgpt.com", "api.openai.com"], account: "paid", homepage: "https://chatgpt.com" },
    signins: [{ id: "need-codex", use: "signin.cli", args: { tool: "codex", flow: "device-code", hosts: "auth.openai.com" }, proof: { type: "signin", tool: "codex" } as Check,
      why: t("Connect your ChatGPT subscription.", "Connecte ton abonnement ChatGPT.") }],
    proof: { type: "signin", tool: "codex" } as Check,
    repairs: [{ id: "need-codex-again", kind: "signin.again", args: { signin: "need-codex" } }],
    phrase: t("your ChatGPT subscription", "ton abonnement ChatGPT"),
  },
  {
    id: "local", kind: "mind", label: t("A model on this machine", "Un modèle sur cette machine"), features: ["tools", "json"], local: true, word: "local",
    models: ["ollama"], signins: [], proof: { type: "model", mind: "local" } as Check, repairs: [],
    resources: { memory: "16Gi", disk: "6Gi" }, phrase: t("a model on this machine", "un modèle sur cette machine"),
  },
  {
    id: "telegram", kind: "channel", label: t("Telegram", "Telegram"), features: ["push", "reply", "files", "voice", "buttons"], local: false, word: "telegram",
    service: { name: "Telegram", hosts: ["api.telegram.org"], account: "free", homepage: "https://telegram.org" },
    signins: [
      { id: "need-telegram", use: "channel.connect", args: { channel: "telegram" }, proof: { type: "channel", id: "telegram" } as Check,
        why: t("Connect your Telegram bot.", "Connecte ton bot Telegram.") },
      { id: "need-telegram-pair", use: "channel.pair-approve", args: { channel: "telegram" }, proof: { type: "channel", id: "telegram", state: "paired" } as Check,
        why: t("Only your phone may talk to your agents.", "Seul ton téléphone peut parler à tes agents."), requires: ["signin:need-telegram"] },
    ],
    proof: { type: "channel", id: "telegram", state: "paired" } as Check,
    repairs: [
      { id: "need-telegram-reconnect", kind: "channel.reconnect", args: { channel: "telegram" } },
      { id: "need-telegram-pair", kind: "channel.pair", args: { channel: "telegram" } },
    ],
    phrase: t("on Telegram", "sur Telegram"),
  },
  {
    id: "world", kind: "channel", label: t("Here, in the game", "Ici, dans le jeu"), features: ["reply", "files", "buttons"], local: true, word: "none",
    signins: [], repairs: [], phrase: t("here, in the game", "ici, dans le jeu"),
  },
];
export const PROVIDER_IDS: readonly string[] = PROVIDERS.map(p => p.id);
export const provider = (id: unknown) => PROVIDERS.find(p => p.id === id);
export const providersOf = (kind: NeedKind) => PROVIDERS.filter(p => p.kind === kind);

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);

/** The kind of a need: its `kind`, else its id (`mind`), else the prefix of its id (`mind-deep`). */
export function needKindOf(id: string, decl: unknown): NeedKind | undefined {
  if (isObj(decl) && decl.kind !== undefined) return (NEED_KINDS as readonly unknown[]).includes(decl.kind) ? (decl.kind as NeedKind) : undefined;
  return inferredKind(id);
}
/** The kind its id alone says, or undefined. */
export function inferredKind(id: string): NeedKind | undefined {
  if ((NEED_KINDS as readonly string[]).includes(id)) return id as NeedKind;
  const pre = id.split("-")[0];
  return id.includes("-") && (NEED_KINDS as readonly string[]).includes(pre) ? (pre as NeedKind) : undefined;
}

/** The needs of a chart, kinds known and defaults filled (a need of unknown kind is left out: lint reports it). */
export function needsOf(c: { needs?: unknown }): Record<string, NeedOf> {
  const out: Record<string, NeedOf> = {};
  for (const [id, d] of Object.entries(isObj(c?.needs) ? c.needs : {})) {
    const kind = needKindOf(id, d);
    if (!kind || (d !== true && !isObj(d))) continue;
    const n = (d === true ? {} : d) as Need;
    out[id] = { ...n, id, kind, why: n.why ?? NEED_WHY[kind], reuse: n.reuse === "ask" ? "ask" : "owner", optional: n.optional === true };
  }
  return out;
}

/** "need:<id>" → id, or undefined. */
export const needRefOf = (v: unknown): string | undefined => (typeof v === "string" ? /^need:([a-z][a-z0-9-]{0,31})$/.exec(v)?.[1] : undefined);
export const isNeedRef = (v: unknown) => needRefOf(v) !== undefined;

/** The provider of a "provider/model" id, among the minds. */
export const mindOfModel = (model: unknown) => {
  const pre = typeof model === "string" && model.includes("/") ? model.split("/")[0] : undefined;
  return PROVIDERS.find(p => p.kind === "mind" && pre !== undefined && (p.models ?? []).includes(pre));
};

/** The providers a need may take, from what it says alone (kind, accept, model, features): no machine, no player. */
export function candidates(n: Pick<NeedOf, "kind" | "accept" | "model" | "features">): Provider[] {
  return providersOf(n.kind).filter(p =>
    (!Array.isArray(n.accept) || n.accept.includes(p.id))
    && (n.model === undefined || mindOfModel(n.model)?.id === p.id)
    && (!Array.isArray(n.features) || n.features.every(f => p.features.includes(f))));
}

// ---------------------------------------------------------------- bind

/** What the player has: their default per kind (onboarding answers), the providers already connected, the preset. */
export interface World {
  /** Their default provider per kind ("my install"). */
  owner?: Partial<Record<NeedKind, string>>;
  /** Providers already connected on this machine (their sign-in holds). */
  connected?: readonly string[];
  /** The preset "100% local": only providers that keep everything on the machine. */
  localOnly?: boolean;
  /** The player's own pick per need ("change", or the preset "customise"). */
  picked?: Readonly<Record<string, string>>;
}
export type BindStatus = "bound" | "connect" | "choose" | "unmet" | "skip";
export interface Binding {
  need: string; kind: NeedKind;
  status: BindStatus;
  /** The provider: bound, to connect, or preselected when the player is asked. */
  provider?: string;
  /** Every provider the player may pick, recommended first. */
  candidates: string[];
  /** The rule of `bind` that decided (0: the player's own pick). */
  rule: 0 | 2 | 3 | 4 | 5 | 6;
  optional: boolean;
  /** Why no provider fits (rule 2). */
  reason?: Text;
}

/** The engine's answers → the player's default per kind: `default_model` ("provider/model" or a word), `channel`. */
export function ownerFromAnswers(a: Record<string, unknown> | null | undefined): Partial<Record<NeedKind, string>> {
  const out: Partial<Record<NeedKind, string>> = {};
  const m = a?.default_model;
  const mind = typeof m === "string" ? (provider(m)?.kind === "mind" ? provider(m) : mindOfModel(m)) : undefined;
  if (mind) out.mind = mind.id;
  const ch = a?.channel;
  if (ch === "telegram") out.channel = "telegram";
  else if (ch === "none") out.channel = "world";
  return out;
}

const listOf = (xs: string[], lang: "en" | "fr") => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} ${lang === "en" ? "or" : "ou"} ${xs[xs.length - 1]}`);

/** Why no provider fits a need, in a sentence ("Asks for a mind with vision; yours has none"). */
function unmetReason(n: NeedOf, host: Host | undefined, localOnly: boolean): Text {
  const what = n.kind === "mind" ? t("a mind", "un esprit") : t("a channel", "un canal");
  const base = candidates(n);
  if (!base.length) {
    if (n.features?.length) return t(`Asks for ${what.en} with ${listOf(n.features, "en")}; none can.`, `Demande ${what.fr} avec ${listOf(n.features, "fr")} ; aucun ne peut.`);
    return t(`Asks for ${what.en} this game does not offer.`, `Demande ${what.fr} que ce jeu ne propose pas.`);
  }
  if (localOnly && base.every(p => !p.local)) return t(`Asks for ${what.en} that is not on this machine; you chose 100% local.`, `Demande ${what.fr} qui n'est pas sur cette machine ; tu as choisi 100 % local.`);
  const short = base.flatMap(p => (host ? missing(p.resources, host as never).map(x => x.key) : []));
  if (short.length) return t(`Asks for ${what.en} this machine is too small for (${[...new Set(short)].join(", ")}).`, `Demande ${what.fr} trop grand pour cette machine (${[...new Set(short)].join(", ")}).`);
  return t(`Asks for ${what.en} this machine cannot run.`, `Demande ${what.fr} que cette machine ne peut pas faire tourner.`);
}

/** Rule 1 for one need: the candidates that also fit this machine and the player's preset, recommended first. */
export function fitting(n: NeedOf, host?: Host, localOnly = false): Provider[] {
  const order = (p: Provider) => { const i = (n.prefer ?? []).indexOf(p.id); return i < 0 ? 100 + PROVIDERS.indexOf(p) : i; };
  return candidates(n)
    .filter(p => !(localOnly && !p.local))
    .filter(p => !host || (!(host.mode === "hosted" && p.hosted === false) && !missing(p.resources, host as never).length))
    .sort((a, b) => order(a) - order(b));
}

/**
 * Binds every need of a chart (pure). The first rule that applies:
 * 1. candidates: right kind, inside `accept`, with the `features`, the pinned `model`, that this machine can carry
 *    and, with "100% local", local only; 2. none: unmet, with the reason (the chart is greyed, never hidden);
 * 3. one candidate (pinned): bound when connected, else a connection; 4. `reuse` owner and the player's default is
 * a candidate: bound, no question; 5. another candidate already connected: proposed, preselected, one question;
 * 6. nothing connected: a choice, recommended first by `prefer` then by the engine, then the connection.
 * The player's own pick (`world.picked`) comes before 3 when it is a candidate.
 */
export function bind(chart: { needs?: unknown }, world: World = {}, machine?: Host): Record<string, Binding> {
  const out: Record<string, Binding> = {};
  const connected = new Set([...(world.connected ?? []), ...Object.values(world.owner ?? {}).filter((x): x is string => !!x)]);
  const ready = (p: Provider) => connected.has(p.id) || !p.signins.length;
  for (const n of Object.values(needsOf(chart))) {
    const cands = fitting(n, machine, !!world.localOnly);
    const ids = cands.map(p => p.id);
    const base = { need: n.id, kind: n.kind, candidates: ids, optional: n.optional };
    const decided = (p: Provider, rule: Binding["rule"]): Binding => ({ ...base, provider: p.id, status: ready(p) ? "bound" : "connect", rule });
    if (!cands.length) { out[n.id] = { ...base, status: n.optional ? "skip" : "unmet", rule: 2, reason: unmetReason(n, machine, !!world.localOnly) }; continue; }
    const pick = world.picked?.[n.id];
    const picked = cands.find(p => p.id === pick);
    if (picked) { out[n.id] = decided(picked, 0); continue; }
    if (cands.length === 1) { out[n.id] = decided(cands[0], 3); continue; }
    const mine = world.owner?.[n.kind];
    const own = n.reuse === "owner" ? cands.find(p => p.id === mine) : undefined;
    if (own) { out[n.id] = decided(own, 4); continue; }
    const other = cands.find(p => connected.has(p.id));
    out[n.id] = other ? { ...base, status: "choose", provider: other.id, rule: 5 } : { ...base, status: "choose", provider: cands[0].id, rule: 6 };
  }
  return out;
}

/** The provider each need goes with (bound, to connect, or preselected), as the `chosen` map keys "need:<id>". */
export function bindingValues(b: Record<string, Binding>): Record<string, string> {
  return Object.fromEntries(Object.values(b).filter(x => x.provider && x.status !== "unmet" && x.status !== "skip").map(x => [`need:${x.need}`, x.provider!]));
}

/** The words of one binding on the consent step: "will think with your Claude subscription". */
export function bindingWords(b: Binding): Text {
  const p = provider(b.provider);
  if (!p) return b.reason ?? t("No provider fits.", "Aucun fournisseur ne convient.");
  const ph = p.phrase as { en: string; fr: string };
  return b.kind === "mind" ? t(`will think with ${ph.en}`, `pensera avec ${ph.fr}`) : t(`will write to you ${ph.en}`, `t'écrira ${ph.fr}`);
}

/** One line per need for the consent step: "This chart will think with your Claude subscription · change". */
export function bindingLines(title: Text, b: Record<string, Binding>): { en: string[]; fr: string[] } {
  const ti = title as { en: string; fr: string };
  const out = { en: [] as string[], fr: [] as string[] };
  for (const x of Object.values(b)) {
    if (x.status === "unmet" || x.status === "skip") {
      const r = (x.reason ?? t("No provider fits.", "Aucun fournisseur ne convient.")) as { en: string; fr: string };
      out.en.push(`- ${x.need}: ${r.en}${x.status === "skip" ? " (optional: left out)" : ""}`);
      out.fr.push(`- ${x.need} : ${r.fr}${x.status === "skip" ? " (facultatif : laissé de côté)" : ""}`);
      continue;
    }
    const w = bindingWords(x) as { en: string; fr: string };
    const more = x.candidates.length > 1;
    out.en.push(`- ${ti.en} ${w.en}${more ? " · change" : ""}`);
    out.fr.push(`- ${ti.fr} ${w.fr}${more ? " · changer" : ""}`);
  }
  return out;
}

/** The online service a bound provider adds (external.services shape), or undefined for a local one. */
export function needService(needId: string, p: Provider, optional = false) {
  if (p.local || !p.service) return undefined;
  const purpose = p.kind === "mind"
    ? t(`It thinks with ${(p.phrase as { en: string }).en}: what you ask goes to ${p.service.name}.`, `Il pense avec ${(p.phrase as { fr: string }).fr} : ce que tu demandes part chez ${p.service.name}.`)
    : t(`It writes to you ${(p.phrase as { en: string }).en}.`, `Il t'écrit ${(p.phrase as { fr: string }).fr}.`);
  return {
    id: `need-${needId}`, name: p.service.name, purpose, ...(p.service.homepage ? { homepage: p.service.homepage } : {}),
    hosts: [...p.service.hosts], phase: ["run" as const], ...(optional ? { required: false } : {}), account: p.service.account,
    data: [NEED_DATA[p.kind]], need: needId,
  };
}

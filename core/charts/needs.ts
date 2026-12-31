// Needs of alta.chart/0.2 (docs/standards/alta-chart-extensions-0.2.md, "Needs"): a chart says it needs "a mind", "a channel",
// "a browser", "embeddings" (a way to index its memory), "rerank" (who ranks what its search finds), "a database", "speech" (a voice that reads text aloud) or
// "transcription" (voice notes turned into text) instead of naming Claude, Telegram, Chrome, Ollama or Postgres. The owner binds each kind once to a provider (their onboarding choices) and
// every chart reuses that binding unless it says otherwise. Agents, parts and proofs name the need ("need:mind"); the
// engine binds. Providers are a closed table here (like the sign-in tools): their services, sign-ins, proofs and
// repairs come from their row, never from a chart. Pure: no disk, no network.

import type { Text } from "../steps/text";
import type { Check } from "../steps/checks";
import type { Found, FoundFacts, Host } from "../platform/platform";
import { missing, type Resources } from "../platform/resources";

export const NEED_KINDS = ["mind", "channel", "browser", "embeddings", "rerank", "database", "speech", "transcription"] as const;
export type NeedKind = (typeof NEED_KINDS)[number];
/** What a provider of each kind may offer (closed): a need asks for some with `features`. */
export const NEED_FEATURES: Readonly<Record<NeedKind, readonly string[]>> = {
  mind: ["tools", "vision", "long-context", "json"],
  channel: ["push", "reply", "files", "voice", "buttons"],
  browser: ["downloads", "uploads", "headful"],
  embeddings: [],
  // RFC 0066: who puts the best results of the memory's search first. No feature to ask for.
  rerank: [],
  // `vector`: the extension `vector` can be created in the chart's database (RFC 0015).
  database: ["vector"],
  // RFC 0019: a voice that reads a text aloud, and voice notes turned into text. No feature to ask for yet.
  speech: [],
  transcription: [],
};
export const NEED_ID = /^[a-z][a-z0-9-]{0,31}$/;
export const NEED_KEYS = ["$comment", "kind", "why", "accept", "model", "tier", "features", "prefer", "default", "reuse", "optional", "apart", "sites", "from"] as const;
/**
 * How strong a model a mind need asks for (RFC 0028, closed): the agent is given the model of that tier of the
 * provider the need is bound to (`Provider.tiers`). A mind need with neither `tier` nor `model` takes `strong`.
 */
export const MIND_TIERS = ["light", "mid", "strong", "strongest"] as const;
export type MindTier = (typeof MIND_TIERS)[number];
export const DEFAULT_TIER: MindTier = "strong";
/** How the consent step names a tier, after the provider: "Thinking with the Claude subscription, a strong model". */
export const TIER_WORDS: Readonly<Record<MindTier, Text>> = {
  light: { en: "a light model", fr: "un modèle léger" },
  mid: { en: "a mid model", fr: "un modèle moyen" },
  strong: { en: "a strong model", fr: "un modèle fort" },
  strongest: { en: "the strongest model", fr: "le modèle le plus fort" },
};
/**
 * The connections of a machine (RFC 0031): each one is a channel (where the owner writes to the agents
 * and they answer), a source (where they read the owner's files, mail, calendar, notes; where they send files), an account
 * (an online service the owner signs in to: what they think, speak, transcribe or index with) or a part of the machine
 * (what runs on it: a local model, a database, a local browser or service). Closed lists.
 */
export const CONNECTION_KINDS = ["channel", "source", "account", "machine"] as const;
export type ConnectionKind = (typeof CONNECTION_KINDS)[number];
/** What a source is used for: `read` (the agents read from it), `send` (they put files there). */
export const DIRECTIONS = ["read", "send"] as const;
export type Direction = (typeof DIRECTIONS)[number];
/** The directions a connection of each kind may have: a source reads or receives. A channel, an account and a part of the machine have none: on a channel the agents read the messages sent to them and answer them, always. */
export const KIND_DIRECTIONS: Readonly<Record<ConnectionKind, readonly Direction[]>> = { channel: [], source: ["read", "send"], account: [], machine: [] };
/**
 * The section of the machine's settings where a need kind's defaults are chosen (RFC 0031 §2): a channel's on its own
 * page; every other one (a mind, a voice, a transcription, embeddings, the ranking, a browser, a database) with the accounts. Where
 * one provider's connection is listed is `providerConnection`.
 */
export const NEED_CONNECTION: Readonly<Record<NeedKind, ConnectionKind>> = {
  mind: "account", channel: "channel", browser: "account", embeddings: "account", rerank: "account", database: "account", speech: "account", transcription: "account",
};
/** A browser need lists at most this many sites (one sign-in step each). */
export const MAX_SITES = 8;

/** A need as written: `{}` or `true` is broad (any provider of its kind, the owner's own choice). */
export interface Need {
  kind?: NeedKind;
  why?: Text;
  accept?: string[];
  model?: string;
  /** A mind only, never with `model`: how strong a model the agent needs (RFC 0028). */
  tier?: MindTier;
  features?: string[];
  prefer?: string[];
  /** A candidate bound with no question when the owner has no default of the kind (rule 4b of `bind`, RFC 0005 §1). */
  default?: string;
  reuse?: "owner" | "ask";
  /** Another need of the chart, of the same kind: this one never goes with the provider that one goes with (RFC 0079). */
  apart?: string;
  optional?: boolean;
  /** A browser only: the sites where the agent must be signed in (host names, one sign-in step each). */
  sites?: string[];
  /** "$<value>": a choice value of the chart asks it, each answer naming a provider (RFC 0064, asked.ts). */
  from?: string;
}
export type NeedDecl = Need | true;
/** A need with its kind known and its defaults filled. */
export interface NeedOf extends Need { id: string; kind: NeedKind; why: Text; reuse: "owner" | "ask"; optional: boolean }

/** The sentence the consent screen shows when a need has no `why`. */
export const NEED_WHY: Readonly<Record<NeedKind, Text>> = {
  mind: { en: "It needs a mind to think with.", fr: "Il a besoin d'un esprit pour penser." },
  channel: { en: "It needs a channel for its messages.", fr: "Il a besoin d'un canal pour ses messages." },
  browser: { en: "It needs a browser signed in to the sites it uses.", fr: "Il a besoin d'un navigateur connecté aux sites qu'il utilise." },
  embeddings: { en: "It needs a way to index its memory for search.", fr: "Il a besoin d'un moyen d'indexer sa mémoire pour la recherche." },
  rerank: { en: "It needs to know who ranks what its search finds.", fr: "Il a besoin de savoir qui classe ce que sa recherche trouve." },
  database: { en: "It needs a database to keep its data.", fr: "Il a besoin d'une base de données pour garder ses données." },
  speech: { en: "It needs a voice to read its texts aloud.", fr: "Il a besoin d'une voix pour lire ses textes à voix haute." },
  transcription: { en: "It needs a way to turn voice notes into text.", fr: "Il a besoin d'un moyen de transformer les messages vocaux en texte." },
};

/** What leaves the machine through a provider of each kind (external.services `data`); for a browser, through its sites. */
export const NEED_DATA: Readonly<Record<NeedKind, "prompts" | "messages" | "browsing" | "files" | "audio">> = { mind: "prompts", channel: "messages", browser: "browsing", embeddings: "files", rerank: "files", database: "files", speech: "prompts", transcription: "audio" };

export interface ProviderSignin { id: string; use: "signin.cli" | "channel.connect" | "channel.pair-approve"; args: Record<string, string>; proof: Check; why: Text; requires?: string[] }
export interface Provider {
  id: string;
  kind: NeedKind;
  label: Text;
  features: readonly string[];
  /** Runs on the machine (or is the machine's own local inbox): nothing leaves it. */
  local: boolean;
  /** The engine's word for it (`alta-step --model` / `--channel`, the answers `default_model` and `channel`). */
  word: string;
  /**
   * Mind: the providers of a "provider/model" id it serves (a pinned `model`). Embeddings: the local models it pulls
   * (the targets of its `model.pull` repair), added to the chart's `models` when its row is carried.
   */
  models?: readonly string[];
  /**
   * The chart that puts it on the machine (its program, its service): a need bound to it adds that chart to the
   * chart's `requires.charts`, so the install puts it there first. Absent: nothing to install (or the setup does it).
   */
  chart?: string;
  /**
   * A mind that is not local: the model of each tier (RFC 0028), a reference of the engine's naming ("provider/model",
   * the naming of a need's `model`). Read from each provider's own model list; a change is a change of the engine.
   */
  tiers?: Readonly<Record<MindTier, string>>;
  /** Not local: the online service, generated in `external.services` when it is bound. */
  service?: { name: string; hosts: readonly string[]; account: "none" | "free" | "paid"; homepage?: string };
  /** What connects it, in order (each a generated sign-in step). Empty: nothing to connect. */
  signins: readonly ProviderSignin[];
  /** The read-only proof that it still works (cheap): the `need` proof becomes this one. Absent: always met. */
  proof?: Check;
  /** The repairs of that proof, from the closed list of repair kinds. */
  repairs: readonly { id: string; kind: string; args: Record<string, string> }[];
  /**
   * It works only beside some providers of another kind (RFC 0066): offered, and bound, only when the chart's need of
   * `kind` (else the owner's default of it) goes with one of `providers`. A need of such a kind follows the other one.
   */
  beside?: { kind: NeedKind; providers: readonly string[] };
  /** The absence of a service, not something the machine has: bound like any provider, never listed as a connection. */
  none?: true;
  /** A channel whose person is chosen when it is connected, with no pairing code. */
  names?: true;
  resources?: Resources;
  /** Can it be bound on a hosted machine? Default yes. */
  hosted?: boolean;
  /** Only on a hosted machine (the VM's own browser). */
  hostedOnly?: boolean;
  /** The systems it runs on (absent: any). */
  os?: readonly string[];
  /** What a machine of the owner must have (`gui`: a screen). */
  has?: readonly string[];
  /** What must have been found on the machine (`Host.found`, closed: `postgres`, a Postgres that is not Alta's own answers on the loopback). */
  found?: readonly string[];
  /**
   * Turned on by the owner only, never by default: out of the candidates unless the owner enabled it (a need that
   * names it in `accept` still counts it for lint and the catalogue's worst case). Bound with no question only when it
   * is the owner's own default; otherwise always asked. Its `consent` line is on every consent step that binds it.
   */
  optIn?: boolean;
  /** What the owner agrees to when it is bound, said on the consent step (an opt-in provider). */
  consent?: Text;
  /** A browser: where its sign-in steps happen ("in the agent's browser"). */
  signinWhere?: Text;
  /** How the consent step names the binding: "Thinking with <this>", "Messages sent <this>", "Memory indexed <this>". */
  phrase: Text;
  /**
   * A channel the guard can alert on by itself, with no runtime (RFC 0004 §5h): the `channel` word of the owner's
   * alert file (`~/.config/alta/alert.json`, read by the engine's sender `pulse.py tell`). Absent: not an alert channel.
   */
  alert?: string;
  /** A channel linked to the owner's own number (RFC 0041): the runtime knows the address, nobody is paired. */
  ownNumber?: true;
}

type T2 = { en: string; fr: string };
const t = (en: string, fr: string): T2 => ({ en, fr });

/** The closed table of providers. Order is the engine's recommendation order. */
/** The pick of an optional need the owner leaves unticked: no provider (a release's `bindings`, a need step's choice). */
export const NO_PROVIDER = "none";

export const PROVIDERS: readonly Provider[] = [
  {
    id: "claude", kind: "mind", label: t("Claude", "Claude"), features: ["tools", "vision", "long-context", "json"], local: false, word: "claude",
    models: ["anthropic"],
    // Anthropic's models as of 2026-12-24.
    tiers: { light: "anthropic/claude-haiku-5-5", mid: "anthropic/claude-sonnet-5-6", strong: "anthropic/claude-opus-5-6", strongest: "anthropic/claude-fable-5-2" },
    service: { name: "Claude", hosts: ["claude.ai", "api.anthropic.com"], account: "paid", homepage: "https://claude.ai" },
    signins: [{ id: "need-claude", use: "signin.cli", args: { tool: "claude", flow: "link-code", hosts: "claude.ai,claude.com,platform.claude.com" }, proof: { type: "signin", tool: "claude" } as Check,
      why: t("Connect the Claude subscription.", "Connecter l'abonnement Claude.") }],
    proof: { type: "signin", tool: "claude" } as Check,
    repairs: [{ id: "need-claude-again", kind: "signin.again", args: { signin: "need-claude" } }],
    phrase: t("the Claude subscription", "l'abonnement Claude"),
  },
  {
    id: "codex", kind: "mind", label: t("ChatGPT", "ChatGPT"), features: ["tools", "vision", "long-context", "json"], local: false, word: "codex",
    models: ["openai", "openai-codex"],
    // OpenAI's models as the bound runtime's provider page lists them on 2026-12-14 (Luna lower cost, Astra the default,
    // Sol the flagship); which of them a ChatGPT subscription exposes depends on the account.
    tiers: { light: "openai/gpt-6-luna", mid: "openai/gpt-6-astra", strong: "openai/gpt-6.1-sol", strongest: "openai/gpt-6.2-sol" },
    service: { name: "ChatGPT", hosts: ["auth.openai.com", "chatgpt.com", "api.openai.com"], account: "paid", homepage: "https://chatgpt.com" },
    signins: [{ id: "need-codex", use: "signin.cli", args: { tool: "codex", flow: "device-code", hosts: "auth.openai.com" }, proof: { type: "signin", tool: "codex" } as Check,
      why: t("Connect the ChatGPT subscription.", "Connecter l'abonnement ChatGPT.") }],
    proof: { type: "signin", tool: "codex" } as Check,
    repairs: [{ id: "need-codex-again", kind: "signin.again", args: { signin: "need-codex" } }],
    phrase: t("the ChatGPT subscription", "l'abonnement ChatGPT"),
  },
  {
    // RFC 0028: Gemini through a Gemini API key (the runtime's provider `google`, RFC 0028 §3). The key goes on standard input to `alta-mind-key set gemini`, which keeps it in the runtime's own
    // secret store; the bind then lets the runtime think with it.
    id: "gemini", kind: "mind", label: t("Gemini", "Gemini"), features: ["tools", "vision", "long-context", "json"], local: false, word: "gemini",
    models: ["google"],
    // Google's models as the bound runtime's provider page lists them on 2026-12-14: Gemini 4 Argon is the default and
    // the most capable.
    tiers: { light: "google/gemini-3.5-flash-lite", mid: "google/gemini-3.8-flash", strong: "google/gemini-4-argon", strongest: "google/gemini-4-argon" },
    service: { name: "Gemini API", hosts: ["generativelanguage.googleapis.com", "aistudio.google.com"], account: "paid", homepage: "https://aistudio.google.com" },
    signins: [{ id: "need-gemini", use: "signin.cli", args: { tool: "gemini", flow: "secret" }, proof: { type: "signin", tool: "gemini" } as Check,
      why: t("Give the Gemini API key.", "Donner la clé de l'API Gemini.") }],
    proof: { type: "signin", tool: "gemini" } as Check,
    repairs: [{ id: "need-gemini-again", kind: "signin.again", args: { signin: "need-gemini" } }],
    phrase: t("the Gemini API", "l'API Gemini"),
  },
  {
    // Gemini through Google Antigravity: Google's own Antigravity CLI (`agy`) signs in with the owner's Google account
    // and keeps that sign-in itself; the runtime runs it as an agent (its ACP server, `agy acp`; its models are
    // `acp-antigravity/<id>` as the CLI advertises them). The runtime never holds an Antigravity token
    // (Google's terms forbid a third-party sign-in to Antigravity; the CLI is Google's own client).
    id: "antigravity", kind: "mind", label: t("Antigravity", "Antigravity"), features: ["tools", "vision", "long-context", "json"], local: false, word: "antigravity",
    models: ["acp-antigravity"],
    // The Gemini 4 models the Antigravity CLI advertises for a Google AI account in December 2026 (Hydrogen fast,
    // Neon coding and tools, Carbon harder reasoning); which ones an account gets depends on its plan.
    tiers: { light: "acp-antigravity/gemini-4-hydrogen", mid: "acp-antigravity/gemini-4-neon", strong: "acp-antigravity/gemini-4-neon", strongest: "acp-antigravity/gemini-4-carbon" },
    service: { name: "Google Antigravity", hosts: ["accounts.google.com", "antigravity.google"], account: "free", homepage: "https://antigravity.google" },
    signins: [{ id: "need-antigravity", use: "signin.cli", args: { tool: "antigravity", flow: "link-code", hosts: "accounts.google.com" }, proof: { type: "signin", tool: "antigravity" } as Check,
      why: t("Connect the Google account to Antigravity.", "Connecter le compte Google à Antigravity.") }],
    proof: { type: "signin", tool: "antigravity" } as Check,
    repairs: [{ id: "need-antigravity-again", kind: "signin.again", args: { signin: "need-antigravity" } }],
    phrase: t("Antigravity, with the Google account", "Antigravity, avec le compte Google"),
  },
  {
    id: "local", kind: "mind", label: t("A model on this machine", "Un modèle sur cette machine"), features: ["tools", "json"], local: true, word: "local",
    models: ["ollama"], signins: [], proof: { type: "model", mind: "local" } as Check, repairs: [],
    resources: { memory: "16Gi", disk: "10Gi" }, phrase: t("a model on this machine", "un modèle sur cette machine"),
  },
  {
    id: "telegram", kind: "channel", label: t("Telegram", "Telegram"), features: ["push", "reply", "files", "voice", "buttons"], local: false, word: "telegram",
    service: { name: "Telegram", hosts: ["api.telegram.org"], account: "free", homepage: "https://telegram.org" },
    signins: [
      { id: "need-telegram", use: "channel.connect", args: { channel: "telegram" }, proof: { type: "channel", id: "telegram" } as Check,
        why: t("Connect the Telegram bot.", "Connecter le bot Telegram.") },
      { id: "need-telegram-pair", use: "channel.pair-approve", args: { channel: "telegram" }, proof: { type: "channel", id: "telegram", state: "paired" } as Check,
        why: t("Connect the phone to the Telegram bot.", "Relier le téléphone au bot Telegram."), requires: ["signin:need-telegram"] },
    ],
    proof: { type: "channel", id: "telegram", state: "paired" } as Check,
    repairs: [
      { id: "need-telegram-reconnect", kind: "channel.reconnect", args: { channel: "telegram" } },
      { id: "need-telegram-pair", kind: "channel.pair", args: { channel: "telegram" } },
    ],
    phrase: t("on Telegram", "sur Telegram"), alert: "telegram-bot",
  },
  // WhatsApp, Slack and Discord go through the bound runtime's own channels (its plugins), connected for the
  // machine: the main agent answers there. The engine has no channel of its own for them (its word `none`), so they
  // are never the engine's answer `channel` (ownerAnswer).
  {
    id: "whatsapp", kind: "channel", label: t("WhatsApp", "WhatsApp"), features: ["push", "reply", "files", "voice"], local: false, word: "none",
    service: { name: "WhatsApp", hosts: ["web.whatsapp.com", "*.whatsapp.net"], account: "free", homepage: "https://www.whatsapp.com" },
    // A linked device of the owner's own number: the owner writes in their own chat ("Message yourself"), which the
    // runtime admits; the contacts and the groups get no answer and no code. No token: the QR code shows in the page, to
    // scan. Automatic messages go to that same chat.
    signins: [
      { id: "need-whatsapp", use: "channel.connect", args: { channel: "whatsapp" }, proof: { type: "channel", id: "whatsapp" } as Check,
        why: t("Link WhatsApp: scan the QR code with the phone.", "Relier WhatsApp : scanner le QR code avec le téléphone.") },
    ],
    proof: { type: "channel", id: "whatsapp" } as Check,
    repairs: [{ id: "need-whatsapp-reconnect", kind: "channel.reconnect", args: { channel: "whatsapp" } }],
    phrase: t("on WhatsApp", "sur WhatsApp"), ownNumber: true,
  },
  {
    id: "slack", kind: "channel", label: t("Slack", "Slack"), features: ["push", "reply", "files", "buttons"], local: false, word: "none",
    service: { name: "Slack", hosts: ["slack.com", "*.slack.com"], account: "free", homepage: "https://slack.com" },
    signins: [
      { id: "need-slack", use: "channel.connect", args: { channel: "slack" }, proof: { type: "channel", id: "slack" } as Check,
        why: t("Connect the Slack app: its two tokens, and who talks with the agents.", "Connecter l'app Slack : ses deux jetons, et qui parle avec les agents.") },
    ],
    proof: { type: "channel", id: "slack" } as Check, names: true,
    repairs: [{ id: "need-slack-reconnect", kind: "channel.reconnect", args: { channel: "slack" } }],
    phrase: t("on Slack", "sur Slack"),
  },
  {
    id: "discord", kind: "channel", label: t("Discord", "Discord"), features: ["push", "reply", "files", "buttons"], local: false, word: "none",
    service: { name: "Discord", hosts: ["discord.com", "gateway.discord.gg", "cdn.discordapp.com"], account: "free", homepage: "https://discord.com" },
    signins: [
      { id: "need-discord", use: "channel.connect", args: { channel: "discord" }, proof: { type: "channel", id: "discord" } as Check,
        why: t("Connect the Discord bot.", "Connecter le bot Discord.") },
      { id: "need-discord-pair", use: "channel.pair-approve", args: { channel: "discord" }, proof: { type: "channel", id: "discord", state: "paired" } as Check,
        why: t("Enter the code the bot sent in Discord.", "Saisir le code envoyé par le bot dans Discord."), requires: ["signin:need-discord"] },
    ],
    proof: { type: "channel", id: "discord", state: "paired" } as Check,
    repairs: [
      { id: "need-discord-reconnect", kind: "channel.reconnect", args: { channel: "discord" } },
      { id: "need-discord-pair", kind: "channel.pair", args: { channel: "discord" } },
    ],
    phrase: t("on Discord", "sur Discord"),
  },
  {
    // The local inbox: the messages a renderer on the machine shows. Nothing to connect, no account, none of it leaves
    // the machine; the engine's word is `none` (no channel of its own).
    id: "inbox", kind: "channel", label: t("The local inbox", "La boîte de réception locale"), features: ["reply", "files", "buttons"], local: true, word: "none",
    signins: [], repairs: [], phrase: t("to the local inbox", "dans la boîte de réception locale"),
  },
  // Browsers run on the host: the online services are their sites, generated from the need's `sites`, one sign-in
  // step per site (`siteSignins`), never from the row.
  {
    id: "agent-chrome", kind: "browser", label: t("A dedicated Chrome", "Un Chrome dédié"), features: ["downloads", "uploads", "headful"], local: true, word: "agent-chrome",
    hosted: false, os: ["macos"], has: ["gui"], signins: [], repairs: [],
    phrase: t("a dedicated browser", "un navigateur dédié"),
    signinWhere: t("in the agent's browser (a Chrome profile of its own, apart from the owner's)", "dans le navigateur de l'agent (un profil Chrome à lui, à part de celui du propriétaire)"),
  },
  {
    id: "vm-chromium", kind: "browser", label: t("The browser of the server", "Le navigateur du serveur"), features: ["downloads", "uploads"], local: true, word: "vm-chromium",
    hostedOnly: true, signins: [], repairs: [],
    phrase: t("a dedicated browser on the server", "un navigateur dédié sur le serveur"),
    signinWhere: t("in the agent's browser, shown live in a window of the app (typed straight into the real site; nothing is recorded or kept)", "dans le navigateur de l'agent, montré en direct dans une fenêtre de l'app (la saisie va droit au vrai site ; rien n'est enregistré ni gardé)"),
  },
  {
    id: "owner-chrome", kind: "browser", label: t("The owner's own Chrome", "Le Chrome du propriétaire"), features: ["downloads", "uploads", "headful"], local: true, word: "owner-chrome",
    hosted: false, os: ["macos"], has: ["gui"], optIn: true, signins: [], repairs: [],
    phrase: t("the owner's own Chrome", "le Chrome du propriétaire"),
    consent: t("It drives the owner's own Chrome: it can see and use every site signed in there, and the history.", "Il pilote le Chrome du propriétaire : il peut voir et utiliser chaque site connecté, et l'historique."),
    signinWhere: t("in the owner's own Chrome", "dans le Chrome du propriétaire"),
  },
  // Embeddings (RFC 0005 §1): how the memory indexes its pages for search. A cloud provider's key is a sign-in of its
  // row, flow `secret`: the key goes on standard input to the program of its tool (SIGNIN_TOOLS), never into a chart.
  {
    id: "ollama", kind: "embeddings", label: t("Ollama, on this machine", "Ollama, sur cette machine"), features: [], local: true, word: "ollama",
    models: ["qwen3-embedding:0.6b"], signins: [], proof: { type: "embeddings", provider: "ollama" } as Check,
    repairs: [
      { id: "need-ollama-pull", kind: "model.pull", args: { model: "qwen3-embedding:0.6b" } },
      { id: "need-ollama-restart", kind: "service.restart", args: { id: "ollama" } },
    ],
    // Its embeddings model and the chat model the memory works with locally (qwen3:8b): 6 GB on disk, 5 GB once loaded.
    resources: { memory: "16Gi", disk: "6Gi" }, phrase: t("on this machine", "sur cette machine"),
  },
  {
    id: "openai", kind: "embeddings", label: t("OpenAI API", "API OpenAI"), features: [], local: false, word: "openai",
    service: { name: "OpenAI API", hosts: ["api.openai.com"], account: "paid", homepage: "https://platform.openai.com" },
    signins: [{ id: "need-openai", use: "signin.cli", args: { tool: "openai", flow: "secret" }, proof: { type: "signin", tool: "openai" } as Check,
      why: t("Connect the OpenAI API key.", "Connecter la clé de l'API OpenAI.") }],
    proof: { type: "embeddings", provider: "openai" } as Check,
    repairs: [{ id: "need-openai-again", kind: "signin.again", args: { signin: "need-openai" } }],
    phrase: t("with the OpenAI API", "avec l'API OpenAI"),
  },
  {
    id: "voyage", kind: "embeddings", label: t("Voyage AI", "Voyage AI"), features: [], local: false, word: "voyage",
    service: { name: "Voyage AI", hosts: ["api.voyageai.com"], account: "paid", homepage: "https://www.voyageai.com" },
    signins: [{ id: "need-voyage", use: "signin.cli", args: { tool: "voyage", flow: "secret" }, proof: { type: "signin", tool: "voyage" } as Check,
      why: t("Connect the Voyage AI API key.", "Connecter la clé de l'API Voyage AI.") }],
    proof: { type: "embeddings", provider: "voyage" } as Check,
    repairs: [{ id: "need-voyage-again", kind: "signin.again", args: { signin: "need-voyage" } }],
    phrase: t("with Voyage AI", "avec Voyage AI"),
  },
  // The ranking of what the memory's search finds (RFC 0066). `memory-order` is the memory's own order: nothing is sent,
  // nothing is installed. Voyage AI reads the search and the excerpts found, and puts the best ones first; its key is the
  // one of its embeddings (the same tool), so a memory indexed with Voyage AI is ranked by it with no question.
  {
    id: "memory-order", kind: "rerank", label: t("The memory's own order", "L'ordre de la mémoire"), features: [], local: true, none: true, word: "none",
    beside: { kind: "embeddings", providers: ["ollama", "openai"] },
    signins: [], repairs: [],
    phrase: t("by the memory itself", "par la mémoire elle-même"),
  },
  {
    id: "voyage-rerank", kind: "rerank", label: t("Voyage AI ranking", "Classement Voyage AI"), features: [], local: false, word: "voyage",
    beside: { kind: "embeddings", providers: ["openai", "voyage"] },
    service: { name: "Voyage AI", hosts: ["api.voyageai.com"], account: "paid", homepage: "https://www.voyageai.com" },
    signins: [{ id: "need-voyage", use: "signin.cli", args: { tool: "voyage", flow: "secret" }, proof: { type: "signin", tool: "voyage" } as Check,
      why: t("Connect the Voyage AI API key.", "Connecter la clé de l'API Voyage AI.") }],
    proof: { type: "rerank", provider: "voyage-rerank" } as Check,
    repairs: [{ id: "need-voyage-again", kind: "signin.again", args: { signin: "need-voyage" } }],
    phrase: t("by Voyage AI", "par Voyage AI"),
  },
  // A database (RFC 0015): where a chart keeps its data. Both run on the machine, on the loopback only. `postgres-own`
  // is Alta's own Postgres (its data folder, its service, its port). `postgres-existing` is the Postgres that already
  // answers there (`found`): nothing of it is stopped or reconfigured; its sign-in asks for a password only when that
  // Postgres refuses the owner's user (its proof is met otherwise), flow `secret`: the password goes on standard input
  // to the program of its tool (SIGNIN_TOOLS), never into a chart.
  {
    id: "postgres-own", kind: "database", label: t("A dedicated Postgres", "Un Postgres dédié"), features: ["vector"], local: true, word: "own",
    signins: [], proof: { type: "database", provider: "postgres-own" } as Check,
    repairs: [{ id: "need-postgres-own-restart", kind: "service.restart", args: { id: "postgres" } }],
    // No `resources`: it is the one provider every machine has (a choice step keeps a choice on the smallest machine).
    phrase: t("in a dedicated Postgres", "dans un Postgres dédié"),
  },
  {
    id: "postgres-existing", kind: "database", label: t("The Postgres already on this machine", "Le Postgres déjà présent sur cette machine"), features: ["vector"], local: true, word: "existing",
    found: ["postgres"],
    signins: [{ id: "need-postgres", use: "signin.cli", args: { tool: "postgres", flow: "secret" }, proof: { type: "signin", tool: "postgres" } as Check,
      why: t("Let Alta into the Postgres already on this machine.", "Donner à Alta l'accès au Postgres déjà présent sur cette machine.") }],
    proof: { type: "database", provider: "postgres-existing" } as Check,
    repairs: [{ id: "need-postgres-again", kind: "signin.again", args: { signin: "need-postgres" } }],
    phrase: t("in the Postgres already on this machine", "dans le Postgres déjà présent sur cette machine"),
    consent: t("A database is added to that Postgres; nothing else of it is changed.", "Une base est ajoutée à ce Postgres ; rien d'autre n'y est modifié."),
  },
  // Speech (RFC 0019): a voice that reads a text aloud. `qwen3-tts` is the server of the chart `local-voice`, on the
  // loopback only (its README: about 4 GB of models; real time from 16 GB of memory). Online, the OpenAI API: the text
  // goes there, the key is a sign-in of the row, flow `secret`.
  {
    id: "qwen3-tts", kind: "speech", label: t("A voice on this machine", "Une voix sur cette machine"), features: [], local: true, word: "local",
    chart: "local-voice", signins: [], proof: { type: "service", url: "http://127.0.0.1:8797/" } as Check, repairs: [],
    resources: { memory: "16Gi", disk: "4Gi" }, phrase: t("with a voice on this machine", "avec une voix sur cette machine"),
  },
  {
    id: "openai-speech", kind: "speech", label: t("OpenAI voice", "Voix OpenAI"), features: [], local: false, word: "openai",
    service: { name: "OpenAI API", hosts: ["api.openai.com"], account: "paid", homepage: "https://platform.openai.com" },
    signins: [{ id: "need-openai-speech", use: "signin.cli", args: { tool: "openai", flow: "secret" }, proof: { type: "signin", tool: "openai" } as Check,
      why: t("Connect the OpenAI API key.", "Connecter la clé de l'API OpenAI.") }],
    proof: { type: "signin", tool: "openai" } as Check,
    repairs: [{ id: "need-openai-speech-again", kind: "signin.again", args: { signin: "need-openai-speech" } }],
    phrase: t("with the OpenAI API", "avec l'API OpenAI"),
  },
  {
    id: "elevenlabs-speech", kind: "speech", label: t("ElevenLabs voice", "Voix ElevenLabs"), features: [], local: false, word: "elevenlabs",
    service: { name: "ElevenLabs", hosts: ["api.elevenlabs.io"], account: "paid", homepage: "https://elevenlabs.io" },
    signins: [{ id: "need-elevenlabs-speech", use: "signin.cli", args: { tool: "elevenlabs", flow: "secret" }, proof: { type: "signin", tool: "elevenlabs" } as Check,
      why: t("Connect the ElevenLabs API key.", "Connecter la clé de l'API ElevenLabs.") }],
    proof: { type: "signin", tool: "elevenlabs" } as Check,
    repairs: [{ id: "need-elevenlabs-speech-again", kind: "signin.again", args: { signin: "need-elevenlabs-speech" } }],
    phrase: t("with the ElevenLabs API", "avec l'API ElevenLabs"),
  },
  // Transcription (RFC 0019): voice notes turned into text. `whisper` is whisper-cli and the model the chart
  // `local-transcription` downloads (about 550 MB), bound into the runtime by `transcription.connect`. Online, the
  // OpenAI API: the recording goes there.
  {
    id: "whisper", kind: "transcription", label: t("Whisper, on this machine", "Whisper, sur cette machine"), features: [], local: true, word: "local",
    chart: "local-transcription", signins: [], proof: { type: "transcription", local: true } as Check, repairs: [],
    resources: { disk: "600Mi" }, phrase: t("on this machine", "sur cette machine"),
  },
  {
    id: "openai-transcription", kind: "transcription", label: t("OpenAI transcription", "Transcription OpenAI"), features: [], local: false, word: "openai",
    service: { name: "OpenAI API", hosts: ["api.openai.com"], account: "paid", homepage: "https://platform.openai.com" },
    signins: [{ id: "need-openai-transcription", use: "signin.cli", args: { tool: "openai", flow: "secret" }, proof: { type: "signin", tool: "openai" } as Check,
      why: t("Connect the OpenAI API key.", "Connecter la clé de l'API OpenAI.") }],
    proof: { type: "signin", tool: "openai" } as Check,
    repairs: [{ id: "need-openai-transcription-again", kind: "signin.again", args: { signin: "need-openai-transcription" } }],
    phrase: t("with the OpenAI API", "avec l'API OpenAI"),
  },
];
export const PROVIDER_IDS: readonly string[] = PROVIDERS.map(p => p.id);
/** A channel whose owner is known: paired by a code (`channel.pair-approve`), the linked number itself (`ownNumber`), or chosen when it is connected (`names`). */
const reaches = (p: Provider): boolean => p.ownNumber === true || p.names === true || p.signins.some(s => s.use === "channel.pair-approve");
/**
 * Is this provider bound into the runtime by the runtime's verb `bind` (alta-runtime §3)? Every mind: the runtime must
 * think with the provider the need is bound to, whatever it is (Claude or ChatGPT after their sign-ins, a model on this
 * machine with no sign-in), so changing the provider binds the new one the same way. A channel has its own steps; with
 * `primary` (a system chart's channel need, RFC 0041), a channel whose owner is known is bound too: the runtime then
 * sends the messages no conversation asked for (automations, alerts) to them there.
 */
export const bindsRuntime = (p: Provider | undefined, primary = false): boolean => !!p && (p.kind === "mind" || (primary && p.kind === "channel" && reaches(p)));
/**
 * Does the machine's runtime propose this provider (`carried`: its manifest's `provides`, alta-runtime §2)? A provider
 * that never goes through the runtime (the local inbox, a memory's search, a database) is always there.
 */
export const runtimeCarries = (p: Provider, carried: Setup["carried"]): boolean => {
  const of = carried?.[p.kind];
  return !of || of.includes(p.id) || !(p.kind === "browser" || bindsRuntime(p, true));
};
/** The providers of the executor `runtime.bind`: every mind, and with `primary` every channel whose owner is known. */
export const RUNTIME_BOUND_MINDS: readonly string[] = PROVIDERS.filter(p => bindsRuntime(p)).map(p => p.id);
export const RUNTIME_BOUND_CHANNELS: readonly string[] = PROVIDERS.filter(p => p.kind === "channel" && bindsRuntime(p, true)).map(p => p.id);
export const provider = (id: unknown) => PROVIDERS.find(p => p.id === id);
/** The providers the guard can alert on (their `alert` word), in the table's order. */
export const ALERT_PROVIDERS: readonly string[] = PROVIDERS.filter(p => p.alert).map(p => p.id);
/** The provider of an alert file's `channel` word (telegram-bot → telegram); a channel no provider has: the word as is. */
export const alertProvider = (channel: string): string => PROVIDERS.find(p => p.alert === channel)?.id ?? channel;
export const providersOf = (kind: NeedKind) => PROVIDERS.filter(p => p.kind === kind);
/**
 * The section of the machine's connections a provider is in (RFC 0031 §2, RFC 0038 §5), or undefined for an unknown id:
 * a channel provider is a channel; one that runs on this machine (`local`: a model, a database, a browser, a service,
 * even one that asks a password) a part of the machine; any other an account.
 */
export const providerConnection = (id: unknown): ConnectionKind | undefined => {
  const p = provider(id);
  return !p ? undefined : p.kind === "channel" ? "channel" : p.local ? "machine" : "account";
};
/**
 * The model an agent whose need is bound to `providerId` is given (RFC 0028 §5): the need's pinned `model`, else the
 * provider's model of the need's tier (`strong` by default). Undefined for a provider with no tiers (a model on this
 * machine: the runtime resolves it) or that is not a mind. For the `strong` tier the machine's own setting comes first
 * (`machineModelFirst`).
 */
export function tierModel(providerId: unknown, need: { model?: unknown; tier?: unknown } = {}): string | undefined {
  if (typeof need.model === "string" && need.model) return need.model;
  const p = provider(providerId);
  if (!p || p.kind !== "mind" || !p.tiers) return undefined;
  const tier = (MIND_TIERS as readonly string[]).includes(need.tier as string) ? (need.tier as MindTier) : DEFAULT_TIER;
  return p.tiers[tier];
}
/**
 * Does the model the machine is set on win over `tierModel`: the need pins none and asks for the default tier, `strong`,
 * which is the one a runtime is set on. The runtime's default model is then the agent's when it is one of the same
 * provider (`RenderInput.modelDefault`, alta-runtime §3).
 */
export const machineModelFirst = (need: { model?: unknown; tier?: unknown } = {}): boolean =>
  !(typeof need.model === "string" && need.model) && (!(MIND_TIERS as readonly unknown[]).includes(need.tier) || need.tier === DEFAULT_TIER);
/** Are two model references (`provider/model`) of the same mind provider. */
export const sameMind = (a: unknown, b: unknown): boolean => { const p = mindOfModel(a)?.id; return p !== undefined && p === mindOfModel(b)?.id; };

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

/** The provider of a kind an answer of the chart names: its id, or the engine's word for it (`local`, `openai`). */
export const choiceProvider = (kind: NeedKind, id: unknown): Provider | undefined =>
  providersOf(kind).find(p => p.id === id) ?? providersOf(kind).find(p => p.word === id && p.word !== NO_PROVIDER);

/**
 * The needs of a chart the engine binds, kinds known and defaults filled (a need of unknown kind is left out: lint
 * reports it; so is one a value of the chart asks, `from`: its answer binds it, asked.ts).
 */
export function needsOf(c: { needs?: unknown }): Record<string, NeedOf> {
  const out: Record<string, NeedOf> = {};
  for (const [id, d] of Object.entries(isObj(c?.needs) ? c.needs : {})) {
    const kind = needKindOf(id, d);
    if (!kind || (d !== true && !isObj(d)) || (isObj(d) && d.from !== undefined)) continue;
    const n = (d === true ? {} : d) as Need;
    out[id] = { ...n, id, kind, why: n.why ?? NEED_WHY[kind], reuse: n.reuse === "ask" ? "ask" : "owner", optional: n.optional === true };
  }
  return out;
}

/** "need:<id>" → id, or undefined. */
export const needRefOf = (v: unknown): string | undefined => (typeof v === "string" ? /^need:([a-z][a-z0-9-]{0,31})$/.exec(v)?.[1] : undefined);
export const isNeedRef = (v: unknown) => needRefOf(v) !== undefined;

/**
 * The needs a check names in its arguments (`model { mind: "need:mind" }`): each argument whose whole string is
 * `"need:<id>"`, in order, and those of each entry of an `all` (field `of[<i>].<field>`). A `need` check names its need
 * by `id` (its own form) and is not counted here.
 */
export function checkNeedRefs(k: unknown): { field: string; need: string }[] {
  if (!isObj(k) || k.type === "need") return [];
  if (k.type === "all") return (Array.isArray(k.of) ? k.of : []).flatMap((x, i) => checkNeedRefs(x).map(r => ({ ...r, field: `of[${i}].${r.field}` })));
  const refs = (o: Record<string, unknown>, pre = "") => Object.entries(o).flatMap(([f, v]) => { const n = needRefOf(v); return n === undefined ? [] : [{ field: `${pre}${f}`, need: n }]; });
  // `part { id, inputs: { <input>: "need:<id>" } }`: the inputs the part was applied with name their needs too.
  const inputs = k.type === "part" && isObj(k.inputs) ? refs(k.inputs, "inputs.") : [];
  return [...refs(Object.fromEntries(Object.entries(k).filter(([f]) => f !== "type" && f !== "when" && f !== "inputs"))), ...inputs];
}

/** A check with one argument set: `field` as `checkNeedRefs` names it (`mind`, or `inputs.channel`, never inside `all`). */
export function withCheckArg<K>(k: K, field: string, v: unknown): K {
  const o = k as Record<string, unknown>;
  if (field.startsWith("inputs.")) return { ...o, inputs: { ...(o.inputs as object), [field.slice(7)]: v } } as K;
  return { ...o, [field]: v } as K;
}

/**
 * The engine's word of a provider (claude, codex, local, telegram, none): what a part is applied with when an argument
 * names the need it is bound to (`resolveRefs`), and what a `part` check compares with the part's marker.
 */
export const providerWord = (id: unknown): string | undefined => provider(id)?.word;

/**
 * A check with each `"need:<id>"` argument replaced by the provider id that need is bound to (`provider(id)`):
 * `model { mind: "need:mind" }` bound to `local` reads `model { mind: "local" }`. Undefined when a need it names has no
 * provider (unmet, or an optional need left out): the check does not apply.
 */
export function resolveCheckNeeds<K>(k: K, providerOf: (need: string) => string | undefined): K | undefined {
  const refs = checkNeedRefs(k);
  if (!refs.length) return k;
  if ((k as { type?: unknown }).type === "all") {
    const of = ((k as { of: unknown[] }).of).map(x => resolveCheckNeeds(x, providerOf));
    return of.some(x => x === undefined) ? undefined : ({ ...(k as object), of } as K);
  }
  let out = k;
  for (const r of refs) {
    const p = providerOf(r.need);
    if (p === undefined) return undefined;
    out = withCheckArg(out, r.field, p);
  }
  return out;
}

/** The provider of a "provider/model" id, among the minds. */
export const mindOfModel = (model: unknown) => {
  const pre = typeof model === "string" && model.includes("/") ? model.split("/")[0] : undefined;
  return PROVIDERS.find(p => p.kind === "mind" && pre !== undefined && (p.models ?? []).includes(pre));
};

/**
 * The providers a need may take, from what it says alone (kind, accept, model, features): no machine, no owner. An
 * opt-in provider (`owner-chrome`) is one only when the owner enabled it or the need names it in `accept`.
 */
export function candidates(n: Pick<NeedOf, "kind" | "accept" | "model" | "features">, enabled: readonly string[] = []): Provider[] {
  return providersOf(n.kind).filter(p =>
    (!p.optIn || enabled.includes(p.id) || (Array.isArray(n.accept) && n.accept.includes(p.id)))
    && (!Array.isArray(n.accept) || n.accept.includes(p.id))
    && (n.model === undefined || mindOfModel(n.model)?.id === p.id)
    && (!Array.isArray(n.features) || n.features.every(f => p.features.includes(f))));
}

// ---------------------------------------------------------------- bind

/** The owner's setup on this machine: their default per kind (onboarding answers), the providers already connected, the preset. */
export interface Setup {
  /** Their default provider per kind ("my install"). */
  owner?: Partial<Record<NeedKind, string>>;
  /** Providers already connected on this machine (their sign-in holds). */
  connected?: readonly string[];
  /** The preset "100% local": only providers that keep everything on the machine. */
  localOnly?: boolean;
  /** The owner's own pick per need ("change", or the preset "customise"). */
  picked?: Readonly<Record<string, string>>;
  /** Opt-in providers the owner turned on (`owner-chrome`); the owner's own default of a kind counts as turned on. */
  enabled?: readonly string[];
  /** The providers the machine's runtime proposes, by kind (its manifest's `provides`); a kind left out: every one. */
  carried?: Partial<Record<string, readonly string[]>>;
}
export type BindStatus = "bound" | "connect" | "choose" | "unmet" | "skip";
export interface Binding {
  need: string; kind: NeedKind;
  status: BindStatus;
  /** The provider: bound, to connect, or preselected when the owner is asked. */
  provider?: string;
  /** Every provider the owner may pick, recommended first. */
  candidates: string[];
  /** The providers only this machine's resources leave out: shown greyed, never bound. */
  tooBig?: string[];
  /** The minds only the machine's runtime leaves out: shown greyed, never bound. */
  notCarried?: string[];
  /** What is known of a candidate already on the machine (`Host.facts`), per provider id: said on its choice. */
  facts?: Record<string, FoundFacts>;
  /** The rule of `bind` that decided (0: the owner's own pick). */
  rule: 0 | 2 | 3 | 4 | "4b" | 5 | 6;
  optional: boolean;
  /** Why no provider fits (rule 2). */
  reason?: Text;
  /** A browser: the sites where the agent must be signed in. */
  sites?: string[];
  /** A mind whose need writes `tier` (RFC 0028): how strong a model; absent, `strong` (or the pinned `model`). */
  tier?: MindTier;
  /** A mind whose need pins a model: that model (the consent step then names no tier). */
  model?: string;
}

/**
 * The engine's answers file (~/.config/alta/onboarding.json) → the owner's default per kind (the owner profile):
 * `model` (the engine's own key for the mind: local, claude, codex), else `default_model` ("provider/model" or a word),
 * `channel` (telegram or none), `embeddings` (ollama, openai or voyage: the provider's word, RFC 0005 §1), `rerank`
 * (none or voyage, RFC 0066) and
 * `database` (own or existing, RFC 0015).
 */
export function ownerFromAnswers(a: Record<string, unknown> | null | undefined): Partial<Record<NeedKind, string>> {
  const out: Partial<Record<NeedKind, string>> = {};
  const m = typeof a?.model === "string" && provider(a.model)?.kind === "mind" ? a.model : a?.default_model;
  const mind = typeof m === "string" ? (provider(m)?.kind === "mind" ? provider(m) : mindOfModel(m)) : undefined;
  if (mind) out.mind = mind.id;
  const ch = a?.channel;
  if (ch === "telegram") out.channel = "telegram";
  else if (ch === "none") out.channel = "inbox";
  // The browser: absent, the host's own (the agent's Chrome, the server's Chromium); the owner may turn on their own.
  const br = a?.browser;
  if (typeof br === "string" && provider(br)?.kind === "browser") out.browser = br;
  const em = providersOf("embeddings").find(p => p.word === a?.embeddings);
  if (em) out.embeddings = em.id;
  const rk = providersOf("rerank").find(p => p.word === a?.rerank);
  if (rk) out.rerank = rk.id;
  const db = providersOf("database").find(p => p.word === a?.database);
  if (db) out.database = db.id;
  // The voice and the transcription (RFC 0031 §6): the provider's word, as the machine's default of the kind.
  for (const k of ["speech", "transcription"] as const) { const x = providersOf(k).find(p => p.word === a?.[k]); if (x) out[k] = x.id; }
  return out;
}

/**
 * The keys of the engine's answers file that keep the owner's default of a kind (the inverse of ownerFromAnswers):
 * what a `system` chart's need step writes, and the machine's default when the owner changes it (RFC 0031 §6). The
 * browser is kept by its provider id, the voice and the transcription by their provider's word.
 */
export function ownerAnswer(kind: NeedKind, providerId: string): Record<string, string> | undefined {
  const p = provider(providerId);
  if (!p || p.kind !== kind) return undefined;
  if (kind === "mind") return { model: p.word };
  // A channel the engine has no word of its own for (WhatsApp, Slack, Discord: the runtime's): not an answer.
  if (kind === "channel") return p.word !== "none" || p.local ? { channel: p.word } : undefined;
  if (kind === "embeddings") return { embeddings: p.word };
  if (kind === "rerank") return { rerank: p.word };
  if (kind === "database") return { database: p.word };
  if (kind === "browser") return { browser: p.id };
  if (kind === "speech") return { speech: p.word };
  if (kind === "transcription") return { transcription: p.word };
  return undefined;
}

const listOf = (xs: string[], lang: "en" | "fr", and = false) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} ${and ? (lang === "en" ? "and" : "et") : (lang === "en" ? "or" : "ou")} ${xs[xs.length - 1]}`);

/** Why no provider fits a need, in a sentence ("Asks for a mind with vision; none has it"). */
/** A need's kind in a sentence ("Asks for a mind …"). */
const NEED_WHAT: Readonly<Record<NeedKind, T2>> = {
  mind: t("a mind", "un esprit"), channel: t("a channel", "un canal"), browser: t("a browser", "un navigateur"),
  embeddings: t("a way to index the memory", "un moyen d'indexer la mémoire"),
  rerank: t("a way to rank what the memory finds", "un moyen de classer ce que la mémoire trouve"),
  database: t("a database", "une base de données"),
  speech: t("a voice", "une voix"),
  transcription: t("a way to turn voice notes into text", "un moyen de transformer les messages vocaux en texte"),
};

const notCarriedReason = (n: NeedOf): Text => t(`Asks for ${NEED_WHAT[n.kind].en} the agent of this machine does not have.`, `Demande ${NEED_WHAT[n.kind].fr} que l'agent de cette machine n'a pas.`);

function unmetReason(n: NeedOf, host: Host | undefined, localOnly: boolean): Text {
  const what = NEED_WHAT[n.kind];
  const base = candidates(n);
  if (base.length && base.every(p => p.optIn)) return t(`Asks for ${what.en} that drives the owner's own Chrome; it is not turned on.`, `Demande ${what.fr} qui pilote le Chrome du propriétaire ; il n'est pas activé.`);
  if (!base.length) {
    if (n.features?.length) return t(`Asks for ${what.en} with ${listOf(n.features, "en")}; none can.`, `Demande ${what.fr} avec ${listOf(n.features, "fr")} ; aucun ne peut.`);
    return t(`Asks for ${what.en} this app does not offer.`, `Demande ${what.fr} que cette app ne propose pas.`);
  }
  if (localOnly && sitesOf(n).length) return t(`Asks for ${what.en} signed in to online sites; the owner chose 100% local.`, `Demande ${what.fr} connecté à des sites en ligne ; le propriétaire a choisi 100 % local.`);
  if (localOnly && base.every(p => !p.local)) return t(`Asks for ${what.en} that is not on this machine; the owner chose 100% local.`, `Demande ${what.fr} qui n'est pas sur cette machine ; le propriétaire a choisi 100 % local.`);
  const short = base.flatMap(p => (host ? missing(p.resources, host as never).map(x => x.key) : []));
  if (short.length) return t(`Asks for ${what.en} this machine is too small for (${[...new Set(short)].join(", ")}).`, `Demande ${what.fr} trop grand pour cette machine (${[...new Set(short)].join(", ")}).`);
  return t(`Asks for ${what.en} this machine cannot run.`, `Demande ${what.fr} que cette machine ne peut pas faire tourner.`);
}

/** Why an optional need kept apart from another one is left out until its provider is picked. */
const apartReason = (n: NeedOf): Text => t(`Not used until a provider other than the one of ${n.apart} is chosen.`, `Non utilisé tant qu'un autre fournisseur que celui de ${n.apart} n'est pas choisi.`);
/** Why an optional need is left out when none of its candidates is connected: it asks for no connection by itself. */
function notConnectedReason(n: NeedOf): Text {
  const what = NEED_WHAT[n.kind];
  const feat = n.features?.length ? t(` with ${listOf(n.features, "en")}`, ` avec ${listOf(n.features, "fr")}`) : t("", "");
  return t(`Asks for ${what.en}${feat.en} not connected yet.`, `Demande ${what.fr}${feat.fr} pas encore connecté.`);
}

/** The provider of each kind a chart goes with, as far as it is known: what a provider that works `beside` one reads. */
export type Beside = Partial<Record<NeedKind, string>>;
/** Does this provider work with those the chart goes with (`beside`)? Yes while that kind has no provider yet. */
export const worksBeside = (p: Provider, going: Beside): boolean => {
  const other = p.beside && going[p.beside.kind];
  return !other || p.beside!.providers.includes(other);
};
/** Why a provider is not offered here: it works with other providers of the kind it goes beside. */
export const besideReason = (p: Provider): Text => {
  const names = (p.beside?.providers ?? []).map(id => provider(id)!.label as T2);
  return t(`Goes with ${listOf(names.map(x => x.en), "en")}.`, `Va avec ${listOf(names.map(x => x.fr), "fr")}.`);
};
/** The kinds whose providers follow another kind's (`beside`): bound after it, and again when it changes. */
const followers = (kind?: NeedKind): NeedKind[] => NEED_KINDS.filter(k => providersOf(k).some(p => p.beside && (kind === undefined || p.beside.kind === kind)));

/** Rule 1 for one need: the candidates that also fit this machine and the owner's preset, recommended first. */
export function fitting(n: NeedOf, host?: Host, localOnly = false, enabled: readonly string[] = [], going: Beside = {}): Provider[] {
  const order = (p: Provider) => { const i = (n.prefer ?? []).indexOf(p.id); return i < 0 ? 100 + PROVIDERS.indexOf(p) : i; };
  return candidates(n, enabled)
    // An opt-in provider stays out until the owner turned it on, even when the need names it.
    .filter(p => !p.optIn || enabled.includes(p.id))
    // "100% local": the provider on the machine, and a browser signed in to no online site.
    .filter(p => !(localOnly && (!p.local || sitesOf(n).length > 0)))
    .filter(p => worksBeside(p, going))
    .filter(p => !host || hostCarries(p, host))
    .sort((a, b) => order(a) - order(b));
}

/**
 * The host as something already answered sees it: what its providers were found with counts as found. The Postgres an
 * installed chart keeps its data in may be stopped or too busy to answer when the machine is read; it stays the answer,
 * and its own proof says what is wrong. The same for its resources (`kept`): they are asked of a provider before it is
 * chosen. Once it is, a disk that filled up or a smaller machine never puts another one in its place (the memory
 * indexed on this machine by an online service). Never another provider in its place without a question.
 */
export function hostHolding<H extends Host | undefined>(host: H, answered: Readonly<Record<string, unknown>> | undefined): H {
  const mine = Object.values(answered ?? {}).flatMap(p => (typeof p === "string" ? provider(p) ?? [] : []));
  const held = mine.flatMap(p => p.found ?? []), kept = mine.filter(p => p.resources).map(p => p.id);
  if (!host || !(held.length || kept.length)) return host;
  return { ...host, ...(held.length ? { found: [...new Set([...(host.found ?? []), ...held])] } : {}), ...(kept.length ? { kept: [...new Set([...(host.kept ?? []), ...kept])] } : {}) } as H;
}

/**
 * The providers this machine is only too small for: they fit but for their `resources`. A need step keeps them in view,
 * greyed with what is missing (RFC 0018); nothing ever binds them.
 */
export function tooBig(n: NeedOf, host?: Host, localOnly = false, enabled: readonly string[] = [], going: Beside = {}): Provider[] {
  if (!host) return [];
  const fit = new Set(fitting(n, host, localOnly, enabled, going).map(p => p.id));
  return fitting(n, undefined, localOnly, enabled, going).filter(p => !fit.has(p.id) && hostCarries({ ...p, resources: undefined }, host));
}

/** Can this host carry this provider: hosted or not, its system, a screen, its resources. */
export function hostCarries(p: Provider, host: Host): boolean {
  if (host.mode === "hosted" && p.hosted === false) return false;
  if (host.mode !== "hosted" && p.hostedOnly) return false;
  if (p.os && !p.os.includes(host.os)) return false;
  if (p.has && p.has.some(x => !(host.has as readonly string[] ?? []).includes(x))) return false;
  if (p.found && p.found.some(x => !((host.found as readonly string[] | undefined) ?? []).includes(x))) return false;
  return !!host.kept?.includes(p.id) || !missing(p.resources, host as never).length;
}

/**
 * Binds every need of a chart (pure). The first rule that applies:
 * 1. candidates: right kind, inside `accept`, with the `features`, the pinned `model`, that this machine can carry and
 *    its runtime proposes (`carried`)
 *    and, with "100% local", local only; 2. none: unmet, with the reason (the chart is greyed, never hidden);
 * 3. one candidate (pinned): bound when connected, else a connection; 4. `reuse` owner and the owner's default is
 * a candidate: bound, no question; 4b. the need's `default` is a candidate (the machine can carry it) and none of the
 * rules before applies: bound, no question (RFC 0005 §1); 5. another candidate already connected: proposed, preselected, one question;
 * 6. nothing connected: a choice, recommended first by `prefer` then by the engine, then the connection.
 * The owner's own pick (`setup.picked`) comes before 3 when it is a candidate. An optional need asks for no connection
 * by itself: rules 3 to 6 keep only its candidates already connected (or that need none, or whose sign-ins are
 * those of a connected provider) and those another need of the chart goes with (bound, or to connect); with none, it
 * is left out (`skip`, "not connected yet"), unticked: the owner who ticks it picks a provider (rule 0), connected
 * then like any pick. `none`, picked: left out (rule 0). A kind whose providers work beside another kind's (`beside`:
 * the ranking, beside the embeddings) is bound after it: only the providers that go with it are candidates.
 */
export function bind(chart: { needs?: unknown }, setup: Setup = {}, machine?: Host): Record<string, Binding> {
  const out: Record<string, Binding> = {};
  // The owner's choice of a kind counts as connected (the setup connects it), except a channel the runtime carries and
  // the engine never connects (WhatsApp, Slack, Discord: its word `none`, not local): its sign-ins stay to do.
  const bySetup = (x: string) => { const p = provider(x); return !p || p.kind !== "channel" || p.local || p.word !== "none"; };
  const connected = new Set([...(setup.connected ?? []), ...Object.values(setup.owner ?? {}).filter((x): x is string => !!x && bySetup(x))]);
  // A provider whose sign-ins are those of a provider already connected (the same tool: the OpenAI API key of the
  // memory also speaks the briefs) is connected too.
  const toolOf = (s: Provider["signins"][number]) => String((s.args as { tool?: unknown } | undefined)?.tool ?? "");
  const tools = new Set(PROVIDERS.filter(p => connected.has(p.id)).flatMap(p => p.signins.map(toolOf)).filter(Boolean));
  const ready = (p: Provider) => connected.has(p.id) || !p.signins.length || p.signins.every(s => tools.has(toolOf(s)));
  const enabled = [...(setup.enabled ?? []), ...Object.values(setup.owner ?? {}).filter((x): x is string => !!x)];
  // The needs that are not optional first: an optional need may join a provider one of them goes with.
  const all = Object.values(needsOf(chart));
  const after = followers(), last = (x: NeedOf) => after.includes(x.kind);
  const going = (): Beside => ({ ...setup.owner, ...Object.fromEntries(Object.values(out).filter(b => b.provider && b.status !== "skip" && b.status !== "unmet").reverse().map(b => [b.kind, b.provider])) });
  // A need kept apart from another one (`apart`, RFC 0079) comes after it: its candidates leave out the other's provider.
  const order = [...all.filter(x => !x.optional && !last(x)), ...all.filter(x => x.optional && !last(x)), ...all.filter(last)];
  for (const n of [...order.filter(x => x.apart === undefined), ...order.filter(x => x.apart !== undefined)]) {
    const beside = last(n) ? going() : {};
    const far = n.apart !== undefined ? out[n.apart] : undefined;
    const away = far?.provider && far.status !== "skip" && far.status !== "unmet" ? far.provider : undefined;
    const here = fitting(n, machine, !!setup.localOnly, enabled, beside).filter(p => p.id !== away);
    const fit = here.filter(p => runtimeCarries(p, setup.carried));
    const no = n.kind === "mind" ? here.filter(p => !fit.includes(p)).map(p => p.id) : [];
    const ids = fit.map(p => p.id);
    const big = tooBig(n, machine, !!setup.localOnly, enabled, beside).map(p => p.id);
    const facts = Object.fromEntries(fit.flatMap(p => (p.found ?? []).flatMap(w => { const f = machine?.facts?.[w as Found]; return f ? [[p.id, f]] : []; }))) as Record<string, FoundFacts>;
    const base = { need: n.id, kind: n.kind, candidates: ids, ...(big.length ? { tooBig: big } : {}), ...(no.length ? { notCarried: no } : {}), ...(Object.keys(facts).length ? { facts } : {}), optional: n.optional, ...(n.kind === "browser" ? { sites: sitesOf(n) } : {}),
      ...(n.kind === "mind" && typeof n.model === "string" ? { model: n.model } : n.kind === "mind" && (MIND_TIERS as readonly unknown[]).includes(n.tier) ? { tier: n.tier } : {}) };
    const decided = (p: Provider, rule: Binding["rule"]): Binding => ({ ...base, provider: p.id, status: ready(p) ? "bound" : "connect", rule });
    const pick = setup.picked?.[n.id];
    // An optional need the owner left unticked (`none`): left out, whatever is connected and whatever fits.
    if (n.optional && pick === NO_PROVIDER) { out[n.id] = { ...base, status: "skip", rule: 0, reason: t("Not used.", "Non utilisé.") }; continue; }
    if (!fit.length) { out[n.id] = { ...base, status: n.optional ? "skip" : "unmet", rule: 2, reason: here.length ? notCarriedReason(n) : unmetReason(n, machine, !!setup.localOnly) }; continue; }
    const picked = fit.find(p => p.id === pick);
    if (picked) { out[n.id] = decided(picked, 0); continue; }
    // An optional need kept apart from another one is a second provider, so more data sent: it is bound only when the
    // owner picks its provider (rule 0). With no pick it is left out, unticked, whatever is connected.
    if (n.optional && n.apart !== undefined && fit.length) { out[n.id] = { ...base, status: "skip", rule: 2, reason: apartReason(n) }; continue; }
    // An optional need asks for no connection by itself: only a candidate already connected (or that needs none), or
    // one another need of this chart goes with (bound, or to connect), is kept; none: it is left out, unticked, and the
    // owner who ticks it picks its provider (rule 0, above), connection included.
    const joined = new Set(Object.values(out).filter(b => b.status === "bound" || b.status === "connect").map(b => b.provider));
    const cands = n.optional ? fit.filter(p => ready(p) || joined.has(p.id)) : fit;
    if (!cands.length) { out[n.id] = { ...base, status: "skip", rule: 2, reason: notConnectedReason(n) }; continue; }
    const mine = setup.owner?.[n.kind];
    // An opt-in provider is never bound without a question, unless it is the owner's own default.
    if (cands.length === 1 && cands[0].optIn && mine !== cands[0].id) { out[n.id] = { ...base, status: "choose", provider: cands[0].id, rule: 3 }; continue; }
    if (cands.length === 1) { out[n.id] = decided(cands[0], 3); continue; }
    const own = n.reuse === "owner" ? cands.find(p => p.id === mine) : undefined;
    if (own) { out[n.id] = decided(own, 4); continue; }
    // Rule 4b: the chart's own default, a candidate on this machine (else rule 5 or 6 asks).
    const def = n.default !== undefined ? cands.find(p => p.id === n.default) : undefined;
    if (def) { out[n.id] = decided(def, "4b"); continue; }
    const other = cands.find(p => connected.has(p.id));
    out[n.id] = other ? { ...base, status: "choose", provider: other.id, rule: 5 } : { ...base, status: "choose", provider: cands[0].id, rule: 6 };
  }
  // In the chart's order.
  return Object.fromEntries(all.map(n => [n.id, out[n.id]]));
}

/**
 * The providers of the needs that follow `need` (their kind works `beside` its own), once it goes with another one:
 * need id → provider. An owner's own choice stays when it still can; one that was the only possible (the ranking of a
 * memory indexed with Voyage AI) was nobody's choice, so the chart's rules bind it again.
 */
export function followingBindings(chart: { needs?: unknown }, setup: Setup, need: string, providerId: string, machine?: Host): Record<string, string> {
  const needs = needsOf(chart), kinds = followers(needs[need]?.kind), mine = Object.keys(needs).filter(id => kinds.includes(needs[id].kind));
  if (!mine.length) return {};
  const now = bind(chart, setup, machine), chosen = mine.filter(id => now[id].candidates.length > 1);
  const picked = Object.fromEntries(Object.entries({ ...setup.picked, [need]: providerId }).filter(([id]) => !mine.includes(id) || chosen.includes(id)));
  const owner = Object.fromEntries(Object.entries(setup.owner ?? {}).filter(([k]) => !kinds.includes(k as NeedKind) || mine.every(id => needs[id].kind !== k || chosen.includes(id))));
  const next = bind(chart, { ...setup, owner, picked }, machine);
  return Object.fromEntries(mine.filter(id => next[id].provider && next[id].status !== "skip" && next[id].status !== "unmet").map(id => [id, next[id].provider!]));
}

/** Can the owner pick `p` for this need: one of its candidates, or `none` for an optional need (left unticked). */
export const canPick = (b: Binding, p: string): boolean => b.candidates.includes(p) || (b.optional && p === NO_PROVIDER);

/** The provider each need goes with (bound, to connect, or preselected), as the `chosen` map keys "need:<id>". */
export function bindingValues(b: Record<string, Binding>): Record<string, string> {
  return Object.fromEntries(Object.values(b).filter(x => x.provider && x.status !== "unmet" && x.status !== "skip").map(x => [`need:${x.need}`, x.provider!]));
}

/**
 * The words of one binding on the consent step: "Thinking with the Claude subscription, a strong model". No subject: a chart's title is
 * singular or plural ("The core agents"), so the words never take a verb that agrees with it.
 */
export function bindingWords(b: Binding): Text {
  const p = provider(b.provider);
  if (!p) return b.reason ?? t("No provider fits.", "Aucun fournisseur ne convient.");
  const ph = p.phrase as { en: string; fr: string };
  if (b.kind === "browser") {
    const sites = b.sites ?? [];
    return sites.length
      ? t(`Browsing with ${ph.en}, signed in to ${listOf(sites, "en", true)}`, `Navigation avec ${ph.fr}, connecté à ${listOf(sites, "fr", true)}`)
      : t(`Browsing with ${ph.en}`, `Navigation avec ${ph.fr}`);
  }
  if (b.kind === "embeddings") return t(`Memory indexed ${ph.en}`, `Mémoire indexée ${ph.fr}`);
  if (b.kind === "rerank") return t(`Search results ranked ${ph.en}`, `Résultats de recherche classés ${ph.fr}`);
  if (b.kind === "database") return t(`Data kept ${ph.en}`, `Données gardées ${ph.fr}`);
  if (b.kind === "speech") return t(`Read aloud ${ph.en}`, `Lu à voix haute ${ph.fr}`);
  if (b.kind === "transcription") return t(`Voice notes transcribed ${ph.en}`, `Messages vocaux transcrits ${ph.fr}`);
  if (b.kind === "mind") {
    // The tier after the provider (RFC 0028 §6), for a provider with tiers and a need that pins no model.
    const tw = p.tiers && !b.model ? TIER_WORDS[b.tier ?? DEFAULT_TIER] as { en: string; fr: string } : undefined;
    return tw ? t(`Thinking with ${ph.en}, ${tw.en}`, `Réflexion avec ${ph.fr}, ${tw.fr}`) : t(`Thinking with ${ph.en}`, `Réflexion avec ${ph.fr}`);
  }
  return t(`Messages sent ${ph.en}`, `Messages envoyés ${ph.fr}`);
}

/**
 * Something already on the machine in words, with what is known of it: "PostgreSQL 18, installed with Homebrew, on port
 * 5432". Undefined when nothing is known.
 */
export function factsWords(name: string, f: FoundFacts | undefined): { en: string; fr: string } | undefined {
  if (!f || (!f.version && !f.by && !f.port)) return undefined;
  const head = f.version ? `${name} ${f.version}` : name;
  return {
    en: [head, f.by && `installed with ${f.by}`, f.port && `on port ${f.port}`].filter(Boolean).join(", "),
    fr: [head, f.by && `installé avec ${f.by}`, f.port && `sur le port ${f.port}`].filter(Boolean).join(", "),
  };
}

/**
 * One line per need for the consent step: "- Thinking with the Claude subscription · change". `words` false: no
 * "· change" (an interface that draws a Change control on the need step itself, RFC 0003 "How it is shown").
 */
export function bindingLines(b: Record<string, Binding>, words = true): { en: string[]; fr: string[] } {
  const out = { en: [] as string[], fr: [] as string[] };
  const seen = new Set<string>();
  for (const x of Object.values(b)) {
    if (x.status === "unmet" || x.status === "skip") {
      const r = (x.reason ?? t("No provider fits.", "Aucun fournisseur ne convient.")) as { en: string; fr: string };
      out.en.push(`- ${x.need}: ${r.en}${x.status === "skip" ? " (optional: left out)" : ""}`);
      out.fr.push(`- ${x.need} : ${r.fr}${x.status === "skip" ? " (facultatif : laissé de côté)" : ""}`);
      continue;
    }
    const w = bindingWords(x) as { en: string; fr: string };
    const more = words && x.candidates.length > 1;
    // Two needs bound alike (a second mind on the same subscription) would read twice the same: the later one says
    // it is optional, else its need's id.
    const twice = seen.has(w.en) ? (x.optional ? t(" (optional)", " (facultatif)") : t(` (${x.need})`, ` (${x.need})`)) as { en: string; fr: string } : { en: "", fr: "" };
    seen.add(w.en);
    out.en.push(`- ${w.en}${twice.en}${more ? " · change" : ""}`);
    out.fr.push(`- ${w.fr}${twice.fr}${more ? " · changer" : ""}`);
    // An opt-in provider says what the owner agrees to, every time it is bound.
    const consent = provider(x.provider)?.consent as { en: string; fr: string } | undefined;
    if (consent) { out.en.push(`  ${consent.en}`); out.fr.push(`  ${consent.fr}`); }
  }
  return out;
}

/** The sites of a browser need (the strings it lists), empty for another kind. */
export const sitesOf = (n: { kind?: NeedKind; sites?: unknown }): string[] =>
  n.kind === "browser" && Array.isArray(n.sites) ? n.sites.filter((x): x is string => typeof x === "string") : [];

/** The online service of one site a browser need signs in to (external.services shape): the browser is local, the site is not. */
export function siteService(needId: string, site: string, index: number, optional = false) {
  return {
    id: `need-${needId}-site-${index + 1}`.slice(0, 32), name: site,
    purpose: t(`The agent signs in to ${site} in its browser and uses it for the owner.`, `L'agent se connecte à ${site} dans son navigateur et s'en sert pour le propriétaire.`),
    homepage: `https://${site}`, hosts: [site], phase: ["run" as const], ...(optional ? { required: false } : {}), account: "free" as const,
    data: [NEED_DATA.browser], need: needId,
  };
}

/** A generated sign-in step of a browser need: one per site. */
export interface SiteSignin { id: string; need: string; provider: string; site: string; title: Text; hint: Text }
/**
 * The browser whose sites are signed in to by a window of its own and read by a check (RFC 0038 §2): the agent's own
 * (`browser.signin`, `browser { site }`). Another browser's sites are signed in to by hand, the owner's word proving it.
 */
export const SIGNIN_BROWSER = "agent-chrome";
/**
 * "Sign in to mail.google.com in the agent's browser": one per site of a bound browser. The owner types their
 * password into the real site, in the bound browser; nothing passes through the engine. With the agent's own browser a
 * window of it opens on the site and its check reads the session it keeps (RFC 0038 §2); with another, the owner's
 * word proves it (the step says so).
 */
export function siteSignins(b: Binding): SiteSignin[] {
  const p = provider(b.provider);
  if (!p || p.kind !== "browser" || b.status === "unmet" || b.status === "skip") return [];
  const where = (p.signinWhere ?? p.phrase) as { en: string; fr: string };
  return (b.sites ?? []).map((site, i) => ({
    id: `need-${b.need}-site-${i + 1}`, need: b.need, provider: p.id, site,
    title: t(`Sign in to ${site} ${where.en}`, `Se connecter à ${site} ${where.fr}`),
    hint: p.id === SIGNIN_BROWSER
      ? t(`A window of the agent's browser opens on ${site}: sign in as usual, then quit the window. The password goes to the site only; the agent's browser keeps the session.`,
        `Une fenêtre du navigateur de l'agent s'ouvre sur ${site} : s'y connecter comme d'habitude, puis quitter la fenêtre. Le mot de passe va au site seulement ; le navigateur de l'agent garde la session.`)
      : t(`Open https://${site} ${where.en} and sign in as usual: the password goes to the site only. Then mark it done: no check can see the session, so the owner's word is the proof.`,
      `Ouvrir https://${site} ${where.fr} et se connecter comme d'habitude : le mot de passe va au site seulement. Puis marquer comme fait : aucune vérification ne voit la session, la parole du propriétaire fait foi.`),
  }));
}

/** The online service a bound provider adds (external.services shape), or undefined for a local one. */
export function needService(needId: string, p: Provider, optional = false) {
  if (p.local || !p.service) return undefined;
  const purpose = p.kind === "mind"
    ? t(`It thinks with ${(p.phrase as { en: string }).en}: what it is asked goes to ${p.service.name}.`, `Il pense avec ${(p.phrase as { fr: string }).fr} : ce qu'on lui demande part chez ${p.service.name}.`)
    : p.kind === "embeddings"
      ? t(`It indexes its memory ${(p.phrase as { en: string }).en}: the text of its pages goes to ${p.service.name}.`, `Il indexe sa mémoire ${(p.phrase as { fr: string }).fr} : le texte de ses pages part chez ${p.service.name}.`)
      : p.kind === "rerank"
        ? t(`What its memory finds is ranked ${(p.phrase as { en: string }).en}: each search and the excerpts to rank go to ${p.service.name}.`, `Ce que sa mémoire trouve est classé ${(p.phrase as { fr: string }).fr} : chaque recherche et les extraits à classer partent chez ${p.service.name}.`)
      : p.kind === "speech"
        ? t(`It reads its texts aloud ${(p.phrase as { en: string }).en}: the text goes to ${p.service.name}.`, `Il lit ses textes à voix haute ${(p.phrase as { fr: string }).fr} : le texte part chez ${p.service.name}.`)
      : p.kind === "transcription"
        ? t(`It turns voice notes into text ${(p.phrase as { en: string }).en}: the recording goes to ${p.service.name}.`, `Il transforme les messages vocaux en texte ${(p.phrase as { fr: string }).fr} : l'enregistrement part chez ${p.service.name}.`)
      : t(`It sends its messages ${(p.phrase as { en: string }).en}.`, `Il envoie ses messages ${(p.phrase as { fr: string }).fr}.`);
  return {
    id: `need-${needId}`, name: p.service.name, purpose, ...(p.service.homepage ? { homepage: p.service.homepage } : {}),
    hosts: [...p.service.hosts], phase: ["run" as const], ...(optional ? { required: false } : {}), account: p.service.account,
    data: [NEED_DATA[p.kind]], need: needId,
  };
}

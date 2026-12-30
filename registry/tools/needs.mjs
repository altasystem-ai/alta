// Generated from core/charts/needs.ts by scripts/registry-needs.mjs in altasystem-ai/alta. Do not edit: change the
// core there and run the script again. Pure: no disk, no network.
// core/platform/resources.ts
var BIN = {
	Ki: 1024,
	Mi: 2 ** 20,
	Gi: 2 ** 30,
	Ti: 2 ** 40,
	Pi: 2 ** 50
};
var DEC = {
	k: 1e3,
	K: 1e3,
	M: 1e6,
	G: 1e9,
	T: 1e12,
	P: 1e15
};
/** The largest quantity accepted (1 Pi): beyond, a typo. */
var BYTES_MAX = 2 ** 50;
var CPU_MAX = 1024;
/** A quantity in bytes ("16Gi", "20G", "512Mi", 1073741824), or null when malformed. */
function parseBytes(q) {
	if (typeof q === "number") return Number.isFinite(q) && q > 0 && q <= BYTES_MAX ? q : null;
	if (typeof q !== "string") return null;
	const m = /^(\d+(?:\.\d+)?)(Ki|Mi|Gi|Ti|Pi|k|K|M|G|T|P)?$/.exec(q.trim());
	if (!m) return null;
	const n = Number(m[1]) * (m[2] ? BIN[m[2]] ?? DEC[m[2]] : 1);
	return n > 0 && n <= BYTES_MAX ? n : null;
}
/** Cores (4, "4", "2.5", "500m" = half a core), or null when malformed. */
function parseCpu(q) {
	const n = typeof q === "number" ? q : typeof q === "string" && /^\d+(\.\d+)?m?$/.test(q.trim()) ? q.trim().endsWith("m") ? Number(q.trim().slice(0, -1)) / 1e3 : Number(q) : NaN;
	return Number.isFinite(n) && n > 0 && n <= CPU_MAX ? n : null;
}
/** What falls short on this machine, in the order cpu, memory, disk, gpu, arch. Unmeasured: never short. */
function missing(r, h) {
	if (!r || !h) return [];
	const m = h.machine ?? {}, out = [];
	const cpu = r.cpu !== void 0 ? parseCpu(r.cpu) : null;
	if (cpu !== null && typeof m.cpu === "number" && m.cpu < cpu) out.push({
		key: "cpu",
		need: cpu,
		have: m.cpu
	});
	for (const k of ["memory", "disk"]) {
		const need = r[k] !== void 0 ? parseBytes(r[k]) : null;
		const have = m[k];
		if (need !== null && typeof have === "number" && roundGB(have, k) < roundGB(need, k)) out.push({
			key: k,
			need,
			have
		});
	}
	if (r.gpu === true && m.gpu === false) out.push({
		key: "gpu",
		need: true,
		have: false
	});
	if (r.arch?.length && h.arch && !r.arch.includes(h.arch)) out.push({
		key: "arch",
		need: r.arch,
		have: h.arch
	});
	return out;
}
/** GB as people read them on a label: memory in GiB rounded to a whole number, disk to one decimal under 10. */
function roundGB(bytes, k) {
	const gb = bytes / 2 ** 30;
	return k === "memory" ? Math.round(gb) : gb < 10 ? Math.round(gb * 10) / 10 : Math.round(gb);
}
// core/charts/needs.ts
var NEED_KINDS = [
	"mind",
	"channel",
	"browser",
	"embeddings",
	"rerank",
	"database",
	"speech",
	"transcription"
];
/** What a provider of each kind may offer (closed): a need asks for some with `features`. */
var NEED_FEATURES = {
	mind: [
		"tools",
		"vision",
		"long-context",
		"json"
	],
	channel: [
		"push",
		"reply",
		"files",
		"voice",
		"buttons"
	],
	browser: [
		"downloads",
		"uploads",
		"headful"
	],
	embeddings: [],
	rerank: [],
	database: ["vector"],
	speech: [],
	transcription: []
};
var NEED_ID = /^[a-z][a-z0-9-]{0,31}$/;
var NEED_KEYS = [
	"$comment",
	"kind",
	"why",
	"accept",
	"model",
	"tier",
	"features",
	"prefer",
	"default",
	"reuse",
	"optional",
	"apart",
	"sites",
	"from"
];
/**
* How strong a model a mind need asks for (RFC 0028, closed): the agent is given the model of that tier of the
* provider the need is bound to (`Provider.tiers`). A mind need with neither `tier` nor `model` takes `strong`.
*/
var MIND_TIERS = [
	"light",
	"mid",
	"strong",
	"strongest"
];
var DEFAULT_TIER = "strong";
/** How the consent step names a tier, after the provider: "Thinking with the Claude subscription, a strong model". */
var TIER_WORDS = {
	light: {
		en: "a light model",
		fr: "un modèle léger"
	},
	mid: {
		en: "a mid model",
		fr: "un modèle moyen"
	},
	strong: {
		en: "a strong model",
		fr: "un modèle fort"
	},
	strongest: {
		en: "the strongest model",
		fr: "le modèle le plus fort"
	}
};
/**
* The connections of a machine (RFC 0031): each one is a channel (where the owner writes to the agents
* and they answer), a source (where they read the owner's files, mail, calendar, notes; where they send files), an account
* (an online service the owner signs in to: what they think, speak, transcribe or index with) or a part of the machine
* (what runs on it: a local model, a database, a local browser or service). Closed lists.
*/
var CONNECTION_KINDS = [
	"channel",
	"source",
	"account",
	"machine"
];
/** What a source is used for: `read` (the agents read from it), `send` (they put files there). */
var DIRECTIONS = ["read", "send"];
/** The directions a connection of each kind may have: a source reads or receives. A channel, an account and a part of the machine have none: on a channel the agents read the messages sent to them and answer them, always. */
var KIND_DIRECTIONS = {
	channel: [],
	source: ["read", "send"],
	account: [],
	machine: []
};
/**
* The section of the machine's settings where a need kind's defaults are chosen (RFC 0031 §2): a channel's on its own
* page; every other one (a mind, a voice, a transcription, embeddings, the ranking, a browser, a database) with the accounts. Where
* one provider's connection is listed is `providerConnection`.
*/
var NEED_CONNECTION = {
	mind: "account",
	channel: "channel",
	browser: "account",
	embeddings: "account",
	rerank: "account",
	database: "account",
	speech: "account",
	transcription: "account"
};
/** A browser need lists at most this many sites (one sign-in step each). */
var MAX_SITES = 8;
/** The sentence the consent screen shows when a need has no `why`. */
var NEED_WHY = {
	mind: {
		en: "It needs a mind to think with.",
		fr: "Il a besoin d'un esprit pour penser."
	},
	channel: {
		en: "It needs a channel for its messages.",
		fr: "Il a besoin d'un canal pour ses messages."
	},
	browser: {
		en: "It needs a browser signed in to the sites it uses.",
		fr: "Il a besoin d'un navigateur connecté aux sites qu'il utilise."
	},
	embeddings: {
		en: "It needs a way to index its memory for search.",
		fr: "Il a besoin d'un moyen d'indexer sa mémoire pour la recherche."
	},
	rerank: {
		en: "It needs to know who ranks what its search finds.",
		fr: "Il a besoin de savoir qui classe ce que sa recherche trouve."
	},
	database: {
		en: "It needs a database to keep its data.",
		fr: "Il a besoin d'une base de données pour garder ses données."
	},
	speech: {
		en: "It needs a voice to read its texts aloud.",
		fr: "Il a besoin d'une voix pour lire ses textes à voix haute."
	},
	transcription: {
		en: "It needs a way to turn voice notes into text.",
		fr: "Il a besoin d'un moyen de transformer les messages vocaux en texte."
	}
};
/** What leaves the machine through a provider of each kind (external.services `data`); for a browser, through its sites. */
var NEED_DATA = {
	mind: "prompts",
	channel: "messages",
	browser: "browsing",
	embeddings: "files",
	rerank: "files",
	database: "files",
	speech: "prompts",
	transcription: "audio"
};
var t = (en, fr) => ({
	en,
	fr
});
/** The closed table of providers. Order is the engine's recommendation order. */
/** The pick of an optional need the owner leaves unticked: no provider (a release's `bindings`, a need step's choice). */
var NO_PROVIDER = "none";
var PROVIDERS = [
	{
		id: "claude",
		kind: "mind",
		label: t("Claude", "Claude"),
		features: [
			"tools",
			"vision",
			"long-context",
			"json"
		],
		local: false,
		word: "claude",
		models: ["anthropic"],
		tiers: {
			light: "anthropic/claude-haiku-5-5",
			mid: "anthropic/claude-sonnet-5-6",
			strong: "anthropic/claude-opus-5-6",
			strongest: "anthropic/claude-fable-5-2"
		},
		service: {
			name: "Claude",
			hosts: ["claude.ai", "api.anthropic.com"],
			account: "paid",
			homepage: "https://claude.ai"
		},
		signins: [{
			id: "need-claude",
			use: "signin.cli",
			args: {
				tool: "claude",
				flow: "link-code",
				hosts: "claude.ai,claude.com,platform.claude.com"
			},
			proof: {
				type: "signin",
				tool: "claude"
			},
			why: t("Connect the Claude subscription.", "Connecter l'abonnement Claude.")
		}],
		proof: {
			type: "signin",
			tool: "claude"
		},
		repairs: [{
			id: "need-claude-again",
			kind: "signin.again",
			args: { signin: "need-claude" }
		}],
		phrase: t("the Claude subscription", "l'abonnement Claude")
	},
	{
		id: "codex",
		kind: "mind",
		label: t("ChatGPT", "ChatGPT"),
		features: [
			"tools",
			"vision",
			"long-context",
			"json"
		],
		local: false,
		word: "codex",
		models: ["openai", "openai-codex"],
		tiers: {
			light: "openai/gpt-6-luna",
			mid: "openai/gpt-6-astra",
			strong: "openai/gpt-6.1-sol",
			strongest: "openai/gpt-6.2-sol"
		},
		service: {
			name: "ChatGPT",
			hosts: [
				"auth.openai.com",
				"chatgpt.com",
				"api.openai.com"
			],
			account: "paid",
			homepage: "https://chatgpt.com"
		},
		signins: [{
			id: "need-codex",
			use: "signin.cli",
			args: {
				tool: "codex",
				flow: "device-code",
				hosts: "auth.openai.com"
			},
			proof: {
				type: "signin",
				tool: "codex"
			},
			why: t("Connect the ChatGPT subscription.", "Connecter l'abonnement ChatGPT.")
		}],
		proof: {
			type: "signin",
			tool: "codex"
		},
		repairs: [{
			id: "need-codex-again",
			kind: "signin.again",
			args: { signin: "need-codex" }
		}],
		phrase: t("the ChatGPT subscription", "l'abonnement ChatGPT")
	},
	{
		id: "gemini",
		kind: "mind",
		label: t("Gemini", "Gemini"),
		features: [
			"tools",
			"vision",
			"long-context",
			"json"
		],
		local: false,
		word: "gemini",
		models: ["google"],
		tiers: {
			light: "google/gemini-3.5-flash-lite",
			mid: "google/gemini-3.8-flash",
			strong: "google/gemini-4-argon",
			strongest: "google/gemini-4-argon"
		},
		service: {
			name: "Gemini API",
			hosts: ["generativelanguage.googleapis.com", "aistudio.google.com"],
			account: "paid",
			homepage: "https://aistudio.google.com"
		},
		signins: [{
			id: "need-gemini",
			use: "signin.cli",
			args: {
				tool: "gemini",
				flow: "secret"
			},
			proof: {
				type: "signin",
				tool: "gemini"
			},
			why: t("Give the Gemini API key.", "Donner la clé de l'API Gemini.")
		}],
		proof: {
			type: "signin",
			tool: "gemini"
		},
		repairs: [{
			id: "need-gemini-again",
			kind: "signin.again",
			args: { signin: "need-gemini" }
		}],
		phrase: t("the Gemini API", "l'API Gemini")
	},
	{
		id: "antigravity",
		kind: "mind",
		label: t("Antigravity", "Antigravity"),
		features: [
			"tools",
			"vision",
			"long-context",
			"json"
		],
		local: false,
		word: "antigravity",
		models: ["acp-antigravity"],
		tiers: {
			light: "acp-antigravity/gemini-4-hydrogen",
			mid: "acp-antigravity/gemini-4-neon",
			strong: "acp-antigravity/gemini-4-neon",
			strongest: "acp-antigravity/gemini-4-carbon"
		},
		service: {
			name: "Google Antigravity",
			hosts: ["accounts.google.com", "antigravity.google"],
			account: "free",
			homepage: "https://antigravity.google"
		},
		signins: [{
			id: "need-antigravity",
			use: "signin.cli",
			args: {
				tool: "antigravity",
				flow: "link-code",
				hosts: "accounts.google.com"
			},
			proof: {
				type: "signin",
				tool: "antigravity"
			},
			why: t("Connect the Google account to Antigravity.", "Connecter le compte Google à Antigravity.")
		}],
		proof: {
			type: "signin",
			tool: "antigravity"
		},
		repairs: [{
			id: "need-antigravity-again",
			kind: "signin.again",
			args: { signin: "need-antigravity" }
		}],
		phrase: t("Antigravity, with the Google account", "Antigravity, avec le compte Google")
	},
	{
		id: "local",
		kind: "mind",
		label: t("A model on this machine", "Un modèle sur cette machine"),
		features: ["tools", "json"],
		local: true,
		word: "local",
		models: ["ollama"],
		signins: [],
		proof: {
			type: "model",
			mind: "local"
		},
		repairs: [],
		resources: {
			memory: "16Gi",
			disk: "10Gi"
		},
		phrase: t("a model on this machine", "un modèle sur cette machine")
	},
	{
		id: "telegram",
		kind: "channel",
		label: t("Telegram", "Telegram"),
		features: [
			"push",
			"reply",
			"files",
			"voice",
			"buttons"
		],
		local: false,
		word: "telegram",
		service: {
			name: "Telegram",
			hosts: ["api.telegram.org"],
			account: "free",
			homepage: "https://telegram.org"
		},
		signins: [{
			id: "need-telegram",
			use: "channel.connect",
			args: { channel: "telegram" },
			proof: {
				type: "channel",
				id: "telegram"
			},
			why: t("Connect the Telegram bot.", "Connecter le bot Telegram.")
		}, {
			id: "need-telegram-pair",
			use: "channel.pair-approve",
			args: { channel: "telegram" },
			proof: {
				type: "channel",
				id: "telegram",
				state: "paired"
			},
			why: t("Connect the phone to the Telegram bot.", "Relier le téléphone au bot Telegram."),
			requires: ["signin:need-telegram"]
		}],
		proof: {
			type: "channel",
			id: "telegram",
			state: "paired"
		},
		repairs: [{
			id: "need-telegram-reconnect",
			kind: "channel.reconnect",
			args: { channel: "telegram" }
		}, {
			id: "need-telegram-pair",
			kind: "channel.pair",
			args: { channel: "telegram" }
		}],
		phrase: t("on Telegram", "sur Telegram"),
		alert: "telegram-bot"
	},
	{
		id: "whatsapp",
		kind: "channel",
		label: t("WhatsApp", "WhatsApp"),
		features: [
			"push",
			"reply",
			"files",
			"voice"
		],
		local: false,
		word: "none",
		service: {
			name: "WhatsApp",
			hosts: ["web.whatsapp.com", "*.whatsapp.net"],
			account: "free",
			homepage: "https://www.whatsapp.com"
		},
		signins: [{
			id: "need-whatsapp",
			use: "channel.connect",
			args: { channel: "whatsapp" },
			proof: {
				type: "channel",
				id: "whatsapp"
			},
			why: t("Link WhatsApp: scan the QR code with the phone.", "Relier WhatsApp : scanner le QR code avec le téléphone.")
		}],
		proof: {
			type: "channel",
			id: "whatsapp"
		},
		repairs: [{
			id: "need-whatsapp-reconnect",
			kind: "channel.reconnect",
			args: { channel: "whatsapp" }
		}],
		phrase: t("on WhatsApp", "sur WhatsApp"),
		ownNumber: true
	},
	{
		id: "slack",
		kind: "channel",
		label: t("Slack", "Slack"),
		features: [
			"push",
			"reply",
			"files",
			"buttons"
		],
		local: false,
		word: "none",
		service: {
			name: "Slack",
			hosts: ["slack.com", "*.slack.com"],
			account: "free",
			homepage: "https://slack.com"
		},
		signins: [{
			id: "need-slack",
			use: "channel.connect",
			args: { channel: "slack" },
			proof: {
				type: "channel",
				id: "slack"
			},
			why: t("Connect the Slack app: its two tokens, and who talks with the agents.", "Connecter l'app Slack : ses deux jetons, et qui parle avec les agents.")
		}],
		proof: {
			type: "channel",
			id: "slack"
		},
		names: true,
		repairs: [{
			id: "need-slack-reconnect",
			kind: "channel.reconnect",
			args: { channel: "slack" }
		}],
		phrase: t("on Slack", "sur Slack")
	},
	{
		id: "discord",
		kind: "channel",
		label: t("Discord", "Discord"),
		features: [
			"push",
			"reply",
			"files",
			"buttons"
		],
		local: false,
		word: "none",
		service: {
			name: "Discord",
			hosts: [
				"discord.com",
				"gateway.discord.gg",
				"cdn.discordapp.com"
			],
			account: "free",
			homepage: "https://discord.com"
		},
		signins: [{
			id: "need-discord",
			use: "channel.connect",
			args: { channel: "discord" },
			proof: {
				type: "channel",
				id: "discord"
			},
			why: t("Connect the Discord bot.", "Connecter le bot Discord.")
		}, {
			id: "need-discord-pair",
			use: "channel.pair-approve",
			args: { channel: "discord" },
			proof: {
				type: "channel",
				id: "discord",
				state: "paired"
			},
			why: t("Enter the code the bot sent in Discord.", "Saisir le code envoyé par le bot dans Discord."),
			requires: ["signin:need-discord"]
		}],
		proof: {
			type: "channel",
			id: "discord",
			state: "paired"
		},
		repairs: [{
			id: "need-discord-reconnect",
			kind: "channel.reconnect",
			args: { channel: "discord" }
		}, {
			id: "need-discord-pair",
			kind: "channel.pair",
			args: { channel: "discord" }
		}],
		phrase: t("on Discord", "sur Discord")
	},
	{
		id: "inbox",
		kind: "channel",
		label: t("The local inbox", "La boîte de réception locale"),
		features: [
			"reply",
			"files",
			"buttons"
		],
		local: true,
		word: "none",
		signins: [],
		repairs: [],
		phrase: t("to the local inbox", "dans la boîte de réception locale")
	},
	{
		id: "agent-chrome",
		kind: "browser",
		label: t("A dedicated Chrome", "Un Chrome dédié"),
		features: [
			"downloads",
			"uploads",
			"headful"
		],
		local: true,
		word: "agent-chrome",
		hosted: false,
		os: ["macos"],
		has: ["gui"],
		signins: [],
		repairs: [],
		phrase: t("a dedicated browser", "un navigateur dédié"),
		signinWhere: t("in the agent's browser (a Chrome profile of its own, apart from the owner's)", "dans le navigateur de l'agent (un profil Chrome à lui, à part de celui du propriétaire)")
	},
	{
		id: "vm-chromium",
		kind: "browser",
		label: t("The browser of the server", "Le navigateur du serveur"),
		features: ["downloads", "uploads"],
		local: true,
		word: "vm-chromium",
		hostedOnly: true,
		signins: [],
		repairs: [],
		phrase: t("a dedicated browser on the server", "un navigateur dédié sur le serveur"),
		signinWhere: t("in the agent's browser, shown live in a window of the app (typed straight into the real site; nothing is recorded or kept)", "dans le navigateur de l'agent, montré en direct dans une fenêtre de l'app (la saisie va droit au vrai site ; rien n'est enregistré ni gardé)")
	},
	{
		id: "owner-chrome",
		kind: "browser",
		label: t("The owner's own Chrome", "Le Chrome du propriétaire"),
		features: [
			"downloads",
			"uploads",
			"headful"
		],
		local: true,
		word: "owner-chrome",
		hosted: false,
		os: ["macos"],
		has: ["gui"],
		optIn: true,
		signins: [],
		repairs: [],
		phrase: t("the owner's own Chrome", "le Chrome du propriétaire"),
		consent: t("It drives the owner's own Chrome: it can see and use every site signed in there, and the history.", "Il pilote le Chrome du propriétaire : il peut voir et utiliser chaque site connecté, et l'historique."),
		signinWhere: t("in the owner's own Chrome", "dans le Chrome du propriétaire")
	},
	{
		id: "ollama",
		kind: "embeddings",
		label: t("Ollama, on this machine", "Ollama, sur cette machine"),
		features: [],
		local: true,
		word: "ollama",
		models: ["qwen3-embedding:0.6b"],
		signins: [],
		proof: {
			type: "embeddings",
			provider: "ollama"
		},
		repairs: [{
			id: "need-ollama-pull",
			kind: "model.pull",
			args: { model: "qwen3-embedding:0.6b" }
		}, {
			id: "need-ollama-restart",
			kind: "service.restart",
			args: { id: "ollama" }
		}],
		resources: {
			memory: "16Gi",
			disk: "6Gi"
		},
		phrase: t("on this machine", "sur cette machine")
	},
	{
		id: "openai",
		kind: "embeddings",
		label: t("OpenAI API", "API OpenAI"),
		features: [],
		local: false,
		word: "openai",
		service: {
			name: "OpenAI API",
			hosts: ["api.openai.com"],
			account: "paid",
			homepage: "https://platform.openai.com"
		},
		signins: [{
			id: "need-openai",
			use: "signin.cli",
			args: {
				tool: "openai",
				flow: "secret"
			},
			proof: {
				type: "signin",
				tool: "openai"
			},
			why: t("Connect the OpenAI API key.", "Connecter la clé de l'API OpenAI.")
		}],
		proof: {
			type: "embeddings",
			provider: "openai"
		},
		repairs: [{
			id: "need-openai-again",
			kind: "signin.again",
			args: { signin: "need-openai" }
		}],
		phrase: t("with the OpenAI API", "avec l'API OpenAI")
	},
	{
		id: "voyage",
		kind: "embeddings",
		label: t("Voyage AI", "Voyage AI"),
		features: [],
		local: false,
		word: "voyage",
		service: {
			name: "Voyage AI",
			hosts: ["api.voyageai.com"],
			account: "paid",
			homepage: "https://www.voyageai.com"
		},
		signins: [{
			id: "need-voyage",
			use: "signin.cli",
			args: {
				tool: "voyage",
				flow: "secret"
			},
			proof: {
				type: "signin",
				tool: "voyage"
			},
			why: t("Connect the Voyage AI API key.", "Connecter la clé de l'API Voyage AI.")
		}],
		proof: {
			type: "embeddings",
			provider: "voyage"
		},
		repairs: [{
			id: "need-voyage-again",
			kind: "signin.again",
			args: { signin: "need-voyage" }
		}],
		phrase: t("with Voyage AI", "avec Voyage AI")
	},
	{
		id: "memory-order",
		kind: "rerank",
		label: t("The memory's own order", "L'ordre de la mémoire"),
		features: [],
		local: true,
		none: true,
		word: "none",
		beside: {
			kind: "embeddings",
			providers: ["ollama", "openai"]
		},
		signins: [],
		repairs: [],
		phrase: t("by the memory itself", "par la mémoire elle-même")
	},
	{
		id: "voyage-rerank",
		kind: "rerank",
		label: t("Voyage AI ranking", "Classement Voyage AI"),
		features: [],
		local: false,
		word: "voyage",
		beside: {
			kind: "embeddings",
			providers: ["openai", "voyage"]
		},
		service: {
			name: "Voyage AI",
			hosts: ["api.voyageai.com"],
			account: "paid",
			homepage: "https://www.voyageai.com"
		},
		signins: [{
			id: "need-voyage",
			use: "signin.cli",
			args: {
				tool: "voyage",
				flow: "secret"
			},
			proof: {
				type: "signin",
				tool: "voyage"
			},
			why: t("Connect the Voyage AI API key.", "Connecter la clé de l'API Voyage AI.")
		}],
		proof: {
			type: "rerank",
			provider: "voyage-rerank"
		},
		repairs: [{
			id: "need-voyage-again",
			kind: "signin.again",
			args: { signin: "need-voyage" }
		}],
		phrase: t("by Voyage AI", "par Voyage AI")
	},
	{
		id: "postgres-own",
		kind: "database",
		label: t("A dedicated Postgres", "Un Postgres dédié"),
		features: ["vector"],
		local: true,
		word: "own",
		signins: [],
		proof: {
			type: "database",
			provider: "postgres-own"
		},
		repairs: [{
			id: "need-postgres-own-restart",
			kind: "service.restart",
			args: { id: "postgres" }
		}],
		phrase: t("in a dedicated Postgres", "dans un Postgres dédié")
	},
	{
		id: "postgres-existing",
		kind: "database",
		label: t("The Postgres already on this machine", "Le Postgres déjà présent sur cette machine"),
		features: ["vector"],
		local: true,
		word: "existing",
		found: ["postgres"],
		signins: [{
			id: "need-postgres",
			use: "signin.cli",
			args: {
				tool: "postgres",
				flow: "secret"
			},
			proof: {
				type: "signin",
				tool: "postgres"
			},
			why: t("Let Alta into the Postgres already on this machine.", "Donner à Alta l'accès au Postgres déjà présent sur cette machine.")
		}],
		proof: {
			type: "database",
			provider: "postgres-existing"
		},
		repairs: [{
			id: "need-postgres-again",
			kind: "signin.again",
			args: { signin: "need-postgres" }
		}],
		phrase: t("in the Postgres already on this machine", "dans le Postgres déjà présent sur cette machine"),
		consent: t("A database is added to that Postgres; nothing else of it is changed.", "Une base est ajoutée à ce Postgres ; rien d'autre n'y est modifié.")
	},
	{
		id: "qwen3-tts",
		kind: "speech",
		label: t("A voice on this machine", "Une voix sur cette machine"),
		features: [],
		local: true,
		word: "local",
		chart: "local-voice",
		signins: [],
		proof: {
			type: "service",
			url: "http://127.0.0.1:8797/"
		},
		repairs: [],
		resources: {
			memory: "16Gi",
			disk: "4Gi"
		},
		phrase: t("with a voice on this machine", "avec une voix sur cette machine")
	},
	{
		id: "openai-speech",
		kind: "speech",
		label: t("OpenAI voice", "Voix OpenAI"),
		features: [],
		local: false,
		word: "openai",
		service: {
			name: "OpenAI API",
			hosts: ["api.openai.com"],
			account: "paid",
			homepage: "https://platform.openai.com"
		},
		signins: [{
			id: "need-openai-speech",
			use: "signin.cli",
			args: {
				tool: "openai",
				flow: "secret"
			},
			proof: {
				type: "signin",
				tool: "openai"
			},
			why: t("Connect the OpenAI API key.", "Connecter la clé de l'API OpenAI.")
		}],
		proof: {
			type: "signin",
			tool: "openai"
		},
		repairs: [{
			id: "need-openai-speech-again",
			kind: "signin.again",
			args: { signin: "need-openai-speech" }
		}],
		phrase: t("with the OpenAI API", "avec l'API OpenAI")
	},
	{
		id: "elevenlabs-speech",
		kind: "speech",
		label: t("ElevenLabs voice", "Voix ElevenLabs"),
		features: [],
		local: false,
		word: "elevenlabs",
		service: {
			name: "ElevenLabs",
			hosts: ["api.elevenlabs.io"],
			account: "paid",
			homepage: "https://elevenlabs.io"
		},
		signins: [{
			id: "need-elevenlabs-speech",
			use: "signin.cli",
			args: {
				tool: "elevenlabs",
				flow: "secret"
			},
			proof: {
				type: "signin",
				tool: "elevenlabs"
			},
			why: t("Connect the ElevenLabs API key.", "Connecter la clé de l'API ElevenLabs.")
		}],
		proof: {
			type: "signin",
			tool: "elevenlabs"
		},
		repairs: [{
			id: "need-elevenlabs-speech-again",
			kind: "signin.again",
			args: { signin: "need-elevenlabs-speech" }
		}],
		phrase: t("with the ElevenLabs API", "avec l'API ElevenLabs")
	},
	{
		id: "whisper",
		kind: "transcription",
		label: t("Whisper, on this machine", "Whisper, sur cette machine"),
		features: [],
		local: true,
		word: "local",
		chart: "local-transcription",
		signins: [],
		proof: {
			type: "transcription",
			local: true
		},
		repairs: [],
		resources: { disk: "600Mi" },
		phrase: t("on this machine", "sur cette machine")
	},
	{
		id: "openai-transcription",
		kind: "transcription",
		label: t("OpenAI transcription", "Transcription OpenAI"),
		features: [],
		local: false,
		word: "openai",
		service: {
			name: "OpenAI API",
			hosts: ["api.openai.com"],
			account: "paid",
			homepage: "https://platform.openai.com"
		},
		signins: [{
			id: "need-openai-transcription",
			use: "signin.cli",
			args: {
				tool: "openai",
				flow: "secret"
			},
			proof: {
				type: "signin",
				tool: "openai"
			},
			why: t("Connect the OpenAI API key.", "Connecter la clé de l'API OpenAI.")
		}],
		proof: {
			type: "signin",
			tool: "openai"
		},
		repairs: [{
			id: "need-openai-transcription-again",
			kind: "signin.again",
			args: { signin: "need-openai-transcription" }
		}],
		phrase: t("with the OpenAI API", "avec l'API OpenAI")
	}
];
var PROVIDER_IDS = PROVIDERS.map((p) => p.id);
/** A channel whose owner is known: paired by a code (`channel.pair-approve`), the linked number itself (`ownNumber`), or chosen when it is connected (`names`). */
var reaches = (p) => p.ownNumber === true || p.names === true || p.signins.some((s) => s.use === "channel.pair-approve");
/**
* Is this provider bound into the runtime by the runtime's verb `bind` (alta-runtime §3)? Every mind: the runtime must
* think with the provider the need is bound to, whatever it is (Claude or ChatGPT after their sign-ins, a model on this
* machine with no sign-in), so changing the provider binds the new one the same way. A channel has its own steps; with
* `primary` (a system chart's channel need, RFC 0041), a channel whose owner is known is bound too: the runtime then
* sends the messages no conversation asked for (automations, alerts) to them there.
*/
var bindsRuntime = (p, primary = false) => !!p && (p.kind === "mind" || primary && p.kind === "channel" && reaches(p));
/**
* Does the machine's runtime propose this provider (`carried`: its manifest's `provides`, alta-runtime §2)? A provider
* that never goes through the runtime (the local inbox, a memory's search, a database) is always there.
*/
var runtimeCarries = (p, carried) => {
	const of = carried?.[p.kind];
	return !of || of.includes(p.id) || !(p.kind === "browser" || bindsRuntime(p, true));
};
/** The providers of the executor `runtime.bind`: every mind, and with `primary` every channel whose owner is known. */
var RUNTIME_BOUND_MINDS = PROVIDERS.filter((p) => bindsRuntime(p)).map((p) => p.id);
var RUNTIME_BOUND_CHANNELS = PROVIDERS.filter((p) => p.kind === "channel" && bindsRuntime(p, true)).map((p) => p.id);
var provider = (id) => PROVIDERS.find((p) => p.id === id);
/** The providers the guard can alert on (their `alert` word), in the table's order. */
var ALERT_PROVIDERS = PROVIDERS.filter((p) => p.alert).map((p) => p.id);
/** The provider of an alert file's `channel` word (telegram-bot → telegram); a channel no provider has: the word as is. */
var alertProvider = (channel) => PROVIDERS.find((p) => p.alert === channel)?.id ?? channel;
var providersOf = (kind) => PROVIDERS.filter((p) => p.kind === kind);
/**
* The section of the machine's connections a provider is in (RFC 0031 §2, RFC 0038 §5), or undefined for an unknown id:
* a channel provider is a channel; one that runs on this machine (`local`: a model, a database, a browser, a service,
* even one that asks a password) a part of the machine; any other an account.
*/
var providerConnection = (id) => {
	const p = provider(id);
	return !p ? void 0 : p.kind === "channel" ? "channel" : p.local ? "machine" : "account";
};
/**
* The model an agent whose need is bound to `providerId` is given (RFC 0028 §5): the need's pinned `model`, else the
* provider's model of the need's tier (`strong` by default). Undefined for a provider with no tiers (a model on this
* machine: the runtime resolves it) or that is not a mind. For the `strong` tier the machine's own setting comes first
* (`machineModelFirst`).
*/
function tierModel(providerId, need = {}) {
	if (typeof need.model === "string" && need.model) return need.model;
	const p = provider(providerId);
	if (!p || p.kind !== "mind" || !p.tiers) return void 0;
	const tier = MIND_TIERS.includes(need.tier) ? need.tier : DEFAULT_TIER;
	return p.tiers[tier];
}
/**
* Does the model the machine is set on win over `tierModel`: the need pins none and asks for the default tier, `strong`,
* which is the one a runtime is set on. The runtime's default model is then the agent's when it is one of the same
* provider (`RenderInput.modelDefault`, alta-runtime §3).
*/
var machineModelFirst = (need = {}) => !(typeof need.model === "string" && need.model) && (!MIND_TIERS.includes(need.tier) || need.tier === "strong");
/** Are two model references (`provider/model`) of the same mind provider. */
var sameMind = (a, b) => {
	const p = mindOfModel(a)?.id;
	return p !== void 0 && p === mindOfModel(b)?.id;
};
var isObj = (x) => !!x && typeof x === "object" && !Array.isArray(x);
/** The kind of a need: its `kind`, else its id (`mind`), else the prefix of its id (`mind-deep`). */
function needKindOf(id, decl) {
	if (isObj(decl) && decl.kind !== void 0) return NEED_KINDS.includes(decl.kind) ? decl.kind : void 0;
	return inferredKind(id);
}
/** The kind its id alone says, or undefined. */
function inferredKind(id) {
	if (NEED_KINDS.includes(id)) return id;
	const pre = id.split("-")[0];
	return id.includes("-") && NEED_KINDS.includes(pre) ? pre : void 0;
}
/** The provider of a kind an answer of the chart names: its id, or the engine's word for it (`local`, `openai`). */
var choiceProvider = (kind, id) => providersOf(kind).find((p) => p.id === id) ?? providersOf(kind).find((p) => p.word === id && p.word !== "none");
/**
* The needs of a chart the engine binds, kinds known and defaults filled (a need of unknown kind is left out: lint
* reports it; so is one a value of the chart asks, `from`: its answer binds it, asked.ts).
*/
function needsOf(c) {
	const out = {};
	for (const [id, d] of Object.entries(isObj(c?.needs) ? c.needs : {})) {
		const kind = needKindOf(id, d);
		if (!kind || d !== true && !isObj(d) || isObj(d) && d.from !== void 0) continue;
		const n = d === true ? {} : d;
		out[id] = {
			...n,
			id,
			kind,
			why: n.why ?? NEED_WHY[kind],
			reuse: n.reuse === "ask" ? "ask" : "owner",
			optional: n.optional === true
		};
	}
	return out;
}
/** "need:<id>" → id, or undefined. */
var needRefOf = (v) => typeof v === "string" ? /^need:([a-z][a-z0-9-]{0,31})$/.exec(v)?.[1] : void 0;
var isNeedRef = (v) => needRefOf(v) !== void 0;
/**
* The needs a check names in its arguments (`model { mind: "need:mind" }`): each argument whose whole string is
* `"need:<id>"`, in order, and those of each entry of an `all` (field `of[<i>].<field>`). A `need` check names its need
* by `id` (its own form) and is not counted here.
*/
function checkNeedRefs(k) {
	if (!isObj(k) || k.type === "need") return [];
	if (k.type === "all") return (Array.isArray(k.of) ? k.of : []).flatMap((x, i) => checkNeedRefs(x).map((r) => ({
		...r,
		field: `of[${i}].${r.field}`
	})));
	const refs = (o, pre = "") => Object.entries(o).flatMap(([f, v]) => {
		const n = needRefOf(v);
		return n === void 0 ? [] : [{
			field: `${pre}${f}`,
			need: n
		}];
	});
	const inputs = k.type === "part" && isObj(k.inputs) ? refs(k.inputs, "inputs.") : [];
	return [...refs(Object.fromEntries(Object.entries(k).filter(([f]) => f !== "type" && f !== "when" && f !== "inputs"))), ...inputs];
}
/** A check with one argument set: `field` as `checkNeedRefs` names it (`mind`, or `inputs.channel`, never inside `all`). */
function withCheckArg(k, field, v) {
	const o = k;
	if (field.startsWith("inputs.")) return {
		...o,
		inputs: {
			...o.inputs,
			[field.slice(7)]: v
		}
	};
	return {
		...o,
		[field]: v
	};
}
/**
* The engine's word of a provider (claude, codex, local, telegram, none): what a part is applied with when an argument
* names the need it is bound to (`resolveRefs`), and what a `part` check compares with the part's marker.
*/
var providerWord = (id) => provider(id)?.word;
/**
* A check with each `"need:<id>"` argument replaced by the provider id that need is bound to (`provider(id)`):
* `model { mind: "need:mind" }` bound to `local` reads `model { mind: "local" }`. Undefined when a need it names has no
* provider (unmet, or an optional need left out): the check does not apply.
*/
function resolveCheckNeeds(k, providerOf) {
	const refs = checkNeedRefs(k);
	if (!refs.length) return k;
	if (k.type === "all") {
		const of = k.of.map((x) => resolveCheckNeeds(x, providerOf));
		return of.some((x) => x === void 0) ? void 0 : {
			...k,
			of
		};
	}
	let out = k;
	for (const r of refs) {
		const p = providerOf(r.need);
		if (p === void 0) return void 0;
		out = withCheckArg(out, r.field, p);
	}
	return out;
}
/** The provider of a "provider/model" id, among the minds. */
var mindOfModel = (model) => {
	const pre = typeof model === "string" && model.includes("/") ? model.split("/")[0] : void 0;
	return PROVIDERS.find((p) => p.kind === "mind" && pre !== void 0 && (p.models ?? []).includes(pre));
};
/**
* The providers a need may take, from what it says alone (kind, accept, model, features): no machine, no owner. An
* opt-in provider (`owner-chrome`) is one only when the owner enabled it or the need names it in `accept`.
*/
function candidates(n, enabled = []) {
	return providersOf(n.kind).filter((p) => (!p.optIn || enabled.includes(p.id) || Array.isArray(n.accept) && n.accept.includes(p.id)) && (!Array.isArray(n.accept) || n.accept.includes(p.id)) && (n.model === void 0 || mindOfModel(n.model)?.id === p.id) && (!Array.isArray(n.features) || n.features.every((f) => p.features.includes(f))));
}
/**
* The engine's answers file (~/.config/alta/onboarding.json) → the owner's default per kind (the owner profile):
* `model` (the engine's own key for the mind: local, claude, codex), else `default_model` ("provider/model" or a word),
* `channel` (telegram or none), `embeddings` (ollama, openai or voyage: the provider's word, RFC 0005 §1), `rerank`
* (none or voyage, RFC 0066) and
* `database` (own or existing, RFC 0015).
*/
function ownerFromAnswers(a) {
	const out = {};
	const m = typeof a?.model === "string" && provider(a.model)?.kind === "mind" ? a.model : a?.default_model;
	const mind = typeof m === "string" ? provider(m)?.kind === "mind" ? provider(m) : mindOfModel(m) : void 0;
	if (mind) out.mind = mind.id;
	const ch = a?.channel;
	if (ch === "telegram") out.channel = "telegram";
	else if (ch === "none") out.channel = "inbox";
	const br = a?.browser;
	if (typeof br === "string" && provider(br)?.kind === "browser") out.browser = br;
	const em = providersOf("embeddings").find((p) => p.word === a?.embeddings);
	if (em) out.embeddings = em.id;
	const rk = providersOf("rerank").find((p) => p.word === a?.rerank);
	if (rk) out.rerank = rk.id;
	const db = providersOf("database").find((p) => p.word === a?.database);
	if (db) out.database = db.id;
	for (const k of ["speech", "transcription"]) {
		const x = providersOf(k).find((p) => p.word === a?.[k]);
		if (x) out[k] = x.id;
	}
	return out;
}
/**
* The keys of the engine's answers file that keep the owner's default of a kind (the inverse of ownerFromAnswers):
* what a `system` chart's need step writes, and the machine's default when the owner changes it (RFC 0031 §6). The
* browser is kept by its provider id, the voice and the transcription by their provider's word.
*/
function ownerAnswer(kind, providerId) {
	const p = provider(providerId);
	if (!p || p.kind !== kind) return void 0;
	if (kind === "mind") return { model: p.word };
	if (kind === "channel") return p.word !== "none" || p.local ? { channel: p.word } : void 0;
	if (kind === "embeddings") return { embeddings: p.word };
	if (kind === "rerank") return { rerank: p.word };
	if (kind === "database") return { database: p.word };
	if (kind === "browser") return { browser: p.id };
	if (kind === "speech") return { speech: p.word };
	if (kind === "transcription") return { transcription: p.word };
}
var listOf = (xs, lang, and = false) => xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} ${and ? lang === "en" ? "and" : "et" : lang === "en" ? "or" : "ou"} ${xs[xs.length - 1]}`;
/** Why no provider fits a need, in a sentence ("Asks for a mind with vision; none has it"). */
/** A need's kind in a sentence ("Asks for a mind …"). */
var NEED_WHAT = {
	mind: t("a mind", "un esprit"),
	channel: t("a channel", "un canal"),
	browser: t("a browser", "un navigateur"),
	embeddings: t("a way to index the memory", "un moyen d'indexer la mémoire"),
	rerank: t("a way to rank what the memory finds", "un moyen de classer ce que la mémoire trouve"),
	database: t("a database", "une base de données"),
	speech: t("a voice", "une voix"),
	transcription: t("a way to turn voice notes into text", "un moyen de transformer les messages vocaux en texte")
};
var notCarriedReason = (n) => t(`Asks for ${NEED_WHAT[n.kind].en} the agent of this machine does not have.`, `Demande ${NEED_WHAT[n.kind].fr} que l'agent de cette machine n'a pas.`);
function unmetReason(n, host, localOnly) {
	const what = NEED_WHAT[n.kind];
	const base = candidates(n);
	if (base.length && base.every((p) => p.optIn)) return t(`Asks for ${what.en} that drives the owner's own Chrome; it is not turned on.`, `Demande ${what.fr} qui pilote le Chrome du propriétaire ; il n'est pas activé.`);
	if (!base.length) {
		if (n.features?.length) return t(`Asks for ${what.en} with ${listOf(n.features, "en")}; none can.`, `Demande ${what.fr} avec ${listOf(n.features, "fr")} ; aucun ne peut.`);
		return t(`Asks for ${what.en} this app does not offer.`, `Demande ${what.fr} que cette app ne propose pas.`);
	}
	if (localOnly && sitesOf(n).length) return t(`Asks for ${what.en} signed in to online sites; the owner chose 100% local.`, `Demande ${what.fr} connecté à des sites en ligne ; le propriétaire a choisi 100 % local.`);
	if (localOnly && base.every((p) => !p.local)) return t(`Asks for ${what.en} that is not on this machine; the owner chose 100% local.`, `Demande ${what.fr} qui n'est pas sur cette machine ; le propriétaire a choisi 100 % local.`);
	const short = base.flatMap((p) => host ? missing(p.resources, host).map((x) => x.key) : []);
	if (short.length) return t(`Asks for ${what.en} this machine is too small for (${[...new Set(short)].join(", ")}).`, `Demande ${what.fr} trop grand pour cette machine (${[...new Set(short)].join(", ")}).`);
	return t(`Asks for ${what.en} this machine cannot run.`, `Demande ${what.fr} que cette machine ne peut pas faire tourner.`);
}
/** Why an optional need kept apart from another one is left out until its provider is picked. */
var apartReason = (n) => t(`Not used until a provider other than the one of ${n.apart} is chosen.`, `Non utilisé tant qu'un autre fournisseur que celui de ${n.apart} n'est pas choisi.`);
/** Why an optional need is left out when none of its candidates is connected: it asks for no connection by itself. */
function notConnectedReason(n) {
	const what = NEED_WHAT[n.kind];
	const feat = n.features?.length ? t(` with ${listOf(n.features, "en")}`, ` avec ${listOf(n.features, "fr")}`) : t("", "");
	return t(`Asks for ${what.en}${feat.en} not connected yet.`, `Demande ${what.fr}${feat.fr} pas encore connecté.`);
}
/** Does this provider work with those the chart goes with (`beside`)? Yes while that kind has no provider yet. */
var worksBeside = (p, going) => {
	const other = p.beside && going[p.beside.kind];
	return !other || p.beside.providers.includes(other);
};
/** Why a provider is not offered here: it works with other providers of the kind it goes beside. */
var besideReason = (p) => {
	const names = (p.beside?.providers ?? []).map((id) => provider(id).label);
	return t(`Goes with ${listOf(names.map((x) => x.en), "en")}.`, `Va avec ${listOf(names.map((x) => x.fr), "fr")}.`);
};
/** The kinds whose providers follow another kind's (`beside`): bound after it, and again when it changes. */
var followers = (kind) => NEED_KINDS.filter((k) => providersOf(k).some((p) => p.beside && (kind === void 0 || p.beside.kind === kind)));
/** Rule 1 for one need: the candidates that also fit this machine and the owner's preset, recommended first. */
function fitting(n, host, localOnly = false, enabled = [], going = {}) {
	const order = (p) => {
		const i = (n.prefer ?? []).indexOf(p.id);
		return i < 0 ? 100 + PROVIDERS.indexOf(p) : i;
	};
	return candidates(n, enabled).filter((p) => !p.optIn || enabled.includes(p.id)).filter((p) => !(localOnly && (!p.local || sitesOf(n).length > 0))).filter((p) => worksBeside(p, going)).filter((p) => !host || hostCarries(p, host)).sort((a, b) => order(a) - order(b));
}
/**
* The host as something already answered sees it: what its providers were found with counts as found. The Postgres an
* installed chart keeps its data in may be stopped or too busy to answer when the machine is read; it stays the answer,
* and its own proof says what is wrong. The same for its resources (`kept`): they are asked of a provider before it is
* chosen. Once it is, a disk that filled up or a smaller machine never puts another one in its place (the memory
* indexed on this machine by an online service). Never another provider in its place without a question.
*/
function hostHolding(host, answered) {
	const mine = Object.values(answered ?? {}).flatMap((p) => typeof p === "string" ? provider(p) ?? [] : []);
	const held = mine.flatMap((p) => p.found ?? []), kept = mine.filter((p) => p.resources).map((p) => p.id);
	if (!host || !(held.length || kept.length)) return host;
	return {
		...host,
		...held.length ? { found: [.../* @__PURE__ */ new Set([...host.found ?? [], ...held])] } : {},
		...kept.length ? { kept: [.../* @__PURE__ */ new Set([...host.kept ?? [], ...kept])] } : {}
	};
}
/**
* The providers this machine is only too small for: they fit but for their `resources`. A need step keeps them in view,
* greyed with what is missing (RFC 0018); nothing ever binds them.
*/
function tooBig(n, host, localOnly = false, enabled = [], going = {}) {
	if (!host) return [];
	const fit = new Set(fitting(n, host, localOnly, enabled, going).map((p) => p.id));
	return fitting(n, void 0, localOnly, enabled, going).filter((p) => !fit.has(p.id) && hostCarries({
		...p,
		resources: void 0
	}, host));
}
/** Can this host carry this provider: hosted or not, its system, a screen, its resources. */
function hostCarries(p, host) {
	if (host.mode === "hosted" && p.hosted === false) return false;
	if (host.mode !== "hosted" && p.hostedOnly) return false;
	if (p.os && !p.os.includes(host.os)) return false;
	if (p.has && p.has.some((x) => !(host.has ?? []).includes(x))) return false;
	if (p.found && p.found.some((x) => !(host.found ?? []).includes(x))) return false;
	return !!host.kept?.includes(p.id) || !missing(p.resources, host).length;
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
function bind(chart, setup = {}, machine) {
	const out = {};
	const bySetup = (x) => {
		const p = provider(x);
		return !p || p.kind !== "channel" || p.local || p.word !== "none";
	};
	const connected = /* @__PURE__ */ new Set([...setup.connected ?? [], ...Object.values(setup.owner ?? {}).filter((x) => !!x && bySetup(x))]);
	const toolOf = (s) => String(s.args?.tool ?? "");
	const tools = new Set(PROVIDERS.filter((p) => connected.has(p.id)).flatMap((p) => p.signins.map(toolOf)).filter(Boolean));
	const ready = (p) => connected.has(p.id) || !p.signins.length || p.signins.every((s) => tools.has(toolOf(s)));
	const enabled = [...setup.enabled ?? [], ...Object.values(setup.owner ?? {}).filter((x) => !!x)];
	const all = Object.values(needsOf(chart));
	const after = followers(), last = (x) => after.includes(x.kind);
	const going = () => ({
		...setup.owner,
		...Object.fromEntries(Object.values(out).filter((b) => b.provider && b.status !== "skip" && b.status !== "unmet").reverse().map((b) => [b.kind, b.provider]))
	});
	const order = [
		...all.filter((x) => !x.optional && !last(x)),
		...all.filter((x) => x.optional && !last(x)),
		...all.filter(last)
	];
	for (const n of [...order.filter((x) => x.apart === void 0), ...order.filter((x) => x.apart !== void 0)]) {
		const beside = last(n) ? going() : {};
		const far = n.apart !== void 0 ? out[n.apart] : void 0;
		const away = far?.provider && far.status !== "skip" && far.status !== "unmet" ? far.provider : void 0;
		const here = fitting(n, machine, !!setup.localOnly, enabled, beside).filter((p) => p.id !== away);
		const fit = here.filter((p) => runtimeCarries(p, setup.carried));
		const no = n.kind === "mind" ? here.filter((p) => !fit.includes(p)).map((p) => p.id) : [];
		const ids = fit.map((p) => p.id);
		const big = tooBig(n, machine, !!setup.localOnly, enabled, beside).map((p) => p.id);
		const facts = Object.fromEntries(fit.flatMap((p) => (p.found ?? []).flatMap((w) => {
			const f = machine?.facts?.[w];
			return f ? [[p.id, f]] : [];
		})));
		const base = {
			need: n.id,
			kind: n.kind,
			candidates: ids,
			...big.length ? { tooBig: big } : {},
			...no.length ? { notCarried: no } : {},
			...Object.keys(facts).length ? { facts } : {},
			optional: n.optional,
			...n.kind === "browser" ? { sites: sitesOf(n) } : {},
			...n.kind === "mind" && typeof n.model === "string" ? { model: n.model } : n.kind === "mind" && MIND_TIERS.includes(n.tier) ? { tier: n.tier } : {}
		};
		const decided = (p, rule) => ({
			...base,
			provider: p.id,
			status: ready(p) ? "bound" : "connect",
			rule
		});
		const pick = setup.picked?.[n.id];
		if (n.optional && pick === "none") {
			out[n.id] = {
				...base,
				status: "skip",
				rule: 0,
				reason: t("Not used.", "Non utilisé.")
			};
			continue;
		}
		if (!fit.length) {
			out[n.id] = {
				...base,
				status: n.optional ? "skip" : "unmet",
				rule: 2,
				reason: here.length ? notCarriedReason(n) : unmetReason(n, machine, !!setup.localOnly)
			};
			continue;
		}
		const picked = fit.find((p) => p.id === pick);
		if (picked) {
			out[n.id] = decided(picked, 0);
			continue;
		}
		if (n.optional && n.apart !== void 0 && fit.length) {
			out[n.id] = {
				...base,
				status: "skip",
				rule: 2,
				reason: apartReason(n)
			};
			continue;
		}
		const joined = new Set(Object.values(out).filter((b) => b.status === "bound" || b.status === "connect").map((b) => b.provider));
		const cands = n.optional ? fit.filter((p) => ready(p) || joined.has(p.id)) : fit;
		if (!cands.length) {
			out[n.id] = {
				...base,
				status: "skip",
				rule: 2,
				reason: notConnectedReason(n)
			};
			continue;
		}
		const mine = setup.owner?.[n.kind];
		if (cands.length === 1 && cands[0].optIn && mine !== cands[0].id) {
			out[n.id] = {
				...base,
				status: "choose",
				provider: cands[0].id,
				rule: 3
			};
			continue;
		}
		if (cands.length === 1) {
			out[n.id] = decided(cands[0], 3);
			continue;
		}
		const own = n.reuse === "owner" ? cands.find((p) => p.id === mine) : void 0;
		if (own) {
			out[n.id] = decided(own, 4);
			continue;
		}
		const def = n.default !== void 0 ? cands.find((p) => p.id === n.default) : void 0;
		if (def) {
			out[n.id] = decided(def, "4b");
			continue;
		}
		const other = cands.find((p) => connected.has(p.id));
		out[n.id] = other ? {
			...base,
			status: "choose",
			provider: other.id,
			rule: 5
		} : {
			...base,
			status: "choose",
			provider: cands[0].id,
			rule: 6
		};
	}
	return Object.fromEntries(all.map((n) => [n.id, out[n.id]]));
}
/**
* The providers of the needs that follow `need` (their kind works `beside` its own), once it goes with another one:
* need id → provider. An owner's own choice stays when it still can; one that was the only possible (the ranking of a
* memory indexed with Voyage AI) was nobody's choice, so the chart's rules bind it again.
*/
function followingBindings(chart, setup, need, providerId, machine) {
	const needs = needsOf(chart), kinds = followers(needs[need]?.kind), mine = Object.keys(needs).filter((id) => kinds.includes(needs[id].kind));
	if (!mine.length) return {};
	const now = bind(chart, setup, machine), chosen = mine.filter((id) => now[id].candidates.length > 1);
	const picked = Object.fromEntries(Object.entries({
		...setup.picked,
		[need]: providerId
	}).filter(([id]) => !mine.includes(id) || chosen.includes(id)));
	const owner = Object.fromEntries(Object.entries(setup.owner ?? {}).filter(([k]) => !kinds.includes(k) || mine.every((id) => needs[id].kind !== k || chosen.includes(id))));
	const next = bind(chart, {
		...setup,
		owner,
		picked
	}, machine);
	return Object.fromEntries(mine.filter((id) => next[id].provider && next[id].status !== "skip" && next[id].status !== "unmet").map((id) => [id, next[id].provider]));
}
/** Can the owner pick `p` for this need: one of its candidates, or `none` for an optional need (left unticked). */
var canPick = (b, p) => b.candidates.includes(p) || b.optional && p === "none";
/** The provider each need goes with (bound, to connect, or preselected), as the `chosen` map keys "need:<id>". */
function bindingValues(b) {
	return Object.fromEntries(Object.values(b).filter((x) => x.provider && x.status !== "unmet" && x.status !== "skip").map((x) => [`need:${x.need}`, x.provider]));
}
/**
* The words of one binding on the consent step: "Thinking with the Claude subscription, a strong model". No subject: a chart's title is
* singular or plural ("The core agents"), so the words never take a verb that agrees with it.
*/
function bindingWords(b) {
	const p = provider(b.provider);
	if (!p) return b.reason ?? t("No provider fits.", "Aucun fournisseur ne convient.");
	const ph = p.phrase;
	if (b.kind === "browser") {
		const sites = b.sites ?? [];
		return sites.length ? t(`Browsing with ${ph.en}, signed in to ${listOf(sites, "en", true)}`, `Navigation avec ${ph.fr}, connecté à ${listOf(sites, "fr", true)}`) : t(`Browsing with ${ph.en}`, `Navigation avec ${ph.fr}`);
	}
	if (b.kind === "embeddings") return t(`Memory indexed ${ph.en}`, `Mémoire indexée ${ph.fr}`);
	if (b.kind === "rerank") return t(`Search results ranked ${ph.en}`, `Résultats de recherche classés ${ph.fr}`);
	if (b.kind === "database") return t(`Data kept ${ph.en}`, `Données gardées ${ph.fr}`);
	if (b.kind === "speech") return t(`Read aloud ${ph.en}`, `Lu à voix haute ${ph.fr}`);
	if (b.kind === "transcription") return t(`Voice notes transcribed ${ph.en}`, `Messages vocaux transcrits ${ph.fr}`);
	if (b.kind === "mind") {
		const tw = p.tiers && !b.model ? TIER_WORDS[b.tier ?? "strong"] : void 0;
		return tw ? t(`Thinking with ${ph.en}, ${tw.en}`, `Réflexion avec ${ph.fr}, ${tw.fr}`) : t(`Thinking with ${ph.en}`, `Réflexion avec ${ph.fr}`);
	}
	return t(`Messages sent ${ph.en}`, `Messages envoyés ${ph.fr}`);
}
/**
* Something already on the machine in words, with what is known of it: "PostgreSQL 18, installed with Homebrew, on port
* 5432". Undefined when nothing is known.
*/
function factsWords(name, f) {
	if (!f || !f.version && !f.by && !f.port) return void 0;
	const head = f.version ? `${name} ${f.version}` : name;
	return {
		en: [
			head,
			f.by && `installed with ${f.by}`,
			f.port && `on port ${f.port}`
		].filter(Boolean).join(", "),
		fr: [
			head,
			f.by && `installé avec ${f.by}`,
			f.port && `sur le port ${f.port}`
		].filter(Boolean).join(", ")
	};
}
/**
* One line per need for the consent step: "- Thinking with the Claude subscription · change". `words` false: no
* "· change" (an interface that draws a Change control on the need step itself, RFC 0003 "How it is shown").
*/
function bindingLines(b, words = true) {
	const out = {
		en: [],
		fr: []
	};
	const seen = /* @__PURE__ */ new Set();
	for (const x of Object.values(b)) {
		if (x.status === "unmet" || x.status === "skip") {
			const r = x.reason ?? t("No provider fits.", "Aucun fournisseur ne convient.");
			out.en.push(`- ${x.need}: ${r.en}${x.status === "skip" ? " (optional: left out)" : ""}`);
			out.fr.push(`- ${x.need} : ${r.fr}${x.status === "skip" ? " (facultatif : laissé de côté)" : ""}`);
			continue;
		}
		const w = bindingWords(x);
		const more = words && x.candidates.length > 1;
		const twice = seen.has(w.en) ? x.optional ? t(" (optional)", " (facultatif)") : t(` (${x.need})`, ` (${x.need})`) : {
			en: "",
			fr: ""
		};
		seen.add(w.en);
		out.en.push(`- ${w.en}${twice.en}${more ? " · change" : ""}`);
		out.fr.push(`- ${w.fr}${twice.fr}${more ? " · changer" : ""}`);
		const consent = provider(x.provider)?.consent;
		if (consent) {
			out.en.push(`  ${consent.en}`);
			out.fr.push(`  ${consent.fr}`);
		}
	}
	return out;
}
/** The sites of a browser need (the strings it lists), empty for another kind. */
var sitesOf = (n) => n.kind === "browser" && Array.isArray(n.sites) ? n.sites.filter((x) => typeof x === "string") : [];
/** The online service of one site a browser need signs in to (external.services shape): the browser is local, the site is not. */
function siteService(needId, site, index, optional = false) {
	return {
		id: `need-${needId}-site-${index + 1}`.slice(0, 32),
		name: site,
		purpose: t(`The agent signs in to ${site} in its browser and uses it for the owner.`, `L'agent se connecte à ${site} dans son navigateur et s'en sert pour le propriétaire.`),
		homepage: `https://${site}`,
		hosts: [site],
		phase: ["run"],
		...optional ? { required: false } : {},
		account: "free",
		data: [NEED_DATA.browser],
		need: needId
	};
}
/**
* The browser whose sites are signed in to by a window of its own and read by a check (RFC 0038 §2): the agent's own
* (`browser.signin`, `browser { site }`). Another browser's sites are signed in to by hand, the owner's word proving it.
*/
var SIGNIN_BROWSER = "agent-chrome";
/**
* "Sign in to mail.google.com in the agent's browser": one per site of a bound browser. The owner types their
* password into the real site, in the bound browser; nothing passes through the engine. With the agent's own browser a
* window of it opens on the site and its check reads the session it keeps (RFC 0038 §2); with another, the owner's
* word proves it (the step says so).
*/
function siteSignins(b) {
	const p = provider(b.provider);
	if (!p || p.kind !== "browser" || b.status === "unmet" || b.status === "skip") return [];
	const where = p.signinWhere ?? p.phrase;
	return (b.sites ?? []).map((site, i) => ({
		id: `need-${b.need}-site-${i + 1}`,
		need: b.need,
		provider: p.id,
		site,
		title: t(`Sign in to ${site} ${where.en}`, `Se connecter à ${site} ${where.fr}`),
		hint: p.id === "agent-chrome" ? t(`A window of the agent's browser opens on ${site}: sign in as usual, then quit the window. The password goes to the site only; the agent's browser keeps the session.`, `Une fenêtre du navigateur de l'agent s'ouvre sur ${site} : s'y connecter comme d'habitude, puis quitter la fenêtre. Le mot de passe va au site seulement ; le navigateur de l'agent garde la session.`) : t(`Open https://${site} ${where.en} and sign in as usual: the password goes to the site only. Then mark it done: no check can see the session, so the owner's word is the proof.`, `Ouvrir https://${site} ${where.fr} et se connecter comme d'habitude : le mot de passe va au site seulement. Puis marquer comme fait : aucune vérification ne voit la session, la parole du propriétaire fait foi.`)
	}));
}
/** The online service a bound provider adds (external.services shape), or undefined for a local one. */
function needService(needId, p, optional = false) {
	if (p.local || !p.service) return void 0;
	const purpose = p.kind === "mind" ? t(`It thinks with ${p.phrase.en}: what it is asked goes to ${p.service.name}.`, `Il pense avec ${p.phrase.fr} : ce qu'on lui demande part chez ${p.service.name}.`) : p.kind === "embeddings" ? t(`It indexes its memory ${p.phrase.en}: the text of its pages goes to ${p.service.name}.`, `Il indexe sa mémoire ${p.phrase.fr} : le texte de ses pages part chez ${p.service.name}.`) : p.kind === "rerank" ? t(`What its memory finds is ranked ${p.phrase.en}: each search and the excerpts to rank go to ${p.service.name}.`, `Ce que sa mémoire trouve est classé ${p.phrase.fr} : chaque recherche et les extraits à classer partent chez ${p.service.name}.`) : p.kind === "speech" ? t(`It reads its texts aloud ${p.phrase.en}: the text goes to ${p.service.name}.`, `Il lit ses textes à voix haute ${p.phrase.fr} : le texte part chez ${p.service.name}.`) : p.kind === "transcription" ? t(`It turns voice notes into text ${p.phrase.en}: the recording goes to ${p.service.name}.`, `Il transforme les messages vocaux en texte ${p.phrase.fr} : l'enregistrement part chez ${p.service.name}.`) : t(`It sends its messages ${p.phrase.en}.`, `Il envoie ses messages ${p.phrase.fr}.`);
	return {
		id: `need-${needId}`,
		name: p.service.name,
		purpose,
		...p.service.homepage ? { homepage: p.service.homepage } : {},
		hosts: [...p.service.hosts],
		phase: ["run"],
		...optional ? { required: false } : {},
		account: p.service.account,
		data: [NEED_DATA[p.kind]],
		need: needId
	};
}
export { ALERT_PROVIDERS, CONNECTION_KINDS, DEFAULT_TIER, DIRECTIONS, KIND_DIRECTIONS, MAX_SITES, MIND_TIERS, NEED_CONNECTION, NEED_DATA, NEED_FEATURES, NEED_ID, NEED_KEYS, NEED_KINDS, NEED_WHY, NO_PROVIDER, PROVIDERS, PROVIDER_IDS, RUNTIME_BOUND_CHANNELS, RUNTIME_BOUND_MINDS, SIGNIN_BROWSER, TIER_WORDS, alertProvider, besideReason, bind, bindingLines, bindingValues, bindingWords, bindsRuntime, canPick, candidates, checkNeedRefs, choiceProvider, factsWords, fitting, followingBindings, hostCarries, hostHolding, inferredKind, isNeedRef, machineModelFirst, mindOfModel, needKindOf, needRefOf, needService, needsOf, ownerAnswer, ownerFromAnswers, provider, providerConnection, providerWord, providersOf, resolveCheckNeeds, runtimeCarries, sameMind, siteService, siteSignins, sitesOf, tierModel, tooBig, withCheckArg, worksBeside };

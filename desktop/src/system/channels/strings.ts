// The words of connecting a channel in Settings › Channels (ChannelPage.tsx, ConnectedChannel.tsx), English and French, same keys,
// nobody addressed (the impersonal register: French instructions in the infinitive). Checked by
// desktop/tests/channels.test.ts: the same keys in both languages, and words that address nobody.
import { wordsOf } from "../../spaces/words";
import type { Lang } from "../../i18n/strings";

const EN = {
  "ch.eyebrow": "Settings · Channels",
  "ch.off": "The server of Alta OS was started without the right to install: nothing is connected from here.",
  "ch.step": "Step {n} of {of}",
  "ch.already": "{name} is already connected on this machine.",
  "ch.continue": "Continue",
  "ch.prepared": "Ready.",
  "ch.back": "Back",
  "ch.connected": "{name} is connected on this machine.",
  "ch.pair.title": "Pair the phone",
  "ch.pair.before": "Already paired on this machine",
  "ch.pair.nobody": "No phone is paired with {name} on this machine yet. The code the bot answers with is needed.",
  "ch.run.done": "{name} is connected: every agent answers there.",
  "ch.close": "Back to the channels",
  "ch.on.lead": "{name} is connected. Every agent answers there, and a reply goes back to the channel the message was written on.",
  "ch.stopped": "{name} did not pass its last check. Alta OS checks it again every 5 minutes and starts it again if it stopped.",
  "ch.on.again": "Connect again",
  "ch.default.is": "{name} is the default channel: an automation, a reminder or a later answer arrives here when nobody wrote first.",
  "ch.default.other": "The default channel is {other}: an automation, a reminder or a later answer arrives there when nobody wrote first.",
  "ch.default.none": "No default channel yet: an automation, a reminder or a later answer has nowhere to arrive when nobody wrote first.",
  "ch.default.make": "Make {name} the default channel",
  "ch.name.inbox": "the local inbox",
  "tg.title": "Connect Telegram",
  "tg.lead": "A Telegram bot for the agents: a direct message to it talks with them.",
  "tg.how.title": "Create the bot in Telegram",
  "tg.how.s1": "Open BotFather in Telegram",
  "tg.how.s1.more": "On this machine, or on the phone.",
  "tg.how.s1.link": "Open @BotFather",
  "tg.how.s2": "Send /newbot, then a name and a username",
  "tg.how.s2.more": "The username ends in “bot”, such as alta_team_bot.",
  "tg.how.s3": "Copy the token BotFather answers with",
  "tg.how.s3.more": "A line such as 123456789:AA… It stays secret: it goes in the next card, never in a chat.",
  "tg.how.s4": "Write to the bot in Telegram",
  "tg.how.s4.more": "A direct message to the bot: it answers with a pairing code, typed in the card below. Only that person then talks with the agents.",
  "tg.have": "The token is copied",
  "tg.card.title": "Paste the bot's token",
  "slack.title": "Connect Slack",
  "slack.lead": "A Slack app for the agents: a direct message to it talks with them.",
  "discord.title": "Connect Discord",
  "discord.lead": "A bot of one's own on Discord, with one channel per agent. Its token stays on this Mac.",
  "wa.title": "Connect WhatsApp",
  "wa.lead": "The phone scans a QR code; the main agent then answers in the number's chat with itself.",
  "wa.run.done": "WhatsApp is connected. The main agent answers in the number's chat with itself, and nobody else can write to it.",
  "wa.on.lead": "WhatsApp is connected. The main agent answers in the number's chat with itself, and nobody else can write to it.",
};

const FR: Record<keyof typeof EN, string> = {
  "ch.eyebrow": "Réglages · Canaux",
  "ch.off": "Le serveur d'Alta OS a été démarré sans le droit d'installer : rien ne se connecte d'ici.",
  "ch.step": "Étape {n} sur {of}",
  "ch.already": "{name} est déjà connecté sur cette machine.",
  "ch.continue": "Continuer",
  "ch.prepared": "Prêt.",
  "ch.back": "Retour",
  "ch.connected": "{name} est connecté sur cette machine.",
  "ch.pair.title": "Appairer le téléphone",
  "ch.pair.before": "Déjà appairé sur cette machine",
  "ch.pair.nobody": "Aucun téléphone n'est encore appairé avec {name} sur cette machine. Il faut le code que le bot envoie en réponse.",
  "ch.run.done": "{name} est connecté : chaque agent y répond.",
  "ch.close": "Retour aux canaux",
  "ch.on.lead": "{name} est connecté. Chaque agent y répond, et une réponse repart sur le canal où le message a été écrit.",
  "ch.stopped": "{name} n'a pas passé son dernier contrôle. Alta OS le vérifie de nouveau toutes les 5 minutes et le relance s'il s'est arrêté.",
  "ch.on.again": "Connecter à nouveau",
  "ch.default.is": "{name} est le canal par défaut : une automatisation, un rappel ou une réponse plus tard arrive ici quand personne n'a écrit avant.",
  "ch.default.other": "Le canal par défaut est {other} : une automatisation, un rappel ou une réponse plus tard y arrive quand personne n'a écrit avant.",
  "ch.default.none": "Pas encore de canal par défaut : une automatisation, un rappel ou une réponse plus tard n'a nulle part où arriver quand personne n'a écrit avant.",
  "ch.default.make": "Faire de {name} le canal par défaut",
  "ch.name.inbox": "la boîte de réception locale",
  "tg.title": "Connecter Telegram",
  "tg.lead": "Un bot Telegram pour les agents : lui écrire en message direct, c'est parler avec eux.",
  "tg.how.title": "Créer le bot dans Telegram",
  "tg.how.s1": "Ouvrir BotFather dans Telegram",
  "tg.how.s1.more": "Sur cette machine, ou sur le téléphone.",
  "tg.how.s1.link": "Ouvrir @BotFather",
  "tg.how.s2": "Envoyer /newbot, puis un nom et un nom d'utilisateur",
  "tg.how.s2.more": "Le nom d'utilisateur finit par « bot », par exemple alta_equipe_bot.",
  "tg.how.s3": "Copier le jeton que répond BotFather",
  "tg.how.s3.more": "Une ligne comme 123456789:AA… Il reste secret : il va dans la carte suivante, jamais dans une discussion.",
  "tg.how.s4": "Écrire au bot dans Telegram",
  "tg.how.s4.more": "Un message direct au bot : il répond par un code d'appairage, à saisir dans la carte ci-dessous. Seule cette personne parle ensuite avec les agents.",
  "tg.have": "Le jeton est copié",
  "tg.card.title": "Coller le jeton du bot",
  "slack.title": "Connecter Slack",
  "slack.lead": "Une app Slack pour les agents : lui écrire en message direct, c'est parler avec eux.",
  "discord.title": "Connecter Discord",
  "discord.lead": "Un bot personnel sur Discord, avec un salon par agent. Son jeton reste sur ce Mac.",
  "wa.title": "Connecter WhatsApp",
  "wa.lead": "Le téléphone scanne un QR code ; l'agent principal répond ensuite dans la discussion du numéro avec lui-même.",
  "wa.run.done": "WhatsApp est connecté. L'agent principal répond dans la discussion du numéro avec lui-même, et personne d'autre ne peut lui écrire.",
  "wa.on.lead": "WhatsApp est connecté. L'agent principal répond dans la discussion du numéro avec lui-même, et personne d'autre ne peut lui écrire.",
};

export type Key = keyof typeof EN;
export const t = wordsOf<Key>(EN, FR);

/** A common sentence of the page (`ch.<key>`), or the channel's own (`<words>.<key>`) when it says something else there. */
export const common = (lang: Lang, words: string, key: "run.done" | "on.lead", v: Record<string, string>): string =>
  t(lang, (Object.hasOwn(EN, `${words}.${key}`) ? `${words}.${key}` : `ch.${key}`) as Key, v);

const CHANNEL_NAMES: Record<string, string> = { telegram: "Telegram", whatsapp: "WhatsApp", slack: "Slack", discord: "Discord" };
/** A channel's name as a sentence says it. */
export const channelName = (id: string, lang: Lang): string => CHANNEL_NAMES[id] ?? (id === "inbox" ? t(lang, "ch.name.inbox") : id);

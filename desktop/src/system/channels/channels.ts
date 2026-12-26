// The channels of Settings › Channels: their name, their words' prefix (./strings) and, for one with no steps of its own
// (./own-steps), its how-to steps, a link and the secret fields of its card.
import type { ConnectInput } from "./ConnectCard";

/**
 * A channel of this page: its words' prefix, its how-to steps (`before` its card), the step that pairs (after the
 * card, when it has one), a link for the first, the secret fields of its card (each says where its
 * value is found in the service), and whether its card has a line above it (`<words>.card.lead`).
 */
export interface Channel { name: string; words: "tg" | "slack" | "discord" | "wa"; steps: readonly string[]; before: number; pairs: boolean; link?: string; inputs: readonly ConnectInput[]; cardLead?: true }

const BOT_TOKEN: ConnectInput = { id: "token", label: { en: "The bot's token", fr: "Le jeton du bot" } };
export const CODE: readonly ConnectInput[] = [{ id: "code", kind: "text", label: { en: "The pairing code", fr: "Le code d'appairage" } }];

export const CHANNEL_PAGES: Readonly<Record<string, Channel>> = {
  telegram: { name: "Telegram", words: "tg", steps: ["s1", "s2", "s3", "s4"], before: 3, pairs: true, link: "https://t.me/BotFather", inputs: [BOT_TOKEN] },
  slack: { name: "Slack", words: "slack", steps: [], before: 0, pairs: false, inputs: [] },
  discord: { name: "Discord", words: "discord", steps: [], before: 0, pairs: false, inputs: [] },
  whatsapp: { name: "WhatsApp", words: "wa", steps: [], before: 0, pairs: false, inputs: [] },
};

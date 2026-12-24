// The channels of System › Channels: their name, their words' prefix (./strings) and, for one with no steps of its own
// (./own-steps), its how-to steps, a link, a block to copy and the secret fields of its card.
import type { ConnectInput } from "./ConnectCard";
import { SLACK_TOKENS } from "./slack-tokens";

/**
 * A channel of this page: its words' prefix, its how-to steps (`before` its card), the step that pairs (after the
 * card, when it has one), a link for the first, a block to copy, the secret fields of its card (each says where its
 * value is found in the service), and whether its card has a line above it (`<words>.card.lead`).
 */
export interface Channel { name: string; words: "tg" | "slack" | "discord" | "wa"; steps: readonly string[]; before: number; pairs: boolean; link?: string; copy?: string; inputs: readonly ConnectInput[]; cardLead?: true }

const BOT_TOKEN: ConnectInput = { id: "token", label: { en: "The bot's token", fr: "Le jeton du bot" } };
export const CODE: readonly ConnectInput[] = [{ id: "code", kind: "text", label: { en: "The pairing code", fr: "Le code d'appairage" } }];

// Slack's "Minimal" manifest of OpenClaw 2026.12.12 (docs/channels/slack/setup.md, Socket Mode): direct messages,
// channels and groups the app is in, mentions, its slash command. Named Alta.
const SLACK_MANIFEST = JSON.stringify({
  display_information: { name: "Alta", description: "The agents of Alta OS" },
  features: {
    bot_user: { display_name: "Alta", always_online: true },
    app_home: { home_tab_enabled: true, messages_tab_enabled: true, messages_tab_read_only_enabled: false },
    slash_commands: [{ command: "/alta", description: "Send a message to the agents", should_escape: false }],
  },
  oauth_config: { scopes: { bot: ["app_mentions:read", "assistant:write", "channels:history", "channels:read", "chat:write", "commands", "groups:history", "groups:read", "im:history", "im:read", "im:write", "users:read"] } },
  settings: { socket_mode_enabled: true, event_subscriptions: { bot_events: ["app_home_opened", "app_mention", "message.channels", "message.groups", "message.im"] } },
}, null, 2);

export const CHANNEL_PAGES: Readonly<Record<string, Channel>> = {
  telegram: { name: "Telegram", words: "tg", steps: ["s1", "s2", "s3", "s4"], before: 3, pairs: true, link: "https://t.me/BotFather", inputs: [BOT_TOKEN] },
  slack: { name: "Slack", words: "slack", steps: ["s1", "s2", "s3", "s4", "s5"], before: 4, pairs: true, link: "https://api.slack.com/apps/new", copy: SLACK_MANIFEST,
    inputs: SLACK_TOKENS, cardLead: true },
  discord: { name: "Discord", words: "discord", steps: ["s1", "s2", "s3", "s4", "s5"], before: 4, pairs: true, link: "https://discord.com/developers/applications", inputs: [BOT_TOKEN] },
  whatsapp: { name: "WhatsApp", words: "wa", steps: ["s1", "s3"], before: 1, pairs: false, inputs: [], cardLead: true },
};

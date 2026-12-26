// Where a channel plugs its own way in (Settings › Channels). The page (./ChannelPage) keeps what every channel shares: the
// header, the notice when installing is off, "connected" and the default channel. A channel registers here, in code:
//   OWN_STEPS   its steps, from nothing to connected and answering its owner, in place of ./ChannelSteps;
//   OWN_AFTER   what it offers once it answers (Telegram: a group with a topic per agent), under "connected" and on the
//               page of a channel connected before.
// A channel keeps its words in a file of its own. Its steps know neither the page nor the document, so an install shows
// the same ones (./mount-steps).
import type { ComponentType } from "react";
import type { AltaClient } from "@altasystem/ui-core";
import type { Lang } from "../../i18n/strings";
import { DiscordAfter, DiscordSteps } from "./discord/DiscordSteps";
import { SlackSteps, SlackTalk } from "./slack/SlackSteps";
import { TelegramGroup } from "./TelegramGroup";
import { WhatsAppNext, WhatsAppSteps } from "./whatsapp/WhatsAppSteps";

export interface OwnStepsProps {
  channel: string;
  client: AltaClient;
  lang: Lang;
  /** The example: it shows the steps and connects nothing. */
  demo: boolean;
  /** Whether the server may install (undefined: not read yet). */
  installOn?: boolean;
  /** Opened by "Connect again": the steps stay open even when the channel already answers. */
  again: boolean;
  /** Connected, and its owner is answered. */
  onDone(): void;
}

export interface OwnAfterProps {
  channel: string;
  client: AltaClient;
  lang: Lang;
  demo: boolean;
  installOn?: boolean;
  /** The machine's document may have changed. */
  onChange(): void;
}

export const OWN_STEPS: Readonly<Record<string, ComponentType<OwnStepsProps>>> = {
  discord: DiscordSteps,
  slack: SlackSteps,
  whatsapp: WhatsAppSteps,
};
export const OWN_AFTER: Readonly<Record<string, ComponentType<OwnAfterProps>>> = {
  discord: DiscordAfter,
  slack: SlackTalk,
  telegram: TelegramGroup,
  whatsapp: WhatsAppNext,
};

// The pages of one connection, under System (`#system/<channels|sources|accounts>/<connection id>[/<more>…]`,
// desktop/src/chrome/pages.ts systemRouteOf). This is the one place where such a page is chosen: a page of a connection
// registers here, in code, with the ids it serves; the System frame (SystemFrame.tsx) draws the first that matches,
// else the connection's row alone with a way back. Nothing from a file adds a page here.
//
// To add one: write its component (props: ConnectionPageProps), then add `{ match: id => id === "provider/telegram",
// Page: TelegramPage }` to CONNECTION_PAGES.
import type { ComponentType } from "react";
import type { CatalogChart, SystemDocument, SystemSource } from "@altasystem/ui-core";
import type { Lang } from "../i18n/strings";
import type { Session } from "../journey/session";
import type { SystemRoute } from "../chrome/pages";
import { TELEGRAM_CONNECTION, TelegramPage } from "./channels/TelegramPage";
import { ChannelPage, channelOf } from "./channels/ChannelPage";

export interface ConnectionPageProps {
  session: Session;
  lang: Lang;
  /** The route: its view (channels, sources or accounts), the connection's id, and the segments after it. */
  route: SystemRoute & { connection: string };
  /** The machine's document as the window read it last (its row: `doc.connections.find(c => c.id === route.connection)`). */
  doc: SystemDocument;
  /** Where the document and the catalog are read from, for a page that needs them fresh. */
  source: SystemSource;
  catalog: CatalogChart[];
  /** Reads the machine's document again (after an action that changed it). */
  reload(): void;
}

export interface ConnectionPage { match(id: string): boolean; Page: ComponentType<ConnectionPageProps> }

/** The pages of a connection, the first that matches wins. */
export const CONNECTION_PAGES: ConnectionPage[] = [
  // Telegram for a workspace's agents: a group per workspace, a topic per agent (channels/TelegramPage.tsx).
  { match: id => id === TELEGRAM_CONNECTION, Page: TelegramPage },
  // Slack, Discord and WhatsApp, carried by the runtime: one account for the machine (channels/ChannelPage.tsx).
  { match: id => channelOf(id) !== undefined, Page: ChannelPage },
];

/** The page registered for a connection, or undefined. */
export const connectionPageOf = (id: string): ConnectionPage | undefined => CONNECTION_PAGES.find(p => p.match(id));

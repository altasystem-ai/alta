// The Slack app of the owner's own workspace: what it is made of, and the addresses of Slack that make it, finish it
// and open its conversation (Settings › Channels › Slack, SlackSteps.tsx).
//
// Each person has their own app: Alta has none in common, so no message and no token passes by anyone else. Slack opens
// its form already filled from a link that carries the manifest (docs.slack.dev/app-manifests/configuring-apps-with-app-manifests,
// "Sharing manifests": https://api.slack.com/apps?new_app=1&manifest_json=<encoded>).
import type { Lang } from "../../../i18n/strings";

/** The app's name in Slack: who the owner writes to. */
export const APP_NAME = "Alta";

const ABOUT: Record<Lang, string> = { en: "The agents of this machine, in Slack", fr: "Les agents de cette machine, dans Slack" };

/**
 * The rights and events of OpenClaw's "Minimal" manifest (docs/channels/slack/setup.md, Socket Mode), and the files:
 * direct messages, mentions, the channels the app is added to, a file sent either way. `groups:write` makes the private
 * channel of each agent. No slash command: OpenClaw
 * answers to its own name only (`channels.slack.slashCommand.name`), and a direct message needs none. No Agent View:
 * each message there opens a conversation of its own, where a direct message goes on with the same one.
 */
export const manifestOf = (lang: Lang) => ({
  display_information: { name: APP_NAME, description: ABOUT[lang] },
  features: {
    bot_user: { display_name: APP_NAME, always_online: true },
    app_home: { home_tab_enabled: true, messages_tab_enabled: true, messages_tab_read_only_enabled: false },
  },
  oauth_config: { scopes: { bot: ["app_mentions:read", "assistant:write", "channels:history", "channels:read", "chat:write", "files:read", "files:write", "groups:history", "groups:read", "groups:write", "im:history", "im:read", "im:write", "users:read"] } },
  settings: { socket_mode_enabled: true, event_subscriptions: { bot_events: ["app_home_opened", "app_mention", "message.channels", "message.groups", "message.im"] } },
});

/** Slack's page that creates the app, its form filled. */
export const createUrl = (lang: Lang): string => `https://api.slack.com/apps?new_app=1&manifest_json=${encodeURIComponent(JSON.stringify(manifestOf(lang)))}`;

const APP = /^A[A-Z0-9]{5,20}$/, TEAM = /^T[A-Z0-9]{5,20}$/;
const settings = (app: string | undefined, page: string): string => (app && APP.test(app) ? `https://api.slack.com/apps/${app}/${page}` : "https://api.slack.com/apps");
/** The app's Basic Information, where its app-level tokens are; the list of apps while the app is not known. */
export const generalUrl = (app?: string): string => settings(app, "general");
/** The page that installs the app in the workspace, then shows its bot token. */
export const installUrl = (app?: string): string => settings(app, "install-on-team");
/** The app's own conversation, in Slack (docs.slack.dev, "Deep linking": app_redirect). Undefined while the app is not known. */
export const talkUrl = (app?: string, team?: string): string | undefined =>
  app && APP.test(app) ? `https://slack.com/app_redirect?app=${app}${team && TEAM.test(team) ? `&team=${team}` : ""}` : undefined;

/** The app connected from this window, for the links that open its conversation: ids, nothing secret, kept in memory only. */
let place: Place = {};
interface Place { app?: string; team?: string; /** Connected just now: its channels are made with no other press. */ fresh?: boolean }
export const placeNow = (): Place => place;
export const keepPlace = (p: Place): void => { place = { app: p.app ?? place.app, team: p.team ?? place.team, fresh: p.fresh ?? place.fresh }; };

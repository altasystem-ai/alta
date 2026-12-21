// The two fields of Slack's card (System › Channels › Slack), each with where its token is found in the app's settings
// at api.slack.com/apps. The App Credentials of Basic Information (Client ID, Signing Secret…) are not asked: the card
// says so above its fields (`slack.card.lead`).
import type { ConnectInput } from "./ConnectCard";

export const SLACK_TOKENS: readonly ConnectInput[] = [
  { id: "token", label: { en: "The bot token (xoxb-…)", fr: "Le jeton du bot (xoxb-…)" },
    hint: { en: "Where: OAuth & Permissions (or Install App), Bot User OAuth Token. It shows once the app is installed with Install to Workspace.",
      fr: "Où\u00a0: OAuth & Permissions (ou Install App), Bot User OAuth Token. Il apparaît une fois l'app installée par Install to Workspace." } },
  { id: "app_token", label: { en: "The app-level token (xapp-…)", fr: "Le jeton d'app (xapp-…)" },
    hint: { en: "Where: Basic Information, App-Level Tokens, Generate Token and Scopes, with the scope connections:write. Socket Mode must be on: the manifest turns it on, otherwise Settings, Socket Mode.",
      fr: "Où\u00a0: Basic Information, App-Level Tokens, Generate Token and Scopes, avec le droit connections:write. Socket Mode doit être activé\u00a0: le manifeste l'active, sinon Settings, Socket Mode." } },
];

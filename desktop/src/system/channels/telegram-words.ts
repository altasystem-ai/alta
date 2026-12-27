// The words of Telegram's group (./TelegramGroup), English and French, same keys, nobody addressed.
import type { Lang } from "../../i18n/strings";

const EN = {
  "group.title": "A group with one topic per agent",
  "group.lead": "Each agent gets its own topic in a Telegram group, and General goes to the main agent. An agent added later gets its topic by itself.",
  "group.only": "The bot only sees the groups it is added to.",
  "group.make": "Set up the group",
  "group.direct": "Stay in direct messages",
  "group.direct.is": "The agents answer in the direct conversation with the bot.",
  "group.ready": "The group is ready: a message in an agent's topic goes to that agent, a message in General goes to the main agent.",
};
const FR: Record<keyof typeof EN, string> = {
  "group.title": "Un groupe avec un sujet par agent",
  "group.lead": "Chaque agent a son propre sujet (topic) dans un groupe Telegram, et General va à l'agent principal. Un agent ajouté plus tard reçoit son sujet tout seul.",
  "group.only": "Le bot ne voit que les groupes où il est ajouté.",
  "group.make": "Mettre en place le groupe",
  "group.direct": "Rester en messages directs",
  "group.direct.is": "Les agents répondent dans la conversation directe avec le bot.",
  "group.ready": "Le groupe est prêt : un message dans le sujet d'un agent va à cet agent, un message dans General va à l'agent principal.",
};
export const TELEGRAM_WORDS = { en: EN, fr: FR };
export const tg = (lang: Lang, k: keyof typeof EN): string => TELEGRAM_WORDS[lang][k];

// The words of connecting Discord (DiscordSteps.tsx, Rooms.tsx), English and French, same keys, nobody addressed.
// Checked by desktop/tests/channels.test.ts.
import { wordsOf } from "../../../spaces/words";

const EN = {
  "create": "Create the bot",
  "create.link": "Open Discord's Developer Portal",
  "create.s1": "New Application, then a name, such as Alta",
  "create.s2": "In the menu: Bot, then Reset Token, then Copy",
  "token": "Paste the token",
  "token.more": "The bot's settings are then made in Discord automatically.",
  "token.done": "The bot is ready.",
  "add": "Add the bot to a server",
  "add.later": "Once the token is pasted.",
  "add.more": "Discord asks which server. One private channel per agent is then created there. The page goes on by itself.",
  "add.none": "No server yet? In Discord: the + button on the left, then Create My Own.",
  "add.button": "Add the bot to a server",
  "add.waiting": "Waiting for the bot on the server…",
  "add.which": "The bot is on several servers. Which one gets the channels?",
  "pair": "This application belongs to a team. A direct message to the bot in Discord gets a pairing code, to type here: only that person then talks with the agents.",
  "rooms.make": "Create one channel per agent on {name}",
  "rooms.missing": "Channels to create on {name}: {list}.",
  "rooms.making": "Creating the channels…",
  "rooms.ok": "Every agent has its own channel on Discord.",
  "rooms.open": "Open Discord",
  "wait": "Checking…",
  "retry": "Try again",
  "failed": "Not done: {error}",
} as const;

type K = keyof typeof EN;

const FR: Record<K, string> = {
  "create": "Créer le bot",
  "create.link": "Ouvrir le portail développeur de Discord",
  "create.s1": "New Application, puis un nom, par exemple Alta",
  "create.s2": "Dans le menu : Bot, puis Reset Token, puis Copy",
  "token": "Coller le jeton",
  "token.more": "Les réglages du bot se font ensuite tout seuls dans Discord.",
  "token.done": "Le bot est prêt.",
  "add": "Ajouter le bot à un serveur",
  "add.later": "Une fois le jeton collé.",
  "add.more": "Discord demande quel serveur. Un salon privé par agent y est ensuite créé. La page continue toute seule.",
  "add.none": "Pas encore de serveur ? Dans Discord : le bouton + à gauche, puis Créer le mien.",
  "add.button": "Ajouter le bot à un serveur",
  "add.waiting": "En attente du bot sur le serveur…",
  "add.which": "Le bot est sur plusieurs serveurs. Lequel reçoit les salons ?",
  "pair": "Cette application appartient à une équipe. Un message direct au bot dans Discord donne un code d'appairage, à saisir ici : seule cette personne parle ensuite avec les agents.",
  "rooms.make": "Créer un salon par agent sur {name}",
  "rooms.missing": "Salons à créer sur {name} : {list}.",
  "rooms.making": "Création des salons…",
  "rooms.ok": "Chaque agent a son salon sur Discord.",
  "rooms.open": "Ouvrir Discord",
  "wait": "Vérification…",
  "retry": "Réessayer",
  "failed": "Pas fait : {error}",
};

export const t = wordsOf<K>(EN, FR);

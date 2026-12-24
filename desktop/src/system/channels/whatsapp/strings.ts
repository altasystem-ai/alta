// The words of connecting WhatsApp (./WhatsAppSteps.tsx), English and French, same keys, nobody addressed. Checked by
// desktop/tests/channels.test.ts.
import { wordsOf } from "../../../spaces/words";

const EN = {
  "phone": "On the phone",
  "s1": "Open WhatsApp, then Settings, Linked devices",
  "s2": "Tap Link a device",
  "s3": "Point the phone at the QR code shown here",
  "private.title": "Only the owner talks with the agents",
  "private": "The agents answer in one place: the number's chat with itself. The contacts and the groups get no answer and no code.",
  "show": "Show the QR code",
  "first": "The first time, the WhatsApp plugin is added first: about a minute.",
  "leave": "Back",
  "qr": "QR code to link WhatsApp",
  "qr.renews": "To scan with the phone. The code renews by itself, and this page goes on once it is scanned.",
  "next": "Write the first message",
  "next.1": "In WhatsApp, open the chat with the number itself",
  "next.1.more": "New chat, then the number's own name, at the top of the contacts.",
  "next.2": "Write “Hello”",
  "next.2.more": "The main agent answers in that chat. Nobody else can write to it.",
};
const FR: Record<keyof typeof EN, string> = {
  "phone": "Sur le téléphone",
  "s1": "Ouvrir WhatsApp, puis Réglages, Appareils connectés",
  "s2": "Toucher Connecter un appareil",
  "s3": "Viser le QR code affiché ici",
  "private.title": "Seul le propriétaire parle avec les agents",
  "private": "Les agents répondent à un seul endroit : la discussion du numéro avec lui-même. Les contacts et les groupes ne reçoivent ni réponse ni code.",
  "show": "Afficher le QR code",
  "first": "La première fois, l'extension WhatsApp s'ajoute d'abord : environ une minute.",
  "leave": "Retour",
  "qr": "QR code pour relier WhatsApp",
  "qr.renews": "À scanner avec le téléphone. Le code se renouvelle tout seul, et la page continue une fois le code scanné.",
  "next": "Écrire le premier message",
  "next.1": "Dans WhatsApp, ouvrir la discussion du numéro avec lui-même",
  "next.1.more": "Nouvelle discussion, puis le nom du numéro lui-même, en haut des contacts.",
  "next.2": "Écrire « Bonjour »",
  "next.2.more": "L'agent principal répond dans cette discussion. Personne d'autre ne peut lui écrire.",
};
export type WaKey = keyof typeof EN;
export const wa = wordsOf<WaKey>(EN, FR);

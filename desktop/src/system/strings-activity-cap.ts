// The words of the cap of messages to the agents (ActivityCap.tsx, a section of Settings › This Mac), in English and
// French with the same keys, nobody addressed (spaces/words.ts).
import { wordsOf } from "../spaces/words";

const EN = {
  "title": "Messages to the agents",
  "perAgent": "Per agent, per day",
  "perSpace": "Per workspace, per day",
  "unit": "messages",
  "save": "Save",
  "saving": "Saving…",
  "saved": "The cap is saved. It applies to the next message.",
  "note": "A message over the cap is not sent: the step of a flow fails, a mission is refused, a thread stops. The day is the owner's; the activity of each workspace shows what was used.",
  "example": "Example: the cap cannot be changed in the demo.",
  "problems": "The table [activity] of system.toml is not used: {problems}. The defaults apply.",
  "refused": "Refused by the server: {error}.",
  "loading": "Reading the cap…",
  "failed": "The cap could not be read: {error}.",
  "again": "Try again",
};
const FR: typeof EN = {
  "title": "Messages aux agents",
  "perAgent": "Par agent, par jour",
  "perSpace": "Par espace de travail, par jour",
  "unit": "messages",
  "save": "Enregistrer",
  "saving": "Enregistrement…",
  "saved": "Le plafond est enregistré. Il s'applique au prochain message.",
  "note": "Un message au-delà du plafond n'est pas envoyé : l'étape d'un flow échoue, une mission est refusée, un échange s'arrête. Le jour est celui du propriétaire ; l'activité de chaque espace de travail montre ce qui a été utilisé.",
  "example": "Exemple : le plafond ne peut pas être changé dans la démo.",
  "problems": "La table [activity] de system.toml n'est pas utilisée : {problems}. Les valeurs par défaut s'appliquent.",
  "refused": "Refusé par le serveur : {error}.",
  "loading": "Lecture du plafond…",
  "failed": "Le plafond n'a pas pu être lu : {error}.",
  "again": "Réessayer",
};

export const t = wordsOf(EN, FR);

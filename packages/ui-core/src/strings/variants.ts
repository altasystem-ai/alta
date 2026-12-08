// The other ways the library can speak, over the shipped tables (docs/ui/DESIGN.md §6.2):
//   - a register: French says "tu" by default (the game); `formal` says "vous" (an interface that is not the game);
//   - a word set: `game` by default; `neutral` never names a quest, a world or the game, for the elements an
//     interface that is not the game draws (plan card, agreement, run, proof, sign-in, choices, values, chain, journey).
// Each table holds only the sentences that change; anything else is the shipped table's. Same keys and {variables}
// as en.ts (tests/ui-strings.test.ts).
import type { StringKey } from "./en";

export const REGISTERS = ["informal", "formal"] as const;
export type Register = (typeof REGISTERS)[number];
export const WORD_SETS = ["game", "neutral"] as const;
export type WordSet = (typeof WORD_SETS)[number];
/** How the library speaks: the register (French "tu" or "vous") and the word set (the game's or neutral words). */
export interface WordStyle { register?: Register; words?: WordSet }

type Table = Partial<Record<StringKey, string>>;

/** French with "vous": every sentence of the shipped French table that speaks to the person. */
export const frFormal: Table = {
  "plan.stale": "Quelque chose a changé depuis. Relisez avant d'accepter.",
  "plan.error": "Cette étape n'a pas pu être préparée. Réessayez dans un instant.",
  "plan.undo": "Si vous changez d'avis",
  "plan.undo.command": "Pour l'annuler, lancez :",
  "agree.fill": "Remplissez d'abord {field}",
  "agree.fillSome": "Remplissez d'abord les champs",
  "agree.fillField": "Remplissez d'abord le champ",
  "agree.declined": "Pas maintenant. Ça vous attend ici.",
  "agree.refused.busy": "Une autre action tourne. Attendez qu'elle finisse, puis réessayez.",
  "agree.refused": "Cette action a été refusée. Réessayez dans un instant.",
  "agree.consent.lead": "Lisez-le avant d'accepter. Rien n'est coché pour vous.",
  "run.undoFailed": "Le retour en arrière n'a pas marché. Réessayez dans un instant.",
  "run.waiting": "Ça vous attend.",
  "run.waiting.dialog": "Une fenêtre du système vous attend.",
  "run.waiting.window": "Une fenêtre Terminal est ouverte. Terminez là-bas : ça se vérifie tout seul.",
  "run.job": "Ça continue en arrière-plan. Vous pouvez avancer : ça se vérifie tout seul à la fin.",
  "proof.word": "Sur votre parole",
  "secret.unavailable": "Ce serveur ne le prend pas tapé ici. Utilisez plutôt la connexion de l'outil.",
  "secret.hint": "Va seulement à votre propre serveur, puis au programme. Jamais gardé, jamais réaffiché.",
  "run.closeHint": "Vous pouvez fermer ce panneau. La progression reste visible.",
  "signin.waitingYou": "On vous attend",
  "signin.phone": "Utiliser plutôt votre téléphone",
  "signin.phone.lead": "Scannez-le, connectez-vous sur votre téléphone, puis tapez ici le code qu'il affiche.",
  "signin.phone.leadAuto": "Scannez-le et connectez-vous sur votre téléphone : ça avance tout seul.",
  "values.pathHint": "Un chemin qui commence par ~/ (votre dossier personnel) ou /Volumes/.",
  "values.problem.number": "Tapez un nombre.",
  "values.problem.path": "Commencez par ~/ ou /Volumes/.",
  "values.problem.choice": "Choisissez une des réponses.",
  "values.select": "Choisissez…",
  "choice.locked": "La réponse est gardée. Rouvrez l'étape pour la changer.",
  "signin.link.lead": "Ouvrez cette page, connectez-vous, puis collez ici le code qu'elle vous donne.",
  "signin.link.qr": "Ou scannez-le avec votre téléphone",
  "signin.code.problem": "Ce code a été refusé. Recopiez-le depuis la page, puis collez-le ici.",
  "signin.device.lead": "Sur {host}, tapez ce code :",
  "signin.email.lead": "Ouvrez le lien de l'e-mail que vous venez de recevoir.",
  "signin.secret.phrase": "votre clé",
  "signin.secret.label": "Votre clé",
  "signin.terminal.lead": "Une fenêtre Terminal est ouverte : suivez {tool} là-bas. Ça se vérifie tout seul quand vous avez fini.",
  "signin.checking": "Je vérifie que vous êtes connecté…",
  "signin.windowGone": "La fenêtre Terminal s'est arrêtée, et je ne vous vois pas encore connecté.",
  "signin.blocked.screen": "Cette façon demande un écran sur cette machine. Choisissez-en une autre.",
  "signin.problem.incomplete": "Ça ne ressemble pas au code entier. Recopiez-le, en entier.",
  "signin.problem.local": "Ce code ne marche que dans un navigateur de la machine qui fait tourner le jeu. Utilisez le lien au-dessus.",
  "signin.problem.address": "C'est une adresse web, pas le code. Collez le code que la page affiche.",
  "signin.problem.verification": "Ça ressemble à un code de vérification. Collez plutôt le code de connexion.",
  "signin.kinds": "Comment vous connecter",
  "chain.word": "Sur votre parole",
  "chain.notYet": "Pas encore vu. Faites-le, puis vérifiez à nouveau.",
  "chain.require": "Installez d'abord {name}",
  "chain.sending": "Envoi de votre réponse…",
  "journey.error": "Le serveur n'a pas répondu. Réessayez dans un instant.",
  "system.error": "Le serveur n'a pas répondu. Réessayez dans un instant.",
  "system.action.note": "Rien ne démarre sans votre accord.",
};

/** Neutral words in English: no quest, no world, no game. */
export const enNeutral: Table = {
  "condition.reason.HostedNo": "Not available on a hosted machine.",
  "condition.reason.RuntimeLacks": "The runtime here cannot do something it needs.",
  "choice.off.hosted": "Not on a hosted machine.",
  "signin.problem.local": "This code works only in a browser on the machine that runs the server. Use the link above.",
  "chain.requireOpen": "Open those steps",
  "unlock.after": "after these steps",
  "unlock.kind.quest": "Steps",
  "toast.quest": "All steps done",
  "rail.label": "Steps",
  "rail.empty": "Nothing to do right now.",
};

/** Neutral words in French ("tu"). */
export const frNeutral: Table = {
  "condition.reason.HostedNo": "Indisponible sur une machine hébergée.",
  "condition.reason.RuntimeLacks": "Le moteur d'ici ne sait pas faire une chose dont il a besoin.",
  "choice.off.hosted": "Pas sur une machine hébergée.",
  "signin.problem.local": "Ce code ne marche que dans un navigateur de la machine qui fait tourner le serveur. Utilise le lien au-dessus.",
  "chain.requireOpen": "Ouvrir ces étapes",
  "unlock.after": "après ces étapes",
  "unlock.kind.quest": "Étapes",
  "toast.quest": "Toutes les étapes sont faites",
  "rail.label": "Étapes",
  "rail.empty": "Rien à faire pour l'instant.",
};

/** Neutral words in French with "vous": only what both change. */
export const frFormalNeutral: Table = {
  "signin.problem.local": "Ce code ne marche que dans un navigateur de la machine qui fait tourner le serveur. Utilisez le lien au-dessus.",
};

/** The tables over the shipped ones, by `<lang>.<register>`, `<lang>.<words>` and `<lang>.<register>.<words>`. */
export const VARIANTS: Readonly<Record<string, Table>> = {
  "fr.formal": frFormal, "en.neutral": enNeutral, "fr.neutral": frNeutral, "fr.formal.neutral": frFormalNeutral,
};

/** The variant tables to read for a language and a style, most specific first. */
export function variantChain(lang: string, style: WordStyle | undefined): Table[] {
  const r = style?.register === "formal" ? "formal" : null, w = style?.words === "neutral" ? "neutral" : null;
  const names = [r && w ? `${lang}.${r}.${w}` : null, r ? `${lang}.${r}` : null, w ? `${lang}.${w}` : null];
  return names.filter((n): n is string => !!n && !!VARIANTS[n]).map(n => VARIANTS[n]);
}

// The other ways the library can speak, over the shipped tables (docs/ui/DESIGN.md §6.2):
//   - a register: the shipped tables speak to the person ("tu" in French, the game's tone); `impersonal` addresses
//     nobody, in either language (no you, tu or vous, no "I"): the words of an interface that is not the game;
//   - a word set: `game` by default; `neutral` never names a quest, a world or the game, for the elements an
//     interface that is not the game draws (plan card, agreement, run, proof, sign-in, choices, values, chain, journey).
// Each table holds only the sentences that change; anything else is the shipped table's. Same keys and {variables}
// as en.ts (tests/ui-strings.test.ts).
import type { StringKey } from "./en";

export const REGISTERS = ["informal", "impersonal"] as const;
export type Register = (typeof REGISTERS)[number];
export const WORD_SETS = ["game", "neutral"] as const;
export type WordSet = (typeof WORD_SETS)[number];
/** How the library speaks: the register (speaking to the person, or to nobody) and the word set (the game's or neutral words). */
export interface WordStyle { register?: Register; words?: WordSet }

type Table = Partial<Record<StringKey, string>>;

/** English that addresses nobody: every sentence of the shipped table with "you", "your" or "I". */
export const enImpersonal: Table = {
  "signin.ready.link-code": "A button opens the sign-in page of {who}. Sign in there, then paste here the code it shows.",
  "signin.ready.page-code": "A button opens {host}. Sign in there with the {who} account, then copy the one-time code it shows and paste it here.",
  "signin.ready.device-code": "A button opens the page of {who} and a short code shows here. Type that code on the page; this step ticks by itself.",
  "signin.ready.email-link": "{tool} sends an e-mail. Open it and click its link; this step ticks by itself.",
  "signin.ready.secret": "Paste the {who} key below. It goes only to this Mac, then to {tool}.",
  "signin.ready.secret-password": "Type the {who} password below. It goes only to this Mac, then to {tool}.",
  "signin.ready.tool-browser": "A Terminal window opens and {tool} opens the browser to sign in to {who}.",
  "plan.stale": "Something changed since this was prepared. Look at it again before agreeing.",
  "plan.undo": "To go back",
  "agree.declined": "Not now. It waits here.",
  "agree.consent.lead": "Read it before approving. Nothing is ticked in advance.",
  "run.waiting": "Waiting for an answer.",
  "run.waiting.dialog": "A system window is waiting.",
  "run.job": "It goes on in the background. The rest can move on: this checks itself when it ends.",
  "run.closeHint": "This panel can close. The progress stays in sight.",
  "proof.word": "Confirmed by hand",
  "secret.hint": "Goes only to this machine's own server, then to the program that uses it, which keeps it on this machine. Never shown again.",
  "secret.hint.once": "Works once: it goes only to this machine's own server, then to the program.",
  "secret.hint.file": "Goes only to this machine's own server, then stays on this machine, in {file}, readable by this account only. Never shown again.",
  "values.pathHint": "Starts with ~/ (the home folder) or /Volumes/.",
  "signin.link.lead": "Open this page, sign in, then paste here the code it gives.",
  "signin.link.qr": "Or scan it with a phone",
  "signin.email.lead": "Open the link in the e-mail that just arrived.",
  "signin.secret.phrase": "the key",
  "signin.secret.label": "Key",
  "signin.password.phrase": "the password",
  "signin.password.label": "Password",
  "signin.terminal.lead": "A Terminal window is open: follow {tool} there. This checks itself at the end.",
  "signin.checking": "Checking the sign-in…",
  "signin.windowGone": "The Terminal window has stopped, and no sign-in is seen yet.",
  "signin.waitingYou": "Waiting",
  "signin.phone": "Use a phone instead",
  "signin.phone.lead": "Scan it, sign in on the phone, then type here the code it shows.",
  "signin.phone.leadAuto": "Scan it and sign in on the phone: this moves on by itself.",
  "chain.word": "Confirmed by hand",
  "chain.sending": "Sending the answer…",
};

/** French that addresses nobody: no tu, vous or imperative (instructions in the infinitive), no "je". */
export const frImpersonal: Table = {
  "signin.ready.link-code": "Un bouton ouvre la page de connexion de {who}. Se connecter, puis coller ici le code qu'elle affiche.",
  "signin.ready.page-code": "Un bouton ouvre {host}. Se connecter avec le compte {who}, puis copier le code à usage unique affiché et le coller ici.",
  "signin.ready.device-code": "Un bouton ouvre la page de {who} et un code court s'affiche ici. Taper ce code sur la page ; l'étape se coche toute seule.",
  "signin.ready.email-link": "{tool} envoie un e-mail. L'ouvrir et cliquer sur son lien ; l'étape se coche toute seule.",
  "signin.ready.secret": "Coller la clé {who} ci-dessous. Elle va seulement à ce Mac, puis à {tool}.",
  "signin.ready.secret-password": "Taper le mot de passe {who} ci-dessous. Il va seulement à ce Mac, puis à {tool}.",
  "signin.ready.tool-browser": "Une fenêtre Terminal s'ouvre et {tool} ouvre le navigateur pour se connecter à {who}.",
  "plan.planning": "Préparation de cette étape : lecture de ce qui est déjà là…",
  "plan.stale": "Quelque chose a changé depuis. À relire avant d'accepter.",
  "plan.error": "Cette étape n'a pas pu être préparée. Nouvel essai possible dans un instant.",
  "plan.undo": "Pour revenir en arrière",
  "plan.undo.command": "La commande pour l'annuler :",
  "agree.fill": "Il faut d'abord remplir {field}",
  "agree.fillSome": "Il faut d'abord remplir les champs",
  "agree.fillField": "Il faut d'abord remplir le champ",
  "agree.declined": "Pas maintenant. Ça attend ici.",
  "agree.refused.busy": "Une autre action tourne. Nouvel essai possible quand elle aura fini.",
  "agree.refused": "Cette action a été refusée. Nouvel essai possible dans un instant.",
  "agree.consent.lead": "À lire avant d'accepter. Rien n'est coché d'avance.",
  "run.doing.model": "Téléchargement du modèle… Ça prend quelques minutes.",
  "run.doing.model.pct": "Téléchargement du modèle… {n} %",
  "run.doing.download": "Téléchargement…",
  "run.doing.download.pct": "Téléchargement… {n} %",
  "run.proving": "Fait. Vérification que ça a marché…",
  "run.undoing": "Retour à l'état d'avant…",
  "run.undoFailed": "Le retour en arrière n'a pas marché. Nouvel essai possible dans un instant.",
  "run.waiting": "En attente d'une réponse.",
  "run.waiting.dialog": "Une fenêtre du système attend.",
  "run.waiting.window": "Une fenêtre Terminal est ouverte. La suite se passe là-bas : ça se vérifie tout seul.",
  "run.windowClosed": "La fenêtre Terminal s'est fermée avant la fin : rien n'a changé.",
  "run.job": "Ça continue en arrière-plan. La suite peut avancer : ça se vérifie tout seul à la fin.",
  "run.closeHint": "Ce panneau peut se fermer. La progression reste visible.",
  "proof.word": "Confirmé à la main",
  "proof.late": "Recherche en cours. Ça peut prendre une minute.",
  "secret.unavailable": "Ce serveur ne le prend pas tapé ici. La connexion propre à l'outil le remplace.",
  "secret.hint": "Va seulement au serveur de cette machine, puis au programme qui s'en sert et le garde sur cette machine. Jamais réaffiché.",
  "secret.hint.once": "Sert une seule fois : il va seulement au serveur de cette machine, puis au programme.",
  "secret.hint.file": "Va seulement au serveur de cette machine, puis reste sur cette machine, dans {file}, lisible par ce compte seulement. Jamais réaffichée.",
  "values.pathHint": "Un chemin en ~/ (le dossier personnel) ou en /Volumes/.",
  "values.problem.number": "Un nombre est attendu.",
  "values.problem.path": "Le chemin doit commencer par ~/ ou /Volumes/.",
  "values.problem.choice": "Une des réponses est attendue.",
  "values.select": "Choisir…",
  "choice.locked": "La réponse est gardée. Rouvrir l'étape permet de la changer.",
  "signin.starting": "Ouverture de la connexion…",
  "signin.link.lead": "Ouvrir cette page, se connecter, puis coller ici le code qu'elle donne.",
  "signin.link.qr": "Ou le scanner avec un téléphone",
  "signin.code.problem": "Ce code a été refusé. Le recopier depuis la page, puis le coller ici.",
  "signin.code.sending": "Vérification…",
  "signin.device.lead": "Sur {host}, taper ce code :",
  "signin.qr.lead": "Scanner ce code avec {label} sur le téléphone.",
  "signin.email.lead": "Ouvrir le lien de l'e-mail qui vient d'arriver.",
  "signin.secret.phrase": "la clé",
  "signin.secret.label": "Clé",
  "signin.password.phrase": "le mot de passe",
  "signin.password.label": "Mot de passe",
  "signin.terminal.lead": "Une fenêtre Terminal est ouverte : suivre {tool} là-bas. Ça se vérifie tout seul à la fin.",
  "signin.checking": "Vérification de la connexion…",
  "signin.windowGone": "La fenêtre Terminal s'est arrêtée, et la connexion n'est pas encore vue.",
  "signin.blocked.screen": "Cette façon demande un écran sur cette machine. Il faut en choisir une autre.",
  "signin.problem.incomplete": "Ça ne ressemble pas au code entier. Le recopier, en entier.",
  "signin.problem.local": "Ce code ne marche que dans un navigateur de la machine qui fait tourner le jeu. Passer plutôt par le lien au-dessus.",
  "signin.problem.address": "C'est une adresse web, pas le code. Coller le code que la page affiche.",
  "signin.problem.verification": "Ça ressemble à un code de vérification. Coller plutôt le code de connexion.",
  "signin.kinds": "Comment se connecter",
  "signin.waitingYou": "En attente",
  "signin.phone": "Utiliser plutôt un téléphone",
  "signin.phone.lead": "Le scanner, se connecter sur le téléphone, puis taper ici le code qu'il affiche.",
  "signin.phone.leadAuto": "Le scanner et se connecter sur le téléphone : ça avance tout seul.",
  "chain.word": "Confirmé à la main",
  "chain.notYet": "Pas encore en place. Refaire l'étape au-dessus, puis vérifier à nouveau.",
  "chain.require": "Installer d'abord {name}",
  "chain.sending": "Envoi de la réponse…",
  "journey.error": "Le serveur n'a pas répondu. Nouvel essai possible dans un instant.",
  "journey.loading": "Lecture de l'état des choses…",
  "system.error": "Le serveur n'a pas répondu. Nouvel essai possible dans un instant.",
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

/** Neutral words that address nobody, in French: only what both change. */
export const frImpersonalNeutral: Table = {
  "signin.problem.local": "Ce code ne marche que dans un navigateur de la machine qui fait tourner le serveur. Passer plutôt par le lien au-dessus.",
};

/** The tables over the shipped ones, by `<lang>.<register>`, `<lang>.<words>` and `<lang>.<register>.<words>`. */
export const VARIANTS: Readonly<Record<string, Table>> = {
  "en.impersonal": enImpersonal, "fr.impersonal": frImpersonal, "en.neutral": enNeutral, "fr.neutral": frNeutral,
  "fr.impersonal.neutral": frImpersonalNeutral,
};

/** The variant tables to read for a language and a style, most specific first. */
export function variantChain(lang: string, style: WordStyle | undefined): Table[] {
  const r = style?.register === "impersonal" ? "impersonal" : null, w = style?.words === "neutral" ? "neutral" : null;
  const names = [r && w ? `${lang}.${r}.${w}` : null, r ? `${lang}.${r}` : null, w ? `${lang}.${w}` : null];
  return names.filter((n): n is string => !!n && !!VARIANTS[n]).map(n => VARIANTS[n]);
}

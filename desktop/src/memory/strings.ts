// The words of the page Memory (MemoryPage.tsx and its parts), in English and French with the same keys, nobody
// addressed (see ../spaces/words.ts). desktop/tests/memory.test.ts checks them.
import type { Lang } from "../i18n/strings";
import { wordsOf } from "../spaces/words";

const EN = {
  "title": "Memory",
  "failed": "The memory could not be read. {error}",
  "broken": "The memory could not be read: {problem}",
  "tabs": "Views of the memory",
  "tab.graph": "Graph", "tab.timeline": "Timeline", "tab.pages": "Pages", "tab.questions": "Questions", "tab.sources": "Sources", "tab.documents": "Documents", "tab.voice": "My voice",
  "search": "Search the memory", "search.none": "Nothing by that name",
  "import": "Import",
  "kinds": "Kinds shown",
  "kind.idea": "Ideas", "kind.project": "Projects", "kind.person": "People", "kind.experience": "Experiences", "kind.book": "Books",
  "one.idea": "Idea", "one.project": "Project", "one.person": "Person", "one.experience": "Experience", "one.book": "Book",

  "graph": "The pages of the memory and what links them. The tab Pages lists the same pages.",
  "graph.no3d": "The graph needs 3D drawing, which this machine does not offer. Everything is in Pages.",
  "graph.names": "Names",
  "play": "Replay the memory", "pause": "Pause", "when": "Date of the memory", "today": "Today", "pages.n": "{n} pages", "pages.n.one": "{n} page",

  "close": "Close", "about.first": "First mention", "about.last": "Last mention", "about.moments": "Moments",
  "about.whose": "Whose", "whose.owner": "The owner's", "whose.person": "{person}'s", "whose.other": "Someone else's", "whose.unknown": "Not known", "whose.unsure": "to confirm",
  "about.voices": "Voices", "voices.owner": "the owner ({n})", "voices.unknown": "not identified",
  "names": "Other names:", "known": "What is known", "known.owner": "Added or confirmed by hand", "known.brain": "Understood by an AI", "known.contested": "Understood by an AI, and the readings disagree", "known.denied": "Said false by hand", "known.ended": "Ended by a later sentence", "past": "No longer current", "known.sources": "Read in the sources", "open": "To check", "settle.keep": "Keep", "settle.drop": "Drop", "settle.correct": "Correct", "settle.failed": "Nothing was changed. {error}", "fix.label": "The sentence as it should read", "fix.save": "Save", "fix.cancel": "Cancel", "add": "Add", "add.going": "Saving…", "add.label": "A sentence to add to this page", "add.hint": "Add a detail, in one sentence", "add.failed": "The sentence was not kept. {error}",
  "now": "Today", "evolution": "How it changed", "path": "The path", "path.more": "{n} more moments", "path.more.one": "{n} more moment", "links": "Linked", "links.more": "{n} more", "links.more.one": "{n} more", "reading": "Reading…",
  "changes": "What changes",

  "timeline.of": "{from} to {to}", "timeline.quarter": "Q{n}", "timeline.moments": "{n} moments", "timeline.moments.one": "{n} moment", "timeline.cell": "{title}, {quarter}: {n}", "more": "Show more",
  "col.page": "Page", "col.moments": "Moments", "col.when": "Period", "sort": "Sort", "sort.moments": "Most present", "sort.last": "Most recent", "sort.title": "A to Z",
  "none.kind": "No page of these kinds.", "none.found": "No page found for “{query}”.", "said.back": "Back to the page", "said.cut": "The text goes on: only its beginning is shown.",

  "questions.title": "To confirm", "questions.none": "Nothing to confirm.", "questions.start": "Answer", "questions.back": "Questions",
  "questions.n": "{n} statements to confirm", "questions.n.one": "{n} statement to confirm", "questions.going": "Under way", "questions.held": "Answers kept, taken as soon as the engine runs again", "questions.coming": "Starts by itself in a moment", "questions.failed": "The last answers were not all written. {why}",

  "sources.stopped": "Reading is stopped: new sources are kept and wait.", "sources.resume": "Choose what to read",
  "sources.read": "{read} of {n} sources read", "sources.kinds": "In the memory", "sources.followed": "Followed sources", "sources.choose": "Choose", "sources.import": "Import a folder",
  "sources.none": "No source followed.", "sources.on": "followed", "sources.off": "off", "sources.looked": "Last look {when}", "sources.arrived": "last arrival {when}", "sources.taken": "{n} taken", "sources.taken.one": "{n} taken", "sources.waiting": "{n} waiting",
  "run.going": "Import under way: {done} of {total} steps", "run.again": "Import under way: {done} of {total} steps. One step could not end and will be tried again: {why}", "run.asking": "The import waits for an answer", "run.failed": "The last import stopped. {why}", "run.open": "Open", "run.hide": "Hide",
  "source.audio": "Recordings", "source.video": "Videos", "source.photo": "Photos", "source.note": "Notes", "source.chatgpt": "ChatGPT", "source.claude": "Claude",
  "one.audio": "Recording", "one.video": "Video", "one.photo": "Photo", "one.note": "Note", "one.chatgpt": "ChatGPT", "one.claude": "Claude",

  "empty.title": "The memory is empty", "empty.none": "Conversations, recordings and notes become a graph of ideas, projects and people.",
  "empty.add": "Add the memory", "empty.read": "Reading: {read} of {n} sources", "empty.waits": "{n} sources kept, not read yet", "empty.waits.one": "{n} source kept, not read yet", "empty.readBut": "The pages appear at the end of the first import.",
  "empty.start": "Start the reading", "empty.voice": "Record my voice",

  "voice.title": "Recognise my voice", "voice.lead": "No voice recorded. Three short readings, and the recordings know who speaks.", "voice.going": "Three short readings, and the recordings know who speaks.", "voice.erasing": "Erasing the voice…", "voice.erased": "Voice erased",
  "voice.take": "Reading {n} of {of}", "voice.read": "Read aloud", "voice.start": "Record", "voice.stop": "Stop", "voice.asking": "Waiting for the microphone…", "voice.sending": "Listening to the recording…",
  "voice.kept": "Reading kept", "voice.ready": "Voice recognised in the recordings", "voice.recordings": "Recognised in {n} recordings", "voice.recordings.one": "Recognised in {n} recording", "voice.more": "Add a reading", "voice.forget": "Erase the voice", "voice.forget.sure": "Erase for good", "voice.keep": "Keep",
  "voice.level": "Level", "voice.not": "The recordings do not say yet which voice is the owner's.", "voice.add": "Add voice recognition",
  "voice.why.short": "Too short: read the whole text.", "voice.why.noise": "Too much noise around: try again in a quieter place.", "voice.why.voices": "Several voices heard: read alone.",
  "voice.why.denied": "The microphone is off for Alta OS. System Settings, Privacy & Security, Microphone.", "voice.why.no-microphone": "No microphone on this machine.",
  "voice.why.unreadable": "The recording could not be read. Try again.", "voice.why.too-short": "Too short: read the whole text.", "voice.why.cancelled": "Recording stopped.", "voice.failed": "That did not work: {error}",
};
export type MemoryKey = keyof typeof EN;

const FR: Record<MemoryKey, string> = {
  "title": "Mémoire",
  "failed": "La mémoire n'a pas pu être lue. {error}",
  "broken": "La mémoire n'a pas pu être lue : {problem}",
  "tabs": "Vues de la mémoire",
  "tab.graph": "Graphe", "tab.timeline": "Chronologie", "tab.pages": "Pages", "tab.questions": "Questions", "tab.sources": "Sources", "tab.documents": "Documents", "tab.voice": "Ma voix",
  "search": "Chercher dans la mémoire", "search.none": "Rien à ce nom",
  "import": "Importer",
  "kinds": "Types affichés",
  "kind.idea": "Idées", "kind.project": "Projets", "kind.person": "Personnes", "kind.experience": "Expériences", "kind.book": "Livres",
  "one.idea": "Idée", "one.project": "Projet", "one.person": "Personne", "one.experience": "Expérience", "one.book": "Livre",

  "graph": "Les pages de la mémoire et ce qui les relie. L'onglet Pages liste les mêmes pages.",
  "graph.no3d": "Le graphe demande un dessin en 3D que cette machine n'offre pas. Tout est dans Pages.",
  "graph.names": "Noms",
  "play": "Rejouer la mémoire", "pause": "Pause", "when": "Date de la mémoire", "today": "Aujourd'hui", "pages.n": "{n} pages", "pages.n.one": "{n} page",

  "close": "Fermer", "about.first": "Première mention", "about.last": "Dernière mention", "about.moments": "Moments",
  "about.whose": "À qui", "whose.owner": "Au propriétaire", "whose.person": "À {person}", "whose.other": "À quelqu'un d'autre", "whose.unknown": "Non établi", "whose.unsure": "à confirmer",
  "about.voices": "Voix", "voices.owner": "propriétaire ({n})", "voices.unknown": "non identifiées",
  "names": "Autres noms :", "known": "Ce qui est établi", "known.owner": "Ajouté ou confirmé à la main", "known.brain": "Compris par une IA", "known.contested": "Compris par une IA, et les lectures ne s'accordent pas", "known.denied": "Dit faux à la main", "known.ended": "Terminé par une phrase plus récente", "past": "Plus d'actualité", "known.sources": "Lu dans les sources", "open": "À valider", "settle.keep": "Garder", "settle.drop": "Écarter", "settle.correct": "Corriger", "settle.failed": "Rien n'a été changé. {error}", "fix.label": "La phrase telle qu'elle doit se lire", "fix.save": "Enregistrer", "fix.cancel": "Annuler", "add": "Ajouter", "add.going": "Enregistrement…", "add.label": "Une phrase à ajouter à cette page", "add.hint": "Ajouter une précision, en une phrase", "add.failed": "La phrase n'a pas été gardée. {error}",
  "now": "Aujourd'hui", "evolution": "Comment cela a évolué", "path": "Cheminement", "path.more": "{n} autres moments", "path.more.one": "{n} autre moment", "links": "Liens", "links.more": "{n} autres", "links.more.one": "{n} autre", "reading": "Lecture…",
  "changes": "Ce qui change",

  "timeline.of": "{from} à {to}", "timeline.quarter": "T{n}", "timeline.moments": "{n} moments", "timeline.moments.one": "{n} moment", "timeline.cell": "{title}, {quarter} : {n}", "more": "Afficher plus",
  "col.page": "Page", "col.moments": "Moments", "col.when": "Période", "sort": "Trier", "sort.moments": "Les plus présentes", "sort.last": "Les plus récentes", "sort.title": "De A à Z",
  "none.kind": "Aucune page de ces types.", "none.found": "Aucune page trouvée pour « {query} ».", "said.back": "Retour à la page", "said.cut": "Le texte continue : seul son début est montré.",

  "questions.title": "À confirmer", "questions.none": "Rien à confirmer.", "questions.start": "Répondre", "questions.back": "Questions",
  "questions.n": "{n} affirmations à confirmer", "questions.n.one": "{n} affirmation à confirmer", "questions.going": "En cours", "questions.held": "Réponses gardées, prises dès que le moteur tourne à nouveau", "questions.coming": "Démarre de soi-même dans un instant", "questions.failed": "Les dernières réponses n'ont pas toutes été écrites. {why}",

  "sources.stopped": "La lecture est arrêtée : les nouvelles sources sont gardées et attendent.", "sources.resume": "Choisir ce qui est lu",
  "sources.read": "{read} sources lues sur {n}", "sources.kinds": "Dans la mémoire", "sources.followed": "Sources suivies", "sources.choose": "Choisir", "sources.import": "Importer un dossier",
  "sources.none": "Aucune source suivie.", "sources.on": "suivie", "sources.off": "arrêtée", "sources.looked": "Dernier passage {when}", "sources.arrived": "dernière arrivée {when}", "sources.taken": "{n} prises", "sources.taken.one": "{n} prise", "sources.waiting": "{n} en attente",
  "run.going": "Import en cours : {done} étapes sur {total}", "run.again": "Import en cours : {done} étapes sur {total}. Une étape n'a pas pu finir et sera réessayée : {why}", "run.asking": "L'import attend une réponse", "run.failed": "Le dernier import s'est arrêté. {why}", "run.open": "Ouvrir", "run.hide": "Masquer",
  "source.audio": "Enregistrements", "source.video": "Vidéos", "source.photo": "Photos", "source.note": "Notes", "source.chatgpt": "ChatGPT", "source.claude": "Claude",
  "one.audio": "Enregistrement", "one.video": "Vidéo", "one.photo": "Photo", "one.note": "Note", "one.chatgpt": "ChatGPT", "one.claude": "Claude",

  "empty.title": "La mémoire est vide", "empty.none": "Conversations, enregistrements et notes deviennent un graphe d'idées, de projets et de personnes.",
  "empty.add": "Ajouter la mémoire", "empty.read": "Lecture : {read} sources sur {n}", "empty.waits": "{n} sources gardées, pas encore lues", "empty.waits.one": "{n} source gardée, pas encore lue", "empty.readBut": "Les pages apparaissent à la fin du premier import.",
  "empty.start": "Lancer la lecture", "empty.voice": "Enregistrer ma voix",

  "voice.title": "Reconnaître ma voix", "voice.lead": "Aucune voix enregistrée. Trois lectures courtes, et les enregistrements savent qui parle.", "voice.going": "Trois lectures courtes, et les enregistrements savent qui parle.", "voice.erasing": "Effacement de la voix…", "voice.erased": "Voix effacée",
  "voice.take": "Lecture {n} sur {of}", "voice.read": "À lire à voix haute", "voice.start": "Enregistrer", "voice.stop": "Arrêter", "voice.asking": "En attente du micro…", "voice.sending": "Écoute de l'enregistrement…",
  "voice.kept": "Lecture gardée", "voice.ready": "Voix reconnue dans les enregistrements", "voice.recordings": "Reconnue dans {n} enregistrements", "voice.recordings.one": "Reconnue dans {n} enregistrement", "voice.more": "Ajouter une lecture", "voice.forget": "Effacer la voix", "voice.forget.sure": "Effacer pour de bon", "voice.keep": "Garder",
  "voice.level": "Niveau", "voice.not": "Les enregistrements ne disent pas encore quelle voix est celle du propriétaire.", "voice.add": "Ajouter la reconnaissance de la voix",
  "voice.why.short": "Trop court : lire le texte en entier.", "voice.why.noise": "Trop de bruit autour : recommencer dans un endroit plus calme.", "voice.why.voices": "Plusieurs voix entendues : lire seul.",
  "voice.why.denied": "Le micro est coupé pour Alta OS. Réglages Système, Confidentialité et sécurité, Microphone.", "voice.why.no-microphone": "Aucun micro sur cette machine.",
  "voice.why.unreadable": "L'enregistrement n'a pas pu être lu. Recommencer.", "voice.why.too-short": "Trop court : lire le texte en entier.", "voice.why.cancelled": "Enregistrement arrêté.", "voice.failed": "Cela n'a pas marché : {error}",
};

export const t = wordsOf<MemoryKey>(EN, FR);

/** A key made of a family and an id when the family has words for it, else the id as it is written. */
export const wordOr = (lang: Lang, family: "source" | "one", id: string): string => { const k = `${family}.${id}`; return k in EN ? t(lang, k as MemoryKey) : id; };
const locale = (lang: Lang) => (lang === "fr" ? "fr-FR" : "en-GB");
/** A day in words: `14 Aug 2023`. */
export const dayWords = (day: string, lang: Lang): string => new Date(`${day}T12:00:00Z`).toLocaleDateString(locale(lang), { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
/** A month counted from year 0, in words: `August 2023`, or short: `Aug 2023`. */
export const monthWords = (n: number, lang: Lang, month: "long" | "short" = "long"): string => new Date(Date.UTC(Math.floor(n / 12), n % 12, 15)).toLocaleDateString(locale(lang), { month, year: "numeric", timeZone: "UTC" });
/** How long ago, in words: `2 hours ago`. */
export function agoWords(at: string, now: number, lang: Lang): string {
  const min = Math.round((Date.parse(at) - now) / 60_000), say = new Intl.RelativeTimeFormat(locale(lang), { numeric: "auto" });
  return Math.abs(min) < 60 ? say.format(min, "minute") : Math.abs(min) < 48 * 60 ? say.format(Math.round(min / 60), "hour") : say.format(Math.round(min / 1440), "day");
}
/** A day and its hour, in words. */
export const momentWords = (at: string, lang: Lang): string => new Date(at).toLocaleString(locale(lang), { dateStyle: "medium", timeStyle: "short" });
export const count = (n: number, lang: Lang): string => n.toLocaleString(locale(lang));
type Counted = { [K in MemoryKey]: `${K}.one` extends MemoryKey ? K : never }[MemoryKey];
/** A count in words, in the singular for one (and for none in French). */
export const tn = (lang: Lang, key: Counted, n: number): string => t(lang, n === 1 || (lang === "fr" && n === 0) ? `${key}.one` : key, { n: count(n, lang) });
/** The label of a voice as a transcript numbers it ("Speaker 2"): it says nobody, and starts again at each recording. */
export const unnamed = (voice: string): boolean => /^(speaker|voice|voix|intervenant|locuteur)\s*\d+$/i.test(voice);

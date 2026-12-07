// The System view's demo source (PROVISIONAL, like ../flows/system.ts): a pretend Mac with Alta OS, the core agents,
// a daily briefing that waits for its channel, a note keeper whose agent stopped answering, and two charts only
// available. It answers an `alta.system/1` document and the catalog exactly as GET /api/system and GET /api/charts
// would. Nothing talks to a server. `systemDemo({ fail: true })` answers an error, `{ empty: true }` a bare machine.
import type { CatalogChart, SystemDoc, SystemObjectDoc, SystemSource } from "../flows/system";

const L = (en: string, fr: string) => ({ en, fr });
const AT = "2026-12-07T13:40:00Z";
const ago = (min: number) => new Date(Date.parse(AT) - min * 60_000).toISOString();

export const DEMO_CATALOG: CatalogChart[] = [
  { id: "alta-os", version: "0.1.0", kind: "system", origin: "alta", installed: "0.1.0", title: "Alta OS",
    summary: L("The base: the Mac, the runtime, the mind, the memory, the agents, the map and the modules.", "La base : le Mac, le runtime, l'esprit, la mémoire, les agents, la carte et les modules.") },
  { id: "runtime-openclaw", version: "2026.12.1", kind: "runtime", origin: "alta", installed: "2026.12.1", title: "OpenClaw",
    summary: L("The runtime the agents live in.", "Le runtime où vivent les agents.") },
  { id: "core-agents", version: "0.1.0", kind: "team", origin: "alta", installed: "0.1.0", title: L("Core agents", "Les agents du cœur"),
    summary: L("Guardian, Operator, Reviewer and Architect.", "Guardian, Operator, Reviewer et Architect.") },
  { id: "briefing", version: "0.2.0", kind: "module", origin: "alta", installed: "0.2.0", title: L("Daily briefings", "Points du jour"),
    summary: L("A briefing in the morning and one in the evening, sent by the assistant.", "Un point le matin et un le soir, envoyés par l'assistant.") },
  { id: "note-keeper", version: "1.0.3", kind: "agent", origin: "community", installed: "1.0.3", title: L("Note keeper", "Gardien de notes"),
    summary: L("Sorts the notes and says what is left lying around.", "Range les notes et signale ce qui traîne.") },
  { id: "local-transcription", version: "0.1.0", kind: "module", origin: "alta", installed: "0.1.0", title: L("Local transcription", "Transcription locale"),
    summary: L("Turns audio into text without sending anything.", "Transforme l'audio en texte sans rien envoyer.") },
  { id: "google", version: "0.1.0", kind: "module", origin: "alta", title: L("Google mail and calendar", "Mail et agenda Google"),
    summary: L("Mail and calendar, read by the agents. Needs a Google account.", "Les mails et l'agenda, lus par les agents. Demande un compte Google.") },
  { id: "local-voice", version: "0.1.0", kind: "module", origin: "alta", title: L("Local voice", "Voix locale"),
    summary: L("The assistant answers out loud, on this Mac only.", "L'assistant répond à voix haute, sur ce Mac seulement.") },
];

const agent = (id: string, title: string, summary: ReturnType<typeof L>, read = 12): SystemObjectDoc =>
  ({ kind: "agent", id, title, summary, state: "Ready", since: ago(read) });
const auto = (id: string, title: ReturnType<typeof L>, summary: ReturnType<typeof L>, lastRun: number, o: Partial<SystemObjectDoc> = {}): SystemObjectDoc =>
  ({ kind: "automation", id, title, summary, state: "Ready", wanted: "on", seen: "on", lastRun: { at: ago(lastRun), ok: true }, ...o });
const proof = (id: string, title: ReturnType<typeof L>, summary: ReturnType<typeof L>, read: number, o: Partial<SystemObjectDoc> = {}): SystemObjectDoc =>
  ({ kind: "proof", id, title, summary, state: "Ready", readAt: ago(read), ...o });

export const DEMO_SYSTEM: SystemDoc = {
  format: "alta.system/1", at: AT, target: "mac-mini",
  releases: [
    { chart: "briefing", version: "0.2.0", revision: 1, state: "NeedsInput", reason: "AnswerMissing", since: ago(30), objects: [
      { kind: "skill", id: "morning-briefing", title: "morning-briefing", summary: L("Writes the morning briefing", "Écrit le point du matin"), state: "Ready" },
      { kind: "skill", id: "bedtime-briefing", title: "bedtime-briefing", summary: L("Writes the evening briefing", "Écrit le point du soir"), state: "Ready" },
      auto("morning", L("Morning briefing", "Point du matin"), L("07:30 · Alta", "07:30 · Alta"), 0,
        { state: "NeedsInput", reason: "AnswerMissing", wanted: "off", seen: "off", lastRun: undefined }),
      auto("evening", L("Evening briefing", "Point du soir"), L("21:30 · Alta", "21:30 · Alta"), 0,
        { state: "NeedsInput", reason: "AnswerMissing", wanted: "off", seen: "off", lastRun: undefined }),
      { kind: "connection", id: "channel", title: L("Channel", "Canal"), summary: L("Not chosen yet", "Pas encore choisi"), state: "NeedsInput", reason: "AnswerMissing" },
      proof("ready-1", L("A test briefing arrives", "Un point d'essai arrive"), L("ready · once", "prêt · une fois"), 0, { state: "Unknown", readAt: undefined }),
    ] },
    { chart: "note-keeper", version: "1.0.3", revision: 2, state: "Drifted", reason: "ProofFails", since: ago(60), objects: [
      { kind: "agent", id: "keeper", title: "keeper", summary: L("Sorts the notes", "Range les notes"), state: "Drifted", reason: "ProofFails", since: ago(60) },
      auto("evening-sort", L("Evening sort", "Tri du soir"), L("every evening · keeper", "chaque soir · keeper"), 15 * 60 + 40),
      proof("keeper-alive", L("keeper is there", "keeper est là"), L("alive · 15 min", "vivant · 15 min"), 4,
        { state: "Drifted", reason: "ProofFails", detail: "agent keeper: not found (2 reads in a row)", repairs: ["recreate-keeper"] }),
    ] },
    { chart: "alta-os", version: "0.1.0", revision: 1, state: "Ready", since: ago(3), objects: [
      agent("main", "Alta", L("Main assistant", "Assistant principal"), 3),
      { kind: "connection", id: "mind", title: L("Mind", "Esprit"), summary: L("Claude subscription", "Abonnement Claude"), provider: "claude", state: "Ready", since: ago(3) },
      { kind: "connection", id: "embeddings", title: "Embeddings", summary: L("Local model (ollama)", "Modèle local (ollama)"), provider: "local", state: "Ready", since: ago(41) },
      proof("need-ollama", L("ollama is running", "ollama tourne"), L("alive · 5 min", "vivant · 5 min"), 3, { repairs: ["restart-ollama"] }),
      proof("embeddings", L("The embeddings model answers", "Le modèle d'embeddings répond"), L("alive · 1 h", "vivant · 1 h"), 41),
    ] },
    { chart: "core-agents", version: "0.1.0", revision: 1, state: "Ready", since: ago(12), objects: [
      agent("guardian", "guardian", L("Watches the budget and the night", "Surveille le budget et la nuit")),
      agent("operator", "operator", L("Keeps the machine running", "Fait tourner la machine")),
      agent("reviewer", "reviewer", L("Reviews the day and the week", "Relit la journée et la semaine")),
      agent("architect", "architect", L("Suggests changes", "Propose les changements")),
      auto("night-plan", L("Night plan", "Plan de nuit"), L("every night · guardian", "chaque nuit · guardian"), 11 * 60 + 40),
      auto("daily-review", L("Daily review", "Relecture du jour"), L("every evening · reviewer", "chaque soir · reviewer"), 16 * 60 + 40),
      auto("weekly-review", L("Weekly review", "Relecture de la semaine"), L("Sundays · reviewer", "le dimanche · reviewer"), 2 * 24 * 60),
      // The runtime has not said yet whether this one is on: its state is Unknown, never guessed.
      auto("disk-cleanup", L("Disk cleanup", "Nettoyage du disque"), L("every 6 h · operator", "toutes les 6 h · operator"), 0,
        { state: "Unknown", seen: "unknown", lastRun: undefined }),
      proof("agents-4", L("The 4 agents are there", "Les 4 agents sont là"), L("alive · 1 h", "vivant · 1 h"), 12),
    ] },
    { chart: "local-transcription", version: "0.1.0", revision: 1, state: "Ready", since: ago(5 * 60), objects: [
      { kind: "connection", id: "transcription", title: L("Transcription", "Transcription"), summary: L("On this Mac", "Sur ce Mac"), provider: "local", state: "Ready", since: ago(5 * 60) },
    ] },
    { chart: "runtime-openclaw", version: "2026.12.1", revision: 1, state: "Ready", since: ago(3), objects: [] },
  ],
  todo: [
    { chart: "briefing", step: "need-channel", why: "NeedsInput", title: L("Choose the channel", "Choisir le canal") },
    { chart: "note-keeper", step: "part-agents", why: "Drifted", title: L("Recreate the keeper agent", "Recréer l'agent keeper") },
  ],
};

/** The demo's source. `delay` (ms) makes the loading state visible. */
export function systemDemo(o: { fail?: boolean; empty?: boolean; delay?: number } = {}): SystemSource {
  const wait = <T>(x: () => T) => new Promise<T>((ok, ko) => setTimeout(() => { try { ok(x()); } catch (e) { ko(e); } }, o.delay ?? 0));
  const boom = () => { throw Object.assign(new Error("network"), { code: "network" }); };
  return {
    system: () => wait(() => (o.fail ? boom() : o.empty ? { ...DEMO_SYSTEM, releases: [], todo: [] } : structuredClone(DEMO_SYSTEM))),
    charts: () => wait(() => (o.fail ? boom() : structuredClone(o.empty ? DEMO_CATALOG.filter(c => !c.installed) : DEMO_CATALOG))),
  };
}

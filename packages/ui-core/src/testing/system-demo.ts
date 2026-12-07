// The System view's demo source: a pretend Mac with Alta OS, the core agents,
// a daily briefing that waits for its channel, a note keeper whose agent stopped answering, and two charts only
// available, and an agent made by hand outside any chart. It answers an `alta.system/1` document (RFC 0004) and the catalog exactly as GET /api/system and
// GET /api/charts would. Nothing talks to a server. `systemDemo({ fail: true })` answers an error, `{ empty: true }` a bare machine.
import type { CatalogChart, SystemDoc, SystemKind, SystemObjectDoc, SystemSource } from "../flows/system";

const L = (en: string, fr: string) => ({ en, fr });
const AT = "2026-12-07T13:40:00Z";
const ago = (min: number) => new Date(Date.parse(AT) - min * 60_000).toISOString();

export const DEMO_CATALOG: CatalogChart[] = [
  { id: "alta-os", version: "0.1.0", kind: "system", origin: "alta", installed: "0.1.0", title: "Alta OS",
    summary: L("The base: the Mac, the runtime, the mind, the memory, the agents, the map and the modules.", "La base : le Mac, le runtime, l'esprit, la mémoire, les agents, la carte et les modules.") },
  { id: "runtime-openclaw", version: "2026.12.1", kind: "runtime", origin: "alta", installed: "2026.12.1", title: "OpenClaw",
    summary: L("The runtime the agents live in.", "Le runtime où vivent les agents.") },
  { id: "core-agents", version: "0.1.0", kind: "team", origin: "alta", installed: "0.1.0", title: L("Core agents", "Agents du cœur"),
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

const T = "mac-mini";
type Lt = ReturnType<typeof L>;
/** One object: synced and healthy unless said otherwise. */
const obj = (chart: string, kind: SystemKind, id: string, title: Lt | string, summary: Lt | undefined, since: number, o: Partial<SystemObjectDoc> = {}): SystemObjectDoc =>
  ({ kind, id: `${T}/${chart}/${kind}/${id}`, title, ...(summary ? { summary } : {}), sync: "synced", health: "healthy", since: ago(since), ...o });
const auto = (chart: string, id: string, title: Lt, summary: Lt, lastRun: number, o: Partial<SystemObjectDoc> = {}) =>
  obj(chart, "automation", id, title, summary, 3 * 24 * 60, { wanted: "on", seen: "on", lastRun: { at: ago(lastRun), ok: true }, readAt: ago(12), ...o });
/** An alive or ready proof: no sync axis. */
const proof = (chart: string, id: string, title: Lt, summary: Lt, read: number, o: Partial<SystemObjectDoc> = {}) => {
  const p = obj(chart, "proof", id, title, summary, 2 * 24 * 60, { readAt: ago(read), ...o });
  delete p.sync;
  return p;
};

export const DEMO_SYSTEM: SystemDoc = {
  format: "alta.system/1", at: AT, target: T, repair: "auto",
  releases: [
    // Installed, but its channel is not chosen: what is wanted is not all in place.
    { chart: "briefing", version: "0.2.0", revision: 1, target: T, sync: "out-of-sync", health: "progressing", objects: [
      obj("briefing", "skill", "morning-briefing", "morning-briefing", L("Writes the morning briefing", "Écrit le point du matin"), 30),
      obj("briefing", "skill", "bedtime-briefing", "bedtime-briefing", L("Writes the evening briefing", "Écrit le point du soir"), 30),
      auto("briefing", "morning", L("Morning briefing", "Point du matin"), L("07:30 · Alta", "07:30 · Alta"), 0,
        { health: "progressing", reason: "NeedUnmet", wanted: "off", seen: "off", lastRun: undefined, since: ago(30) }),
      auto("briefing", "evening", L("Evening briefing", "Point du soir"), L("21:30 · Alta", "21:30 · Alta"), 0,
        { health: "progressing", reason: "NeedUnmet", wanted: "off", seen: "off", lastRun: undefined, since: ago(30) }),
      obj("briefing", "connection", "channel", L("Channel", "Canal"), L("Not chosen yet", "Pas encore choisi"), 30,
        { sync: "out-of-sync", health: "missing", reason: "NeedUnmet", wanted: "bound", seen: "none" }),
      proof("briefing", "ready/1", L("A test briefing arrives", "Un point d'essai arrive"), L("ready · once", "prêt · une fois"), 0,
        { health: "unknown", readAt: undefined }),
    ] },
    // In place, but its agent is gone from the runtime: a repair that needs a yes.
    { chart: "note-keeper", version: "1.0.3", revision: 2, target: T, sync: "out-of-sync", health: "missing", objects: [
      obj("note-keeper", "agent", "keeper", "keeper", L("Sorts the notes", "Range les notes"), 60,
        { sync: "out-of-sync", health: "missing", reason: "ObjectMissing", message: "not in the runtime any more", wanted: "present", seen: "absent" }),
      auto("note-keeper", "evening-sort", L("Evening sort", "Tri du soir"), L("every evening · keeper", "chaque soir · keeper"), 15 * 60 + 40),
      proof("note-keeper", "alive/keeper", L("keeper is there", "keeper est là"), L("alive · 15 min", "vivant · 15 min"), 4,
        { health: "degraded", reason: "ProofFails", message: "agent keeper: not found", since: ago(60), repairs: ["recreate-keeper"],
          lastRepair: { at: ago(45), repair: "recreate-keeper", kind: "part.reapply", result: "asked" } }),
    ] },
    { chart: "alta-os", version: "0.1.0", revision: 1, target: T, sync: "synced", health: "healthy", objects: [
      obj("alta-os", "agent", "main", "Alta", L("Main assistant", "Assistant principal"), 3 * 24 * 60),
      obj("alta-os", "connection", "mind", L("Mind", "Esprit"), L("Claude subscription", "Abonnement Claude"), 3 * 24 * 60),
      obj("alta-os", "connection", "embeddings", "Embeddings", L("Local model (ollama)", "Modèle local (ollama)"), 3 * 24 * 60),
      // Repaired by the guard on its own (policy auto): ollama had stopped, it was restarted and works again.
      proof("alta-os", "alive/need-ollama", L("ollama is running", "ollama tourne"), L("alive · 5 min", "vivant · 5 min"), 3,
        { since: ago(78), repairs: ["restart-ollama"], lastRepair: { at: ago(78), repair: "restart-ollama", kind: "service.restart", result: "fixed" } }),
      proof("alta-os", "alive/embeddings", L("The embeddings model answers", "Le modèle d'embeddings répond"), L("alive · 1 h", "vivant · 1 h"), 41),
    ] },
    { chart: "core-agents", version: "0.1.0", revision: 1, target: T, sync: "unknown", health: "healthy", objects: [
      obj("core-agents", "agent", "guardian", "guardian", L("Watches the budget and the night", "Surveille le budget et la nuit"), 3 * 24 * 60),
      obj("core-agents", "agent", "operator", "operator", L("Keeps the machine running", "Fait tourner la machine"), 3 * 24 * 60),
      obj("core-agents", "agent", "reviewer", "reviewer", L("Reviews the day and the week", "Relit la journée et la semaine"), 3 * 24 * 60),
      obj("core-agents", "agent", "architect", "architect", L("Suggests changes", "Propose les changements"), 3 * 24 * 60),
      auto("core-agents", "night-plan", L("Night plan", "Plan de nuit"), L("every night · guardian", "chaque nuit · guardian"), 11 * 60 + 40),
      auto("core-agents", "daily-review", L("Daily review", "Relecture du jour"), L("every evening · reviewer", "chaque soir · reviewer"), 16 * 60 + 40),
      auto("core-agents", "weekly-review", L("Weekly review", "Relecture de la semaine"), L("Sundays · reviewer", "le dimanche · reviewer"), 2 * 24 * 60),
      // The runtime answered "unknown" for this one: never guessed.
      auto("core-agents", "disk-cleanup", L("Disk cleanup", "Nettoyage du disque"), L("every 6 h · operator", "toutes les 6 h · operator"), 0,
        { sync: "unknown", health: "unknown", reason: "NotObserved", seen: "unknown", lastRun: undefined, readAt: undefined }),
      proof("core-agents", "alive/agents-4", L("The 4 agents are there", "Les 4 agents sont là"), L("alive · 1 h", "vivant · 1 h"), 12),
    ] },
    { chart: "local-transcription", version: "0.1.0", revision: 1, target: T, sync: "synced", health: "healthy", objects: [
      obj("local-transcription", "connection", "transcription", L("Transcription", "Transcription"), L("On this Mac", "Sur ce Mac"), 5 * 60),
    ] },
    { chart: "runtime-openclaw", version: "2026.12.1", revision: 1, target: T, sync: "synced", health: "healthy", objects: [] },
  ],
  // Made by hand in OpenClaw: no owner label, no state, never repaired.
  outside: [{ kind: "agent", id: "scratch", name: "scratch" }],
  todo: [
    { chart: "briefing", step: "need-channel", why: "NeedUnmet", needs: "person", title: L("Choose the channel", "Choisir le canal") },
    { chart: "note-keeper", step: "part-agents", why: "ObjectMissing", needs: "person", title: L("Recreate the keeper agent", "Recréer l'agent keeper") },
  ],
};

/** The demo's source. `delay` (ms) makes the loading state visible. */
export function systemDemo(o: { fail?: boolean; empty?: boolean; delay?: number } = {}): SystemSource {
  const wait = <T>(x: () => T) => new Promise<T>((ok, ko) => setTimeout(() => { try { ok(x()); } catch (e) { ko(e); } }, o.delay ?? 0));
  const boom = () => { throw Object.assign(new Error("network"), { code: "network" }); };
  return {
    system: () => wait(() => (o.fail ? boom() : o.empty ? { ...DEMO_SYSTEM, releases: [], todo: [], outside: [] } : structuredClone(DEMO_SYSTEM))),
    charts: () => wait(() => (o.fail ? boom() : structuredClone(o.empty ? DEMO_CATALOG.filter(c => !c.installed) : DEMO_CATALOG))),
  };
}

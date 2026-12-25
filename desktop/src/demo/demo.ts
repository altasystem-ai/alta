// The demo (`npm run dev`, or the built UI opened without a server): the journey played with the UI library's fake
// client (@altasystem/ui-core/testing). Nothing talks to a server, nothing runs anywhere: each step plans a card, runs
// for a few seconds through its phases, and is proven. A pretend machine stands behind it: GET /api/game answers Alta
// OS's own quests as a server on a Mac serves them (core.wake and core.settle rendered from the chart
// alta-os, core.hear from the chart local-transcription, their steps generated: `consent`, `part-base`, `need-mind`, `signin-need-claude`, `value-name`…), rendered
// again with the release the demo keeps (POST /api/charts/consent and /api/charts/answer: the consent, the mind
// picked, the name), with the checks of the steps whose run ended well; GET and POST /api/save keep the answers in
// memory. The library reads and proves the journey from them as it does from a real server.
import { createFakeClient, signinCard, BASE_CARD, type FakeClient, type Scenario } from "@altasystem/ui-core/testing";
import type { CardPhase, PlanCard } from "@alta/core/runs/card";
import type { AltaClient, GameAnswer, RunView, SaveAnswer, Target } from "@altasystem/ui-core";
import type { Host } from "@alta/core/platform/platform";
import { servedGame, type FakeRelease } from "@alta/packages/ui/harness/wake";
import { chartToQuests } from "@alta/core/quests/from-chart";
import type { Chart } from "@alta/core/charts/chart";
import { fromShort } from "@alta/core/charts/short";
import { DEMO_CATALOG } from "@altasystem/ui-core/testing";
import { allQuests, checkKey, type Check, type CheckResult, type Game, type QuestDef } from "@alta/core/quests/standard";

const L = (en: string, fr: string) => ({ en, fr });
/** The demo's Mac: everything can be picked. `?memory=8` shows the setup on a smaller one. */
const HOST: Host = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "audio", "keychain", "terminal", "local-device", "sudo"], machine: { cpu: 12, memory: 64 * 2 ** 30, disk: 900 * 2 ** 30, gpu: true } };
const phase = (id: string, en: string, fr: string): CardPhase => ({ id, title: L(en, fr) });

/** The cards the demo plans, by generated step id (the real ones come from Alta OS's server), with their phases. */
const CARDS: Record<string, PlanCard> = {
  "fresh-start": {
    title: L("Start clean", "Repartir propre"),
    items: [
      { name: L("Backup", "Sauvegarde"), what: L("of ~/.openclaw, kept on this Mac", "de ~/.openclaw, gardée sur ce Mac") },
      { name: L("Existing install", "Installation existante"), what: L("moved aside, not deleted", "mise de côté, pas supprimée") },
    ],
    phases: [phase("backup", "Backing up ~/.openclaw", "Sauvegarde de ~/.openclaw"), phase("aside", "Moving the existing install aside", "Mise de côté de l'installation existante")],
    duration: L("about 1 min", "environ 1 min"), ways: ["page"],
  },
  "part-base": BASE_CARD,
  "part-machine": {
    title: L("Install OpenClaw", "Installer OpenClaw"),
    items: [
      { name: "OpenClaw", what: L("the agent", "l'agent") },
    ],
    phases: [phase("folders", "Creating the folders", "Création des dossiers"), phase("download", "Downloading OpenClaw", "Téléchargement d'OpenClaw")],
    duration: L("1 to 5 min", "1 à 5 min"), size: L("about 500 MB", "environ 500 Mo"), ways: ["page", "terminal"],
  },
  "part-tools": {
    title: L("Install the tools", "Installer les outils"),
    items: [
      { name: L("Command line tools", "Outils en ligne de commande"), what: L("gh, jq, ripgrep", "gh, jq, ripgrep") },
    ],
    phases: [phase("packages", "Installing gh, jq, ripgrep", "Installation de gh, jq, ripgrep")],
    duration: L("2 to 10 min", "2 à 10 min"), size: L("about 700 MB", "environ 700 Mo"), ways: ["page"],
  },
  "part-bind-need-mind": {
    title: L("Connect OpenClaw to the chosen AI", "Brancher OpenClaw sur l'IA choisie"),
    items: [{ name: "OpenClaw", what: L("uses the connected account", "utilise le compte connecté") }], duration: L("1 min", "1 min"), ways: ["page"],
  },
  "part-mind": {
    title: L("Finish the setup of the assistant", "Terminer l'installation de l'assistant"),
    items: [
      { name: L("Main agent", "Agent principal"), what: L("the one that answers", "celui qui répond") },
      { name: L("Service", "Service"), what: L("keeps it running", "le fait tourner") },
    ],
    phases: [phase("agent", "Writing the main agent", "Écriture de l'agent principal"), phase("service", "Starting the service", "Démarrage du service")],
    duration: L("2 to 5 min", "2 à 5 min"), size: L("about 1.5 GB", "environ 1,5 Go"), ways: ["page"],
  },
  "part-main": {
    title: L("Give the assistant its name", "Donner son nom à l'assistant"),
    items: [{ name: L("OpenClaw's settings", "Réglages d'OpenClaw"), what: L("its name", "son nom") }], duration: L("a few seconds", "quelques secondes"), ways: ["page"],
  },
  "part-memory": {
    title: L("Memory (gbrain)", "Mémoire (gbrain)"),
    items: [
      { name: "Postgres + pgvector", what: L("on this Mac", "sur ce Mac") },
      { name: "gbrain", what: L("the search index", "l'index de recherche") },
      { name: "Ollama", what: L("local embeddings", "embeddings locaux") },
    ],
    phases: [phase("postgres", "Installing Postgres and pgvector", "Installation de Postgres et pgvector"), phase("gbrain", "Installing gbrain", "Installation de gbrain"), phase("embeddings", "Pulling the embedding model", "Téléchargement du modèle d'embeddings")],
    duration: L("5 to 15 min", "5 à 15 min"), size: L("about 2 GB", "environ 2 Go"), ways: ["page"],
  },
  "part-upkeep": {
    title: L("Keep the memory in order", "Entretenir la mémoire"),
    items: [{ name: "qwen3:8b", what: L("sorts and links the notes, on this Mac", "trie et relie les notes, sur ce Mac") }],
    phases: [phase("model", "Downloading the memory's model (5.2 GB)", "Téléchargement du modèle de la mémoire (5,2 Go)"), phase("autopilot", "The memory's maintenance", "L'entretien de la mémoire")],
    duration: L("5 min to 1 hour, in the background", "5 min à 1 heure, en arrière-plan"), size: L("5.2 GB", "5,2 Go"), ways: ["page"],
  },
  "part-agents": {
    title: L("The four agents", "Les quatre agents"),
    items: [{ name: L("Architect, Operator, Reviewer, Guardian", "Architecte, Opérateur, Relecteur, Gardien"), what: L("each with its workspace", "chacun avec son espace") }],
    phases: [phase("workspaces", "Creating the workspaces", "Création des espaces"), phase("agents", "Writing the four agents", "Écriture des quatre agents")],
    duration: L("2 to 5 min", "2 à 5 min"), ways: ["page"],
  },
  "part-install": {
    title: L("Automations (Inngest)", "Automatisations (Inngest)"),
    items: [{ name: "Inngest", what: L("runs the automations on this Mac", "fait tourner les automatisations sur ce Mac") }],
    phases: [phase("engine", "Installing Inngest", "Installation d'Inngest"), phase("service", "Starting the service", "Démarrage du service")],
    duration: L("1 to 3 min", "1 à 3 min"), ways: ["page"],
  },
  "signin-need-telegram": { title: L("Connect the bot", "Relier le bot"), items: [{ name: "Telegram", what: L("the bot of this agent", "le bot de cet agent") }], duration: L("a few seconds", "quelques secondes"), ways: ["page"] },
  "signin-need-telegram-pair": { title: L("Connect the phone", "Relier le téléphone"), items: [{ name: "Telegram", what: L("this phone only", "ce téléphone seulement") }], duration: L("a few seconds", "quelques secondes"), ways: ["page"] },
  "part-model": {
    title: L("The speech model", "Le modèle de parole"),
    items: [{ name: "Whisper", what: L("a speech model on this Mac", "un modèle de parole sur ce Mac") }],
    phases: [phase("model", "Downloading the speech model (550 MB)", "Téléchargement du modèle de parole (550 Mo)")],
    duration: L("2 to 5 min", "2 à 5 min"), size: L("about 550 MB", "environ 550 Mo"), ways: ["page"],
  },
  "part-connect": {
    title: L("Transcription on this Mac", "La transcription sur ce Mac"),
    items: [{ name: "OpenClaw", what: L("transcribes voice notes with the model", "transcrit les messages vocaux avec le modèle") }],
    phases: [phase("connect", "Connecting OpenClaw to the model", "Connexion d'OpenClaw au modèle"), phase("check", "Checking it transcribes", "Vérification de la transcription")],
    duration: L("about 1 min", "environ 1 min"), ways: ["page"],
  },
};

/** The fake client of the demo: every step of the journey, each with its card, its run and its proof. */
export function demoClient(o: { slow?: boolean; memory?: number } = {}): AltaClient {
  const host: Host = o.memory ? { ...HOST, machine: { ...HOST.machine, memory: o.memory * 2 ** 30 } } : HOST;
  const release: FakeRelease = { values: {}, picked: {}, connected: [] };
  const checks: Record<string, CheckResult> = {};
  let save: SaveAnswer = { answers: {} };
  /** The charts of the catalog a drawer asked for: their install quests stay served. */
  const asked = new Set<string>();
  const answer = (): GameAnswer & { caps: Record<string, boolean> } => ({ ...demoGame(release, host), checks: { ...checks } });
  const passCheck = (c: Check) => { checks[checkKey(c)] = { status: "pass", detail: "demo" }; };
  /** A run ended well: the pretend machine now passes that step's check. */
  const machineDid = (stepId: string) => {
    // A generated step id (part-install) is in several quests: each one's check passes.
    for (const st of allQuests(withInstalls(answer(), [...asked], host).game as Game).flatMap(x => x.q.steps)) if (st.id === stepId && st.check) passCheck(st.check);
    // The agents it wrote answer: the checks of the next quest read them.
    if (stepId === "part-agents") for (const id of ["guardian", "operator", "reviewer", "architect"]) passCheck({ type: "agent", id } as Check);
  };
  const fake = fakeClient(o, machineDid);
  return {
    ...fake,
    // A chart of the catalog asked (the Charts page's drawer): its generated install quest, as the server renders it.
    game: async (_fresh?: boolean, install: string[] = []) => { for (const id of install) asked.add(id); return withInstalls(answer(), [...asked], host); },
    save: async () => structuredClone(save),
    changeSave: async (changes: unknown) => { const x = structuredClone(changes) as SaveAnswer; save = { ...save, answers: { ...save.answers, ...x.answers }, ...(x.seen ? { seen: { ...save.seen, ...x.seen } } : {}) }; return { ok: true }; },
    // The release of alta-os: the consent, the mind picked, the name; the steps are rendered again with it.
    chartConsent: async (id, o) => { if (o?.adding) return { ok: true, chart: id, written: false }; passCheck({ type: "chart", id } as Check); return { ok: true, chart: id, revision: 1, written: true }; },
    chartInstall: async ({ id }) => { asked.add(id); return { ok: true, chart: id, version: "0.0.0", revision: 2, quest: `core.${id}.install` }; },
    chartUpdates: async ({ id, on }) => ({ ok: true, chart: id, version: "0.0.0", pinned: !on }),
    chartAnswer: async a => {
      if (a.id !== "alta-os") { passCheck("need" in a ? { type: "chart", id: a.id, need: a.need } as Check : { type: "chart", id: a.id, value: a.value } as Check); return { ok: true, chart: a.id, revision: 1 }; }
      if ("need" in a) { release.picked = { ...release.picked, [a.need]: a.provider }; passCheck({ type: "chart", id: a.id, need: a.need } as Check); }
      else { release.values = { ...release.values, [a.value]: String(a.answer) }; passCheck({ type: "chart", id: a.id, value: a.value } as Check); }
      return { ok: true, chart: a.id, revision: 1 };
    },
    chartChange: async a => {
      release.picked = { ...release.picked, [a.need]: a.provider };
      return { ok: true, chart: a.id, revision: 2, written: true };
    },
  };
}

/** The charts of this repository's modules/, as the demo's catalog lists them. */
const MODULES = import.meta.glob("../../../modules/*/chart.json", { eager: true, import: "default" }) as Record<string, Record<string, unknown>>;
const chartById = (id: string) => { const c = MODULES[`../../../modules/${id}/chart.json`]; return c && fromShort(c) as unknown as Chart; };
/** The charts the demo machine has (its catalog's `installed`). */
const HAVE: Record<string, string> = Object.fromEntries(DEMO_CATALOG.filter(c => c.installed).map(c => [c.id, c.installed!]));

/** The game with the install quests of the charts asked that the demo machine does not have, and what it has. */
function withInstalls(a: GameAnswer & { caps: Record<string, boolean> }, install: readonly string[], host: Host) {
  const asked = install.filter(id => !HAVE[id] && chartById(id));
  if (!asked.length) return a;
  const game = structuredClone(a.game) as Game;
  for (const id of asked) {
    const f = chartToQuests(chartById(id), { host, installed: HAVE, change: "control" });
    const own = f.quests.filter(q => q.uid === `${f.branch}.${id}.install`);
    const b = game.branches.find(x => x.id === f.branch);
    if (b) b.quests.push(...own); else game.branches.push({ id: f.branch, quests: own } as never);
  }
  return { ...a, game, charts: HAVE };
}

/** The sign-ins made with a key typed in the page. */
const KEYS = ["openai", "voyage", "postgres", "telegram"];

function fakeClient(o: { slow?: boolean }, machineDid: (step: string) => void): FakeClient {
  let planned = "";
  /** The programs a sign-in needs, downloaded by this demo: missing the first time, as on a new Mac. */
  const got = new Set<string>(), PROGRAM: Record<string, string> = { claude: "Claude Code", codex: "Codex" };
  const runStep: Record<string, string> = {};
  const k = o.slow ? 3 : 1;
  const signin = (step: string) => step.replace(/^signin-(need-)?/, "");
  const sc: Scenario = {
    plan: (t: Target, n) => {
      if ("executor" in t && t.executor === "pkg.install") {
        planned = `pkg-${t.args?.pkg}`;
        return { status: 200, json: { planId: `plan-${planned}-${n}`, executor: "pkg.install", card: { title: L("Install", "Installer"), items: [{ name: PROGRAM[String(t.args?.pkg)], what: L("the program", "le programme") }], phases: [phase("download", "Downloading", "Téléchargement"), phase("install", "Installing", "Installation")], ways: ["page"] } } };
      }
      planned = "step" in t ? t.step : "";
      const tool = signin(planned);
      if (planned.startsWith("signin-") && PROGRAM[tool] && !got.has(tool)) {
        return { status: 200, json: { planId: `plan-${planned}-${n}`, executor: "signin.cli", card: { ...signinCard(tool), missing: { pkg: tool, executor: "pkg.install", args: { pkg: tool } } } } };
      }
      const card = CARDS[planned] ?? (planned.startsWith("signin-") ? signinCard(tool, KEYS.includes(tool) ? "secret" : tool === "codex" ? "device-code" : "link-code") : BASE_CARD);
      return { status: 200, json: { planId: `plan-${planned}-${n}`, executor: planned.startsWith("signin-") ? "signin.cli" : "setup.alta-apply", card } };
    },
    views: (n, id, c) => {
      const step = (runStep[id] ??= planned);
      if (step.startsWith("signin-")) {
        const tool = signin(step), ok = () => { machineDid(step); return { id, executor: "signin.cli", state: "ok" as const, result: { ok: true } }; };
        if (KEYS.includes(tool)) return n < 2 ? { id, executor: "signin.cli", state: "running" as const } : ok();
        if (tool === "codex") return n < 8 ? { id, executor: "signin.cli", state: "running" as const, live: { flow: "device-code", phase: "device", label: L("ChatGPT", "ChatGPT"), product: "Codex CLI", url: "https://auth.openai.com/codex/device", host: "auth.openai.com", code: "ABCD-12345" } } as RunView : ok();
        const live = (phase: "starting" | "link" | "code" | "checking") => ({ id, executor: "signin.cli", state: "running" as const, live: { flow: "link-code", phase, label: L("Claude", "Claude"), product: "Claude Code", url: "https://claude.ai/oauth/authorize?code=true&client_id=demo", host: "claude.ai" } });
        if (n < 1) return live("starting");
        if (c.codes < 1) return live(n < 2 ? "link" : "code");
        if (c.sinceCode <= 1) return live("checking");
        machineDid(step);
        return { id, executor: "signin.cli", state: "ok", result: { ok: true } };
      }
      // Through the card's phases, the percentage of the whole run never going back; then proven.
      const phases = (CARDS[step] ?? BASE_CARD).phases ?? [phase("work", "Working", "En cours")];
      const at = Math.floor(n / k);
      if (at < phases.length) {
        const p = phases[at];
        return { id, executor: "setup", state: "running", progress: { phase: p.id, percent: Math.round(((at + 0.5) / phases.length) * 100) }, log: [{ at: "", msg: typeof p.title === "string" ? p.title : p.title.en }] } satisfies RunView;
      }
      if (step.startsWith("pkg-")) got.add(step.slice(4));
      machineDid(step);
      const last = phases[phases.length - 1];
      return { id, executor: "setup", state: "ok", progress: { phase: last.id, percent: 100 }, result: { ok: true } } satisfies RunView;
    },
    proofs: ["pass"],
  };
  return createFakeClient(sc, { page: location.href });
}

/** GET /api/game, as the demo answers it: Alta OS's own quests as a server on a Mac serves them for this release of
 *  alta-os (`from` rendered, its steps generated), nothing proven yet. */
export function demoGame(release: FakeRelease = {}, host: Host = HOST): GameAnswer & { caps: Record<string, boolean> } {
  const game = servedGame(host, release);
  return { game, os: "macos", host, checks: {}, proven: {}, caps: { setup: true, install: true } };
}

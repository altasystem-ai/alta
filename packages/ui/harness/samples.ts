// Still states of the run flow, for the harness and the shots: one RunS per state a component draws, built from the
// fake client's "Prepare your Mac" card. A fixed store draws a state and takes no event.
import type { PlanCard } from "../../../core/runs/card";
import type { RunS, RunView, Store } from "../../ui-core/src/index";
import { BASE_CARD } from "../../ui-core/src/testing/fake-client";

export function fixed<S>(s: S): Store<S, any> {
  return { get: () => s, send() {}, subscribe: () => () => {}, stop() {}, stopped: false };
}

const L = (en: string, fr: string) => ({ en, fr });
const target = { quest: "core.wake", step: "part-base" };
const plan = (card: PlanCard = BASE_CARD) => ({ planId: "plan-1", executor: "setup.base", card });
const base = (o: Partial<RunS>): RunS => ({ state: "idle", target, active: "main", proof: "unread", proofTries: 0, proofMode: "machine", ...o });
const view = (o: Partial<RunView>): RunView => ({ id: "run-1", executor: "setup.base", state: "running", ...o });
const say = (lang: string, en: string, fr: string) => (lang === "fr" ? fr : en);

/** The run flow's states, by name, in a language (the run's own sentences are the server's, in English or French). */
export function runStates(lang: string): Record<string, RunS> {
  // A run going in the Homebrew phase of the card at `percent` (none: it has named no phase yet).
  const going = (percent: number | undefined, en: string, fr: string): RunView => view({ progress: percent === undefined ? undefined : { phase: "brew", percent }, log: [
    { at: "", msg: "==> Downloading Homebrew" }, { at: "", msg: "OK Homebrew is installed" }, { at: "", msg: say(lang, en, fr) },
  ] });
  const failedRun = view({ state: "failed", log: [{ at: "", msg: "==> Installing node" }, { at: "", msg: "FAIL Homebrew could not install node: the download stopped." }], result: { ok: false, fails: [
    { text: say(lang, "Homebrew could not install Node: the download stopped. Check the network, then try again.", "Homebrew n'a pas pu installer Node : le téléchargement s'est arrêté. Vérifie le réseau, puis réessaie.") },
  ] } });
  return {
    idle: base({}),
    planning: base({ state: "planning" }),
    planned: base({ state: "planned", plan: plan() }),
    already: base({ state: "already", plan: plan({ ...BASE_CARD, already: true }) }),
    blocked: base({ state: "blocked", plan: plan({ ...BASE_CARD, blocked: L("Only 12 GB free on the disk: it needs 20 GB.", "Seulement 12 Go libres sur le disque : il en faut 20.") }) }),
    todo: base({ state: "blocked", plan: plan({ title: L("One topic per agent", "Un sujet par agent"), blocked: L("Left to do in Telegram: add the bot to the group.", "Reste à faire dans Telegram : ajouter le bot au groupe."), todo: [
      { id: "group", done: true, title: L("Create a group in Telegram", "Créer un groupe dans Telegram") },
      { id: "bot", done: false, title: L("Add the bot to the group", "Ajouter le bot au groupe"), text: L("Pick the group in the list, then confirm.", "Choisir le groupe dans la liste, puis confirmer."), link: { url: "https://t.me/", label: L("Add the bot", "Ajouter le bot") } },
      { id: "topics", done: false, title: L("Turn on Topics in the group", "Activer les sujets dans le groupe") },
    ] }) }),
    missing: base({ state: "missing", plan: plan({ title: L("Sign in to ChatGPT (Codex)", "Connecte-toi à ChatGPT (Codex)"), missing: { executor: "pkg.install", args: { pkg: "codex" }, text: L("Codex is not installed yet.", "Codex n'est pas encore installé.") } }) }),
    stale: base({ state: "stale", plan: plan() }),
    // The server's problems as it lists them (a stack after the first line is never shown).
    "plan-error": base({ state: "plan-error", error: "plan failed", problems: ["args.path: must start with ~/ or /Volumes/", "openclaw config get failed: exit 1\n    at plan (server/runs.mjs:120:11)"] }),
    unavailable: base({ state: "unavailable", error: "not in this version" }),
    off: base({ state: "off", error: "turned off" }),
    agreeing: base({ state: "agreeing", plan: plan() }),
    refused: base({ state: "refused", plan: plan(), refusal: "other" }),
    queued: base({ state: "queued", plan: plan(), holder: { run: "run-0", executor: "pkg.install", title: L("Install the voice", "Installer la voix") } }),
    declined: base({ state: "declined", plan: plan() }),
    starting: base({ state: "agreeing", plan: plan() }),
    running: base({ state: "running", plan: plan(), run: going(40, "Installing Git and Python 3.13", "J'installe Git et Python 3.13"), percent: 40 }),
    "running-unknown": base({ state: "running", plan: plan(), run: going(undefined, "Installing Homebrew", "J'installe Homebrew") }),
    "waiting-window": base({ state: "waiting", wait: "window", plan: plan(), run: view({ result: { window: "w1", windowOpen: true } }) }),
    "waiting-dialog": base({ state: "waiting", wait: "dialog", plan: plan(), run: going(30, "Waiting for the system", "J'attends le système"), percent: 30 }),
    job: base({ state: "running", job: true, plan: plan(), run: view({ state: "ok", result: { ok: true, job: "job-1", running: true } }), percent: 60 }),
    proving: base({ state: "proving", proof: "checking", plan: plan(), run: view({ state: "ok", result: { ok: true } }), percent: 100 }),
    done: base({ state: "done", proof: "pass", plan: plan(), run: view({ state: "ok", result: { ok: true }, undo: { how: "auto", available: true } }), percent: 100 }),
    failed: base({ state: "failed", plan: plan(), run: failedRun }),
    cancelled: base({ state: "cancelled", plan: plan(), run: view({ state: "cancelled" }) }),
    lost: base({ state: "lost", proof: "checking", plan: plan(), run: view({ state: "ok" }) }),
  };
}

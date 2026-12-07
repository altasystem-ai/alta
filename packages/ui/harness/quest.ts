// "Wake your Daemon" played whole in the harness: the real quest's steps (content/branches.json, rendered from the
// chart alta-os as a Mac server serves them), a fake client that plans each step with its own card, runs it, signs in and proves it. Nothing talks to a server.
import { phasePercent, type PlanCard } from "../../../core/runs/card";
import { executorPhases } from "../../../core/runs/executors";
import type { Host } from "../../../core/platform/platform";
import { REF_HOSTS } from "../../../core/platform/platform";
import { POLL, type RunView, type Target, type UnlockItem } from "../../ui-core/src/index";
import { BASE_CARD, createFakeClient, signinCard, type FakeClient, type Scenario } from "../../ui-core/src/testing/fake-client";
import { BIG_MAC, WAKE } from "./wake";

const L = (en: string, fr: string) => ({ en, fr });
/** A Mac of 64 GB with a screen and a Terminal: every kind of sign-in is offered. */
export const LOCAL_MAC: Host = { ...BIG_MAC, has: [...REF_HOSTS.local.has] };

export const CARDS: Record<string, PlanCard> = {
  "part-base": BASE_CARD,
  "part-machine": {
    title: L("Bring in OpenClaw and its tools", "Fais venir OpenClaw et ses outils"),
    items: [
      { name: "OpenClaw", what: L("your Daemon's home", "la maison de ton Daemon") },
      { name: L("Command line tools", "Outils en ligne de commande"), what: L("gh, jq, ripgrep", "gh, jq, ripgrep") },
      { name: L("Its folders", "Ses dossiers"), what: L("in ~/Daemon", "dans ~/Daemon") },
    ],
    duration: L("3 to 10 min", "3 à 10 min"), size: L("about 400 MB", "environ 400 Mo"), phases: executorPhases("setup.alta-apply", { part: "machine" }, undefined, "openclaw"), ways: ["page", "terminal"],
    command: "openclaw setup --tools gh,jq,ripgrep --home ~/Daemon",
    undo: { how: "auto", text: L("Any time, from Settings.", "Quand tu veux, depuis les réglages.") },
  },
  "part-bind-need-mind": {
    title: L("Let OpenClaw think with Claude", "Laisse OpenClaw penser avec Claude"),
    items: [{ name: "OpenClaw", what: L("uses your Claude account", "utilise ton compte Claude") }], duration: L("1 min", "1 min"), ways: ["page"],
  },
  "part-mind": {
    title: L("Give it a mind", "Donne-lui un esprit"),
    items: [
      { name: L("Its main agent", "Son agent principal"), what: L("the one you talk to", "celui à qui tu parles") },
      { name: L("The service", "Le service"), what: L("keeps it running", "le fait tourner") },
      { name: L("Transcription", "Transcription"), what: L("on this Mac", "sur ce Mac") },
    ],
    duration: L("2 to 5 min", "2 à 5 min"), size: L("about 1.5 GB", "environ 1,5 Go"), phases: executorPhases("setup.alta-apply", { part: "mind" }, undefined, "openclaw"), ways: ["page"],
  },
  "part-main": {
    title: L("Give it this name", "Donne-lui ce nom"),
    items: [{ name: L("OpenClaw's settings", "Les réglages d'OpenClaw"), what: L("its name", "son nom") }], duration: L("a few seconds", "quelques secondes"), ways: ["page"],
  },
};

const HOLD_LOG = [
  { at: "", msg: "$ openclaw setup --tools gh,jq,ripgrep --home ~/Daemon" },
  { at: "", msg: "==> Fetching https://github.com/openclaw/openclaw/releases/latest" },
  { at: "", msg: "OK    OpenClaw 2026.12.1" },
  { at: "", msg: "==> gh auth status: token ghp_0123456789abcdefghijABCDEFGHIJ" },
  { at: "", msg: "==> Installing Command line tools (gh, jq, ripgrep)" },
  { at: "", msg: "OK    gh 2.71" },
  { at: "", msg: "      jq 1.8 …" },
];
/**
 * A fake client that knows each step of the quest: its card, its run, its sign-in, its proof. `run`: "hold" keeps a run
 * going at 42 % (the chip, the parts), "fail" ends it on a download that could not reach the network (nothing changed),
 * "unverifiable" ends it well but its proof cannot be read here (a program the run restarted does not answer yet) until
 * the person checks again.
 */
export function questClient(o: { slow?: boolean; run?: "hold" | "fail" | "unverifiable" } = {}): FakeClient {
  let planned = "";
  const runStep: Record<string, string> = {};
  // A run going in the phase `at` of its step's card (its index), the percentage counted from the phases' weights.
  const going = (id: string, step: string, at: number, label: string): RunView => {
    const phases = (CARDS[step] ?? BASE_CARD).phases ?? [];
    const ph = phases[Math.min(at, phases.length - 1)];
    return { id, executor: "setup", state: "running", ...(ph ? { progress: { phase: ph.id, percent: phasePercent(phases, ph.id, 50) ?? 0 } } : {}), log: [{ at: "", msg: label }] };
  };
  const ok = (id: string): RunView => ({ id, executor: "setup", state: "ok", result: { ok: true } });
  const sc: Scenario = {
    plan: (t: Target, n) => {
      planned = "step" in t ? t.step : "";
      const tool = planned.replace(/^signin-(need-)?/, "");
      const card = planned.startsWith("signin-") ? signinCard(tool, tool === "codex" ? "device-code" : "link-code") : CARDS[planned] ?? BASE_CARD;
      return { status: 200, json: { planId: `plan-${planned}-${n}`, executor: planned.startsWith("signin-") ? "signin.cli" : "setup.alta-apply", card } };
    },
    views: (n, id, c) => {
      const step = (runStep[id] ??= planned);
      const k = o.slow ? 2 : 1;
      if (step === "signin-need-claude") {
        const live = (phase: "starting" | "link" | "code" | "checking") => ({ id, executor: "signin.cli", state: "running" as const, live: { flow: "link-code", phase, label: L("Claude", "Claude"), product: "Claude Code", url: "https://claude.ai/oauth/authorize?code=true&client_id=demo", host: "claude.ai" } });
        if (n < 1) return live("starting");
        if (c.codes < 1) return live(n < 2 ? "link" : "code");
        return c.sinceCode <= 1 ? live("checking") : ok(id);
      }
      // Held at 42 % in the second phase of the step's card: what the panel, the chip and the quest all say.
      if (o.run === "hold") { const v = going(id, step, 1, ""); return { ...v, progress: v.progress && { ...v.progress, percent: 42 }, log: HOLD_LOG }; }
      if (o.run === "fail" && n >= 1) return { id, executor: "setup", state: "failed", log: [...HOLD_LOG, { at: "", msg: "curl: (6) Could not resolve host: github.com" }], result: { ok: false, changed: false, fails: [{ text: L("Couldn't download it: this Mac isn't reaching the internet.", "Téléchargement impossible : ce Mac n'atteint pas internet.")[new URLSearchParams(location.search).get("lang") === "fr" ? "fr" : "en"] }], error: "curl: (6) Could not resolve host: github.com" } };
      if (n < 1 * k) return going(id, step, 1, "Starting");
      if (n < 2 * k) return going(id, step, 2, step === "part-base" ? "Installing Git and Python 3.13" : "Working");
      return ok(id);
    },
    proofs: o.run === "unverifiable" ? [...Array(POLL.unverifiableTries).fill("unverifiable"), "pass"] : ["pass"],
  };
  return createFakeClient(sc, { page: location.href });
}

/** The quest as the chain takes it. */
export const WAKE_INPUT = { id: WAKE.uid, title: WAKE.title, steps: WAKE.steps as never[] };

/** What finishing the quest gives (the approved rail's tags). */
export const WAKE_UNLOCKS: UnlockItem[] = [
  { kind: "quest", id: "core.home", label: L("Build its home", "Construis sa maison") },
  { kind: "skill", id: "core.memory", label: L("Memory", "Mémoire") },
  { kind: "agent", id: "core.team", label: L("The team", "L'équipe") },
];

/** A step chain on the Wake quest, with these steps already done and these answers. */
export function wakeChain(o: { done?: string[]; answers?: Record<string, unknown>; client?: FakeClient } = {}): HTMLElement {
  const chain = document.createElement("alta-step-chain") as HTMLElement & { quest?: unknown; done?: string[]; answers?: Record<string, unknown>; client?: unknown; host?: unknown };
  chain.client = o.client ?? questClient();
  chain.host = LOCAL_MAC;
  chain.answers = o.answers ?? {};
  chain.done = o.done ?? [];
  chain.quest = WAKE_INPUT;
  return chain;
}

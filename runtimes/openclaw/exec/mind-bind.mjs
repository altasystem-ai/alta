// Step runtime.bind { kind: "mind", provider: "claude"|"codex"|"gemini"|"antigravity"|"local", primary? } (verb `bind { kind: "mind",
// provider, primary }`, RFC 0028 §4): let OpenClaw think with the mind the need is bound to, with OpenClaw's own
// commands. `primary: true` (only the generated part of a system chart's mind need) also makes it OpenClaw's default
// model; without it (every other chart) the default model is left as it is, and each agent is given its own model
// (agent.render, RenderInput.model).
//
//   primary: true
//   claude   openclaw models auth login --provider anthropic --method cli --set-default
//            (Anthropic models run through the local Claude Code sign-in; OpenClaw keeps no token)
//   codex    openclaw models auth login --provider openai --set-default
//            (Codex sign-in with the ChatGPT account, saved by OpenClaw in its own auth profile)
//   gemini   openclaw models set <the strong tier of gemini>, then openclaw gateway restart (the Gemini API key is
//            already in ~/.openclaw/.env, written by `alta-mind-key set gemini`, the sign-in before this step)
//   antigravity  openclaw plugins install @openclaw/acpx (already there: kept), openclaw models set <the strong tier of
//            antigravity>, then openclaw gateway restart (the Antigravity CLI is already signed in, `agy login`, the
//            sign-in before this step; OpenClaw's plugin acpx launches `agy acp` and keeps no token)
//   local    ollama pull <model> (only when Ollama answers and `ollama list` does not have it; not serving yet, the
//            engine's part mind downloads it after this step), then openclaw models set ollama/<model>
//            (the model the engine's part `mind` picks: ALTA_LOCAL_MODEL, else by the memory of the machine; no
//            sign-in, no terminal, the Gateway keeps running)
//
//   primary: false
//   claude   openclaw models auth login --provider anthropic --method cli   (no --set-default)
//   codex    openclaw models auth login --provider openai                   (no --set-default)
//   gemini   openclaw gateway restart, so the Gateway reads the key
//   antigravity  openclaw plugins install @openclaw/acpx (already there: kept), then openclaw gateway restart
//   local    ollama pull <model> when missing, nothing else
//
// The commands are OpenClaw's documented ones (docs/gateway/cli-backends.md, docs/providers/openai/authentication.md,
// docs/providers/google.md, docs/tools/acp-agents-setup.md "Google Antigravity in native chat" of OpenClaw 2026.12). Capability `setup`, plan card, agreement. The proof is the `model`
// check, read only (`openclaw models status --json`).
//
// Claude asks nothing (the local Claude Code sign-in is reused, no secret), but OpenClaw runs `models auth login`
// only in a terminal ("requires an interactive TTY"). So on a Mac the server runs it itself under a pseudo-terminal
// (server/exec/proc.mjs `runInPty`: /usr/bin/script, constant argv, standard input /dev/null):
//
//   openclaw gateway start            first, to wait: after an update of OpenClaw, its Gateway migrates the state at
//                                     startup and holds it under `sqlite-maintenance` until it serves. `gateway start`
//                                     waits for a Gateway already running to be ready and exits 2 ("still-starting")
//                                     while it is not; it is run again until it answers 0, a few minutes at most.
//                                     Stopping a Gateway in the middle of that migration is what broke the sign-in
//                                     (alta-run 2026-12-14: "undergoing offline maintenance", then the login refused).
//   openclaw gateway stop --force     OpenClaw refuses --set-default while its Gateway runs; --force: no terminal
//                                     of a person, stop all the same (kept for the login without --set-default too)
//   openclaw models auth login --provider anthropic --method cli [--set-default]
//                                     tried again while OpenClaw's state is busy with its own upkeep
//   openclaw gateway start            (or `gateway restart` when the stop did not happen or the start fails; exit 2,
//                                     still starting, is left alone: the Gateway keeps going by itself)
//
// Every line goes to the run's log, cleaned. When OpenClaw stays busy the whole time, the run fails and says to try
// again in a few minutes: a Terminal window would meet the same lock. When the run fails for another reason (or on
// Linux), and always for Codex (a device login in the browser), a Terminal window runs the same commands (the first
// `gateway start` included) and the player follows there.

import { forget as forgetModels } from "../checks/model.mjs";
import { runInPty, runProgram } from "../../../server/exec/proc.mjs";
import { pulled } from "../../../server/exec/model-pull.mjs";
import { bin } from "../../../server/lib/bins.mjs";
import { core } from "../../../server/lib/core.mjs";
import { localModel } from "../../../server/lib/local-model.mjs";
import { oc, why } from "../lib/oc.mjs";
import { openInTerminal, programPath, shown } from "../../../server/exec/terminal.mjs";
import { PLATFORM } from "../../../server/lib/sandbox.mjs";
import { manifest } from "../lib/manifest.mjs";

const N = await core("charts/needs.ts");

/**
 * The login of each mind OpenClaw signs in to by `bind { kind: "mind" }`: `args` with `primary` (the default model set
 * too), `add` without (the default model left as it is).
 */
export const MINDS = {
  claude: { args: ["models", "auth", "login", "--provider", "anthropic", "--method", "cli", "--set-default"], add: ["models", "auth", "login", "--provider", "anthropic", "--method", "cli"], label: "Claude" },
  codex: { args: ["models", "auth", "login", "--provider", "openai", "--set-default"], add: ["models", "auth", "login", "--provider", "openai"], label: "ChatGPT (Codex)" },
};
/** The Gemini model OpenClaw's default becomes with `primary`: the provider's `strong` tier (core/charts/needs.ts). */
export const GEMINI_MODEL = N.tierModel("gemini", { tier: "strong" });
/** The Antigravity model OpenClaw's default becomes with `primary`: the provider's `strong` tier (core/charts/needs.ts). */
export const ANTIGRAVITY_MODEL = N.tierModel("antigravity", { tier: "strong" });
/** OpenClaw's plugin that runs the Antigravity CLI as an agent (`agy acp`), from OpenClaw's own catalog. */
export const ACPX = "@openclaw/acpx";
/** Every provider this step binds. */
export const PROVIDERS = [...Object.keys(MINDS), "gemini", "antigravity", "local"];

/** The argv of OpenClaw this step runs for a provider (the commands of the card; the local pull is Ollama's). */
export function commandsOf(provider, primary = false) {
  if (MINDS[provider]) return [primary ? MINDS[provider].args : MINDS[provider].add];
  if (provider === "gemini") return primary ? [["models", "set", GEMINI_MODEL], ["gateway", "restart"]] : [["gateway", "restart"]];
  if (provider === "antigravity") return [["plugins", "install", ACPX], ...(primary ? [["models", "set", ANTIGRAVITY_MODEL]] : []), ["gateway", "restart"]];
  if (provider === "local") return primary ? [["models", "set", `ollama/${localModel()}`]] : [];
  return [];
}

const name = manifest.title;

/** Old place of the local model's rule (server/lib/local-model.mjs), kept for the callers that import it from here. */
export { localModel };

/**
 * The local bind: the model downloaded when missing, then (primary) OpenClaw's default model set to it. No terminal
 * needed.
 * @param {import("../../lib/home.mjs").RunCtx & { primary?: boolean }} [opts]
 */
async function bindLocal({ log, progress, signal, primary = false } = {}) {
  const model = localModel(), ref = `ollama/${model}`;
  const command = primary ? `openclaw models set ${ref}` : `ollama pull ${model}`;
  progress?.("connect");
  // Ollama not there or not serving yet (a first install: the part mind starts it and downloads the model after this
  // step): the model is named now, downloaded there. Serving (a machine already set up): downloaded now when missing.
  const there = programPath("ollama") ? await pulled(model, signal) : null;
  if (there === null) log?.(`Ollama does not answer yet: the part mind downloads ${model}`);
  else if (!there) {
    log?.(`ollama pull ${model}`);
    const r = await runProgram(bin("ollama"), ["pull", model], { signal, timeoutMs: 3 * 60 * 60 * 1000, lines: "both", onLine: l => log?.(l, { program: "ollama" }) });
    if (r.code !== 0) return { ok: false, opened: false, command, error: r.aborted ? "cancelled" : `ollama pull ${model} failed` };
  }
  if (!primary) { forgetModels(); return { ok: true, opened: false, way: "direct", command }; }
  const set = await oc(["models", "set", ref], { signal, timeout: 60000 });
  log?.(`${command}: ${set.ok ? "done" : `exit ${set.code}`}`);
  if (!set.ok) return { ok: false, opened: false, command, error: why(set, "OpenClaw did not take the local model") };
  forgetModels(); // the `model` proof reads OpenClaw again
  return { ok: true, opened: false, way: "direct", command };
}

/**
 * The Gemini bind: the key is already where OpenClaw reads it (~/.openclaw/.env, `alta-mind-key set gemini`); with
 * primary, OpenClaw's default model becomes Gemini's strong tier; then the Gateway restarts so it reads the key. No
 * terminal, nothing typed, the key never read here.
 * @param {import("../../lib/home.mjs").RunCtx & { primary?: boolean }} [opts]
 */
async function bindGemini({ log, progress, signal, primary = false } = {}) {
  const command = commandsOf("gemini", primary).map(a => shown("openclaw", a)).join(" && ");
  progress?.("connect");
  if (primary) {
    const set = await oc(["models", "set", GEMINI_MODEL], { signal, timeout: 60000 });
    log?.(`openclaw models set ${GEMINI_MODEL}: ${set.ok ? "done" : `exit ${set.code}`}`);
    if (!set.ok) return { ok: false, opened: false, command, error: why(set, "OpenClaw did not take the Gemini model") };
  }
  progress?.("restart");
  const restart = await oc(["gateway", "restart"], { signal, timeout: GATEWAY_MS });
  log?.(`openclaw gateway restart: ${restart.ok ? "done" : `exit ${restart.code}`}`);
  if (!restart.ok) return { ok: false, opened: false, command, error: why(restart, "OpenClaw's Gateway did not restart") };
  forgetModels();
  return { ok: true, opened: false, way: "direct", command };
}

/** OpenClaw's words when a plugin is already installed (`plugins install` then stops and points to `plugins update`). */
const ALREADY = /already installed/i;

/**
 * The Antigravity bind: OpenClaw's plugin acpx installed when missing (it runs `agy acp`, the Antigravity CLI the owner
 * signed in to before this step), with primary OpenClaw's default model becomes Antigravity's strong tier, then the
 * Gateway restarts so it loads the plugin and lists the CLI's models. No terminal, nothing typed, no token.
 * @param {import("../../lib/home.mjs").RunCtx & { primary?: boolean }} [opts]
 */
async function bindAntigravity({ log, progress, signal, primary = false } = {}) {
  const command = commandsOf("antigravity", primary).map(a => shown("openclaw", a)).join(" && ");
  progress?.("connect");
  const plugin = await oc(["plugins", "install", ACPX], { signal, timeout: 5 * 60000 });
  const there = !plugin.ok && ALREADY.test(`${plugin.out}\n${plugin.err}`);
  log?.(`openclaw plugins install ${ACPX}: ${plugin.ok ? "done" : there ? "already installed" : `exit ${plugin.code}`}`);
  if (!plugin.ok && !there) return { ok: false, opened: false, command, error: why(plugin, `OpenClaw did not install its plugin ${ACPX}`) };
  if (primary) {
    const set = await oc(["models", "set", ANTIGRAVITY_MODEL], { signal, timeout: 60000 });
    log?.(`openclaw models set ${ANTIGRAVITY_MODEL}: ${set.ok ? "done" : `exit ${set.code}`}`);
    if (!set.ok) return { ok: false, opened: false, command, error: why(set, "OpenClaw did not take the Antigravity model") };
  }
  progress?.("restart");
  const restart = await oc(["gateway", "restart"], { signal, timeout: GATEWAY_MS });
  log?.(`openclaw gateway restart: ${restart.ok ? "done" : `exit ${restart.code}`}`);
  if (!restart.ok) return { ok: false, opened: false, command, error: why(restart, "OpenClaw's Gateway did not restart") };
  forgetModels();
  return { ok: true, opened: false, way: "direct", command };
}

/** Providers OpenClaw binds without asking anything: run by the server under a pseudo-terminal on a Mac. */
export const QUIET = new Set(["claude"]);
const LOGIN_MS = 120_000, GATEWAY_MS = 90_000;
/** OpenClaw's words when its state is held by its own upkeep (a startup migration, Doctor, a schema lock). */
export const BUSY = /schema lock held|offline maintenance|retry when it finishes|state database is busy|gateway state ownership/i;
const BUSY_WAIT_MS = 20_000, BUSY_TRIES = 6;
/** `gateway start` exits 2 while the Gateway is running but not ready yet (OpenClaw 2026.12 `still-starting`). */
const STARTING = 2, STARTING_WORDS = /still starting|still-starting/i, SETTLE_TRIES = 5;
/** The Terminal window's wait for a starting Gateway: `gateway start` a few times (a ready Gateway answers at once). */
const WAIT_FOR_GATEWAY = [["gateway", "start"], ["gateway", "start"], ["gateway", "start"]];
/** What the run says when OpenClaw stayed busy with its own upkeep. */
export const BUSY_ERROR = "OpenClaw is still finishing its own upkeep (a migration after an update): nothing was changed. Try again in a few minutes.";

/**
 * The quiet bind: wait for a starting Gateway, gateway stop, the login, gateway start, each under a pseudo-terminal.
 * Resolves the run's result when the login succeeded; a failed result (BUSY_ERROR) when OpenClaw stayed busy with its
 * own upkeep; else null (the Gateway is started again first) so the caller opens a Terminal window.
 * @param {string} path
 * @param {{ args: string[], label?: string }} c
 * @param {Omit<import("../../lib/home.mjs").RunCtx, "run"> & { os?: string, run?: typeof runInPty, waitMs?: number }} [opts]
 */
export async function bindQuietly(path, c, { log, progress, signal, os = PLATFORM, run = runInPty, waitMs = BUSY_WAIT_MS } = {}) {
  const command = shown("openclaw", c.args);
  const pause = () => new Promise(r => setTimeout(r, waitMs));
  const step = async (args, timeoutMs) => {
    let busy = false, starting = false;
    const r = await run(path, args, { os, timeoutMs, signal, onLine: l => { if (BUSY.test(l)) busy = true; if (STARTING_WORDS.test(l)) starting = true; log?.(l, { program: "openclaw" }); } });
    if (!r) return null;
    const ok = r.code === 0 && !r.timedOut && !r.aborted;
    const still = !ok && !r.aborted && (r.code === STARTING || starting || r.timedOut);
    log?.(`${shown("openclaw", args)}: ${ok ? "done" : still ? "still starting" : r.timedOut ? "timed out" : `exit ${r.code}`}`);
    return { ok, aborted: r.aborted, busy: !ok && busy, starting: still };
  };
  progress?.("pause"); // the phases of runtime.bind (core/runs/phases.ts BIND_PHASES)
  // A Gateway in its startup migration is never stopped: wait until it serves. A Gateway that does not start for
  // another reason (no service, a refused config) is not waited for: the stop and the login go on as before.
  let ready = await step(["gateway", "start"], GATEWAY_MS);
  if (!ready) return null; // no pseudo-terminal here
  for (let again = 0; (ready.starting || ready.busy) && again < SETTLE_TRIES && !signal?.aborted; again++) {
    log?.("OpenClaw's Gateway is still starting (a migration after an update): the sign-in waits for it");
    await pause();
    ready = await step(["gateway", "start"], GATEWAY_MS);
  }
  if (signal?.aborted) return { ok: false, opened: false, command, error: "cancelled" };
  if (ready.starting || ready.busy) return { ok: false, opened: false, command, busy: true, error: BUSY_ERROR };
  const stop = await step(["gateway", "stop", "--force"], GATEWAY_MS);
  progress?.("connect");
  // Cancelled: no login, but the Gateway is started again all the same.
  let login = signal?.aborted ? null : await step(c.args, LOGIN_MS);
  // OpenClaw's own upkeep of its state holds a lock for a moment ("schema lock held by sqlite-maintenance ... retry
  // when it finishes", "undergoing offline maintenance"): the login is run again once it is over, a few times at most.
  for (let again = 0; login?.busy && again < BUSY_TRIES && !signal?.aborted; again++) {
    log?.("OpenClaw is busy with its own upkeep: the sign-in is tried again in a moment");
    await pause();
    login = await step(c.args, LOGIN_MS);
  }
  progress?.("restart");
  const start = stop.ok ? await step(["gateway", "start"], GATEWAY_MS) : null;
  // Still starting: the Gateway keeps going by itself, and a restart would cut its startup short.
  if (!start?.ok && !start?.starting) await step(["gateway", "restart"], GATEWAY_MS);
  if (login?.busy) return { ok: false, opened: false, command, busy: true, error: BUSY_ERROR };
  if (!login?.ok) return null;
  forgetModels(); // the `model` proof reads OpenClaw again, not the state from before the run
  return { ok: true, opened: false, way: "pty", command };
}

const notInstalled = probe => (probe?.installed ? {} : { blocked: { en: `${name.en} is not installed on this machine.`, fr: `${name.fr} n'est pas installé sur cette machine.` } });

/** The card of the local bind: the model downloaded when missing, then (primary) the default model. */
function planLocal(primary, probe) {
  const model = localModel(), command = primary ? `openclaw models set ollama/${model}` : `ollama pull ${model}`;
  return {
    summary: primary ? `Download ${model} with Ollama when it is missing, then run ${command}` : `Download ${model} with Ollama when it is missing`,
    title: { en: `Connect ${name.en} to a model on this machine`, fr: `Brancher ${name.fr} sur un modèle de cette machine` },
    body: primary ? {
      en: `${name.en} then thinks with ${model}, a model on this machine: no question leaves it. Ollama downloads the model first when it is not there yet (it can take a while). Nothing to type, no account.`,
      fr: `${name.fr} pense ensuite avec ${model}, un modèle sur cette machine : aucune question n'en sort. Ollama télécharge d'abord le modèle s'il n'est pas encore là (ça peut prendre du temps). Rien à taper, aucun compte.`,
    } : {
      en: `The agents that need it can then think with ${model}, a model on this machine: no question leaves it. Ollama downloads the model when it is not there yet (it can take a while). ${name.en}'s default model is not changed. Nothing to type, no account.`,
      fr: `Les agents qui en ont besoin peuvent ensuite penser avec ${model}, un modèle sur cette machine : aucune question n'en sort. Ollama télécharge le modèle s'il n'est pas encore là (ça peut prendre du temps). Le modèle par défaut de ${name.fr} ne change pas. Rien à taper, aucun compte.`,
    },
    command,
    writes: [...(primary ? [`${name.en}'s default model`] : []), "the local model, in Ollama's own folder (when missing)"],
    reversible: true,
    ...notInstalled(probe),
  };
}

/** The card of the Gemini bind: (primary) the default model, then a restart of the Gateway so it reads the key. */
function planGemini(primary, probe) {
  const command = commandsOf("gemini", primary).map(a => shown("openclaw", a)).join(" && ");
  return {
    summary: primary ? `Run ${command}` : `Run ${command}, so the Gateway reads the Gemini API key`,
    title: { en: `Connect ${name.en} to Gemini`, fr: `Brancher ${name.fr} sur Gemini` },
    body: primary ? {
      en: `${name.en} takes ${GEMINI_MODEL} as its default model, then its Gateway restarts so it reads the Gemini API key saved before. Nothing to type.`,
      fr: `${name.fr} prend ${GEMINI_MODEL} comme modèle par défaut, puis sa Gateway redémarre pour lire la clé de l'API Gemini enregistrée avant. Rien à taper.`,
    } : {
      en: `${name.en}'s Gateway restarts so it reads the Gemini API key saved before: the agents that need Gemini can then think with it. ${name.en}'s default model is not changed. Nothing to type.`,
      fr: `La Gateway de ${name.fr} redémarre pour lire la clé de l'API Gemini enregistrée avant : les agents qui ont besoin de Gemini peuvent ensuite penser avec. Le modèle par défaut de ${name.fr} ne change pas. Rien à taper.`,
    },
    command,
    writes: primary ? [`${name.en}'s default model`, `a restart of ${name.en}'s Gateway`] : [`a restart of ${name.en}'s Gateway`],
    reversible: true,
    ...notInstalled(probe),
  };
}

/** The card of the Antigravity bind: OpenClaw's plugin acpx, (primary) the default model, then a restart of the Gateway. */
function planAntigravity(primary, probe) {
  const command = commandsOf("antigravity", primary).map(a => shown("openclaw", a)).join(" && ");
  return {
    summary: `Run ${command}`,
    title: { en: `Connect ${name.en} to Antigravity`, fr: `Brancher ${name.fr} sur Antigravity` },
    body: primary ? {
      en: `${name.en} adds its plugin ${ACPX} when it is missing (it runs the Antigravity CLI signed in before), takes ${ANTIGRAVITY_MODEL} as its default model, then its Gateway restarts to load it. Nothing to type, no token kept by ${name.en}.`,
      fr: `${name.fr} ajoute son extension ${ACPX} si elle manque (elle fait tourner la ligne de commande d'Antigravity connectée avant), prend ${ANTIGRAVITY_MODEL} comme modèle par défaut, puis sa Gateway redémarre pour la charger. Rien à taper, aucun jeton gardé par ${name.fr}.`,
    } : {
      en: `${name.en} adds its plugin ${ACPX} when it is missing (it runs the Antigravity CLI signed in before), then its Gateway restarts to load it: the agents that need Antigravity can then think with it. ${name.en}'s default model is not changed. Nothing to type.`,
      fr: `${name.fr} ajoute son extension ${ACPX} si elle manque (elle fait tourner la ligne de commande d'Antigravity connectée avant), puis sa Gateway redémarre pour la charger : les agents qui ont besoin d'Antigravity peuvent ensuite penser avec. Le modèle par défaut de ${name.fr} ne change pas. Rien à taper.`,
    },
    command,
    writes: [`${name.en}'s plugins: ${ACPX}`, ...(primary ? [`${name.en}'s default model`] : []), `a restart of ${name.en}'s Gateway`],
    reversible: true,
    ...notInstalled(probe),
  };
}

export default {
  id: "runtime.bind",
  validate(a) {
    const p = [];
    for (const k of Object.keys(a ?? {})) if (k !== "kind" && k !== "provider" && k !== "primary") p.push(`unknown argument ${k}`);
    if (a?.primary !== undefined && typeof a.primary !== "boolean") p.push("primary: true or false");
    if (a?.kind !== "mind") p.push("kind: OpenClaw binds a mind here (a channel has its own steps)");
    else if (!PROVIDERS.includes(a?.provider)) p.push(`provider: one of ${PROVIDERS.join(", ")}`);
    return p;
  },
  probe() { return { installed: !!programPath("openclaw") }; },
  plan(a, probe) {
    const primary = a.primary === true;
    if (a.provider === "local") return planLocal(primary, probe);
    if (a.provider === "gemini") return planGemini(primary, probe);
    if (a.provider === "antigravity") return planAntigravity(primary, probe);
    const c = MINDS[a.provider], args = primary ? c.args : c.add, command = shown("openclaw", args);
    const quiet = QUIET.has(a.provider);
    const then = primary
      ? { en: `${name.en} then uses ${c.label} as its default model.`, fr: `${name.fr} prend ensuite ${c.label} comme modèle par défaut.` }
      : { en: `The agents that need ${c.label} can then think with it; ${name.en}'s default model is not changed.`, fr: `Les agents qui ont besoin de ${c.label} peuvent ensuite penser avec ; le modèle par défaut de ${name.fr} ne change pas.` };
    return {
      summary: quiet ? `Run ${command}, with the Gateway stopped then started again` : `Open a Terminal window that runs ${command}`,
      title: { en: `Connect ${name.en} to ${c.label}`, fr: `Brancher ${name.fr} sur ${c.label}` },
      body: quiet ? {
        en: `${name.en} runs ${command} by itself: it reuses the Claude Code sign-in, nothing to type. It first waits for OpenClaw to finish its own upkeep (a migration after an update), then its Gateway stops for a moment and starts again. ${then.en} If it cannot finish by itself, a Terminal window opens for it.`,
        fr: `${name.fr} lance ${command} tout seul : il reprend la connexion à Claude Code, rien à taper. Il attend d'abord qu'OpenClaw finisse sa propre maintenance (une migration après une mise à jour), puis sa Gateway s'arrête un instant et repart. ${then.fr} S'il n'y arrive pas tout seul, une fenêtre Terminal s'ouvre pour ça.`,
      } : {
        en: `A Terminal window opens and runs ${command}. ${then.en} ${name.en}'s questions are answered in that window.`,
        fr: `Une fenêtre Terminal s'ouvre et lance ${command}. ${then.fr} Les questions de ${name.fr} se répondent dans cette fenêtre.`,
      },
      command,
      writes: [primary ? `${name.en}'s default model and its sign-in for this provider` : `${name.en}'s sign-in for this provider`],
      reversible: true,
      ...notInstalled(probe),
    };
  },
  /**
   * @param {any} a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async run(a, { log, progress, signal } = {}) {
    const primary = a.primary === true;
    if (a.provider === "local") return bindLocal({ log, progress, signal, primary });
    if (a.provider === "gemini") return bindGemini({ log, progress, signal, primary });
    if (a.provider === "antigravity") return bindAntigravity({ log, progress, signal, primary });
    // OpenClaw refuses --set-default while its Gateway runs ("cannot be represented by models.authLogin ... stop the
    // Gateway ... and rerun this command offline", alta-run5 2026-12-05): stop it first, start it again after. The
    // login without --set-default goes the same way, so both meet the same Gateway.
    const m = MINDS[a.provider], c = { args: primary ? m.args : m.add, label: m.label };
    const path = programPath("openclaw");
    if (QUIET.has(a.provider) && path) {
      const r = await bindQuietly(path, c, { log, progress, signal });
      if (r) return r;
      if (signal?.aborted) return { ok: false, opened: false, command: shown("openclaw", c.args), error: "cancelled" };
      log?.("the sign-in did not finish by itself: a Terminal window opens for it");
    }
    return openInTerminal({ name: "openclaw", args: c.args, before: [...WAIT_FOR_GATEWAY, ["gateway", "stop"]], after: [["gateway", "start"]], banner: `Alta: connect ${name.en} to ${c.label}. This window can be closed when it is done.`, log });
  },
};

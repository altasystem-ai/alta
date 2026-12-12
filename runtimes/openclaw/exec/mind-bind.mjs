// Step runtime.bind { kind: "mind", provider: "claude"|"codex"|"local" } (verb `bind { kind: "mind", provider }`): point
// OpenClaw at the mind the need is bound to, with OpenClaw's own command:
//
//   claude   openclaw models auth login --provider anthropic --method cli --set-default
//            (Anthropic models run through the local Claude Code sign-in; OpenClaw keeps no token)
//   codex    openclaw models auth login --provider openai --set-default
//            (Codex sign-in with the ChatGPT account, saved by OpenClaw in its own auth profile)
//   local    ollama pull <model> (only when Ollama answers and `ollama list` does not have it; not serving yet, the
//            engine's part mind downloads it after this step), then openclaw models set ollama/<model>
//            (the model the engine's part `mind` picks: ALTA_LOCAL_MODEL, else by the memory of the machine; no
//            sign-in, no terminal, the Gateway keeps running)
//
// Both commands are OpenClaw's documented ones (docs/gateway/cli-backends.md, docs/providers/openai/authentication.md
// of OpenClaw 2026.12). They change OpenClaw's default model: capability `setup`, plan card, agreement. The proof is
// the `model` check, read only (`openclaw models status --json`).
//
// Claude asks nothing (the local Claude Code sign-in is reused, no secret), but OpenClaw runs `models auth login`
// only in a terminal ("requires an interactive TTY"). So on a Mac the server runs it itself under a pseudo-terminal
// (server/exec/proc.mjs `runInPty`: /usr/bin/script, constant argv, standard input /dev/null, 120 s at most):
//
//   openclaw gateway stop --force     OpenClaw refuses --set-default while its Gateway runs; --force: no terminal
//                                     of a person, stop all the same
//   openclaw models auth login --provider anthropic --method cli --set-default
//   openclaw gateway start            (or `gateway restart` when the stop did not happen or the start fails)
//
// Every line goes to the run's log, cleaned. When that run fails (or on Linux), and always for Codex (a device login
// in the browser), a Terminal window runs the same commands and the player follows there.

import { forget as forgetModels } from "../checks/model.mjs";
import { runInPty, runProgram } from "../../../server/exec/proc.mjs";
import { pulled } from "../../../server/exec/model-pull.mjs";
import { bin } from "../../../server/lib/bins.mjs";
import { machineOf } from "../../../server/lib/mode.mjs";
import { oc, why } from "../lib/oc.mjs";
import { openInTerminal, programPath, shown } from "../../../server/exec/terminal.mjs";
import { PLATFORM } from "../../../server/lib/sandbox.mjs";
import { manifest } from "../lib/manifest.mjs";

/** The command of each mind OpenClaw is pointed at by `bind { kind: "mind" }`. */
export const MINDS = {
  claude: { args: ["models", "auth", "login", "--provider", "anthropic", "--method", "cli", "--set-default"], label: "Claude" },
  codex: { args: ["models", "auth", "login", "--provider", "openai", "--set-default"], label: "ChatGPT (Codex)" },
};

const name = manifest.title;

/**
 * The local model OpenClaw thinks with, as the engine's part `mind` picks it (engine/lib/alta_machine.py
 * `local_model_for_ram`): ALTA_LOCAL_MODEL, else qwen3:14b from 32 GB of memory, qwen3:8b from 16 GB, qwen3:4b below
 * (the memory of the machine as the server describes it).
 */
export function localModel(env = process.env, mem = machineOf().memory ?? 0) {
  const asked = String(env.ALTA_LOCAL_MODEL ?? "");
  if (/^[a-z0-9][a-z0-9._/-]{0,80}(:[A-Za-z0-9._-]{1,40})?$/.test(asked)) return asked;
  const gb = Math.floor(mem / 1073741824);
  return gb >= 32 ? "qwen3:14b" : gb >= 16 ? "qwen3:8b" : "qwen3:4b";
}

/** The local bind: the model downloaded when missing, then OpenClaw's default model set to it. No terminal needed. */
async function bindLocal({ log, progress, signal } = {}) {
  const model = localModel(), ref = `ollama/${model}`;
  const command = `openclaw models set ${ref}`;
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
  const set = await oc(["models", "set", ref], { signal, timeout: 60000 });
  log?.(`${command}: ${set.ok ? "done" : `exit ${set.code}`}`);
  if (!set.ok) return { ok: false, opened: false, command, error: why(set, "OpenClaw did not take the local model") };
  forgetModels(); // the `model` proof reads OpenClaw again
  return { ok: true, opened: false, way: "direct", command };
}

/** Providers OpenClaw binds without asking anything: run by the server under a pseudo-terminal on a Mac. */
export const QUIET = new Set(["claude"]);
const LOGIN_MS = 120_000, GATEWAY_MS = 45_000;
const BUSY = /schema lock held|retry when it finishes/i, BUSY_WAIT_MS = 20_000, BUSY_TRIES = 3;

/**
 * The quiet bind: gateway stop, the login, gateway start, each under a pseudo-terminal. Resolves the run's result
 * when the login succeeded, else null (the Gateway is started again first) so the caller opens a Terminal window.
 */
export async function bindQuietly(path, c, { log, progress, signal, os = PLATFORM, run = runInPty, waitMs = BUSY_WAIT_MS } = {}) {
  const step = async (args, timeoutMs) => {
    let busy = false;
    const r = await run(path, args, { os, timeoutMs, signal, onLine: l => { if (BUSY.test(l)) busy = true; log?.(l, { program: "openclaw" }); } });
    if (!r) return null;
    const ok = r.code === 0 && !r.timedOut && !r.aborted;
    log?.(`${shown("openclaw", args)}: ${ok ? "done" : r.timedOut ? "timed out" : `exit ${r.code}`}`);
    return { ok, aborted: r.aborted, busy: !ok && busy };
  };
  progress?.("pause"); // the phases of runtime.bind (core/runs/phases.ts BIND_PHASES)
  const stop = await step(["gateway", "stop", "--force"], GATEWAY_MS);
  if (!stop) return null; // no pseudo-terminal here
  progress?.("connect");
  // Cancelled: no login, but the Gateway is started again all the same.
  let login = signal?.aborted ? null : await step(c.args, LOGIN_MS);
  // OpenClaw's own upkeep of its state holds a lock for a moment after an install ("schema lock held by
  // sqlite-maintenance ... retry when it finishes"): the login is run again once it is over, three times at most.
  for (let again = 0; login?.busy && again < BUSY_TRIES && !signal?.aborted; again++) {
    log?.("OpenClaw is busy with its own upkeep: the sign-in is tried again in a moment");
    await new Promise(r => setTimeout(r, waitMs));
    login = await step(c.args, LOGIN_MS);
  }
  progress?.("restart");
  const start = stop.ok ? await step(["gateway", "start"], GATEWAY_MS) : null;
  if (!start?.ok) await step(["gateway", "restart"], GATEWAY_MS);
  if (!login?.ok) return null;
  forgetModels(); // the `model` proof reads OpenClaw again, not the state from before the run
  return { ok: true, opened: false, way: "pty", command: shown("openclaw", c.args) };
}

export default {
  id: "runtime.bind",
  validate(a) {
    const p = [];
    for (const k of Object.keys(a ?? {})) if (k !== "kind" && k !== "provider") p.push(`unknown argument ${k}`);
    if (a?.kind !== "mind") p.push("kind: OpenClaw binds a mind here (a channel has its own steps)");
    else if (a?.provider !== "local" && !Object.hasOwn(MINDS, a?.provider)) p.push(`provider: one of ${[...Object.keys(MINDS), "local"].join(", ")}`);
    return p;
  },
  probe() { return { installed: !!programPath("openclaw") }; },
  plan(a, probe) {
    if (a.provider === "local") {
      const model = localModel(), command = `openclaw models set ollama/${model}`;
      return {
        summary: `Download ${model} with Ollama when it is missing, then run ${command}`,
        title: { en: `Connect ${name.en} to a model on this machine`, fr: `Brancher ${name.fr} sur un modèle de cette machine` },
        body: {
          en: `${name.en} then thinks with ${model}, a model on this machine: no question leaves it. Ollama downloads the model first when it is not there yet (it can take a while). Nothing to type, no account.`,
          fr: `${name.fr} pense ensuite avec ${model}, un modèle sur cette machine : aucune question n'en sort. Ollama télécharge d'abord le modèle s'il n'est pas encore là (ça peut prendre du temps). Rien à taper, aucun compte.`,
        },
        command,
        writes: [`${name.en}'s default model`, "the local model, in Ollama's own folder (when missing)"],
        reversible: true,
        ...(probe?.installed ? {} : { blocked: { en: `${name.en} is not installed on this machine.`, fr: `${name.fr} n'est pas installé sur cette machine.` } }),
      };
    }
    const c = MINDS[a.provider], command = shown("openclaw", c.args);
    const quiet = QUIET.has(a.provider);
    return {
      summary: quiet ? `Run ${command}, with the Gateway stopped then started again` : `Open a Terminal window that runs ${command}`,
      title: { en: `Connect ${name.en} to ${c.label}`, fr: `Brancher ${name.fr} sur ${c.label}` },
      body: quiet ? {
        en: `${name.en} runs ${command} by itself: it reuses the Claude Code sign-in, nothing to type. Its Gateway stops for a moment and starts again. ${name.en} then uses ${c.label} as its default model. If it cannot finish by itself, a Terminal window opens for it.`,
        fr: `${name.fr} lance ${command} tout seul : il reprend la connexion à Claude Code, rien à taper. Sa Gateway s'arrête un instant puis repart. ${name.fr} prend ensuite ${c.label} comme modèle par défaut. S'il n'y arrive pas tout seul, une fenêtre Terminal s'ouvre pour ça.`,
      } : {
        en: `A Terminal window opens and runs ${command}. ${name.en} then uses ${c.label} as its default model. ${name.en}'s questions are answered in that window.`,
        fr: `Une fenêtre Terminal s'ouvre et lance ${command}. ${name.fr} prend ensuite ${c.label} comme modèle par défaut. Les questions de ${name.fr} se répondent dans cette fenêtre.`,
      },
      command,
      writes: [`${name.en}'s default model and its sign-in for this provider`],
      reversible: true,
      ...(probe?.installed ? {} : { blocked: { en: `${name.en} is not installed on this machine.`, fr: `${name.fr} n'est pas installé sur cette machine.` } }),
    };
  },
  async run(a, { log, progress, signal } = {}) {
    // OpenClaw refuses --set-default while its Gateway runs ("cannot be represented by models.authLogin ... stop the
    // Gateway ... and rerun this command offline", alta-run5 2026-12-05): stop it first, start it again after.
    if (a.provider === "local") return bindLocal({ log, progress, signal });
    const c = MINDS[a.provider];
    const path = programPath("openclaw");
    if (QUIET.has(a.provider) && path) {
      const r = await bindQuietly(path, c, { log, progress, signal });
      if (r) return r;
      if (signal?.aborted) return { ok: false, opened: false, command: shown("openclaw", c.args), error: "cancelled" };
      log?.("the sign-in did not finish by itself: a Terminal window opens for it");
    }
    return openInTerminal({ name: "openclaw", args: c.args, before: [["gateway", "stop"]], after: [["gateway", "start"]], banner: `Alta: connect ${name.en} to ${c.label}. This window can be closed when it is done.`, log });
  },
};

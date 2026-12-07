// Step runtime.bind { kind: "mind", provider: "claude"|"codex" } (verb `bind { kind: "mind", provider }`): point
// OpenClaw at the mind the player signed in to, with OpenClaw's own command:
//
//   claude   openclaw models auth login --provider anthropic --method cli --set-default
//            (Anthropic models run through the local Claude Code sign-in; OpenClaw keeps no token)
//   codex    openclaw models auth login --provider openai --set-default
//            (Codex sign-in with the ChatGPT account, saved by OpenClaw in its own auth profile)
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
import { runInPty } from "../../../server/exec/proc.mjs";
import { openInTerminal, programPath, shown } from "../../../server/exec/terminal.mjs";
import { PLATFORM } from "../../../server/lib/sandbox.mjs";
import { manifest } from "../lib/manifest.mjs";

/** The command of each mind OpenClaw is pointed at by `bind { kind: "mind" }`. */
export const MINDS = {
  claude: { args: ["models", "auth", "login", "--provider", "anthropic", "--method", "cli", "--set-default"], label: "Claude" },
  codex: { args: ["models", "auth", "login", "--provider", "openai", "--set-default"], label: "ChatGPT (Codex)" },
};

const name = manifest.title;

/** Providers OpenClaw binds without asking anything: run by the server under a pseudo-terminal on a Mac. */
export const QUIET = new Set(["claude"]);
const LOGIN_MS = 120_000, GATEWAY_MS = 45_000;

/**
 * The quiet bind: gateway stop, the login, gateway start, each under a pseudo-terminal. Resolves the run's result
 * when the login succeeded, else null (the Gateway is started again first) so the caller opens a Terminal window.
 */
export async function bindQuietly(path, c, { log, progress, signal, os = PLATFORM } = {}) {
  const step = async (args, timeoutMs) => {
    const r = await runInPty(path, args, { os, timeoutMs, signal, onLine: l => log?.(l, { program: "openclaw" }) });
    if (!r) return null;
    const ok = r.code === 0 && !r.timedOut && !r.aborted;
    log?.(`${shown("openclaw", args)}: ${ok ? "done" : r.timedOut ? "timed out" : `exit ${r.code}`}`);
    return { ok, aborted: r.aborted };
  };
  progress?.(10, "Stopping the Gateway");
  const stop = await step(["gateway", "stop", "--force"], GATEWAY_MS);
  if (!stop) return null; // no pseudo-terminal here
  progress?.(30, `Connecting to ${c.label}`);
  // Cancelled: no login, but the Gateway is started again all the same.
  const login = signal?.aborted ? null : await step(c.args, LOGIN_MS);
  progress?.(80, "Starting the Gateway again");
  const start = stop.ok ? await step(["gateway", "start"], GATEWAY_MS) : null;
  if (!start?.ok) await step(["gateway", "restart"], GATEWAY_MS);
  if (!login?.ok) return null;
  forgetModels(); // the `model` proof reads OpenClaw again, not the state from before the run
  progress?.(100, `Connected to ${c.label}`);
  return { ok: true, opened: false, way: "pty", command: shown("openclaw", c.args) };
}

export default {
  id: "runtime.bind",
  validate(a) {
    const p = [];
    for (const k of Object.keys(a ?? {})) if (k !== "kind" && k !== "provider") p.push(`unknown argument ${k}`);
    if (a?.kind !== "mind") p.push("kind: OpenClaw binds a mind here (a channel has its own steps)");
    else if (!Object.hasOwn(MINDS, a?.provider)) p.push(`provider: one of ${Object.keys(MINDS).join(", ")}`);
    return p;
  },
  probe() { return { installed: !!programPath("openclaw") }; },
  plan(a, probe) {
    const c = MINDS[a.provider], command = shown("openclaw", c.args);
    const quiet = QUIET.has(a.provider);
    return {
      summary: quiet ? `Run ${command}, with the Gateway stopped then started again` : `Open a Terminal window that runs ${command}`,
      title: { en: `Connect ${name.en} to ${c.label}`, fr: `Brancher ${name.fr} sur ${c.label}` },
      body: quiet ? {
        en: `${name.en} runs ${command} by itself: it reuses your Claude Code sign-in, nothing to type. Its Gateway stops for a moment and starts again. ${name.en} then uses ${c.label} as its default model. If it cannot finish by itself, a Terminal window opens for it.`,
        fr: `${name.fr} lance ${command} tout seul : il reprend ta connexion à Claude Code, rien à taper. Sa Gateway s'arrête un instant puis repart. ${name.fr} prend ensuite ${c.label} comme modèle par défaut. S'il n'y arrive pas tout seul, une fenêtre Terminal s'ouvre pour ça.`,
      } : {
        en: `A Terminal window opens and runs ${command}. ${name.en} then uses ${c.label} as its default model. You answer ${name.en}'s questions in that window.`,
        fr: `Une fenêtre Terminal s'ouvre et lance ${command}. ${name.fr} prend ensuite ${c.label} comme modèle par défaut. Tu réponds aux questions de ${name.fr} dans cette fenêtre.`,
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
    const c = MINDS[a.provider];
    const path = programPath("openclaw");
    if (QUIET.has(a.provider) && path) {
      const r = await bindQuietly(path, c, { log, progress, signal });
      if (r) return r;
      if (signal?.aborted) return { ok: false, opened: false, command: shown("openclaw", c.args), error: "cancelled" };
      log?.("the sign-in did not finish by itself: a Terminal window opens for it");
    }
    return openInTerminal({ name: "openclaw", args: c.args, before: [["gateway", "stop"]], after: [["gateway", "start"]], banner: `Alta: connect ${name.en} to ${c.label}. Close this window when it is done.`, log });
  },
};

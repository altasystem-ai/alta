// Step runtime.bind { kind: "mind", provider: "claude"|"codex" } (verb `bind { kind: "mind", provider }`): point
// OpenClaw at the mind the player signed in to, with OpenClaw's own command, in a Terminal window on their Mac
// (OpenClaw asks its questions in a terminal):
//
//   claude   openclaw models auth login --provider anthropic --method cli --set-default
//            (Anthropic models run through the local Claude Code sign-in; OpenClaw keeps no token)
//   codex    openclaw models auth login --provider openai --set-default
//            (Codex sign-in with the ChatGPT account, saved by OpenClaw in its own auth profile)
//
// Both commands are OpenClaw's documented ones (docs/gateway/cli-backends.md, docs/providers/openai/authentication.md
// of OpenClaw 2026.12). They change OpenClaw's default model: capability `setup`, plan card, agreement. The proof is
// the `model` check, read only (`openclaw models status --json`).

import { openInTerminal, programPath, shown } from "../../../server/exec/terminal.mjs";
import { manifest } from "../lib/manifest.mjs";

/** The command of each mind OpenClaw is pointed at by `bind { kind: "mind" }`. */
export const MINDS = {
  claude: { args: ["models", "auth", "login", "--provider", "anthropic", "--method", "cli", "--set-default"], label: "Claude" },
  codex: { args: ["models", "auth", "login", "--provider", "openai", "--set-default"], label: "ChatGPT (Codex)" },
};

const name = manifest.title;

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
    return {
      summary: `Open a Terminal window that runs ${command}`,
      title: { en: `Connect ${name.en} to ${c.label}`, fr: `Brancher ${name.fr} sur ${c.label}` },
      body: {
        en: `A Terminal window opens and runs ${command}. ${name.en} then uses ${c.label} as its default model. You answer ${name.en}'s questions in that window.`,
        fr: `Une fenêtre Terminal s'ouvre et lance ${command}. ${name.fr} prend ensuite ${c.label} comme modèle par défaut. Tu réponds aux questions de ${name.fr} dans cette fenêtre.`,
      },
      command,
      writes: [`${name.en}'s default model and its sign-in for this provider`],
      reversible: true,
      ...(probe?.installed ? {} : { blocked: { en: `${name.en} is not installed on this machine.`, fr: `${name.fr} n'est pas installé sur cette machine.` } }),
    };
  },
  async run(a, { log }) {
    // OpenClaw refuses --set-default while its Gateway runs ("cannot be represented by models.authLogin ... stop the
    // Gateway ... and rerun this command offline", alta-run5 2026-12-05): stop it first, start it again after.
    const c = MINDS[a.provider];
    return openInTerminal({ name: "openclaw", args: c.args, before: [["gateway", "stop"]], after: [["gateway", "start"]], banner: `Alta: connect ${name.en} to ${c.label}. Close this window when it is done.`, log });
  },
};

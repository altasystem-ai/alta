// Steps setup.claude-signin and setup.openai-signin (verb `bind { kind: "mind", provider: "claude"|"codex" }`): point
// OpenClaw at the mind the player signed in to, with OpenClaw's own command, in a Terminal window on their Mac
// (OpenClaw asks its questions in a terminal):
//
//   setup.claude-signin   openclaw models auth login --provider anthropic --method cli --set-default
//                         (Anthropic models run through the local Claude Code sign-in; OpenClaw keeps no token)
//   setup.openai-signin   openclaw models auth login --provider openai --set-default
//                         (Codex sign-in with the ChatGPT account, saved by OpenClaw in its own auth profile)
//
// Both commands are OpenClaw's documented ones (docs/gateway/cli-backends.md, docs/providers/openai/authentication.md
// of OpenClaw 2026.12). They change OpenClaw's default model: capability `setup`, plan card, agreement. The proof is
// the `model` check, read only (`openclaw models status --json`).

import { openInTerminal, programPath, shown } from "../../../server/exec/terminal.mjs";

export const COMMANDS = {
  "setup.claude-signin": { args: ["models", "auth", "login", "--provider", "anthropic", "--method", "cli", "--set-default"], label: "Claude" },
  "setup.openai-signin": { args: ["models", "auth", "login", "--provider", "openai", "--set-default"], label: "ChatGPT (Codex)" },
};
/** The step of each mind of `bind { kind: "mind" }`. */
export const MINDS = { claude: "setup.claude-signin", codex: "setup.openai-signin" };

const make = id => ({
  id,
  validate(a) { return Object.keys(a ?? {}).length ? ["no argument expected"] : []; },
  probe() { return { installed: !!programPath("openclaw") }; },
  plan(a, probe) {
    const c = COMMANDS[id], command = shown("openclaw", c.args);
    return {
      summary: `Open a Terminal window that runs ${command}`,
      title: { en: `Connect OpenClaw to ${c.label}`, fr: `Brancher OpenClaw sur ${c.label}` },
      body: {
        en: `A Terminal window opens and runs ${command}. OpenClaw then uses ${c.label} as its default model. You answer OpenClaw's questions in that window.`,
        fr: `Une fenêtre Terminal s'ouvre et lance ${command}. OpenClaw prend ensuite ${c.label} comme modèle par défaut. Tu réponds aux questions d'OpenClaw dans cette fenêtre.`,
      },
      command,
      writes: ["OpenClaw's default model and its sign-in for this provider"],
      reversible: true,
      ...(probe?.installed ? {} : { blocked: { en: "OpenClaw is not installed on this machine.", fr: "OpenClaw n'est pas installé sur cette machine." } }),
    };
  },
  async run(a, { log }) {
    // OpenClaw refuses --set-default while its Gateway runs ("cannot be represented by models.authLogin ... stop the
    // Gateway ... and rerun this command offline", alta-run5 2026-12-05): stop it first, start it again after.
    return openInTerminal({ name: "openclaw", args: COMMANDS[id].args, before: [["gateway", "stop"]], after: [["gateway", "start"]], banner: `Alta: connect OpenClaw to ${COMMANDS[id].label}. Close this window when it is done.`, log });
  },
});

export default {
  ids: Object.keys(COMMANDS),
  byId: Object.fromEntries(Object.keys(COMMANDS).map(id => [id, make(id)])),
};

// Executor tablet.pair { device, code? }: pairs the player's tablet with Alta.
//
// - reMarkable: `rmapi` (ddvk fork) pairs with a one-time code from https://my.remarkable.com/device/desktop/connect.
//   The workflow's own rule (modules/remarkable/plugins/remarkable/skills/remarkable/SKILL.md, "Pairing"): run rmapi with
//   the code on its standard input. Way `page`: the code typed in the card reaches `rmapi ls /` by standard input only (never argv,
//   never the environment), the Buffer is zeroed after, and any echo of it in the output becomes •••. Way `terminal`:
//   without a code, a Terminal window runs `rmapi ls /` and rmapi asks the code itself. rmapi keeps its own token
//   (~/Library/Application Support/rmapi/rmapi.conf, never read here: only whether it exists).
// - iPad: nothing to pair (iCloud Drive): the step installs the workflow ipad (same as workflow.install).
// Needs rmapi (`installs: { pkg: "rmapi" }`). Undo: remove the device at my.remarkable.com. Proof: `module`.

import { existsSync } from "node:fs";
import { join } from "node:path";
import { bin } from "../lib/bins.mjs";
import { HOME } from "../lib/paths.mjs";
import { argsProblems } from "./args.mjs";
import { runProgram } from "./proc.mjs";
import { openInTerminal } from "./terminal.mjs";
import workflow from "./workflow-install.mjs";
import { freshConfig } from "../lib/signin-program.mjs";
import { core } from "../lib/core.mjs";

const { signinTool } = await core("runs/signin.ts");

const t = (en, fr) => ({ en, fr });
const LS = ["ls", "/"];

export const rmapi = () => { const p = bin("rmapi"); return p.includes("/") ? p : null; };
export const paired = () => [join(HOME, "Library", "Application Support", "rmapi", "rmapi.conf"), join(HOME, ".config", "rmapi", "rmapi.conf")].some(existsSync);

export default {
  id: "tablet.pair",
  validate(a) { return argsProblems("tablet.pair", a); },
  async probe(a) {
    if (a.device === "ipad") return { ipad: await workflow.probe({ id: "ipad" }) };
    return { installed: !!rmapi(), paired: paired() };
  },
  async plan(a, probe) {
    if (a.device === "ipad") {
      const card = await workflow.plan({ id: "ipad" }, probe.ipad);
      return { ...card, title: t("Link the iPad", "Relier l'iPad"), summary: "Install the iPad delivery (iCloud Drive)" };
    }
    const card = {
      summary: "Pair the reMarkable with a one-time code",
      title: t("Pair the reMarkable", "Appairer la reMarkable"),
      body: {
        en: "A one-time code from my.remarkable.com (Device, Desktop, Connect) goes here; left empty, it is typed in a Terminal window instead. rmapi keeps the pairing on this Mac; Alta keeps nothing.",
        fr: "Un code à usage unique de my.remarkable.com (Appareil, Ordinateur, Connecter) se tape ici ; laissé vide, il se tape dans une fenêtre Terminal. rmapi garde l'appairage sur ce Mac ; Alta ne garde rien.",
      },
      command: "rmapi ls /",
      writes: ["rmapi's own pairing on this Mac"],
      reversible: true,
      undo: { how: "command", command: "my.remarkable.com: remove the desktop app", text: t("This Mac is removed from the devices at my.remarkable.com.", "Ce Mac se retire des appareils sur my.remarkable.com.") },
      open: "https://my.remarkable.com/device/desktop/connect",
    };
    if (probe.paired) card.already = t("This Mac is already paired: a new code pairs it with that account instead.", "Ce Mac est déjà appairé : un nouveau code l'appaire avec ce compte-là à la place.");
    if (!probe.installed) {
      card.missing = { pkg: "rmapi", text: t("rmapi is not installed yet.", "rmapi n'est pas encore installé.") };
      card.blocked = t("Needs rmapi installed first.", "Demande d'abord rmapi installé.");
    }
    return card;
  },
  async run(a, ctx) {
    if (a.device === "ipad") return workflow.run({ id: "ipad" }, ctx);
    const { signal, log } = ctx;
    const p = rmapi();
    if (!p) return { ok: false, error: "rmapi is not installed" };
    const code = typeof ctx.secret === "function" ? ctx.secret("code") : null;
    if (paired() && !code?.length) return { ok: true, paired: true, already: true };
    if (!code || !code.length) {
      // Way terminal: rmapi asks the code itself; nothing passes through Alta.
      return openInTerminal({ name: "rmapi", args: LS, banner: "Alta: pair the reMarkable. The one-time code from my.remarkable.com goes here.", log });
    }
    const words = code.toString("utf8").trim();
    const next = freshConfig(signinTool("rmapi"));
    try {
      const r = await runProgram(p, LS, { env: next?.env, stdin: Buffer.from(words + "\n", "utf8"), signal, timeoutMs: 120_000, hide: [words], onLine: l => log?.(l) });
      const kept = next ? next.end({ ok: r.code === 0 }) : { ok: r.code === 0 };
      return kept.ok && paired() ? { ok: true, paired: true } : { ok: false, error: "the code was not accepted (a code works once, for a few minutes)" };
    } finally {
      code.fill(0);
    }
  },
};

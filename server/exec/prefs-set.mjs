// Executor prefs.set { tool, key, value }: one preference of a tool of Alta, with the engine's own command
// (engine/scripts/run/alta-prefs):
//
//   plan   alta-prefs get <tool>.<key>                              read only: the value now (kept for undo)
//   run    alta-prefs set <tool>.<key> <json> --why "<fixed words>"
//   undo   alta-prefs unset <tool>.<key> --why "<fixed words>"     back to the tool's default
//
// alta-prefs only accepts a key its tool declares under prefs in its chart (chart.json, package.module.prefs) (with a default of the same type):
// anything else is refused by the engine (exit 2), and the card says so instead of guessing. The value is never a
// secret (refused by the argument check); a value that reads as JSON (true, 5, ["a"]) is given as such, else as a
// JSON string. The overrides land in ~/.config/alta/prefs/<tool>.json (0600), the change log in ~/.local/share/<tool>.

import { bin } from "../lib/bins.mjs";
import { argsProblems } from "./args.mjs";
import { runProgram } from "./proc.mjs";
import { engineEnv } from "../lib/alta-os.mjs";

const t = (en, fr) => ({ en, fr });
const WHY = "set from Alta, by the owner";

export const program = () => { const p = bin("alta-prefs"); return p.includes("/") ? p : null; };
/** The JSON the engine gets: the value as JSON when it reads as JSON, else a JSON string. */
export function asJson(v) {
  try { JSON.parse(v); return v; } catch { return JSON.stringify(v); }
}

export default {
  id: "prefs.set",
  validate(a) { return argsProblems("prefs.set", a); },
  async probe(a) {
    const p = program();
    if (!p) return { installed: false };
    const r = await runProgram(p, ["get", `${a.tool}.${a.key}`], { timeoutMs: 20_000, env: await engineEnv() });
    return { installed: true, known: r.code === 0, current: r.code === 0 ? r.stdout.trim().slice(0, 500) : null };
  },
  plan(a, probe) {
    const card = {
      summary: `Set the preference ${a.tool}.${a.key}`,
      title: t("Save the preference", "Enregistrer la préférence"),
      body: { en: `Alta's ${a.tool} will use this from now on. The tool's default comes back with "Undo".`, fr: `${a.tool} d'Alta l'utilisera désormais. « Annuler » remet la valeur par défaut de l'outil.` },
      command: `alta-prefs set ${a.tool}.${a.key} <value> --why "${WHY}"`,
      writes: [`~/.config/alta/prefs/${a.tool}.json (the owner's preferences, mode 600)`],
      reversible: true,
      undo: { how: "auto", command: `alta-prefs unset ${a.tool}.${a.key}`, text: t("Puts the tool's default back.", "Remet la valeur par défaut de l'outil.") },
    };
    if (!probe?.installed) card.blocked = t("Alta's preferences command is not on this machine yet: the agents have to come in first.", "La commande des préférences d'Alta n'est pas encore sur cette machine : les agents doivent d'abord venir.");
    else if (!probe.known) card.blocked = t(`This version of Alta has no preference ${a.tool}.${a.key}.`, `Cette version d'Alta n'a pas de préférence ${a.tool}.${a.key}.`);
    return card;
  },
  async run(a, { signal, log }) {
    const p = program();
    if (!p) return { ok: false, error: "alta-prefs is not installed" };
    const r = await runProgram(p, ["set", `${a.tool}.${a.key}`, asJson(a.value), "--why", WHY], { signal, timeoutMs: 30_000, onLine: l => log?.(l), env: await engineEnv() });
    return r.code === 0 ? { ok: true } : { ok: false, error: r.code === 2 ? "this preference does not exist, or the value has the wrong type" : (r.stderrTail.at(-1) ?? "alta-prefs failed") };
  },
  /** @param {any} a @param {import("./proc.mjs").RunCtx} [ctx] */
  async undo(a, { signal } = {}) {
    const p = program();
    if (!p) return { ok: false, error: "alta-prefs is not installed" };
    const r = await runProgram(p, ["unset", `${a.tool}.${a.key}`, "--why", WHY], { signal, timeoutMs: 30_000, env: await engineEnv() });
    return r.code === 0 ? { ok: true } : { ok: false, error: r.stderrTail.at(-1) ?? "alta-prefs failed" };
  },
};

// Executor workflow.install { id }: installs one module (its chart modules/<id>/chart.json) with the engine's modules
// part: `alta-step modules apply --with <id> --json`. The engine installs what the module requires first (other
// modules, its packages), then its automations. The card is the part's own plan for that module
// (`alta-step modules plan --with <id>`, read only), with what the module brings in its chart's own words (title and
// summary, EN and FR). Needs the agents part applied first: the card says so (blocked).
// Proof: `module { id }` (the system map shows it running).

import { readFileSync } from "node:fs";
import { join } from "node:path";
import setupAlta from "./setup-alta.mjs";
import { argsProblems } from "./args.mjs";
import { ROOT } from "../lib/paths.mjs";
import { helpers } from "../runtimes/index.mjs";

const apply = setupAlta.byId["setup.alta-apply"];
const t = (en, fr) => ({ en, fr });

/** What a module brings, from its chart (summary, else title), in English and French; null when it has none. */
export function moduleWords(id) {
  let c;
  try { c = JSON.parse(readFileSync(join(ROOT, "modules", id, "chart.json"), "utf8")); } catch { return null; }
  const w = c?.summary ?? c?.title;
  if (!w) return null;
  return typeof w === "string" ? t(w, w) : t(w.en ?? w.fr, w.fr ?? w.en);
}

/** A module's chart as far as its card needs it: its name (title) and whether it keeps services running. */
function moduleFacts(id) {
  try {
    const c = JSON.parse(readFileSync(join(ROOT, "modules", id, "chart.json"), "utf8"));
    const name = c?.title?.en && c?.title?.fr ? c.title : null;
    return { name, services: Array.isArray(c?.services) && c.services.length > 0 };
  } catch { return { name: null, services: false }; }
}

const args = a => ({ part: "modules", with: a.id });

export default {
  id: "workflow.install",
  validate(a) { return argsProblems("workflow.install", a); },
  probe(a) { return apply.probe(args(a)); },
  async plan(a, probe) {
    const card = await apply.plan(args(a), probe);
    const w = moduleWords(a.id), f = moduleFacts(a.id);
    return {
      ...card,
      summary: `Install the module ${a.id}`,
      // The card is named by the module's own words (its chart's title), its id only when it has none.
      title: f.name ? t(`Install: ${f.name.en}`, `Installer : ${f.name.fr}`) : t(`Install the module ${a.id}`, `Installer le module ${a.id}`),
      body: w ? { en: `${w.en} ${card.body.en}`, fr: `${w.fr} ${card.body.fr}` } : card.body,
      writes: [f.services ? `the module ${a.id}, what it requires, and its services` : `the module ${a.id}, what it requires, and its automations`],
      // A module that keeps services running has no automation to turn off: the way back is Alta's uninstaller.
      undo: f.services
        ? { how: "command", command: "engine/uninstall.sh", text: t("The engine has no uninstall of a single module: Alta's uninstaller stops its services and removes everything.", "Le moteur ne désinstalle pas un module seul : le désinstalleur d'Alta arrête ses services et retire tout.") }
        : { how: "command", command: helpers().automationOff ?? "", text: t("The engine has no uninstall of a single module: its automations can be turned off, and Alta's uninstaller removes everything.", "Le moteur ne désinstalle pas un module seul : ses automatisations peuvent être éteintes, et le désinstalleur d'Alta retire tout.") },
    };
  },
  run(a, ctx) { return apply.run(args(a), ctx); },
};

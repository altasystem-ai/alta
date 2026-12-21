// Executor workflow.remove { id }: the inverse of workflow.install in a chart's removal (alta-chart §15). What a
// module's installer put on the machine goes to the archive (~/.local/share/archive/<date>/<id>/), never deleted:
//   - each entry of ~/.local/bin that is a link into a copy of the module (`…/modules/<id>/…`) or into the owner's
//     fillers of its hooks (`…/overlays/<id>/hooks/…`), dangling links included;
//   - each skill the module's chart lists (`skills[].slug`) in the main agent's workshop skills (the machine runtime's
//     helper `workshopSkills`, $ALTA_WORKSHOP_SKILLS when set), as its installer copied them.
// What it requires (packages, other modules) stays: another chart may use them. Nothing runs: this process moves the
// entries. Proof: the run's result.

import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, readlinkSync, renameSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { argsProblems } from "./args.mjs";
import { HOME, ROOT } from "../lib/paths.mjs";
import { helpers } from "../runtimes/index.mjs";

const t = (en, fr) => ({ en, fr });
const binDir = () => join(HOME, ".local/bin");
const skillsDir = () => process.env.ALTA_WORKSHOP_SKILLS || helpers().workshopSkills?.() || "";
const SLUG = /^[a-z0-9][a-z0-9-]{0,63}$/;

/** The module's chart, from the modules of this checkout; null when it has none. */
function chartOf(id) {
  try { return JSON.parse(readFileSync(join(ROOT, "modules", id, "chart.json"), "utf8")); } catch { return null; }
}

/** What the module left on the machine: `{ links: [name], skills: [slug] }`, read only. */
export function leftBy(id) {
  const mine = [`${sep}modules${sep}${id}${sep}`, `${sep}overlays${sep}${id}${sep}hooks${sep}`];
  const links = [];
  let names = [];
  try { names = readdirSync(binDir()).sort(); } catch { /* no ~/.local/bin */ }
  for (const n of names) {
    const p = join(binDir(), n);
    try {
      if (!lstatSync(p).isSymbolicLink()) continue;
      const to = resolve(binDir(), readlinkSync(p));
      if (mine.some(m => to.includes(m))) links.push(n);
    } catch { /* gone meanwhile */ }
  }
  const slugs = (chartOf(id)?.skills ?? []).map(s => s?.slug).filter(s => typeof s === "string" && SLUG.test(s));
  const skills = skillsDir() ? slugs.filter(s => existsSync(join(skillsDir(), s))) : [];
  return { links, skills };
}

export default {
  id: "workflow.remove",
  validate(a) { return argsProblems("workflow.remove", a); },
  async probe(a) { return leftBy(a.id); },
  plan(a, probe) {
    const name = chartOf(a.id)?.title;
    const en = name?.en ?? a.id, fr = name?.fr ?? name?.en ?? a.id;
    const { links = [], skills = [] } = probe ?? {};
    const none = !links.length && !skills.length;
    const what = { en: [links.length ? `${links.length} command(s) of ~/.local/bin (${links.join(", ")})` : "", skills.length ? `the skill(s) ${skills.join(", ")}` : ""].filter(Boolean).join(" and "),
      fr: [links.length ? `${links.length} commande(s) de ~/.local/bin (${links.join(", ")})` : "", skills.length ? `la ou les compétences ${skills.join(", ")}` : ""].filter(Boolean).join(" et ") };
    return {
      summary: `Take the module ${a.id} off this machine`,
      title: t(`Uninstall: ${en}`, `Désinstaller : ${fr}`),
      body: none
        ? t(`Nothing of ${en} is left on this machine.`, `Il ne reste rien de ${fr} sur cette machine.`)
        : t(`${what.en} go to the archive (~/.local/share/archive), nothing is deleted. What it requires stays: another chart may use it.`,
          `${what.fr} vont dans l'archive (~/.local/share/archive), rien n'est effacé. Ce dont il a besoin reste : un autre chart peut s'en servir.`),
      writes: none ? [] : [...links.map(n => `~/.local/bin/${n} (to the archive)`), ...skills.map(s => `${skillsDir().replace(HOME, "~")}/${s} (to the archive)`)],
      reversible: false,
      undo: { how: "command", command: "", text: t("Adding the chart again installs the module again.", "Ajouter de nouveau le chart réinstalle le module.") },
    };
  },
  /** @param {any} a @param {import("./proc.mjs").RunCtx} [ctx] */
  async run(a, { log } = {}) {
    try {
      const { links, skills } = leftBy(a.id);
      const stamp = new Date().toISOString();
      const arch = join(HOME, ".local/share/archive", stamp.slice(0, 10), a.id);
      const suffix = stamp.slice(11, 19).replace(/:/g, "");
      if (links.length || skills.length) mkdirSync(join(arch, "skills"), { recursive: true });
      for (const n of links) { renameSync(join(binDir(), n), join(arch, `${n}.${suffix}`)); log?.(`archived ~/.local/bin/${n}`); }
      for (const s of skills) { renameSync(join(skillsDir(), s), join(arch, "skills", `${s}.${suffix}`)); log?.(`archived the skill ${s}`); }
      if (!links.length && !skills.length) log?.(`nothing of ${a.id} was left on this machine`);
      return { ok: true, archived: { links, skills } };
    } catch (e) { return { ok: false, error: String(e?.message ?? e).slice(0, 300) }; }
  },
};

// Executor workflow.remove { id }: the inverse of workflow.install in a chart's removal (alta-chart §15). What a
// module's installer put on the machine goes to the archive (~/.local/share/archive/<date>/<id>/), never deleted:
//   - each entry of ~/.local/bin that is a link into a copy of the module (`…/modules/<id>/…`) or into the owner's
//     fillers of its hooks (`…/overlays/<id>/hooks/…`), dangling links included;
//   - each skill the module's chart lists (`skills[].slug`) in the main agent's workshop skills (the machine runtime's
//     helper `workshopSkills`, $ALTA_WORKSHOP_SKILLS when set), as its installer copied them.
//   - its entry in the owner's MANIFEST.yaml (`modules.<id>`, the one its install wrote with the source
//     alta-system/workflows/<id>), committed alone when the file was clean, as the install does.
// Then the system map is collected again (`alta-map collect`), so a module just taken off no longer reads as running:
// adding the chart again right after installs it, instead of finding it there from the last collect.
// What it requires (packages, other modules) stays: another chart may use them. Proof: the run's result.

import { execFile } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, readlinkSync, renameSync, writeFileSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { argsProblems } from "./args.mjs";
import { HOME, ROOT } from "../lib/paths.mjs";
import { helpers } from "../runtimes/index.mjs";
import { bin, childEnv } from "../lib/bins.mjs";
import { renderValues } from "../lib/render-values.mjs";

const t = (en, fr) => ({ en, fr });
const binDir = () => join(HOME, ".local/bin");
const skillsDir = () => process.env.ALTA_WORKSHOP_SKILLS || helpers().workshopSkills?.() || "";
const SLUG = /^[a-z0-9][a-z0-9-]{0,63}$/;

/** The module's chart, from the modules of this checkout; null when it has none. */
function chartOf(id) {
  try { return JSON.parse(readFileSync(join(ROOT, "modules", id, "chart.json"), "utf8")); } catch { return null; }
}

const WORKFLOWS_REPO = "alta-system/workflows";
/** The owner's MANIFEST.yaml, or null (no OS repo on this machine). */
function manifestFile() {
  const repo = process.env.ALTA_OS_REPO || /** @type {any} */ (renderValues()).os_repo;
  const f = repo ? join(repo, "MANIFEST.yaml") : null;
  return f && existsSync(f) ? f : null;
}
/** The text of `modules.<id>` its install wrote (`source: alta-system/workflows/<id>`) and where it is, or null. */
function manifestEntry(text, id) {
  const m = new RegExp(`(?:^|\\n)(  ${id}:[ \\t]*(?:#.*)?\\n(?:(?: {4}.*|[ \\t]*)\\n)*)`).exec(text);
  if (!m) return null;
  const src = /^ {4}source:\s*"?([^"\n#]+?)"?\s*(?:#.*)?$/m.exec(m[1]);
  return src?.[1].trim() === `${WORKFLOWS_REPO}/${id}` ? { start: m.index + m[0].length - m[1].length, text: m[1] } : null;
}
const run = (cmd, argv, opts = {}) => new Promise(res => execFile(cmd, argv, { timeout: 180_000, env: childEnv(), ...opts }, (e, out, err) => res({ code: e ? (e.code ?? 1) : 0, out: String(out ?? ""), err: String(err ?? "") })));

/** What the module left on the machine: `{ links: [name], skills: [slug], manifest: boolean }`, read only. */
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
  const man = manifestFile();
  let manifest = false;
  try { manifest = !!(man && manifestEntry(readFileSync(man, "utf8"), id)); } catch { /* unreadable: left as is */ }
  return { links, skills, manifest };
}

/** Takes `modules.<id>` out of the owner's MANIFEST.yaml; commits it alone when the file was clean. True when it did. */
async function unlist(id, log) {
  const man = manifestFile();
  if (!man) return false;
  const text = readFileSync(man, "utf8"), e = manifestEntry(text, id);
  if (!e) return false;
  const repo = join(man, "..");
  const clean = (await run("git", ["-C", repo, "diff", "--quiet", "HEAD", "--", "MANIFEST.yaml"])).code === 0;
  writeFileSync(man, text.slice(0, e.start) + text.slice(e.start + e.text.length));
  log?.(`MANIFEST.yaml: modules.${id} taken out`);
  if (clean && (await run("git", ["-C", repo, "config", "user.email"])).code === 0) {
    const c = await run("git", ["-C", repo, "commit", "-q", "-m", `unselect workflow ${id} (chart removed)`, "--", "MANIFEST.yaml"]);
    if (c.code) log?.(`MANIFEST.yaml left uncommitted: ${c.err.trim().slice(-200)}`);
  }
  return true;
}

export default {
  id: "workflow.remove",
  validate(a) { return argsProblems("workflow.remove", a); },
  async probe(a) { return leftBy(a.id); },
  plan(a, probe) {
    const name = chartOf(a.id)?.title;
    const en = name?.en ?? a.id, fr = name?.fr ?? name?.en ?? a.id;
    const { links = [], skills = [], manifest = false } = probe ?? {};
    const none = !links.length && !skills.length && !manifest;
    const what = { en: [links.length ? `${links.length} command(s) of ~/.local/bin (${links.join(", ")})` : "", skills.length ? `the skill(s) ${skills.join(", ")}` : ""].filter(Boolean).join(" and "),
      fr: [links.length ? `${links.length} commande(s) de ~/.local/bin (${links.join(", ")})` : "", skills.length ? `la ou les compétences ${skills.join(", ")}` : ""].filter(Boolean).join(" et ") };
    const archived = what.en ? t(`${what.en} go to the archive (~/.local/share/archive), nothing is deleted.`, `${what.fr} vont dans l'archive (~/.local/share/archive), rien n'est effacé.`) : null;
    const listed = manifest ? t("Its line in MANIFEST.yaml is taken out.", "Sa ligne de MANIFEST.yaml est retirée.") : null;
    return {
      summary: `Take the module ${a.id} off this machine`,
      title: t(`Uninstall: ${en}`, `Désinstaller : ${fr}`),
      body: none
        ? t(`Nothing of ${en} is left on this machine.`, `Il ne reste rien de ${fr} sur cette machine.`)
        : t([archived?.en, listed?.en, "What it requires stays: another chart may use it."].filter(Boolean).join(" "),
          [archived?.fr, listed?.fr, "Ce dont il a besoin reste : un autre chart peut s'en servir."].filter(Boolean).join(" ")),
      writes: none ? [] : [...links.map(n => `~/.local/bin/${n} (to the archive)`), ...skills.map(s => `${skillsDir().replace(HOME, "~")}/${s} (to the archive)`), ...(manifest ? [`MANIFEST.yaml: modules.${a.id} (taken out)`] : [])],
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
      const manifest = await unlist(a.id, log);
      if (!links.length && !skills.length && !manifest) log?.(`nothing of ${a.id} was left on this machine`);
      // The system map again, so the module no longer reads as running (a missing alta-map: the next collect does it).
      const map = bin("alta-map");
      if (map.includes("/")) {
        const r = await run(map, ["collect"]);
        log?.(r.code ? `alta-map collect exited ${r.code}: ${(r.err || r.out).trim().slice(-200)}` : "the system map is collected again");
      }
      return { ok: true, archived: { links, skills }, manifest };
    } catch (e) { return { ok: false, error: String(e?.message ?? e).slice(0, 300) }; }
  },
};

// Executor workflow.remove { id }: the inverse of workflow.install in a chart's removal (alta-chart §15). What a
// module's installer put on the machine goes to the archive (~/.local/share/archive/<date>/<id>/), never deleted:
//   - each entry of ~/.local/bin that is a link into a copy of the module (`…/modules/<id>/…`), dangling links included;
//   - the links its installer made to the owner's fillers of its hooks: into `…/overlays/<id>/hooks/…`, and named by a
//     hook of the owner's overlays/<id>/hooks.json. Any other command of the owner there is not the module's: it stays;
//   - each skill the module's chart lists (`skills[].slug`) in the main agent's workshop skills (the machine runtime's
//     helper `workshopSkills`, $ALTA_WORKSHOP_SKILLS when set), as its installer copied them.
//   - its entry in the owner's MANIFEST.yaml (`modules.<id>`, the one its install wrote with the source
//     alta-system/workflows/<id>), committed alone when the file was clean, as the install does.
//   - each service the module's chart owns (`services[]`, alta-chart §9) that has its file here: it is stopped
//     (macOS `launchctl bootout gui/<uid>/<label>`, Linux `systemctl --user disable --now <unit>`), and its file
//     (~/Library/LaunchAgents/<label>.plist, ~/.config/systemd/user/<unit>.service) goes to the archive. One that still
//     runs after it was told to stop fails the run, its file and the rest of the module left in place: played again, it
//     goes on from there.
// Then the system map is collected again (`alta-map collect`), so a module just taken off no longer reads as running:
// adding the chart again right after installs it, instead of finding it there from the last collect.
// What it requires (packages, other modules) stays: another chart may use them. Proof: the run's result.

import { execFile } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, readlinkSync, renameSync, writeFileSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { platform, userInfo } from "node:os";
import { argsProblems } from "./args.mjs";
import { HOME } from "../lib/paths.mjs";
import { moduleChart } from "../lib/module-files.mjs";
import { helpers } from "../runtimes/index.mjs";
import { bin, childEnv } from "../lib/bins.mjs";
import { renderValues } from "../lib/render-values.mjs";

const t = (en, fr) => ({ en, fr });
const binDir = () => join(HOME, ".local/bin");
const skillsDir = () => process.env.ALTA_WORKSHOP_SKILLS || helpers().workshopSkills?.() || "";
const SLUG = /^[a-z0-9][a-z0-9-]{0,63}$/;
const LABEL = /^[A-Za-z0-9][A-Za-z0-9._@-]{0,120}$/;
const uid = () => { try { return userInfo().uid; } catch { return process.getuid?.() ?? 501; } };

/** A service of the chart on this system: its label, its file, the command that stops it and the one that exits 0 while it runs; null when it has none here. */
function serviceHere(s, os = platform()) {
  const label = os === "darwin" ? s?.label?.macos : os === "linux" ? s?.label?.linux : undefined;
  if (typeof label !== "string" || !LABEL.test(label)) return null;
  if (os === "darwin") return { label, file: join(HOME, "Library/LaunchAgents", `${label}.plist`), stop: ["launchctl", ["bootout", `gui/${uid()}/${label}`]], runs: ["launchctl", ["print", `gui/${uid()}/${label}`]] };
  const unit = label.endsWith(".service") ? label : `${label}.service`;
  return { label, file: join(HOME, ".config/systemd/user", unit), stop: ["systemctl", ["--user", "disable", "--now", unit]], runs: ["systemctl", ["--user", "is-active", unit]] };
}
/** The services of the module's chart whose file is on this machine. */
const servicesLeft = id => (chartOf(id)?.services ?? []).map(s => serviceHere(s)).filter(s => s && existsSync(s.file));

/** The module's chart: the version installed, else the one the catalog reads; null when there is none. */
const chartOf = moduleChart;

const WORKFLOWS_REPO = "alta-system/workflows";
/** The owner's OS repo, or undefined. */
const ownerRepo = () => process.env.ALTA_OS_REPO || /** @type {any} */ (renderValues()).os_repo;
/** The owner's MANIFEST.yaml, or null (no OS repo on this machine). */
function manifestFile() {
  const repo = ownerRepo();
  const f = repo ? join(repo, "MANIFEST.yaml") : null;
  return f && existsSync(f) ? f : null;
}
/** The text of `modules.<id>` its install wrote (`source: alta-system/workflows/<id>`) and where it is, or null. */
function manifestEntry(text, id) {
  const m = new RegExp(`(?:^|\\n)(  ${id}:[ \\t]*(?:#.*)?(?:\\n|$)(?:(?: {4}.*|[ \\t]*)(?:\\n|$))*)`).exec(text);
  if (!m) return null;
  const src = /^ {4}source:\s*"?([^"\n#]+?)"?\s*(?:#.*)?$/m.exec(m[1]);
  return src?.[1].trim() === `${WORKFLOWS_REPO}/${id}` ? { start: m.index + m[0].length - m[1].length, text: m[1] } : null;
}
const run = (cmd, argv, opts = {}) => new Promise(res => execFile(cmd, argv, { timeout: 180_000, env: childEnv(), ...opts }, (e, out, err) => res({ code: e ? (e.code ?? 1) : 0, out: String(out ?? ""), err: String(err ?? "") })));

/** Whether a service told to stop still runs: launchd lets go of one a moment after it answered, so it is asked for 5 s. */
async function stillRuns(s) {
  for (let i = 0; ; i++) {
    if ((await run(bin(s.runs[0]), s.runs[1])).code !== 0) return false;
    if (i === 20) return true;
    await new Promise(ok => setTimeout(ok, 250));
  }
}

/** The names of the owner's fillers its install links: the command of each hook of overlays/<id>/hooks.json. */
function fillersOf(id) {
  const repo = ownerRepo();
  try {
    const hooks = JSON.parse(readFileSync(join(repo ?? "", "overlays", id, "hooks.json"), "utf8")).hooks ?? {};
    return new Set(Object.values(hooks).map(h => Array.isArray(h?.command) ? h.command[0] : undefined).filter(n => typeof n === "string"));
  } catch { return new Set(); /* no OS repo, no registry or an unreadable one: its install linked none */ }
}

/** What the module left on the machine: `{ links: [name], skills: [slug], manifest: boolean, services: [label] }`, read only. */
export function leftBy(id) {
  const module = `${sep}modules${sep}${id}${sep}`, hooks = `${sep}overlays${sep}${id}${sep}hooks${sep}`, fillers = fillersOf(id);
  const links = [];
  let names = [];
  try { names = readdirSync(binDir()).sort(); } catch { /* no ~/.local/bin */ }
  for (const n of names) {
    const p = join(binDir(), n);
    try {
      if (!lstatSync(p).isSymbolicLink()) continue;
      const to = resolve(binDir(), readlinkSync(p));
      if (to.includes(module) || (to.includes(hooks) && fillers.has(n))) links.push(n);
    } catch { /* gone meanwhile */ }
  }
  const slugs = (chartOf(id)?.skills ?? []).map(s => s?.slug).filter(s => typeof s === "string" && SLUG.test(s));
  const skills = skillsDir() ? slugs.filter(s => existsSync(join(skillsDir(), s))) : [];
  const man = manifestFile();
  let manifest = false;
  try { manifest = !!(man && manifestEntry(readFileSync(man, "utf8"), id)); } catch { /* unreadable: left as is */ }
  return { links, skills, manifest, services: servicesLeft(id).map(s => s.label) };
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
    const { links = [], skills = [], manifest = false, services = [] } = probe ?? {};
    const none = !links.length && !skills.length && !manifest && !services.length;
    const what = { en: [links.length ? `${links.length} command(s) of ~/.local/bin (${links.join(", ")})` : "", skills.length ? `the skill(s) ${skills.join(", ")}` : ""].filter(Boolean).join(" and "),
      fr: [links.length ? `${links.length} commande(s) de ~/.local/bin (${links.join(", ")})` : "", skills.length ? `la ou les compétences ${skills.join(", ")}` : ""].filter(Boolean).join(" et ") };
    const archived = what.en ? t(`${what.en} go to the archive (~/.local/share/archive), nothing is deleted.`, `${what.fr} vont dans l'archive (~/.local/share/archive), rien n'est effacé.`) : null;
    const listed = manifest ? t("Its line in MANIFEST.yaml is taken out.", "Sa ligne de MANIFEST.yaml est retirée.") : null;
    const stopped = services.length ? t(`Its service ${services.join(", ")} stops, and its file goes to the archive.`, `Son service ${services.join(", ")} s'arrête, et son fichier va dans l'archive.`) : null;
    return {
      summary: `Take the module ${a.id} off this machine`,
      title: t(`Uninstall: ${en}`, `Désinstaller : ${fr}`),
      body: none
        ? t(`Nothing of ${en} is left on this machine.`, `Il ne reste rien de ${fr} sur cette machine.`)
        : t([stopped?.en, archived?.en, listed?.en, "What it requires stays: another chart may use it."].filter(Boolean).join(" "),
          [stopped?.fr, archived?.fr, listed?.fr, "Ce dont il a besoin reste : un autre chart peut s'en servir."].filter(Boolean).join(" ")),
      writes: none ? [] : [...links.map(n => `~/.local/bin/${n} (to the archive)`), ...skills.map(s => `${skillsDir().replace(HOME, "~")}/${s} (to the archive)`), ...(manifest ? [`MANIFEST.yaml: modules.${a.id} (taken out)`] : []), ...services.map(l => `the service ${l} (stopped, its file to the archive)`)],
      reversible: false,
      undo: { how: "command", command: "", text: t("Adding the chart again installs the module again.", "Ajouter de nouveau le chart réinstalle le module.") },
    };
  },
  /** @param {any} a @param {import("./proc.mjs").RunCtx} [ctx] */
  async run(a, { log } = {}) {
    try {
      const { links, skills } = leftBy(a.id);
      const services = servicesLeft(a.id);
      const stamp = new Date().toISOString();
      const arch = join(HOME, ".local/share/archive", stamp.slice(0, 10), a.id);
      const suffix = stamp.slice(11, 19).replace(/:/g, "");
      if (links.length || skills.length || services.length) mkdirSync(join(arch, "skills"), { recursive: true });
      // Its services first: a running one would keep the commands taken away below.
      for (const s of services) {
        const r = await run(bin(s.stop[0]), s.stop[1]);
        log?.(r.code ? `${s.stop[0]} ${s.stop[1][0]} ${s.label} exited ${r.code}: ${(r.err || r.out).trim().slice(-200)}` : `stopped the service ${s.label}`);
        if (r.code && await stillRuns(s)) return { ok: false, error: `the service ${s.label} did not stop (${s.stop[0]} exited ${r.code}): its file stays, and so does the rest of the module` };
        renameSync(s.file, join(arch, `${s.file.split("/").pop()}.${suffix}`)); log?.(`archived ${s.file.replace(HOME, "~")}`);
      }
      for (const n of links) { renameSync(join(binDir(), n), join(arch, `${n}.${suffix}`)); log?.(`archived ~/.local/bin/${n}`); }
      for (const s of skills) { renameSync(join(skillsDir(), s), join(arch, "skills", `${s}.${suffix}`)); log?.(`archived the skill ${s}`); }
      const manifest = await unlist(a.id, log);
      if (!links.length && !skills.length && !manifest && !services.length) log?.(`nothing of ${a.id} was left on this machine`);
      // The system map again, so the module no longer reads as running (a missing alta-map: the next collect does it).
      const map = bin("alta-map");
      if (map.includes("/")) {
        const r = await run(map, ["collect"]);
        log?.(r.code ? `alta-map collect exited ${r.code}: ${(r.err || r.out).trim().slice(-200)}` : "the system map is collected again");
      }
      return { ok: true, archived: { links, skills, services: services.map(s => s.label) }, manifest };
    } catch (e) { return { ok: false, error: String(e?.message ?? e).slice(0, 300) }; }
  },
};

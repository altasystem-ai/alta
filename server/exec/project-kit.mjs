// Executor project.kit { kit, minds?, chart?, space, project } (RFC 0029 §4): installs a kit of the closed list
// (core/projects/kits.ts) into a project's folder, under its plan card, capability install.
//
//   1. fetch     the kit's pinned commit, once, into ~/.local/share/alta/kits/<kit>/<commit>/ (server/projects/kits.mjs)
//   2. install   the kit's installer, constant argv, in the project's folder: it never replaces a file the project
//                changed and deletes nothing; then `git -C <folder> config core.hooksPath <the kit's hooks>`, a local
//                setting of that repository only, when the kit has hooks
//   3. seed      the kit's tool list gets the tools of the bound minds (`minds`: providers, resolved by the plan), only
//                while it is still the kit's template byte for byte; after that the file is the project's own
//   4. generate  the kit's adapter, then its check
//
// A program of the kit that fails: the run's `error` is its own first `ERROR` line and the files it lists after it (the
// adapter prints them on standard output), each shown relative to the project's folder, never a path outside it;
// `message` says it in English and French (kitFailure).
//
// Nothing to undo (`undo: none`): the team's files stay in the folder, they are the project's history. The folder is
// named on the card by the project's title, never by its path. Proof: the check `project-kit { kit }`.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, sep } from "node:path";
import { bin } from "../lib/bins.mjs";
import { projectOf } from "../spaces/store.mjs";
import { fetchKit, kitDir, kitFetched, kitGenerated, kitMarker, kitOf, K, projectFile } from "../projects/kits.mjs";
import { cleanLine, runProgram } from "./proc.mjs";

const say = (en, fr) => ({ en, fr });
const ARGS = ["kit", "minds", "chart", "space", "project"];
const providersOf = a => (typeof a?.minds === "string" && a.minds ? a.minds.split(",") : []);
const projectOfArgs = a => projectOf(a?.space ?? "default", a?.project);

/** The tool list to write, or null when it is the project's own already (no longer the template) or nothing changes. */
export function seededTools(kit, path, dir, providers) {
  if (!kit.toolList || !providers.length) return null;
  const file = projectFile(path, kit.toolList.file);
  const template = join(dir, kit.toolList.template);
  if (!file || !existsSync(template)) return null;
  const now = readFileSync(file);
  if (!now.equals(readFileSync(template))) return null;
  let doc;
  try { doc = JSON.parse(now.toString("utf8")); } catch { return null; }
  const tools = K.kitTools(kit, providers);
  if (!tools.length || JSON.stringify(doc.tools) === JSON.stringify(tools)) return null;
  return { file, text: JSON.stringify({ ...doc, tools }, null, 2) + "\n", tools };
}

const MAX_FILES = 5;
/** A line of a kit's program as the owner may read it: the project's folder taken out, any other absolute path hidden. */
function shown(line, path) {
  let s = String(line).split(path + sep).join("").split(path).join(".");
  s = s.replace(/(^|[\s"'(=:])(?:~\/|\/)[^\s"',)]*/g, "$1…");
  return cleanLine(s);
}

/**
 * Why a program of the kit failed, from what it printed (`r`: runProgram's answer): its first `ERROR` line (standard
 * output first, where the kit's adapter prints it, then standard error), the indented lines after it (the files it
 * names, at most 5), else the last line of standard error. `{ error, message: { en, fr } }`; `what` names the program.
 */
export function kitFailure(r, path, title, what) {
  const raw = String(r?.stdout ?? "").split(/\r?\n/);
  const out = raw.map(l => ({ indented: /^\s+\S/.test(l), text: shown(l, path) }));
  const err = (r?.stderrTail ?? []).map(l => ({ indented: false, text: shown(l, path) }));
  const lines = [...out, ...err];
  const at = lines.findIndex(l => l.text && /^ERROR\b:?/i.test(l.text));
  let msg = null, files = [];
  if (at >= 0) {
    msg = lines[at].text.replace(/^ERROR\b:?\s*/i, "") || null;
    for (let i = at + 1; i < lines.length && lines[i].indented; i++) if (lines[i].text) files.push(lines[i].text);
  }
  msg ??= err.map(l => l.text).filter(Boolean).at(-1) ?? null;
  const more = files.length > MAX_FILES ? files.length - MAX_FILES : 0;
  files = files.slice(0, MAX_FILES);
  const list = files.length ? `${files.join(", ")}${more ? ` (+${more})` : ""}` : "";
  const ended = r?.timedOut ? "took too long" : `ended with ${r?.code}`;
  const error = `${what.en}: ${msg ?? ended}${list ? ` (${list})` : ""}`.slice(0, 300);
  const message = files.length && at >= 0
    ? say(`Files of ${title} not written by the team are in the way: ${list}. Nothing was replaced. Move their content into the team's sources (agents-structure/), set them aside, then run the install again.`,
      `Des fichiers de ${title} qui ne viennent pas de l'équipe bloquent : ${list}. Rien n'a été remplacé. Reporter leur contenu dans les sources de l'équipe (agents-structure/), les mettre de côté, puis relancer l'installation.`)
    : say(`${what.en.charAt(0).toUpperCase()}${what.en.slice(1)} failed in ${title}${msg ? `: ${msg}` : ` (${ended})`}.`,
      `${what.fr.charAt(0).toUpperCase()}${what.fr.slice(1)} a échoué dans ${title}${msg ? ` : ${msg}` : ` (${r?.timedOut ? "trop long" : `code ${r?.code}`})`}.`);
  return { error, message: { en: message.en.slice(0, 500), fr: message.fr.slice(0, 500) } };
}
const INSTALLER = say("the kit's installer", "l'installateur du kit");
const ADAPTER = say("the kit's adapter", "la génération des fichiers de l'équipe");
const CHECK = say("the kit's check", "la vérification du kit");

export default {
  id: "project.kit",
  // The project it installs in: its run holds that project besides the machine (RFC 0033), so the team of the project
  // does not work while its kit changes.
  where: a => ({ space: a?.space ?? "default", project: a?.project }),
  validate(a) {
    const p = Object.keys(a ?? {}).filter(k => !ARGS.includes(k)).map(k => `unknown argument ${k}`);
    if (!kitOf(a?.kit)) p.push(`kit: one of ${K.KIT_IDS.join(", ")}`);
    if (typeof a?.project !== "string") p.push("project: the project the kit is installed in");
    else if (!projectOfArgs(a)) p.push(`project: no project ${a.project} in the space ${a.space ?? "default"}`);
    return p;
  },
  async probe(a) {
    const kit = kitOf(a.kit), proj = projectOfArgs(a);
    const marker = proj && existsSync(proj.path) ? kitMarker(proj.path, kit) : null;
    // There: installed and generated (a marker alone is an install whose generation was refused: it runs again).
    const there = !!marker && kitGenerated(proj.path, kit);
    return { fetched: kitFetched(kit), there, ...(marker ? { version: marker.version } : {}), folder: !!proj && existsSync(proj.path) };
  },
  plan(a, probe) {
    const kit = kitOf(a.kit), proj = projectOfArgs(a);
    const t = proj?.title ?? a.project;
    const what = [
      say(`${kit.adds.agents} agents`, `${kit.adds.agents} agents`),
      ...(kit.adds.skills ? [say("their skills", "leurs compétences")] : []),
      ...(kit.adds.precommit ? [say("a check before each commit", "une vérification avant chaque commit")] : []),
    ];
    const list = l => what.map(x => x[l]).join(", ");
    const tools = K.kitTools(kit, providersOf(a));
    return {
      summary: `Install ${kit.title.en} ${kit.version} in the project ${t}`,
      title: say(`Install the ${kit.title.en.toLowerCase()} in ${t}`, `Installer l'${kit.title.fr.charAt(0).toLowerCase()}${kit.title.fr.slice(1)} dans ${t}`),
      body: say(
        `Installs the ${kit.title.en.toLowerCase()} in ${t}: ${list("en")}. Nothing already changed in the folder is replaced. Version ${kit.version}, from its pinned source.`,
        `Installe l'${kit.title.fr.charAt(0).toLowerCase()}${kit.title.fr.slice(1)} dans ${t} : ${list("fr")}. Rien de ce qui a déjà été modifié dans le dossier n'est remplacé. Version ${kit.version}, depuis sa source figée.`),
      command: `${K.kitArgv(kit.install, { kit: `<${a.kit} ${kit.version}>`, path: `<${t}>` }).join(" ")}`,
      writes: [
        say(`the team's files, in the folder of ${t}`, `les fichiers de l'équipe, dans le dossier de ${t}`),
        ...(kit.hooks ? [say(`the git hooks setting of ${t} (its own repository only)`, `le réglage des hooks git de ${t} (son dépôt seulement)`)] : []),
        ...(probe?.fetched ? [] : [say(`the kit's files, once, in Alta's own folder`, `les fichiers du kit, une fois, dans le dossier d'Alta`)]),
      ],
      items: [...what, ...(tools.length ? [say(`the team's tools: ${tools.join(", ")}`, `les outils de l'équipe : ${tools.join(", ")}`)] : [])].map(name => ({ name })),
      ...(probe?.there ? { already: say(`The team is already in ${t} (version ${probe.version}): it is brought up to date, and what the project changed is kept.`, `L'équipe est déjà dans ${t} (version ${probe.version}) : elle est mise à jour, et ce que le projet a changé est gardé.`) } : {}),
    };
  },
  /** @param {any} a @param {import("./proc.mjs").RunCtx} [ctx] */
  async run(a, { signal, log } = {}) {
    const kit = kitOf(a.kit), proj = projectOfArgs(a);
    if (!proj) return { ok: false, error: `no project ${String(a.project)} in ${a.space ?? "default"}` };
    if (!existsSync(join(proj.path, ".git"))) return { ok: false, error: `the folder of ${proj.title} is no longer a git work tree` };
    const f = await fetchKit(kit, { signal, log });
    if (!f.ok) return { ok: false, error: f.error };
    const dir = kitDir(kit);
    const [prog, ...args] = K.kitArgv(kit.install, { kit: dir, path: proj.path });
    log?.(`installing ${a.kit} ${kit.version} in ${proj.id}`);
    let r = await runProgram(bin(prog), args, { cwd: proj.path, signal, timeoutMs: 10 * 60 * 1000 });
    if (r.code !== 0) return { ok: false, ...kitFailure(r, proj.path, proj.title, INSTALLER) };
    if (kit.hooks && existsSync(join(proj.path, kit.hooks))) {
      r = await runProgram(bin("git"), ["-C", proj.path, "config", "core.hooksPath", kit.hooks], { signal, timeoutMs: 30000 });
      if (r.code !== 0) return { ok: false, error: r.stderrTail.at(-1) ?? "the hooks path could not be set" };
    }
    const seed = seededTools(kit, proj.path, dir, providersOf(a));
    if (seed) { writeFileSync(seed.file, seed.text); log?.(`tools of the team: ${seed.tools.join(", ")}`); }
    if (kit.generate) {
      const [g, ...ga] = kit.generate;
      r = await runProgram(bin(g), ga, { cwd: proj.path, signal, timeoutMs: 5 * 60 * 1000 });
      if (r.code !== 0) return { ok: false, ...kitFailure(r, proj.path, proj.title, ADAPTER) };
    }
    const [c, ...ca] = kit.check;
    r = await runProgram(bin(c), ca, { cwd: proj.path, signal, timeoutMs: 120000 });
    if (r.code !== 0) return { ok: false, ...kitFailure(r, proj.path, proj.title, CHECK) };
    return { ok: true, kit: a.kit, version: kitMarker(proj.path, kit)?.version ?? kit.version, ...(seed ? { tools: seed.tools } : {}) };
  },
};

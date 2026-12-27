// Executor module.download { id } (RFC 0072): runs the `download` script of a module (`package.scripts.<os>.download` of its
// chart, docs/standards/alta-chart-extensions-0.2.md §10), which brings the files the module needs and changes nothing else. It holds
// only that module, so it goes on beside an install; the module's own install step then finds the files there.
//
//   run     zsh <module>/<script>      its lines "downloading <what>: N%" move the run; a line "FAIL …" is why it stopped
//
// The script comes with the version of the module that is installed, else with the catalog's: the one workflow.install runs.

import { existsSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { bin } from "../lib/bins.mjs";
import { moduleChart, moduleFolder } from "../lib/module-files.mjs";
import { HOME } from "../lib/paths.mjs";
import { argsProblems } from "./args.mjs";
import { runProgram } from "./proc.mjs";

const t = (en, fr) => ({ en, fr });
const PERCENT = /^downloading .*?(\d{1,3})%$/;

/** The module's download script on this system, inside its folder; null when it has none. */
export function downloadScript(id, os) {
  const folder = moduleFolder(id), scripts = moduleChart(id)?.package?.scripts;
  const own = scripts?.[os] ?? scripts, name = own?.download;
  if (!folder || typeof name !== "string") return null;
  const file = resolve(folder, name);
  return file.startsWith(folder + sep) && existsSync(file) ? { folder, name, file } : null;
}

export default {
  id: "module.download",
  validate(a) { return argsProblems("module.download", a); },
  probe(a, env) { return { script: downloadScript(a.id, env.host.os)?.name ?? null }; },
  plan(a, probe) {
    const title = moduleChart(a.id)?.title, en = title?.en ?? a.id, fr = title?.fr ?? en;
    return {
      summary: `Download the files of the module ${a.id}`,
      title: t(`Download: ${en}`, `Télécharger : ${fr}`),
      body: t("Its files are downloaded and checked. Nothing is installed and no setting changes.", "Ses fichiers sont téléchargés et vérifiés. Rien n'est installé et aucun réglage ne change."),
      ...(probe?.script ? { command: join("modules", a.id, probe.script) } : { blocked: t("This module has nothing to download by itself.", "Ce module n'a rien à télécharger à part.") }),
      writes: [t("the module's files, in the home folder", "les fichiers du module, dans le dossier personnel")],
    };
  },
  /** @param {any} a @param {import("./proc.mjs").RunCtx} [ctx] */
  async run(a, { signal, log, progress, env } = {}) {
    const script = downloadScript(a.id, env?.host?.os);
    if (!script) return { ok: false, error: "this module has nothing to download by itself" };
    progress?.("download");
    let why;
    const r = await runProgram(bin("zsh"), [script.file], {
      signal, noStdin: true, timeoutMs: 3 * 60 * 60 * 1000, lines: "both", cwd: script.folder, env: { HOME },
      onLine: l => {
        const m = PERCENT.exec(l.trim());
        if (m) { progress?.("download", Math.min(100, Number(m[1]))); return; }
        if (/^FAIL /.test(l)) why = l.slice(5);
        log?.(l);
      },
    });
    return r.code === 0 ? { ok: true } : { ok: false, error: why ?? r.stderrTail.at(-1) ?? `the download ended with ${r.code}` };
  },
};

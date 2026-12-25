// Repair disk.clean (docs/standards/alta-chart-extensions-0.2.md §13, RFC 0074): the disk is almost full, so the engine's nightly
// cleanup runs now. It removes only what programs make again (old temporary files, package caches, build products, logs
// older than 30 days), and the engine's own veto (`guardian-act veto-delete`) looks at each path first. What it is not
// sure of becomes a proposal for the owner, as at night.
//
//   run   operator-act disk-clean --json      its own cap: three runs in 24 h
//
// Nothing to undo. Proof: the check `disk { minFreeGb }`.

import { bin } from "../lib/bins.mjs";
import { runProgram } from "./proc.mjs";

const say = (en, fr) => ({ en, fr });
const there = () => bin("operator-act").includes("/") && bin("guardian-act").includes("/");

export default {
  id: "disk.clean",
  validate: a => Object.keys(a ?? {}).map(k => `unknown argument ${k}`),
  probe: async () => ({ there: there() }),
  plan(_a, probe) {
    return {
      summary: "Free disk space",
      title: say("Free disk space", "Libérer de la place sur le disque"),
      body: say(
        "Old temporary files, package caches, build products and logs older than 30 days are removed: programs make them again. No document, backup, model or memory is touched. What is uncertain is asked first.",
        "Les vieux fichiers temporaires, les caches de paquets, les fichiers de compilation et les journaux de plus de 30 jours sont retirés : les programmes les refont. Aucun document, aucune sauvegarde, aucun modèle ni aucune mémoire n'est touché. Ce qui est incertain est demandé d'abord."),
      command: "operator-act disk-clean",
      writes: [say("temporary files, caches and old logs", "des fichiers temporaires, des caches et de vieux journaux")],
      ...(probe?.there ? {} : { blocked: say("The agents' part of Alta is not installed.", "La partie d'Alta qui installe les agents n'est pas en place.") }),
    };
  },
  /** @param {any} _a @param {import("./proc.mjs").RunCtx} [ctx] */
  async run(_a, { signal, log } = {}) {
    if (!there()) return { ok: false, error: "the engine's cleanup is not installed" };
    const r = await runProgram(bin("operator-act"), ["disk-clean", "--json"], { signal, timeoutMs: 30 * 60 * 1000, lines: "both" });
    log?.(r.code === 0 ? "the disk is cleaned" : "the cleanup failed");
    return r.code === 0 ? { ok: true } : { ok: false, error: `operator-act ended with ${r.code}` };
  },
};

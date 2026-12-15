// The verbs `detect`, `runtime.install` and `runtime.update` of the adapter openclaw (docs/standards/alta-runtime-0.1.md
// §3, §8), and the check `runtime { id, state }`.
//
//   detect    `openclaw --version` (the version), then `openclaw gateway status --require-rpc` (healthy: the Gateway
//             answers its RPC probe on the loopback; the engine's own test, engine/lib/alta_machine.py). Read only.
//   install   nothing to do when detect says present, in range and healthy (an existing machine moves to runtimes with
//             no step run). Otherwise the engine installs OpenClaw, its own steps only, through the executor
//             setup.alta-apply (server/exec/setup-alta.mjs): its cleaned report, no secret; its progress as the two
//             phases of runtime.install (core/runs/phases.ts): `program` (R5, R6), then `service` (R9).
//               alta-step machine apply --json --steps R5,R6        (R5 the OpenClaw app, macOS only; R6 its command line)
//               alta-step mind apply --json --steps R9              (then, only if the Gateway still does not answer:
//                                                                     the Gateway service; it needs no mind)
//             The onboarding (R7: `openclaw onboard --install-daemon`, which needs the bound mind and, for Claude or
//             Codex, a sign-in in a terminal) and the main agent (R8) are NOT run here: the verb's input carries no mind
//             binding. They stay the mind part's (setup.alta-apply part mind), as before.
//   update    the same steps: the engine's installer brings the program into range. The game never runs
//             `openclaw update` itself.
//   check     proofs `runtime { id, state: "installed" }` and `{ state: "alive" }`.
//
// Undo: the command shown on the card (Alta's own uninstaller); nothing is deleted by the game.

import setupAlta from "../../../server/exec/setup-alta.mjs";
import { core } from "../../../server/lib/core.mjs";
import { oc, program, say } from "../lib/oc.mjs";

const SV = await core("charts/semver.ts");
export const STEPS = "R5,R6";
export const GATEWAY_STEPS = "R9";
const VERSION = /(\d{4}\.\d{1,2}\.\d{1,3}(?:-[0-9A-Za-z.-]+)?)/;
const apply = () => setupAlta.byId["setup.alta-apply"];

/** What is on this machine: { present, version?, inRange?, healthy?, detail }. Never throws. */
export async function detect(manifest) {
  const p = program();
  if (!p.includes("/")) return { present: false, detail: "openclaw is not on this machine" };
  const v = await oc(["--version"], { timeout: 30000 });
  const version = v.ok ? VERSION.exec(v.out)?.[1] ?? null : null;
  if (!version) return { present: false, detail: "openclaw did not say its version" };
  let inRange = false;
  try { inRange = SV.satisfies(version, String(manifest?.runtime ?? "*")); } catch { /* not a version the range reads: out of range */ }
  const g = await oc(["gateway", "status", "--require-rpc"], { timeout: 60000 });
  return { present: true, version, inRange, healthy: g.ok,
    detail: `OpenClaw ${version}${inRange ? "" : `, outside ${manifest?.runtime}`}${g.ok ? ", the Gateway answers" : ", the Gateway does not answer"}` };
}

const ready = d => !!(d?.present && d.inRange && d.healthy);

/** The verb runtime.install or runtime.update, executor-shaped (validate, probe, plan, run, verify). */
export const make = (manifest, update) => {
  const id = update ? "runtime.update" : "runtime.install";
  const args = { part: "machine", steps: STEPS };
  return {
    id,
    validate(a) {
      const p = Object.keys(a ?? {}).filter(k => k !== "runtime").map(k => `unknown argument ${k}`);
      if (a?.runtime !== manifest.id) p.push(`runtime: ${manifest.id}`);
      return p;
    },
    async probe() { return { detect: await detect(manifest) }; },
    async plan(a, probe) {
      const d = probe?.detect ?? await detect(manifest);

      const base = {
        summary: `${update ? "Update" : "Install"} OpenClaw`,
        title: update ? say("Bring OpenClaw up to date", "Mettre OpenClaw à jour") : say("Install OpenClaw", "Installer OpenClaw"),
        command: ["alta-step", "machine", "apply", "--json", "--steps", STEPS].join(" ") + (d.present && d.inRange && !d.healthy ? `\nalta-step mind apply --json --steps ${GATEWAY_STEPS}` : ""),
        writes: [say("OpenClaw: the app and its command line", "OpenClaw : l'app et sa ligne de commande"),
          ...(d.present && d.inRange && !d.healthy ? [say("OpenClaw's Gateway service", "le service Gateway d'OpenClaw")] : [])],
        undo: { how: "command", command: "engine/uninstall.sh", text: say("Alta's own uninstaller removes what the install added; the game never deletes anything.", "Le désinstalleur d'Alta retire ce que l'installation a ajouté ; le jeu n'efface jamais rien.") },
      };
      if (ready(d)) {
        return { ...base, already: true, writes: [],
          body: say(`Nothing to do: OpenClaw ${d.version} is here and its Gateway answers.`, `Rien à faire : OpenClaw ${d.version} est là et sa Gateway répond.`) };
      }
      const card = /** @type {import("../../../server/exec/proc.mjs").PlanCard} */ (await apply().plan(args, apply().probe()));
      return { ...card, ...base, items: card.items,
        body: d.present
          ? say(`OpenClaw ${d.version} is here${d.inRange ? "" : `, outside ${manifest.runtime}`}${d.healthy ? "" : ", and its Gateway does not answer"}. The install engine puts it right.`,
            `OpenClaw ${d.version} est là${d.inRange ? "" : `, hors de ${manifest.runtime}`}${d.healthy ? "" : ", et sa Gateway ne répond pas"}. Le moteur d'installation remet ça d'aplomb.`)
          : say("OpenClaw is not on this machine yet: the install engine installs the app and its command line.", "OpenClaw n'est pas encore sur cette machine : le moteur d'installation installe l'app et sa ligne de commande."),
        ...(card.blocked ? { blocked: card.blocked } : {}) };
    },
    /**
     * @param {any} a
     * @param {import("../../lib/home.mjs").RunCtx} [ctx]
     */
    async run(a, { signal, log, progress } = {}) {
      const before = await detect(manifest);
      if (ready(before)) { log?.("nothing to do"); return { ok: true, changed: false, version: before.version }; }
      // The engine's phases of the machine part become the program's; its share of them, the program's share.
      const as = phase => (_p, within) => progress?.(phase, within);
      const r = await apply().apply(args, { signal, log, progress: as("program"), stdin: null });
      if (!r.ok) return { ok: false, error: r.error ?? "the install did not finish" };
      let after = await detect(manifest);
      if (after.present && after.inRange && !after.healthy) {
        progress?.("service");
        const g = await apply().apply({ part: "mind", steps: GATEWAY_STEPS }, { signal, log, progress: as("service"), stdin: null });
        if (!g.ok) log?.("the Gateway service was not set up: the mind part does it");
        after = await detect(manifest);
      }
      return after.present && after.inRange ? { ok: true, changed: true, version: after.version } : { ok: false, error: after.detail };
    },
    async verify() { return { ok: ready(await detect(manifest)) }; },
  };
};

/** The check `runtime { id, state }`: installed (present and in range) or alive (and its Gateway answers). */
export async function runtimeCheck(k, manifest, via = "") {
  const state = k.state ?? "installed";
  if (state !== "installed" && state !== "alive") return { status: "unverifiable", detail: `runtime: unknown state ${String(state)}` };
  const d = await detect(manifest);
  if (!d.present) return { status: "fail", detail: `OpenClaw is not installed${via}` };
  if (!d.inRange) return { status: "fail", detail: `OpenClaw ${d.version} is outside ${manifest.runtime}${via}` };
  if (state === "installed") return { status: "pass", detail: `OpenClaw ${d.version} is installed${via}` };
  return d.healthy ? { status: "pass", detail: `OpenClaw's Gateway answers${via}` } : { status: "fail", detail: `OpenClaw's Gateway does not answer${via}` };
}

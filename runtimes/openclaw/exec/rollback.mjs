// Repair runtime.rollback of OpenClaw (docs/standards/alta-chart-extensions-0.2.md §13, alta-runtime-0.1 §3.9): its Gateway does not
// answer since a new version, so OpenClaw goes back to the last version that worked (../lib/restore-point.mjs).
//
//   openclaw update status --json                               an update under way: nothing is done
//   openclaw update --tag <version> --dry-run --yes --json      OpenClaw says whether that version reads its data as it is
//   openclaw gateway stop --force
//   (only when it does not)                                     the config and databases of the copy, the current ones moved aside
//   openclaw update --tag <version> --yes --no-restart --json   OpenClaw's own way back: it checks and prepares the version
//   openclaw gateway start                                      then its RPC probe, until it answers
//
// An `openclaw` that no longer runs at all cannot do that: npm puts the version back where it was installed
// (`npm install --global --prefix <prefix> openclaw@<version>`). OpenClaw installed by its app is left to its app.
// A step that fails before the start puts the data back as it was and starts the Gateway again. The automatic updates
// of OpenClaw (off by default) are turned off after a return: the same version would come back.

import { bin } from "../../../server/lib/bins.mjs";
import { runProgram } from "../../../server/exec/proc.mjs";
import { answers, putBack, settle, swap, target, unfinished, version } from "../lib/restore-point.mjs";
import { oc, ocJson, say, why } from "../lib/oc.mjs";
import { RUNTIME_PROFILE } from "../../../server/lib/paths.mjs";

const MIN = 60 * 1000;
/** How long the Gateway may take to answer once started, and between two looks (the tests shorten them). */
export const WAIT = { startMs: 5 * MIN, everyMs: 5000 };
const NEEDS_DATA = "database-schema-preflight";

/** Is an update of OpenClaw under way? (A run it never closed is not: nothing written for half an hour.) */
async function updating(now = Date.now()) {
  const { json } = await ocJson(["update", "status", "--json"], { timeout: MIN });
  return [json?.activeRun, json?.lastRun].some(r => r?.status === "running" && now - Number(r.updatedAtMs) < 30 * MIN);
}

/** What a return would do: { point, current } or { why } (nothing to go back to). */
async function look() {
  const current = await version();
  const t = target(current, RUNTIME_PROFILE);
  return t.point ? { current, version: t.point.version, point: t.point } : { current, why: t.why };
}

/** Does OpenClaw accept to go back: { data: boolean } (does the version need the copy's data?), { broken } or { error }. */
async function preview(to) {
  const { json, err } = await ocJson(["update", "--tag", to, "--dry-run", "--yes", "--json"], { timeout: 3 * MIN });
  if (!json) return { broken: true, err };
  if (json.dryRun !== true) return { error: String(json.run?.origin?.nextAction ?? json.reason ?? "OpenClaw is not updated by its own command here").slice(0, 200) };
  const failures = Array.isArray(json.failures) ? json.failures : [];
  const other = failures.find(f => f?.reason !== NEEDS_DATA);
  return other ? { error: String(other.message ?? other.reason).split("\n")[0].slice(0, 200) } : { data: failures.length > 0 };
}

const wait = ms => new Promise(r => setTimeout(r, ms));
async function up() {
  for (const end = Date.now() + WAIT.startMs; ;) {
    if (await answers()) return true;
    if (Date.now() >= end) return false;
    await wait(WAIT.everyMs);
  }
}

export default {
  id: "runtime.rollback",
  validate: a => Object.keys(a ?? {}).map(k => `unknown argument ${k}`),
  probe: async () => { const { current, version: to, why: no } = await look(); return { current, ...(to ? { to } : {}), ...(no ? { why: no } : {}) }; },
  plan(_a, probe) {
    const to = probe?.to;
    return {
      summary: "Go back to the last version of OpenClaw that worked",
      title: say("Go back to the OpenClaw that worked", "Revenir à l'OpenClaw qui marchait"),
      body: to
        ? say(`OpenClaw${probe.current ? ` ${probe.current}` : ""} does not start. It goes back to ${to}, the last version that worked. If that version cannot read the current data, the copy made while it worked takes its place, and the current data is kept aside: what was said since the copy is no longer shown, and WhatsApp may have to be linked again.`,
          `OpenClaw${probe.current ? ` ${probe.current}` : ""} ne démarre pas. Il revient à ${to}, la dernière version qui marchait. Si cette version ne sait pas lire les données actuelles, la copie faite quand elle marchait les remplace, et les données actuelles sont gardées à part : ce qui s'est dit depuis la copie ne s'affiche plus, et WhatsApp peut demander une nouvelle liaison.`)
        : say("No version to go back to.", "Aucune version à laquelle revenir."),
      command: `openclaw gateway stop --force\nopenclaw update --tag ${to ?? "<version>"} --yes --no-restart\nopenclaw gateway start`,
      writes: [say("OpenClaw's version, and its data if that version needs it", "la version d'OpenClaw, et ses données si cette version l'exige")],
      ...(to ? {} : { blocked: say(`Not possible: ${probe?.why ?? "nothing is known"}.`, "Pas possible : aucune version précédente connue pour avoir marché.") }),
    };
  },
  /**
   * @param {any} _a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async run(_a, { signal, log } = {}) {
    const no = error => ({ ok: false, error });
    // A return that died half way: its data first goes back, whatever comes next.
    if (unfinished(RUNTIME_PROFILE)) {
      const s = await oc(["gateway", "stop", "--force"], { signal, timeout: 2 * MIN });
      if (!s.ok) return no("a return did not end, and OpenClaw's Gateway does not stop to undo it");
      putBack(RUNTIME_PROFILE);
      log?.("a return that did not end is undone");
    } else if (await answers()) return { ok: true, changed: false };
    const { current, point, why: none } = await look();
    if (!point) return no(none);
    if (await updating()) return no("an update of OpenClaw is under way");
    const p = await preview(point.version);
    if (p.error) return no(p.error);
    if (p.broken && !point.prefix) return no("the openclaw command does not run, and it was not installed with npm");

    const stop = await oc(["gateway", "stop", "--force"], { signal, timeout: 2 * MIN });
    log?.(`openclaw gateway stop: ${stop.ok ? "done" : `exit ${stop.code}`}`);
    if (!stop.ok && !p.broken) return no(`OpenClaw's Gateway did not stop: ${why(stop, `exit ${stop.code}`)}`);

    let aside = null, error = null;
    try {
      if (p.data || (p.broken && point.version !== current)) { aside = swap(point, RUNTIME_PROFILE); log?.("the data of the copy is in place, the current one is kept aside"); }
      if (p.broken) {
        const r = await runProgram(bin("npm"), ["install", "--global", "--prefix", point.prefix, `openclaw@${point.version}`, "--allow-scripts=openclaw", "--no-audit", "--no-fund"],
          { signal, timeoutMs: 20 * MIN, env: { NO_COLOR: "1" } });
        if (r.code !== 0) error = r.stderrTail?.at(-1) ?? `npm ended with ${r.code}`;
      } else {
        const r = await oc(["update", "--tag", point.version, "--yes", "--no-restart", "--json"], { signal, timeout: 30 * MIN });
        if (!r.ok) error = why(r, `openclaw update ended with ${r.code}`);
      }
    } catch (e) { error = String(e?.message ?? e); }
    if (error) {
      if (aside) putBack(RUNTIME_PROFILE);
      await oc(["gateway", "start"], { timeout: 2 * MIN });
      return no(`OpenClaw could not go back to ${point.version}, nothing changed: ${error}`.slice(0, 300));
    }
    settle(RUNTIME_PROFILE);

    await oc(["gateway", "start"], { signal, timeout: 2 * MIN });
    if (!(await up())) return no(`OpenClaw is back to ${point.version}, but its Gateway does not answer`);
    const now = await version();
    if (now !== point.version) return no(`OpenClaw says ${now ?? "nothing"} after a return to ${point.version}`);
    const auto = await oc(["config", "get", "update.auto.enabled"], { timeout: MIN });
    if (auto.ok && auto.out.trim() === "true") await oc(["config", "set", "update.auto.enabled", "false"], { timeout: MIN });
    log?.(`OpenClaw is back to ${point.version}`);
    return { ok: true, changed: true, version: point.version, ...(current ? { from: current } : {}), ...(aside ? { aside } : {}) };
  },
  verify: async () => ({ ok: await answers() }),
};

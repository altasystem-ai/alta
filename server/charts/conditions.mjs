// The conditions of a release's parts (docs/standards/alta-chart-extensions-0.2.md §14, `conditions["part-<id>"]`), written by
// the run engine as a part's install step runs (server/runs/index.mjs: `onStart`, `onEnd`):
//
//   the run starts                         Running
//   the run failed or was cancelled        Failed / ApplyFailed
//   the run ended well, a job goes on      Running, until the job ends (a late failure: Failed / JobFailed; a job the
//                                          server lost: Unknown / JobLost)
//   the run ended well, a window goes on   Running, while the program of the Terminal window it opened still runs (a
//                                          sign-in a person finishes there); a window never closed: Unknown
//   then the step's proof is read          pass: Ready; fail: Failed / ProofFails; unverifiable: Unknown
//                                          (a part with no proof: Unknown, a part is green only by its proof, §11)
//
// A run is a part's when it was planned from a part step (`part-<id>`, `part-bind-need-<id>`, `part-main`) of the
// install quest (or the rollback quest) of an installed chart, or of a quest whose `from` renders it (RFC 0003 §4).
// Nothing is stored for a need, a value or a sign-in step, nor for the release itself: those are derived from the
// release and the checks. Each write goes through the release-record writer (server/lib/releases.mjs), for the
// revision the run was planned for; then the machine's document is computed again (server/system/refresh.mjs).
// Never a value or an argument. A run that failed leaves why, as its result says it (scrubbed, one line): `detail`.

import { scopeOfRecord } from "../spaces/paths.mjs";
import { readFileSync } from "node:fs";
import { HOME, MAP } from "../lib/paths.mjs";
import { core } from "../lib/core.mjs";
import { installedChart } from "../lib/charts.mjs";
import { forgetAfterRemoval, removalDone, setPartCondition, setUndone } from "../lib/releases.mjs";
import { whenJobEnds } from "../lib/jobs.mjs";
import { windowOpen } from "../exec/terminal.mjs";
import { refreshSoon } from "../system/refresh.mjs";

const B = await core("charts/bindings.ts");
const CONDS = await core("charts/conditions.ts");
const FC = await core("charts/plan-uid.ts");

/**
 * The part a quest step installs, as a tag for the run engine: `{ chart, step, revision, check? }`, or null when the
 * step is not a part step of an installed chart. `quest` and `step` are the server's own (never sent by the page).
 */
export function partTag(quest, step) {
  const sid = String(step?.id ?? "");
  // A step of a chart's own remove quest: its run, ended well, is noted in the release being removed (`undoEnded`).
  const rm = FC.planUidOf(quest?.uid);
  // A project instance's scope word is `<space>@<project>` (server/spaces/paths.mjs).
  const scopeOf = q => (q?.project ? `${q.space}@${q.project}` : q?.space);
  if (rm?.what === "remove" && /^undo-[a-z0-9][a-z0-9-]{0,63}$/.test(sid) && step?.run) {
    const ic = installedChart(rm.chart, scopeOf(rm));
    return ic?.release.removing ? { undo: { chart: rm.chart, ...(rm.space ? { space: scopeOf(rm) } : {}), step: sid } } : null;
  }
  const retires = /^retire-[a-z0-9][a-z0-9-]{0,63}$/.test(sid);
  if (!(retires || CONDS.PART_CONDITION_KEY.test(sid)) || !step?.run) return null;
  // A chart's own install or rollback quest names its instance (`<branch>.<chart>.install`, or
  // `<branch>.<space>.<chart>.install` in a space other than default: core/charts/plan-uid.ts planUid); a quest
  // with `from` plays the instance of the machine scope or of default.
  const own = FC.planUidOf(quest?.uid);
  const fromChart = typeof quest?.from?.chart === "string" ? quest.from.chart : undefined;
  const chart = fromChart ?? (own && own.what !== "remove" ? own.chart : undefined);
  const space = fromChart ? undefined : scopeOf(own);
  const ic = chart && installedChart(chart, space);
  if (!ic || ic.release.removing || (space && scopeOfRecord(ic.release) !== space)) return null;
  // What an upgrade takes away: noted once it ran, else the next revision has it to take away still.
  if (retires) return { undo: { chart, ...(space ? { space } : {}), step: sid } };
  if (!B.withMainPart(ic.chart).some(p => CONDS.partConditionKey(String(p.id)) === sid)) return null;
  return { chart, ...(space ? { space } : {}), step: sid, revision: ic.release.revision ?? 1, ...(step.check ? { check: step.check } : {}) };
}

/** @param {any} tag @param {string} state @param {string} [reason] @param {string} [detail] */
const write = (tag, state, reason, detail) => {
  setPartCondition(tag.chart, tag.step, { state, reason, detail }, { revision: tag.revision, ...(tag.space ? { space: tag.space } : {}) });
  refreshSoon();
};

/** How long after the last step of a removal the server forgets the chart when no page did (ALTA_FORGET_AFTER_MS in tests). */
const FORGET_AFTER_MS = Number(process.env.ALTA_FORGET_AFTER_MS) || 30_000;

/** How often a window a part's run opened is looked at, and how long at most (ALTA_WINDOW_WAIT_MS in tests). */
const WINDOW_POLL_MS = 1000;
const WINDOW_WAIT_MS = Number(process.env.ALTA_WINDOW_WAIT_MS) || 30 * 60_000;

/** The system map as it is now (a `module` proof reads it), or null when there is none or it cannot be read. */
function systemMap() {
  try { return JSON.parse(readFileSync(MAP, "utf8")); } catch { return null; }
}

/**
 * A run of a step of a chart's removal, or of a step `retire-…` of an upgrade, ended: ended well, the release notes the
 * step (`chart { id, undone }` then passes).
 * @param {any} tag
 * @param {{ state?: string }} [end]
 */
export function undoEnded(tag, { state } = {}) {
  const u = tag?.undo;
  if (!u || state !== "ok") return null;
  const at = setUndone(u.chart, u.step, u.space ? { space: u.space } : {});
  // Its last step: the page that plays the removal forgets the chart once it has seen that step proven. A page left
  // before that (closed, or another page opened) forgets nothing: the server then forgets it a while later, so a
  // removal that ran to its end always ends (the page's forget afterwards answers that it is done).
  if (at && removalDone(u.chart, u.space)) {
    setTimeout(() => {
      try { if (removalDone(u.chart, u.space)) { forgetAfterRemoval(u.chart, u.space); refreshSoon(); } }
      catch (e) { console.error(`chart ${u.chart}: not forgotten after its removal (${e.message})`); }
    }, FORGET_AFTER_MS).unref?.();
  }
  refreshSoon();
  return at;
}

/** The part's run started. */
export function partStarted(tag) {
  if (tag?.chart) write(tag, "Running");
}

/**
 * The part's run ended (`state`: ok, failed, cancelled; `job`: what it left going; `result.window`: the Terminal window
 * it opened). Resolves once the condition is written (after the job's end, the window's end and the proof). `check(k)`: reads a proof (tests give a fake); the server's checks by
 * default.
 * @param {any} tag
 * @param {{ state?: string, job?: any, error?: string | null, result?: any }} [end]
 * @param {{ check?: (k: any) => any, open?: (id: any) => boolean | undefined, pollMs?: number, waitMs?: number }} [opts]
 */
export async function partEnded(tag, { state, job, error, result } = {}, { check, open = windowOpen, pollMs = WINDOW_POLL_MS, waitMs = WINDOW_WAIT_MS } = {}) {
  if (!tag?.chart) return null;
  if (state !== "ok") return write(tag, "Failed", "ApplyFailed", error ?? undefined);
  job ??= result?.job;
  if (job) {
    write(tag, "Running");
    const end = await whenJobEnds(job);
    if (end?.lost) return write(tag, "Unknown", "JobLost");
    if (end && end.ok === false) return write(tag, "Failed", "JobFailed", end.error);
  }
  // The run opened a Terminal window and ended at once: what the part makes is made there, by a person (a sign-in in
  // the browser). Its proof read now would fail for a part that is only not finished: it is read once the window's
  // program ended. A window left open is not a failure either: Unknown, and the guard reads the proof later.
  if (result?.window && open(result.window) === true) {
    write(tag, "Running");
    const until = Date.now() + waitMs;
    while (open(result.window) === true && Date.now() < until) await new Promise(r => setTimeout(r, pollMs));
    if (open(result.window) === true) return write(tag, "Unknown");
    // The checks kept from before the window (a model list read while nobody was signed in) are dropped first.
    await import("../game.mjs").then(g => g.freshen(true), () => {});
  }
  if (!tag.check) return write(tag, "Unknown");
  let res;
  try {
    res = check ? await check(tag.check) : await (await import("../checks/index.mjs")).runCheck(tag.check, { home: HOME, map: systemMap(), bridges: null, chart: tag.chart, ...(tag.space ? { space: tag.space } : {}) });
  } catch { res = { status: "unverifiable" }; }
  if (res?.status === "pass") return write(tag, "Ready");
  if (res?.status === "fail") return write(tag, "Failed", "ProofFails");
  return write(tag, "Unknown");
}

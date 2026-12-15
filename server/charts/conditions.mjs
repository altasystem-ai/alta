// The conditions of a release's parts (docs/standards/alta-chart-0.1.md §14, `conditions["part-<id>"]`), written by
// the run engine as a part's install step runs (server/runs/index.mjs: `onStart`, `onEnd`):
//
//   the run starts                         Running
//   the run failed or was cancelled        Failed / ApplyFailed
//   the run ended well, a job goes on      Running, until the job ends (a late failure: Failed / JobFailed; a job the
//                                          server lost: Unknown / JobLost)
//   then the step's proof is read          pass: Ready; fail: Failed / ProofFails; unverifiable: Unknown
//                                          (a part with no proof: Unknown, a part is green only by its proof, §11)
//
// A run is a part's when it was planned from a part step (`part-<id>`, `part-bind-need-<id>`, `part-main`) of the
// install quest (or the rollback quest) of an installed chart, or of a quest whose `from` renders it (RFC 0003 §4).
// Nothing is stored for a need, a value or a sign-in step, nor for the release itself: those are derived from the
// release and the checks. Each write goes through the release-record writer (server/lib/releases.mjs), for the
// revision the run was planned for; then the machine's document is computed again (server/system/refresh.mjs).
// Never a value, an argument or a program's line.

import { scopeOfRecord } from "../spaces/paths.mjs";
import { readFileSync } from "node:fs";
import { HOME, MAP } from "../lib/paths.mjs";
import { core } from "../lib/core.mjs";
import { installedChart } from "../lib/charts.mjs";
import { setPartCondition, setSeparationBefore, setUndone } from "../lib/releases.mjs";
import { whenJobEnds } from "../lib/jobs.mjs";
import { refreshSoon } from "../system/refresh.mjs";

const B = await core("charts/bindings.ts");
const CONDS = await core("charts/conditions.ts");
const FC = await core("charts/plan-uid.ts");
const PLAN = await core("charts/plan.ts");
const FC_SEPARATE = path => (typeof path === "string" ? PLAN.separateStepId(path) : null);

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
  // The step of an instance's install that sets a setting of the runtime's `separation` (alta-runtime §2.2a): its run,
  // ended well, keeps the value before in the release (`separationEnded`).
  if (rm && rm.what !== "remove" && sid === FC_SEPARATE(step?.run?.args?.path) && step.run.do === "runtime.config-set") {
    const ic = installedChart(rm.chart, rm.space);
    return ic && !ic.release.removing ? { separation: { chart: rm.chart, ...(rm.space ? { space: rm.space } : {}), path: step.run.args.path, value: step.run.args.value } } : null;
  }
  if (!CONDS.PART_CONDITION_KEY.test(sid) || !step?.run) return null;
  // A chart's own install or rollback quest names its instance (`<branch>.<chart>.install`, or
  // `<branch>.<space>.<chart>.install` in a space other than default: core/charts/plan-uid.ts planUid); a quest
  // with `from` plays the instance of the machine scope or of default.
  const own = FC.planUidOf(quest?.uid);
  const fromChart = typeof quest?.from?.chart === "string" ? quest.from.chart : undefined;
  const chart = fromChart ?? (own && own.what !== "remove" ? own.chart : undefined);
  const space = fromChart ? undefined : scopeOf(own);
  const ic = chart && installedChart(chart, space);
  if (!ic || ic.release.removing || (space && scopeOfRecord(ic.release) !== space)) return null;
  if (!B.withMainPart(ic.chart).some(p => CONDS.partConditionKey(String(p.id)) === sid)) return null;
  return { chart, ...(space ? { space } : {}), step: sid, revision: ic.release.revision ?? 1, ...(step.check ? { check: step.check } : {}) };
}

const write = (tag, state, reason) => {
  setPartCondition(tag.chart, tag.step, { state, reason }, { revision: tag.revision, ...(tag.space ? { space: tag.space } : {}) });
  refreshSoon();
};

/** The system map as it is now (a `module` proof reads it), or null when there is none or it cannot be read. */
function systemMap() {
  try { return JSON.parse(readFileSync(MAP, "utf8")); } catch { return null; }
}

/** A run of a step of a chart's removal ended: ended well, the release notes the step (`chart { id, undone }` then passes). */
export function undoEnded(tag, { state } = {}) {
  const u = tag?.undo;
  if (!u || state !== "ok") return null;
  const at = setUndone(u.chart, u.step, u.space ? { space: u.space } : {});
  refreshSoon();
  return at;
}

/**
 * The step that set a setting of the runtime's `separation` ended well: the release keeps the value before (from the
 * run's result: `before`, `{ set, value? }`), unless it already held the value set (nothing to put back then).
 */
export function separationEnded(tag, { state, result } = {}) {
  const s = tag?.separation;
  if (!s || state !== "ok" || !result?.before || typeof result.before.set !== "boolean") return null;
  if (result.before.set && JSON.stringify(result.before.value) === JSON.stringify(s.value)) return null;
  return setSeparationBefore(s.chart, s.path, result.before, s.space ? { space: s.space } : {});
}

/** The part's run started. */
export function partStarted(tag) {
  if (tag?.chart) write(tag, "Running");
}

/**
 * The part's run ended (`state`: ok, failed, cancelled; `job`: what it left going). Resolves once the condition is
 * written (after the job's end and the proof). `check(k)`: reads a proof (tests give a fake); the server's checks by
 * default.
 */
export async function partEnded(tag, { state, job } = {}, { check } = {}) {
  if (!tag?.chart) return null;
  if (state !== "ok") return write(tag, "Failed", "ApplyFailed");
  if (job) {
    write(tag, "Running");
    const end = await whenJobEnds(job);
    if (end?.lost) return write(tag, "Unknown", "JobLost");
    if (end && end.ok === false) return write(tag, "Failed", "JobFailed");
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

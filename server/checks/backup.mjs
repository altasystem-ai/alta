// A recent backup exists, and its restore test passed: `alta-backup status --all --recorded
// --max-age-hours <h>` (engine backup module, read only: what the backup runs wrote on this machine about each ready
// target). The backup disk is never opened here: macOS asks for each program that opens an external disk, and until
// someone answers it holds every read of that disk, the backup's own included. The
// result never carries a repository path, a bucket or a key: only ages in hours and yes or no.
//
//   backup { maxAgeHours?: 26 }      a target has a snapshot younger than that
//   backup { restoreTested: true }   the last restore test of a target passed
//
// Shape read (engine/scripts/backup/alta-backup, `status`): one target gives its row, several give
// `{ connector: "--all", details: { results: [row…] } }`; a row is `{ ok, connector, details: { last_snapshot_age_h,
// last_restore_test: [ended, ok], last_verify: [ended, ok], reason?, warn? } }`. No ready target: exit 3, no row.

import { bin } from "../lib/bins.mjs";
import { run } from "./run.mjs";

/** The rows of the status JSON: one target, or `details.results` for several. */
export const rows = j => (!j || typeof j !== "object" ? [] : Array.isArray(j.details?.results) ? j.details.results : j.connector && j.connector !== "--all" ? [j] : []);

/** The verdict from the JSON of `alta-backup status --all --recorded` (pure: tested on its own). */
export function verdict(k, j) {
  if (!j || typeof j !== "object") return { status: "unverifiable", detail: "alta-backup status did not answer" };
  const rs = rows(j);
  if (!rs.length) return { status: "fail", detail: "no backup target is set up yet" };
  const max = typeof k.maxAgeHours === "number" ? k.maxAgeHours : 26;
  if (k.restoreTested === true) {
    const ok = rs.some(r => Array.isArray(r?.details?.last_restore_test) && r.details.last_restore_test[1] === true);
    if (!ok) return { status: "fail", detail: "no restore test has passed yet" };
    if (k.maxAgeHours === undefined) return { status: "pass", detail: "a restore test passed" };
  }
  const mute = rs.some(r => r?.details?.reason === "no_answer") ? "; the backup disk did not answer the last time" : "";
  const ages = rs.map(r => r?.details?.last_snapshot_age_h).filter(a => typeof a === "number" && Number.isFinite(a));
  if (!ages.length) return { status: "fail", detail: `no backup has been made yet${mute}` };
  const best = Math.min(...ages);
  return best <= max ? { status: "pass", detail: `a backup is ${best} h old (at most ${max} h)` } : { status: "fail", detail: `the last backup is ${best} h old (more than ${max} h)${mute}` };
}

export default async function backup(k, env, via = "") {
  const p = bin("alta-backup");
  if (!p.includes("/")) return { status: "fail", detail: `the backup module is not installed${via}` };
  const max = typeof k.maxAgeHours === "number" ? k.maxAgeHours : 26;
  const r = await run(p, ["status", "--all", "--recorded", "--max-age-hours", String(max)], 60000);
  let j = null;
  try { j = JSON.parse(r.out.trim().split("\n").at(-1) ?? ""); } catch { /* not JSON: no answer */ }
  const v = verdict(k, j);
  return { ...v, detail: v.detail + via };
}

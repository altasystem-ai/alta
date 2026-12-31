// The backup of this Mac as Settings › This Mac shows it (GET /api/backup): where it goes, how old the last one is,
// whether a restore was tested, whether one is made every night, and the disks that could hold it. Read only, and the
// backup disk is never opened (server/checks/backup.mjs): what the runs wrote on this Mac, and what is mounted.
//
//   mount     `/sbin/mount`: the volumes under /Volumes that are local and can be written. A network share, a disk
//             image open read only and a volume the Finder hides are none of them.

import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { rows } from "../checks/backup.mjs";
import { run } from "../checks/run.mjs";
import { diskKept, program, scheduled } from "../exec/backup.mjs";
import { bin, childEnv } from "./bins.mjs";
import { HOSTED } from "./mode.mjs";
import { HOME } from "./paths.mjs";
import { PLATFORM } from "./sandbox.mjs";

/** A backup older than this is late: one a night, and two hours for it to be made. */
export const FRESH_H = 26;

/** The disks of `mount`'s own list that could hold the backup, by name. */
export function disksOf(out) {
  const found = [];
  for (const line of String(out).split("\n")) {
    const m = /^\S.* on \/Volumes\/([^/]+) \(([^()]*)\)$/.exec(line);
    const has = m ? m[2].split(",").map(x => x.trim()) : [];
    if (m && has.includes("local") && !has.includes("read-only") && !has.includes("nobrowse")) found.push(m[1]);
  }
  return [...new Set(found)].sort((a, b) => a.localeCompare(b));
}
const mounted = () => new Promise(done => {
  try { execFile(bin("mount"), [], { timeout: 8000, maxBuffer: 256 * 1024, env: childEnv({ LC_ALL: "C" }) }, (e, out) => done(e ? [] : disksOf(out))); } catch { done([]); }
});

/** What is kept of a target's row: its age in hours, its restore test, and whether both are as wanted. */
export function targetOf(connector, row, disk, disks) {
  const d = row?.details ?? {}, age = typeof d.last_snapshot_age_h === "number" ? d.last_snapshot_age_h : null;
  const [at, ok] = Array.isArray(d.last_restore_test) ? d.last_restore_test : [];
  return {
    connector, ...(disk ? { disk, here: disks.includes(disk) } : {}), ageHours: age, fresh: age !== null && age <= FRESH_H,
    restore: ok === true ? "passed" : ok === false ? "failed" : "none", ...(typeof at === "string" ? { restoreAt: at } : {}),
  };
}

export async function backupState() {
  if (PLATFORM !== "darwin" || HOSTED) return { supported: false };
  const p = program();
  if (!p) return { supported: true, installed: false, night: false, targets: [], disks: [] };
  const [disks, night, said] = await Promise.all([mounted(), scheduled(), run(p, ["status", "--all", "--recorded", "--max-age-hours", String(FRESH_H)], 60_000)]);
  let j = null;
  try { j = JSON.parse(said.out.trim().split("\n").at(-1) ?? ""); } catch { /* nothing recorded */ }
  const kept = diskKept(), r2 = existsSync(join(HOME, ".config", "alta", "backup", "r2.yaml")), rowOf = c => rows(j).find(r => r.connector === c);
  return {
    supported: true, installed: true, night, disks,
    targets: [...(kept ? [targetOf("local-disk", rowOf("local-disk"), kept.volume, disks)] : []), ...(r2 ? [targetOf("r2", rowOf("r2"))] : [])],
  };
}

// The machine's document computed again outside a guard round (RFC 0004 §4, "How it is made"): after a request that
// writes a release record (server/routes/charts.mjs) and after a run of the run engine that wrote something
// (server/runs/index.mjs), from the guard's last state (read only). It never throws: a document that cannot be built
// or checked is not written, and what asked for it stands.
//
// One write of each kind at a time (single flight): a request that comes while one runs waits for it, then makes one
// more, shared by every request that came meanwhile. A cached write never waits for a fresh one, which reads every
// runtime and every proof for a minute or more: what was just connected shows within seconds. A fresh write that ends
// after a newer cached one does not write over it: what it read is kept, and one more cached write says it.
//
//   refreshSystem(now?, { cached? })   writes the document; `cached`: with the last observation the server holds, no
//                                      call to a runtime (what a request handler uses, then refreshSoon)
//   refreshSoon(ms?)                   the same with a fresh `observe`, once for a burst, in the background
//   refreshSignedIn(executor, args)    after a run that signs in or connects: its own sign-ins read now, the document
//                                      written with them (cached), then refreshSoon. A channel connected shows as
//                                      connected within seconds, not after every other proof is read again
//   refreshRelease(id, scope)          after a request that wrote a revision of a release: its parts read now, the
//                                      document written with them (cached). A chart whose setting changed shows its
//                                      state within seconds, not at the guard's next round

import { readFileSync } from "node:fs";
import { ledgerLines, readPartsNow, statePath } from "../charts/guard.mjs";
import { connectionInputs, installedReleases, writeSystem } from "./document.mjs";
import { readSignins, signinsOfRun } from "./signins.mjs";
import { queueSoon } from "../decisions/build.mjs";

async function writeOnce(now, cached) {
  try {
    let guard;
    try { guard = JSON.parse(readFileSync(statePath(), "utf8")); } catch { guard = { proofs: {} }; }
    const written = await writeSystem({ guard, now, journal: ledgerLines(2000), cached });
    queueSoon();   // the todos are a source of the owner's queue of decisions
    return written;
  } catch { return null; }
}

/** One lane per kind of write: `fast` (cached) takes moments, `slow` (a fresh observation, every proof due) minutes. */
const lanes = { fast: { running: null, queued: null }, slow: { running: null, queued: null } };
/** The latest time a write was asked for: the write made again after a slow one that came too late is not older. */
let latest = 0;

async function write(now, cached) {
  latest = Math.max(latest, now);
  const w = await writeOnce(now, cached);
  // A fast write landed while this one was reading: what this one read is kept, and written at once from there.
  return !cached && w?.stale && !w.renamed ? refreshSystem(latest, { cached: true }) : w;
}

function start(lane, now, cached) {
  lane.running = write(now ?? Date.now(), cached).finally(() => {
    lane.running = null;
    if (lane.queued) {
      const q = lane.queued;
      lane.queued = null;
      start(lane, q.now, cached).then(q.resolve);
    }
  });
  return lane.running;
}

/**
 * Writes the document, with what the runtimes hold now (`observe`, read only: the refresh after a run shows the runtime
 * as the run left it) or, with `cached`, the last observation the server holds. Resolves to writeSystem's answer, or
 * null when it failed; never rejects. While a write of the same kind runs, the request joins the one write queued after
 * it. A cached write never waits for a fresh one.
 */
export function refreshSystem(now, { cached = false } = {}) {
  const lane = cached ? lanes.fast : lanes.slow;
  if (!lane.running) return start(lane, now, cached);
  if (lane.queued) {
    lane.queued.now = now ?? lane.queued.now;
    return lane.queued.promise;
  }
  let resolve;
  const promise = new Promise(r => { resolve = r; });
  lane.queued = { now, promise, resolve };
  return promise;
}

/** @type {NodeJS.Timeout | null} */
let soonTimer = null;
let reading = Promise.resolve();
/**
 * A fresh write in the background, once for a burst: calls within `ms` of the first are coalesced into one. The sign-ins
 * are read before the write, one reading at a time: they take a minute or more on a machine with many, and a request
 * that waits for the document (a sign-in just made, being checked) never waits for them.
 */
export function refreshSoon(ms = 1000) {
  if (soonTimer) return;
  soonTimer = setTimeout(() => {
    soonTimer = null;
    reading = reading.then(() => readSignins(installedReleases(), { carries: connectionInputs().carries })).then(() => {}, () => {}).then(() => { refreshSystem(); });
  }, ms);
  soonTimer.unref?.();
}

/**
 * After a run that signs in or connects (server/runs/index.mjs): the sign-ins it stands for read now, the document
 * written with them and the last observation, then a fresh write in the background, which reads every other proof
 * (one after the other, a minute or more on a machine with many). Another run: the background write alone. Never
 * rejects.
 */
export async function refreshSignedIn(executor, args) {
  const only = signinsOfRun(executor, args);
  try {
    if (only) {
      await readSignins(installedReleases(), { only, carries: connectionInputs().carries });
      await refreshSystem(undefined, { cached: true });
    }
  } catch { /* the background write says it */ }
  refreshSoon();
}

/** After a request that wrote a revision of a release (server/routes/charts.mjs). Never rejects. */
export async function refreshRelease(id, scope) {
  try { if (scope && await readPartsNow(id, scope)) await refreshSystem(undefined, { cached: true }); } catch { /* the guard's round says it */ }
}

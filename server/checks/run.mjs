// Runs a program for a read-only check: a timeout, no colours, the server's PATH (lib/bins.mjs); never a shell.
//
// A round of checks asks the same program the same question many times (every `agent` check of a round reads
// the runtime's list of agents), and each answer of a runtime's program costs seconds on a busy machine. So, in the
// rounds of the game (`sharingReads`, server/game.mjs), the same read (program and words) is run once: the checks that
// ask it while it runs, or within SHARED_MS after, share its answer. `forgetReads()` drops what was read: after a run
// that wrote, and on "Check again" (server/game.mjs freshen). A check run alone (a proof, the guard) reads afresh.
// At most AT_ONCE programs run at once, so that a round does not start dozens of processes together.

import { AsyncLocalStorage } from "node:async_hooks";
import { execFile } from "node:child_process";
import { availableParallelism } from "node:os";
import { childEnv } from "../lib/bins.mjs";

/**
 * How much longer a check may wait in this process. The guard job runs in the background (launchd `Background`, nice
 * 10), where the same program takes up to ten times longer: with the app's own timeouts its readings were cut short,
 * so it gets six times the time. Nobody waits for a guard round.
 */
export const patience = (argv = process.argv) => (argv.includes("--guard-once") ? 6 : 1);
const PATIENCE = patience();

/** How long a read's answer is shared with the checks that ask the same, once it came. */
export const SHARED_MS = 20000;
/** How many programs a check may run at once. */
export const AT_ONCE = Math.max(4, Math.min(8, availableParallelism()));

let shared = new Map();
const scope = new AsyncLocalStorage();
/** Runs `fn` with its checks sharing their reads. */
export const sharingReads = fn => scope.run(true, fn);
/** Runs at most `max` of the tasks given to it at once; the others wait their turn. */
export function lane(max) {
  let going = 0;
  const waiting = [];
  const free = () => { const next = waiting.shift(); if (next) next(); else going--; };
  return async task => {
    if (going < max) going++; else await new Promise(r => waiting.push(r));
    try { return await task(); } finally { free(); }
  };
}
const every = lane(AT_ONCE);

const exec = (bin, args, timeout) => new Promise(resolve => {
  try {
    execFile(bin, args, { timeout: timeout * PATIENCE, maxBuffer: 4 * 1024 * 1024, env: childEnv({ NO_COLOR: "1" }) },
      (err, stdout, stderr) => resolve({ ok: !err, out: String(stdout ?? ""), err: String(stderr ?? "") }));
  } catch { resolve({ ok: false, out: "", err: "" }); }
});

/**
 * One read. With `locks` (a program whose own state is locked for a moment by another run of it), a run refused by that
 * lock is no answer: it is run again, and `busy: true` says the lock never opened.
 * @param {{ lane: ReturnType<typeof lane>, busy: RegExp, tries: number, waitMs: number }} [locks]
 */
async function once(bin, args, timeout, locks) {
  const turn = locks?.lane ?? (task => task());
  for (let i = 1; ; i++) {
    const r = await turn(() => every(() => exec(bin, args, timeout)));
    const busy = !r.ok && !!locks?.busy.test(`${r.err}\n${r.out}`);
    if (!busy || i >= locks.tries) return { ok: r.ok, out: r.out, ...(busy ? { busy } : {}) };
    await new Promise(res => setTimeout(res, locks.waitMs));
  }
}

/**
 * `{ ok, out, busy? }` of `bin args`; within `sharingReads`, shared with the same read asked within SHARED_MS. Never
 * throws. `locks`: how a program that locks its own state is read (`once`).
 */
export const run = (bin, args, timeout = 10000, locks = undefined) => {
  if (!scope.getStore()) return once(bin, args, timeout, locks);
  const key = JSON.stringify([bin, args]);
  const had = shared.get(key);
  if (had && (!had.at || Date.now() - had.at < SHARED_MS)) return had.p;
  const entry = { at: 0, p: null };
  const map = shared;
  entry.p = once(bin, args, timeout, locks).then(r => { entry.at = Date.now(); return r; });
  // A read that started before a forget is not shared after it (it may have read the state before a write).
  entry.p.then(() => { if (map !== shared) return; setTimeout(() => { if (shared.get(key) === entry) shared.delete(key); }, SHARED_MS).unref?.(); });
  shared.set(key, entry);
  return entry.p;
};

/** Drops every read shared so far: the next check runs its program again. */
export const forgetReads = () => { shared = new Map(); };

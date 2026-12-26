// Runs a program for a read-only check: a timeout, no colours, the server's PATH (lib/bins.mjs); never a shell.
//
// A round of checks asks the same program the same question many times (every `agent` check of a round reads
// the runtime's list of agents), and each answer of a runtime's program costs seconds on a busy machine. So, in the
// rounds of the game (`sharingReads`, server/game.mjs), the same read (program and words) is run once: the checks that
// ask it while it runs, or within SHARED_MS after, share its answer. `forgetReads()` drops what was read: after a run
// that wrote, and on "Check again" (server/game.mjs freshen). A round of the guard shares its reads to its end
// (`sharingRound`), until it repairs something. A check run alone (a proof) reads afresh.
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
export const sharingReads = fn => scope.run({ ms: SHARED_MS }, fn);
/**
 * Runs `fn`, one round of the guard: a read that answered is shared to the end of the round, one that failed never. What
 * writes or must see what was just written is run by `outsideRound`.
 */
export const sharingRound = fn => scope.run({ ms: Infinity, round: true }, fn);
/** Runs `fn` out of any sharing: it reads the machine as it is now. */
export const outsideRound = fn => scope.exit(fn);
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
  const read = () => once(bin, args, timeout, locks);
  return scope.getStore() ? share(JSON.stringify([bin, args]), read, r => r.ok) : read();
};

/**
 * `read()`, or its answer when the same `key` was read in this round of the guard and `good` says it answered; outside
 * a round, read each time. For what takes several programs to read (the runtime's `observe`).
 * @template T @param {string} key @param {() => Promise<T> | T} read @param {(r: T) => boolean} good
 */
export const inRound = (key, read, good) => (scope.getStore()?.round ? share(key, read, good) : read());

function share(key, read, good) {
  const { ms, round } = scope.getStore();
  const had = shared.get(key);
  if (had && (!had.at || Date.now() - had.at < ms)) return had.p;
  const entry = { at: 0, p: null };
  const map = shared;
  const drop = () => { if (shared.get(key) === entry) shared.delete(key); };
  entry.p = (async () => read())().then(r => { entry.at = Date.now(); if (round && !good(r)) drop(); return r; }, e => { drop(); throw e; });
  // A read that started before a forget is not shared after it (it may have read the state before a write).
  if (Number.isFinite(ms)) entry.p.then(() => { if (map === shared) setTimeout(drop, ms).unref?.(); }, () => {});
  shared.set(key, entry);
  return entry.p;
}

/** Drops every read shared so far: the next check runs its program again. */
export const forgetReads = () => { shared = new Map(); };

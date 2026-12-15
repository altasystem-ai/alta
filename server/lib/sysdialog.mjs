// A window of the system that waits for the player: macOS's own password dialog, shown by sudo's askpass helper
// (server/exec/askpass.sh) while an install runs in the background. The game never sees what is typed there; it only
// knows that the dialog is open, so it can say so and get out of its way.
//
// How it knows: the executor gives the helper a private folder (ALTA_ASKPASS_DIR, mkdtemp, 0700). The helper puts an
// empty file `waiting.<its pid>` there before it shows the dialog and removes it when the dialog closes; a file whose
// process is gone is stale and removed. `watchAskpass` looks every 250 ms.
//
// Who is told: the page (GET /api/runs/waiting, server/routes/runs.mjs) and the Mac app, over IPC
// ({ type: "system-dialog", waiting }), which steps aside so the dialog is in front (shell/main.cjs). "Show me" in the
// page asks the app to step aside again ({ type: "system-dialog-show" }).

import { readdirSync, unlinkSync } from "node:fs";
import { join } from "node:path";

let now = null;            // { what: "password", executor, since } while a dialog waits
let shell = null;          // the Mac app's IPC, when this server is its child
const listeners = new Set();

/** What waits now, or null. */
export const waiting = () => now;

/** Sets (or clears, with null) what waits; tells the listeners when it changes. */
export function setWaiting(v) {
  const next = v ? { what: v.what, executor: v.executor, since: v.since ?? new Date().toISOString() } : null;
  if ((now === null) === (next === null) && (!now || (now.what === next.what && now.executor === next.executor))) return;
  now = next;
  for (const f of listeners) { try { f(now); } catch { /* a listener's failure never stops the others */ } }
}

export function onWaiting(fn) { listeners.add(fn); return () => listeners.delete(fn); }

/** The Mac app's IPC (server.mjs): told when a dialog opens or closes, and asked to step aside on "Show me". */
let unshell = null;
export function setShell(send) {
  unshell?.();
  unshell = null;
  shell = send || null;
  if (send) unshell = onWaiting(w => { try { send({ type: "system-dialog", waiting: !!w, what: w?.what ?? null }); } catch { /* the app is gone: nothing to tell */ } });
}
export const hasShell = () => !!shell;

/** "Show me": the app steps aside so the dialog is seen. False when there is no app or nothing waits. */
export function showDialog() {
  if (!shell || !now) return false;
  try { shell({ type: "system-dialog-show" }); return true; } catch { return false; }
}

const alive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === "EPERM"; } };

/** The open dialogs of the folder: `waiting.<pid>` files of live processes (stale ones are removed). */
export function openDialogs(dir) {
  let names;
  try { names = readdirSync(dir); } catch { return 0; }
  let n = 0;
  for (const f of names) {
    const m = /^waiting\.(\d+)$/.exec(f);
    if (!m) continue;
    if (alive(Number(m[1]))) n++;
    else try { unlinkSync(join(dir, f)); } catch { /* already gone */ }
  }
  return n;
}

/** Watches the helper's folder for one executor's run; returns stop() (which clears the state). */
export function watchAskpass(dir, executor, everyMs = 250) {
  const tick = () => setWaiting(openDialogs(dir) ? { what: "password", executor } : null);
  const t = setInterval(tick, everyMs);
  tick();
  return () => { clearInterval(t); if (now?.executor === executor) setWaiting(null); };
}

// The machine's document computed again outside a guard round (RFC 0004 §4, "How it is made"): after a request that
// writes a release record (server/routes/charts.mjs) and after a run of the run engine that wrote something
// (server/runs/index.mjs), from the guard's last state (read only). It never throws: a document that cannot be built
// or checked is not written, and what asked for it stands.

import { readFileSync } from "node:fs";
import { ledgerLines, statePath } from "../charts/guard.mjs";
import { writeSystem } from "./document.mjs";

/**
 * Writes the document now, with what the runtimes hold now (`observe`, read only: the refresh after a run shows the
 * runtime as the run left it). Resolves to writeSystem's answer, or null when it failed; never rejects.
 */
export async function refreshSystem(now = Date.now()) {
  try {
    let guard;
    try { guard = JSON.parse(readFileSync(statePath(), "utf8")); } catch { guard = { proofs: {} }; }
    return await writeSystem({ guard, now, journal: ledgerLines(2000) });
  } catch { return null; }
}

/** The same, once for a burst: calls within `ms` of the first are coalesced into one write at its end. */
export function refreshSoon(ms = 1000) {
  if (refreshSoon.timer) return;
  refreshSoon.timer = setTimeout(() => { refreshSoon.timer = null; refreshSystem(); }, ms);
  refreshSoon.timer.unref?.();
}

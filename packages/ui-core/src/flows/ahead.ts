// What the lines of an install download before their turn (`ahead`, RFC 0071), beside the line being installed: which ones
// may start now, and one followed to its end. A line whose download fails loses nothing: its own steps download it again.
import type { AltaClient, RunView } from "../client";
import { planOf, refOfStep, type RowView } from "./screens";
import type { JourneyView } from "./journey";

/** Under this speed (MB a minute) nothing is downloaded beside a line: sharing a slow network only delays what comes first. */
export const AHEAD_SPEED = 180;

/** The lines whose download may start now: on, not done, not the one going, the step they wait for done, something to download. */
export function aheadOf(v: JourneyView, rows: readonly RowView[], now: { speed: number; row?: string; holds?: readonly string[] }): RowView[] {
  if (now.speed < AHEAD_SPEED) return [];
  return rows.filter(r => r.on && r.state !== "done" && r.row.id !== now.row && !!r.row.ahead && r.steps.length > 0
    && v.steps.some(s => refOfStep(s) === r.row.ahead!.after && s.state === "done") && planOf(r.row, now.holds).mb > 0);
}

export interface AheadS { state: "going" | "done" | "off"; percent: number }
const TRIES = 3;

/**
 * Downloads what a line says, or follows the run that already does (the page was closed meanwhile), and says how far it is.
 * `off`: it cannot be done now, or failed three times. Ends at once when `signal` is aborted: the download itself goes on.
 */
export async function followAhead(client: Pick<AltaClient, "plan" | "agree" | "run">, ahead: { do: string; args: Record<string, string> }, say: (s: AheadS) => void, o: { signal?: AbortSignal; every?: number } = {}): Promise<void> {
  const every = o.every ?? 2000, over = () => !!o.signal?.aborted, wait = (ms: number) => new Promise(ok => setTimeout(ok, ms));
  let percent = 0;
  for (let n = 1; n <= TRIES && !over(); n++) {
    try {
      const plan = await client.plan({ executor: ahead.do, args: ahead.args }), { card } = plan;
      if (over()) return;
      const following = typeof card.following === "string" ? card.following : undefined;
      if (!following && card.already) { say({ state: "done", percent: 100 }); return; }
      if (!following && (card.blocked || card.missing || card.unsupported)) break;
      let r: RunView | undefined = following ? undefined : await client.agree(plan.planId, { executor: ahead.do });
      const id = following ?? r!.id;
      for (let lost = 0; !over(); await wait(every)) {
        try { r = await client.run(id); lost = 0; } catch (e) { if (++lost > 5) throw e; continue; }
        if (r.state !== "running" && !(r.state === "ok" && (r.result as { running?: boolean } | undefined)?.running)) break;
        percent = Math.max(percent, Math.min(99, Math.floor(r.progress?.percent ?? 0)));
        if (!over()) say({ state: "going", percent });
      }
      if (over()) return;
      if (r?.state === "ok") { say({ state: "done", percent: 100 }); return; }
    } catch { /* tried again below */ }
    if (n < TRIES) await wait(every * 5 * n);
  }
  if (!over()) say({ state: "off", percent: 0 });
}

// Whether a step's action can run on this server, before any click: its system, host, the capability the owner
// started the server with, and whether this version has the executor. The quest panel asks before it plans, so a
// server that refuses an action never sees a plan request for it.

import { executorInfo } from "../../core/runs/executors";
import { releaseOf, type QuestStepLike } from "../../packages/ui-core/src/flows/chain";
import { pick } from "../../core/platform/platform";
import type { StepView } from "../../core/quests/standard";
import { call } from "../app/api";
import { T } from "../app/i18n";
import { S } from "../app/state";
import { bus } from "../app/bus";

let table: Record<string, { present: boolean }> | null = null;
let asked = false;

/** Asks once which executors this version has; the panel is drawn again when the answer comes. */
export function loadTable() {
  if (asked) return;
  asked = true;
  call("/api/runs").then(r => {
    table = Object.fromEntries((r?.executors ?? []).map((e: { id: string; present: boolean }) => [e.id, e]));
    bus.emit("runs:table");
  }).catch(() => {});
}

const os = () => S.host?.os ?? S.os;

/** Why this executor cannot run here (null when it can). */
export function gateOf(executor: string): string | null {
  loadTable();
  const info = executorInfo(executor);
  const host = S.host;
  if (info && host && (!info.os.includes(host.os) || (host.mode === "hosted" && !info.hosted) || (info.needs ?? []).some(n => !host.has.includes(n)))) return T("run.notHere");
  if (info?.cap && !S.caps[info.cap]) return T("run.capOff", { cap: info.cap });
  if (table && table[executor] && !table[executor].present) return T("run.notYet");
  return null;
}

/**
 * Why the step's action cannot run here (null when it can, or when it has no action on this system). A chart's step
 * (its consent, a need, a value) writes the release: the server takes it only with the capability install.
 */
export function stepGate(sv: StepView): string | null {
  if (releaseOf(sv.step as QuestStepLike)) return S.caps.install ? null : T("run.capOff", { cap: "install" });
  const spec = pick(sv.step.run ?? null, os());
  return spec ? gateOf(spec.do) : null;
}

// The "Wake your Daemon" quest as the game ships it (content/branches.json, read only), and the machines the harness
// pretends to run on. The rail, the chain and the choices of the harness show the real quest's words.
import branches from "../../../content/branches.json";
import type { Host } from "../../../core/platform/platform";
import type { Choice } from "../../../core/quests/standard";

type T = { en: string; fr?: string };
export interface WakeStep { id: string; kind: string; title: T; hint?: T; choices?: Choice[] }
export interface WakeQuest { uid: string; title: T; summary: T; quote: T; why: T; reward?: { xp?: number; skills?: string[] }; steps: WakeStep[] }

function find(o: unknown): WakeQuest | undefined {
  if (Array.isArray(o)) { for (const x of o) { const r = find(x); if (r) return r; } return undefined; }
  if (o && typeof o === "object") {
    const r = o as Record<string, unknown>;
    if (r.uid === "core.wake" && Array.isArray(r.steps)) return r as unknown as WakeQuest;
    for (const v of Object.values(r)) { const x = find(v); if (x) return x; }
  }
  return undefined;
}
export const WAKE = find(branches)!;
export const MIND = WAKE.steps.find(s => s.id === "mind")!.choices!;

const GiB = 2 ** 30;
/** A MacBook Air of 8 GB: the local model is greyed with its reason. */
export const SMALL_MAC: Host = { os: "macos", arch: "arm64", mode: "local", has: [], machine: { cpu: 8, memory: 8 * GiB, disk: 120 * GiB, gpu: true } };
/** A Mac Studio: everything can be picked. */
export const BIG_MAC: Host = { os: "macos", arch: "arm64", mode: "local", has: [], machine: { cpu: 12, memory: 64 * GiB, disk: 900 * GiB, gpu: true } };
/** A machine the server did not measure: nothing is refused. */
export const UNMEASURED: Host = { os: "macos", arch: "arm64", mode: "local", has: [] };

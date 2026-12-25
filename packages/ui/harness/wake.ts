// The "Wake your Daemon" quest as the game serves it: core.wake of content/branches.json (read only) renders the chart
// alta-os (engine/chart.json, `from`), here for a Mac with nothing connected, the mind recommended (Claude). The rail, the
// chain and the choices of the harness show the real quest's words and the chart's generated steps.
import branches from "../../../content/branches.json";
import altaOs from "../../../engine/chart.json";
import coreAgents from "../../../agents/chart.json";
import localTranscription from "../../../modules/local-transcription/chart.json";
import flowsInngest from "../../../modules/flows-inngest/chart.json";
import memoryUpkeep from "../../../modules/memory-upkeep/chart.json";
import { renderFrom } from "../../../core/quests/from-chart";
import type { Chart } from "../../../core/charts/chart";
import { fromShort } from "../../../core/charts/short";
import type { Host } from "../../../core/platform/platform";
import type { Choice, Game, QuestDef } from "../../../core/quests/standard";
import { expandFrom } from "../../../core/quests/from";

type T = { en: string; fr?: string };
export interface WakeStep { id: string; kind: string; title: T; hint?: T; choices?: Choice[]; selector?: string; check?: { type: string; [k: string]: unknown }; run?: { do: string; args?: Record<string, unknown> }; inputs?: unknown[]; saves?: string }
export interface WakeQuest { uid: string; title: T; summary: T; quote: T; why: T; reward?: { xp?: number; skills?: string[] }; from?: { chart: string }; steps: WakeStep[] }

function find(o: unknown, uid: string): QuestDef | undefined {
  if (Array.isArray(o)) { for (const x of o) { const r = find(x, uid); if (r) return r; } return undefined; }
  if (o && typeof o === "object") {
    const r = o as Record<string, unknown>;
    if (r.uid === uid && Array.isArray(r.steps)) return r as unknown as QuestDef;
    for (const v of Object.values(r)) { const x = find(v, uid); if (x) return x; }
  }
  return undefined;
}
const read = (written: object) => fromShort(written as Record<string, unknown>) as unknown as Chart;
const altaChart = read(altaOs);
/** The values the chart answers by its own default: taken at the consent, never asked (the fake server has no release
 *  that would show them done, so their steps are left out here). */
export const TAKEN = new Set(Object.entries(altaChart.values as Record<string, { default?: unknown }>).filter(([, v]) => v.default !== undefined).map(([id]) => id));
const asked = (s: { check?: unknown }) => { const c = s.check as { type?: string; value?: string } | undefined; return !(c?.type === "chart" && c.value && TAKEN.has(c.value)); };
/** A quest of the game as a server on a Mac serves it (the runtime chart counted there: the part machine installs it). */
export function served(uid: string, consent = uid === "core.wake"): WakeQuest {
  const q = find(branches, uid)!;
  const r = renderFrom(q, altaChart, { host: { os: "macos", arch: "arm64", mode: "local", has: [] }, installed: { "runtime-openclaw": "0.1.0" }, consent, change: "control" }) as unknown as WakeQuest;
  return { ...r, steps: r.steps.filter(asked) };
}
export const WAKE = served("core.wake");

/** What the harness's fake server keeps of the release of alta-os: the consent, the values, the needs picked. */
export interface FakeRelease { values?: Record<string, string>; picked?: Record<string, string>; connected?: string[] }
/** The whole game as a server serves it for a host: each quest with `from` rendered from its chart (alta-os and this release, the core agents, local transcription, the flows engine, the memory's upkeep). */
export function servedGame(host: Host, r: FakeRelease = {}): Game {
  const setup = { picked: r.picked ?? {}, connected: r.connected ?? [] };
  const charts: Record<string, Chart> = { "alta-os": altaChart, "core-agents": read(coreAgents), "local-transcription": read(localTranscription), "flows-inngest": read(flowsInngest), "memory-upkeep": read(memoryUpkeep) };
  return expandFrom(branches as unknown as Game, id => (charts[id] ? {
    chart: charts[id],
    options: { host, installed: { "runtime-openclaw": "0.1.0" }, change: "control", ...(id === "alta-os" && r.values ? { values: r.values } : {}), setup },
  } : undefined));
}
export const MIND = WAKE.steps.find(s => s.id === "need-mind")!.choices!;

const GiB = 2 ** 30;
/** A MacBook Air of 8 GB: the local model is greyed with its reason. */
export const SMALL_MAC: Host = { os: "macos", arch: "arm64", mode: "local", has: [], machine: { cpu: 8, memory: 8 * GiB, disk: 120 * GiB, gpu: true } };
/** A Mac Studio: everything can be picked. */
export const BIG_MAC: Host = { os: "macos", arch: "arm64", mode: "local", has: [], machine: { cpu: 12, memory: 64 * GiB, disk: 900 * GiB, gpu: true } };
/** A machine the server did not measure: nothing is refused. */
export const UNMEASURED: Host = { os: "macos", arch: "arm64", mode: "local", has: [] };

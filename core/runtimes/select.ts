// Which runtime a chart is installed on (alta-runtime §5.1): the candidates of the registry the chart accepts, that run
// on this machine, in the version range it requires and that its required capabilities do not block; the machine's own
// runtime first (one runtime per machine), else the chart's preference, else the registry's order. Pure.

import type { Host } from "../platform/platform";
import { supports } from "../platform/platform";
import { satisfies } from "../charts/semver";
import { degrade, degradeTools, requiredCapabilities, type Degrade } from "./capabilities";
import { RUNTIMES } from "./registry";
import type { RuntimeManifest, Text2 } from "./runtime";

/** The need `runtime` of a chart (alta-chart §4b): it narrows the choice, never names how a runtime is driven. */
export interface RuntimeNeed { accept?: string[]; prefer?: string[]; why?: Text2; reuse?: "ask" }
export const RUNTIME_NEED_KEYS = ["$comment", "accept", "prefer", "why", "reuse"] as const;

export interface RuntimeSetup {
  /** The runtime already installed on this machine (`owner.runtime`). */
  runtime?: string;
  /** The version of each runtime installed, as `detect` read it. */
  versions?: Record<string, string>;
}
export type BindRuntime =
  | { ok: true; id: string; degrade: Degrade }
  | { ok: false; reason: "RuntimeMissing" | "RuntimeLacks"; why: Text2 };

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);

/** The chart's `needs.runtime`, or an empty need. */
export function runtimeNeedOf(chart: unknown): RuntimeNeed {
  const n = isObj(chart) && isObj(chart.needs) ? chart.needs.runtime : undefined;
  return isObj(n) ? (n as RuntimeNeed) : {};
}
/** The chart's `requires.runtime`: the version range of each runtime it works with. */
export function runtimeRanges(chart: unknown): Record<string, string> {
  const r = isObj(chart) && isObj(chart.requires) ? chart.requires.runtime : undefined;
  return isObj(r) ? Object.fromEntries(Object.entries(r).filter(([k, v]) => k !== "$comment" && typeof v === "string")) as Record<string, string> : {};
}

export function bindRuntime(chart: unknown, setup: RuntimeSetup = {}, host?: Host, registry: readonly RuntimeManifest[] = RUNTIMES, bindings?: Record<string, string | undefined>): BindRuntime {
  const need = runtimeNeedOf(chart);
  const ranges = runtimeRanges(chart);
  const required = requiredCapabilities(chart, bindings);
  const title = isObj(chart) && isObj(chart.title) ? (chart.title as unknown as Text2) : { en: "This chart", fr: "Ce chart" };
  const fits = (m: RuntimeManifest) => {
    if (need.accept && !need.accept.includes(m.id)) return false;
    if (host && !supports(m.hosts, host).ok) return false;
    const v = setup.versions?.[m.id], range = ranges[m.id];
    if (v && range && !satisfies(v, range)) return false;
    return true;
  };
  const graded = registry.filter(fits).map(m => ({ m, d: degradeTools(chart, m, degrade(required, m)) }));
  const candidates = graded.filter(x => x.d.state !== "blocked");
  const lacks = (x: { m: RuntimeManifest; d: Degrade }): BindRuntime => ({ ok: false, reason: "RuntimeLacks", why: x.d.lacks
    ?? { en: `${title.en} cannot run on ${x.m.title.en}.`, fr: `${title.fr} ne peut pas tourner sur ${x.m.title.fr}.` } });
  const missing = (en: string, fr: string): BindRuntime => ({ ok: false, reason: "RuntimeMissing", why: { en, fr } });

  // One runtime per machine: the machine's runtime is bound, or the chart is blocked with that runtime's reason.
  if (setup.runtime) {
    const own = candidates.find(x => x.m.id === setup.runtime);
    if (own) return { ok: true, id: own.m.id, degrade: own.d };
    const blocked = graded.find(x => x.m.id === setup.runtime);
    if (blocked) return lacks(blocked);
    return missing(`${title.en} cannot run on the runtime of this machine.`, `${title.fr} ne peut pas tourner sur le moteur de cette machine.`);
  }
  if (!candidates.length) {
    if (graded.length) return lacks(graded[0]);
    return missing(`No runtime can run ${title.en} here.`, `Aucun moteur ne peut faire tourner ${title.fr} ici.`);
  }
  const rank = (id: string) => { const i = (need.prefer ?? []).indexOf(id); return i < 0 ? Infinity : i; };
  const best = [...candidates].sort((a, b) => rank(a.m.id) - rank(b.m.id) || registry.indexOf(a.m) - registry.indexOf(b.m))[0];
  return { ok: true, id: best.m.id, degrade: best.d };
}

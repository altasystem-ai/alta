// A chart with its needs bound (docs/standards/alta-chart-0.1.md, "Needs"): what the install plan, the guard loop and
// the agent's files read once the player's providers are known. The sign-ins, proofs and repairs of a provider come
// from its row of the closed table (core/charts/needs.ts), never from the chart; a chart that names "need:mind" never
// learns which provider it is. Pure: no disk, no network.

import type { Check } from "../quests/standard";
import type { AliveProof, Chart, ChartAgent, Signin } from "./chart";
import { bindingValues, needRefOf, needsOf, provider, type Binding, type Provider } from "./needs";
import type { Repair } from "./repairs";

export interface ExpandOptions {
  /**
   * Does this chart carry the alive proof and the repairs of a provider? Once per world: the chart `alta-os` carries
   * those of the providers it binds; another chart carries only a provider `alta-os` does not bind. Default: yes.
   */
  carries?: (provider: string) => boolean;
}

/** Does a binding still need its provider connected (a sign-in step)? */
export function connects(b: Binding): boolean {
  const p = provider(b.provider);
  if (!p || !p.signins.length) return false;
  return b.status === "connect" || (b.status === "choose" && b.rule === 6);
}

/** The provider a need of the chart goes with, when it has one. */
const boundTo = (b: Record<string, Binding>, id: string | undefined): Provider | undefined => {
  const x = id === undefined ? undefined : b[id];
  return x && x.status !== "unmet" && x.status !== "skip" ? provider(x.provider) : undefined;
};

/**
 * The chart as installed with these bindings: each `need` proof becomes its provider's proof, `need:<id>` in a part's
 * `requires` becomes the provider's sign-in (when it must be connected), agents get the provider as a pinned channel,
 * the generated sign-ins, alive proofs and repairs are added. The needs stay: their services are generated from them.
 */
export function expandChart(c: Chart, bindings: Record<string, Binding>, o: ExpandOptions = {}): Chart {
  const carries = o.carries ?? (() => true);
  const needs = needsOf(c);
  const signins: Record<string, Signin> = { ...(c.signins ?? {}) };
  const lastSignin: Record<string, string> = {};
  for (const b of Object.values(bindings)) {
    const p = provider(b.provider);
    if (!p || !connects(b)) continue;
    for (const s of p.signins) {
      signins[s.id] ??= { use: s.use, args: { ...s.args }, proof: s.proof, why: s.why, ...(s.requires ? { requires: [...s.requires] } : {}) } as Signin;
      lastSignin[b.need] = s.id;
    }
  }
  const proofOf = (k: Check): Check | undefined => {
    if (k?.type !== "need" || (k.chart !== undefined && k.chart !== c.id)) return k;
    const p = boundTo(bindings, String(k.id));
    return p?.proof;
  };
  const proofs = (xs: Check[] | undefined) => (xs ?? []).map(proofOf).filter((k): k is Check => !!k);
  const parts = (c.parts ?? []).map(p => ({
    ...p,
    ...(p.requires ? { requires: p.requires.flatMap(r => { const n = needRefOf(r); return n === undefined ? [r] : lastSignin[n] ? [`signin:${lastSignin[n]}`] : []; }) } : {}),
    proof: proofs(p.proof),
  }));
  const alive: AliveProof[] = [];
  for (const a of c.proofs?.alive ?? []) {
    const k = proofOf(a.check);
    if (k) alive.push({ ...a, check: k });
  }
  const repairs: Repair[] = [...(c.repairs ?? [])];
  const carried = new Set<string>();
  for (const b of Object.values(bindings)) {
    const p = boundTo(bindings, b.need);
    if (!p || !p.proof || carried.has(p.id) || !carries(p.id)) continue;
    carried.add(p.id);
    for (const r of p.repairs) if (!repairs.some(x => x.id === r.id)) repairs.push({ id: r.id, kind: r.kind, args: { ...r.args } } as Repair);
    if (!alive.some(x => x.id === `need-${p.id}`)) alive.push({ id: `need-${p.id}`, check: p.proof, every: "1h", ...(p.repairs.length ? { repair: p.repairs.map(r => r.id) } : {}) });
  }
  const agents = (c.agents ?? []).map(a => {
    const out: ChartAgent = { ...a };
    const mn = needRefOf(a.model);
    if (mn !== undefined && needs[mn]?.model) out.model = { id: needs[mn].model! };
    const cn = needRefOf(a.channel);
    if (cn !== undefined) {
      const p = boundTo(bindings, cn);
      out.channel = { kind: p && !p.local && (p.id === "telegram") ? "telegram" : "none" };
    }
    if (a.permissions?.channels) out.permissions = { ...a.permissions, channels: a.permissions.channels.flatMap(ch => { const n = needRefOf(ch); if (n === undefined) return [ch]; const p = boundTo(bindings, n); return p && !p.local ? [p.id] : []; }) };
    return out;
  });
  const out: Chart = {
    ...c, signins, parts, agents: c.agents ? agents : undefined,
    proofs: { ...c.proofs, ...(c.proofs?.installed ? { installed: proofs(c.proofs.installed) } : {}), ready: proofs(c.proofs?.ready), ...(alive.length ? { alive } : {}) },
    ...(repairs.length ? { repairs } : {}),
  } as Chart;
  if (!Object.keys(signins).length) delete (out as { signins?: unknown }).signins;
  if (!c.agents) delete (out as { agents?: unknown }).agents;
  return out;
}

/** The chosen values of a release with its bindings ("need:<id>" → provider). */
export const withBindings = (values: Record<string, unknown>, b: Record<string, Binding>) => ({ ...values, ...bindingValues(b) });

/** Bindings as kept in a release record (need id → provider), and back. */
export const bindingIds = (b: Record<string, Binding>): Record<string, string> =>
  Object.fromEntries(Object.values(b).filter(x => x.provider && x.status !== "unmet" && x.status !== "skip").map(x => [x.need, x.provider!]));

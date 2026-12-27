// A chart with its needs bound (docs/standards/alta-chart-extensions-0.2.md, "Needs"): what the install plan, the guard loop and
// the agent's files read once the owner's providers are known. The sign-ins, proofs and repairs of a provider come
// from its row of the closed table (core/charts/needs.ts), never from the chart; a chart that names "need:mind" never
// learns which provider it is. Pure: no disk, no network.

import { isBundle, withBundleProofs } from "./bundle";
import { isProjectChart } from "../projects/chart";
import type { Check } from "../steps/checks";
import type { AliveProof, Chart, ChartAgent, ChartPart, Signin } from "./chart";
import { bindingValues, bindsRuntime, needRefOf, needsOf, NO_PROVIDER, provider, resolveCheckNeeds, type Binding, type Provider } from "./needs";
import { withAsked } from "./asked";
import type { Repair } from "./repairs";
import { runtimeById } from "../runtimes/registry";
import { bindRuntime } from "../runtimes/select";
import { altaAlive, altaPart, mcpAlive, mcpParts } from "./mcp";

export interface ExpandOptions {
  /**
   * Does this chart carry the alive proof and the repairs of a provider? Once per machine: the system chart (kind `system`)
   * carries those of the providers it binds; another chart carries only a provider it does not bind. Default: yes.
   */
  carries?: (provider: string) => boolean;
  /** The runtime the chart is bound to (alta-runtime §5), whose manifest `title` names it in a generated step. Default: the one `bindRuntime` picks with nothing known. */
  runtime?: string;
}

type T2 = { en: string; fr: string };

/** The id of the generated step that binds a need's provider into the runtime. */
export const bindPartId = (need: string) => `bind-need-${need}`;

/**
 * The generated part that binds a need's provider into the runtime (`runtime.bind`, alta-runtime §3 `bind`), for a
 * need whose provider `bindsRuntime` (every mind: Claude, ChatGPT, a model on this machine): after its sign-ins when it
 * has some, proven by the runtime thinking with the provider the need is bound to (`model { mind: "need:<id>" }`,
 * resolved by `expandChart`), so a new provider makes it a step to do again. "Connect {runtime} to the Claude
 * subscription": the runtime's name from its manifest, the rest from the provider's row. Undefined for any other need.
 * `primary` (RFC 0028 §4): only a system chart's bind makes the provider the runtime's default model, in its arguments
 * and its proof; another chart's lets the runtime think with the provider, its default unchanged. A system chart's
 * channel need bound to a channel whose owner is known (RFC 0041) gives the runtime's default destination: after its
 * last sign-in, "Send automatic messages on Telegram", proven by `channel { id: "need:<id>", state: "default" }`.
 */
export function bindPart(b: Binding, runtime?: string, after?: string, waits: string[] = [], primary = false): ChartPart | undefined {
  const p = provider(b.provider);
  if (!bindsRuntime(p, primary) || b.status === "unmet" || b.status === "skip") return undefined;
  const ph = p!.phrase as T2, name = runtimeById(runtime)?.title as T2 | undefined;
  if (p!.kind === "channel") return {
    id: bindPartId(b.need),
    title: { en: `Send automatic messages ${ph.en}`, fr: `Envoyer les messages automatiques ${ph.fr}` },
    do: "runtime.bind", args: { kind: b.kind, provider: `need:${b.need}`, primary: true },
    ...(after || waits.length ? { requires: [...(after ? [`signin:${after}`] : []), ...waits] } : {}),
    undo: "command",
    proof: [{ type: "channel", id: `need:${b.need}`, state: "default" } as Check],
  };
  return {
    id: bindPartId(b.need),
    title: name ? { en: `Connect ${name.en} to ${ph.en}`, fr: `Brancher ${name.fr} sur ${ph.fr}` } : { en: `Let the agents think with ${ph.en}`, fr: `Faire penser les agents avec ${ph.fr}` },
    do: "runtime.bind", args: { kind: b.kind, provider: `need:${b.need}`, ...(primary ? { primary: true } : {}) },
    ...(after || waits.length ? { requires: [...(after ? [`signin:${after}`] : []), ...waits] } : {}),
    undo: "command",
    proof: [{ type: "model", mind: `need:${b.need}`, ...(primary ? { primary: true } : {}) } as Check],
  };
}

/** The id of the part a system chart's `main` generates (its step: `part-main`). */
export const MAIN_PART_ID = "main";

/**
 * The generated part of a system chart's `main` (alta-chart §9, "The main agent"): the bound runtime's `agent.render`
 * of its own main agent with its name only (executor `agent.render-main`), proven by `identity`, undone by giving the
 * name before back. `name` stays the chart's reference ("$name"), resolved from the chosen values like any part's
 * arguments; a Text is given in English. `requires` is `main.requires` as the chart writes it (the part that sets the
 * main agent up). Undefined when the chart describes no name, or already has a part `main`.
 */
export function mainPart(c: Chart): ChartPart | undefined {
  const m = c.kind === "system" ? c.main : undefined;
  const n = m?.name;
  const name = typeof n === "string" ? n : n && typeof n === "object" ? (n as T2).en : undefined;
  if (!name || (c.parts ?? []).some(p => p.id === MAIN_PART_ID)) return undefined;
  return {
    id: MAIN_PART_ID,
    title: { en: "Name the main agent", fr: "Nommer l'agent principal" },
    do: "agent.render-main", args: { name },
    ...(Array.isArray(m?.requires) && m!.requires.length ? { requires: [...m!.requires] } : {}),
    undo: "auto",
    proof: [{ type: "identity" } as Check],
  };
}

/**
 * The chart's own parts with its generated part `main` (kind system) placed right after the last part it requires,
 * else at the end: the parts `partOrder` and `expandChart` order.
 */
export function withMainPart(c: Chart): ChartPart[] {
  const main = mainPart(c);
  // The generated part of each MCP server (§10a) comes first, after the instance's Alta server (RFC 0020 §6): the agents
  // get the tools they give once they are there.
  const alta = altaPart(c);
  const own = [...(alta ? [alta as ChartPart] : []), ...(mcpParts(c) as ChartPart[]), ...(c.parts ?? [])];
  if (main) {
    const at = Math.max(-1, ...(main.requires ?? []).map(r => own.findIndex(p => p.id === r)));
    own.splice(at < 0 ? own.length : at + 1, 0, main);
  }
  return own;
}

/** Does a binding still need its provider connected (a sign-in step)? */
export function connects(b: Binding): boolean {
  const p = provider(b.provider);
  if (!p || !p.signins.length) return false;
  return b.status === "connect" || (b.status === "choose" && b.rule === 6);
}

/**
 * One check that holds when each of `list` holds: none is undefined, one is that check, more is `all { of }` (an
 * `all` among them gives its own checks: a list is never nested). What a chart could have written itself.
 */
export function allOf(list: Check[]): Check | undefined {
  const flat = list.flatMap(k => (k?.type === "all" ? ((k as { of?: Check[] }).of ?? []) : [k]));
  return !flat.length ? undefined : flat.length === 1 ? flat[0] : ({ type: "all", of: flat } as Check);
}

/** The provider a need of the chart goes with, when it has one. */
const boundTo = (b: Record<string, Binding>, id: string | undefined): Provider | undefined => {
  const x = id === undefined ? undefined : b[id];
  return x && x.status !== "unmet" && x.status !== "skip" ? provider(x.provider) : undefined;
};

/**
 * A proof of the chart with its needs bound: `need { id }` becomes the provider's own proof; a `"need:<id>"` argument
 * becomes the id of the provider the need is bound to (`model { mind: "need:mind" }` → `model { mind: "local" }`).
 * Undefined when a need it names has no provider (the proof does not apply). An `all` binds each of its checks and
 * keeps those that apply (none: undefined; one: that check).
 */
export function boundProof(c: Pick<Chart, "id">, bindings: Record<string, Binding>, k: Check): Check | undefined {
  if (k?.type === "need" && (k.chart === undefined || k.chart === c.id)) return boundTo(bindings, String(k.id))?.proof;
  if (k?.type === "all") return allOf(((k as { of?: Check[] }).of ?? []).map(x => boundProof(c, bindings, x)).filter((x): x is Check => !!x));
  return resolveCheckNeeds(k, n => boundTo(bindings, n)?.id);
}

/** How often a channel's proof is read. */
const CHANNEL_EVERY = "15m";

/**
 * The system chart with the channels the machine holds and no chart is bound to (RFC 0076): a WhatsApp linked for the
 * main agent alone answers people as any other, so its proof is read and it is started again when it gave up. Its proof
 * is the sign-in's own (somebody may still have to pair: no breakdown), its repair the one that needs nobody.
 */
export function withHeldChannels(c: Chart, held: readonly string[]): Chart {
  const alive: AliveProof[] = [...(c.proofs?.alive ?? [])], repairs: Repair[] = [...(c.repairs ?? [])];
  for (const id of held) {
    const p = provider(id), check = p?.signins[0]?.proof, mend = p?.repairs.filter(r => r.kind === "channel.reconnect") ?? [];
    if (!p || p.kind !== "channel" || !check || alive.some(a => a.id === `need-${id}`)) continue;
    for (const r of mend) if (!repairs.some(x => x.id === r.id)) repairs.push({ id: r.id, kind: r.kind, args: { ...r.args } } as Repair);
    alive.push({ id: `need-${id}`, check, every: CHANNEL_EVERY, ...(mend.length ? { repair: mend.map(r => r.id) } : {}) });
  }
  return { ...c, proofs: { ...c.proofs, alive }, repairs };
}

/**
 * The chart as installed with these bindings: each `need` proof becomes its provider's proof, `need:<id>` in a part's
 * `requires` becomes the provider's sign-in (when it must be connected), agents get the provider as a pinned channel,
 * the generated sign-ins, alive proofs and repairs are added. The needs stay: their services are generated from them.
 */
export function expandChart(c: Chart, bindings: Record<string, Binding>, o: ExpandOptions = {}): Chart {
  // A bundle (RFC 0037): nothing to bind, its ready proofs generated, one chart check per member.
  if (isBundle(c)) return withBundleProofs(c);
  c = withAsked(c);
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
  const proofOf = (k: Check): Check | undefined => boundProof(c, bindings, k);
  const proofs = (xs: Check[] | undefined) => (xs ?? []).map(proofOf).filter((k): k is Check => !!k);
  // A provider bound into the runtime (a mind the owner signs in to): one generated part per need, after its sign-ins.
  const runtime = o.runtime ?? (() => { const r = bindRuntime(c); return r.ok ? r.id : undefined; })();
  const binds: Record<string, ChartPart> = {};
  // The bind also waits for the other requirements of the first part that waits for the need (RFC 0003 §3): a mind is
  // bound into the runtime only once the part that installs the runtime is done.
  const waitsOf = (need: string): string[] => {
    const first = (c.parts ?? []).find(p => (p.requires ?? []).some(r => needRefOf(r) === need) || Object.values(p.args ?? {}).some(v => needRefOf(v) === need));
    return (first?.requires ?? []).filter(r => needRefOf(r) === undefined);
  };
  // One default destination per machine (RFC 0041): the system chart's first channel need gives it, never a second one
  // (an alert need is a channel too).
  const firstChannel = Object.keys(needs).find(n => (needs as Record<string, { kind?: string }>)[n]?.kind === "channel");
  for (const b of Object.values(bindings)) {
    if (b.kind === "channel" && b.need !== firstChannel) continue;
    // A project chart's minds are the coding tool's own sign-ins (RFC 0029 §5): nothing is bound into the runtime.
    const bp = needs[b.need] && !isProjectChart(c) ? bindPart(b, runtime, lastSignin[b.need], waitsOf(b.need), c.kind === "system") : undefined;
    if (bp && !(c.parts ?? []).some(x => x.id === bp.id)) binds[b.need] = bp;
  }
  const own = withMainPart(c);
  // A part's "need:<id>" requirement: the generated bind when there is one, else the last sign-in, else nothing.
  // A mind's bind comes before the parts (they think with it); the channel's default destination after them all (RFC 0041):
  // it only tells the runtime where automatic messages go, once the rest is in place.
  const isLast = (p: ChartPart) => p.proof?.[0]?.type === "channel";
  // The channel's step waits for every other part too, so it is the last one to do (a runtime set up, then told).
  const generated = Object.values(binds).map(p => ({ ...p, ...(isLast(p) ? { requires: [...(p.requires ?? []), ...own.map(o => o.id)] } : {}), proof: proofs(p.proof) }));
  const parts: ChartPart[] = [...generated.filter(p => !isLast(p)), ...own.map(p => ({
    ...p,
    ...(p.requires ? { requires: p.requires.flatMap(r => { const n = needRefOf(r); return n === undefined ? [r] : binds[n] && binds[n].proof?.[0]?.type === "model" ? [binds[n].id] : lastSignin[n] ? [`signin:${lastSignin[n]}`] : []; }) } : {}),
    proof: proofs(p.proof),
  })), ...generated.filter(isLast)];
  const alive: AliveProof[] = [];
  // Each MCP server is proven alive by its own check: a failure offers its part's step again (§10a).
  for (const a of [...altaAlive(c), ...mcpAlive(c)]) if (!(c.proofs?.alive ?? []).some(x => x.id === a.id)) alive.push(a as AliveProof);
  // An alive proof whose `when` names a need is read only while that need is bound to a provider it lists (or to any
  // provider, without `is`): an `ollama` service proof is not read on a machine that thinks with Claude.
  const bound = bindingValues(bindings);
  const needHolds = (w: AliveProof["when"]) => !w || !("need" in w) || (w.is ? w.is.some(x => String(x) === String(bound[`need:${w.need}`])) : bound[`need:${w.need}`] !== undefined);
  // What tells two proofs apart: the check, its repairs, and the value `when` names (one proof per answer, each kept).
  const same = (check: unknown, a: AliveProof) => JSON.stringify([check, a.repair ?? [], a.when && "value" in a.when ? a.when : null]);
  for (const a of c.proofs?.alive ?? []) {
    if (!needHolds(a.when)) continue;
    const k = proofOf(a.check);
    // Two proofs left with the same check and repairs (ollama-up and ollama-up-mind when Ollama serves both needs) are
    // read once: the first one, so one failure never runs the same repair twice in a round.
    if (k && !alive.some(x => same(x.check, x) === same(k, a))) alive.push({ ...a, check: k });
  }
  const repairs: Repair[] = [...(c.repairs ?? [])];
  const carried = new Set<string>();
  // A carried provider that pulls local models (an embeddings provider: `ollama`) adds them to the chart's `models`,
  // the targets its `model.pull` repair may name (RFC 0005 §1).
  const models = [...(c.models ?? [])];
  for (const b of Object.values(bindings)) {
    const p = boundTo(bindings, b.need);
    if (!p || !p.proof || carried.has(p.id) || !carries(p.id)) continue;
    carried.add(p.id);
    if (p.kind !== "mind") for (const m of p.models ?? []) if (!models.includes(m)) models.push(m);
    for (const r of p.repairs) if (!repairs.some(x => x.id === r.id)) repairs.push({ id: r.id, kind: r.kind, args: { ...r.args } } as Repair);
    // A provider that runs as a service here, which the guard can start again, is read at each round: its proof is a local
    // read, and an hour of outage is long. A channel that gave up answers nobody: every quarter of an hour. The others (a
    // sign-in) ask a program or a service: once an hour.
    const every = p.repairs.some(r => r.kind === "service.restart") ? "5m" : p.kind === "channel" ? CHANNEL_EVERY : "1h";
    if (!alive.some(x => x.id === `need-${p.id}`)) alive.push({ id: `need-${p.id}`, check: p.proof, every, ...(p.repairs.length ? { repair: p.repairs.map(r => r.id) } : {}) });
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
  // A provider a chart puts on the machine (a voice on this machine: local-voice): that chart is required, installed
  // first like any chart of `requires.charts`.
  const reqCharts = [...(c.requires?.charts ?? [])];
  for (const b of Object.values(bindings)) {
    const p = boundTo(bindings, b.need);
    if (p?.chart && p.chart !== c.id && !reqCharts.some(r => r.id === p.chart)) reqCharts.push({ id: p.chart, version: ">=0.0.0" });
  }
  const out: Chart = {
    ...c, signins, parts, agents: c.agents ? agents : undefined,
    ...(reqCharts.length ? { requires: { ...c.requires, charts: reqCharts } } : {}),
    proofs: { ...c.proofs, ...(c.proofs?.installed ? { installed: proofs(c.proofs.installed) } : {}), ready: proofs(c.proofs?.ready), ...(alive.length ? { alive } : {}) },
    ...(repairs.length ? { repairs } : {}),
    ...(models.length ? { models } : {}),
  } as Chart;
  if (!alive.length) delete (out.proofs as { alive?: unknown }).alive;   // every alive proof left out: none, not the chart's own
  if (!Object.keys(signins).length) delete (out as { signins?: unknown }).signins;
  if (!c.agents) delete (out as { agents?: unknown }).agents;
  return out;
}

/** The chosen values of a release with its bindings ("need:<id>" → provider). */
export const withBindings = (values: Record<string, unknown>, b: Record<string, Binding>) => ({ ...values, ...bindingValues(b) });

/** Bindings as kept in a release record (need id → provider), and back. */
export const bindingIds = (b: Record<string, Binding>): Record<string, string> =>
  Object.fromEntries(Object.values(b).filter(x => x.provider && x.status !== "unmet" && x.status !== "skip").map(x => [x.need, x.provider!]));
/**
 * What a release record keeps of its needs (alta-chart-extensions-0.2 §4): the provider of each bound need, and `none` for an
 * optional need the owner left unticked (rule 0), so that the steps, an upgrade and the guard leave it out too. A need
 * left out because nothing is connected keeps nothing: it is decided again when something is.
 */
export const recordedIds = (b: Record<string, Binding>): Record<string, string> =>
  ({ ...bindingIds(b), ...Object.fromEntries(Object.values(b).filter(x => x.status === "skip" && x.rule === 0).map(x => [x.need, NO_PROVIDER])) });

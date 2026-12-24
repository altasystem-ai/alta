/**
 * A quest whose steps come from a chart (RFC 0003 §4, alta.game/0.3 `from`): the game renders them with the chart's
 * install plan (core/charts/plan.ts; rendered by `renderFrom`, core/quests/from-chart.ts), and `alta lint` checks what needs the chart: the ids
 * `from` names, the steps a quest gives words to, and, with the whole game, that the quests of a chart install all of
 * it once (`quest.from-cover`) in an order their `requires` allows (`quest.from-order`). The shape of `from` is checked
 * by `checkGame` (core/quests/standard.ts), which needs no chart. Pure: the charts come from the caller.
 */

import type { Chart } from "../charts/chart";
import { altaPart, mcpParts } from "../charts/mcp";
import { withAsked } from "../charts/asked";
import { needsOf, PROVIDERS, candidates } from "../charts/needs";
import { installPlan, type PlanOptions, type PlanSelector } from "../charts/plan";
import { isGeneratedStepId } from "../charts/plan-ids";
import { refOf, type Value } from "../charts/values";
import { renderFrom } from "./from-chart";
import { renderable } from "./renderable";
export { renderable } from "./renderable";
import { allQuests, type Game, type QuestDef, type QuestFrom } from "./standard";

/** A chart the game knows, by id, and how to render it on this machine (its release, the player's bindings, the host). */
export type ChartResolver = (id: string) => { chart: Chart; options?: PlanOptions } | undefined;

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const fromOf = (q: QuestDef): QuestFrom | undefined => (isObj(q.from) && typeof q.from.chart === "string" ? q.from : undefined);
const list = (f: QuestFrom, k: "parts" | "signins" | "needs" | "values"): string[] => (Array.isArray(f[k]) ? f[k]!.filter(x => typeof x === "string") : []);

/** The quests of the game whose `from` names a chart, by chart id, in the game's order. */
export function fromQuests(game: Game): Map<string, QuestDef[]> {
  const out = new Map<string, QuestDef[]>();
  for (const { q } of allQuests(game)) {
    const f = fromOf(q);
    if (f) out.set(f.chart, [...(out.get(f.chart) ?? []), q]);
  }
  return out;
}

/** Every quest uid a quest requires, directly or through `requires`. */
function requiresOf(game: Game): (uid: string) => Set<string> {
  const byUid = new Map(allQuests(game).map(x => [x.q.uid, x.q]));
  const memo = new Map<string, Set<string>>();
  const walk = (uid: string, seen = new Set<string>()): Set<string> => {
    const m = memo.get(uid);
    if (m) return m;
    const out = new Set<string>();
    for (const r of byUid.get(uid)?.requires ?? []) {
      if (seen.has(r)) continue;
      out.add(r);
      for (const x of walk(r, new Set([...seen, uid]))) out.add(x);
    }
    memo.set(uid, out);
    return out;
  };
  return uid => walk(uid);
}

/** The quests of a chart that require no other quest of that chart: the first one carries the consent. */
function roots(quests: QuestDef[], req: (uid: string) => Set<string>): QuestDef[] {
  const uids = new Set(quests.map(q => q.uid));
  return quests.filter(q => ![...req(q.uid)].some(u => u !== q.uid && uids.has(u)));
}

/** The uid of the quest that carries the consent of each chart named by a `from`. */
export function consentCarriers(game: Game): Map<string, string> {
  const req = requiresOf(game);
  const out = new Map<string, string>();
  for (const [chart, qs] of fromQuests(game)) out.set(chart, (roots(qs, req)[0] ?? qs[0]).uid);
  return out;
}

/**
 * The game with each `from` quest rendered: its own steps, then the generated steps of what it names, in the chart's
 * order (RFC 0003 §4). A chart the resolver does not know, or that cannot be installed here, gives no generated step:
 * the quest is shown with the reason (`fromBlocked`), never done. No special case for any chart.
 */
export function expandFrom(game: Game, resolve: ChartResolver): Game {
  if (!allQuests(game).some(x => fromOf(x.q))) return game;
  const carriers = consentCarriers(game);
  return {
    ...game,
    branches: game.branches.map(b => ({
      ...b,
      quests: b.quests.map(q => {
        const f = fromOf(q);
        if (!f) return q;
        const r = resolve(f.chart);
        if (!r) return { ...q, steps: q.steps.filter(s => !isGeneratedStepId(s.id)), fromBlocked: { reason: "Unknown", detail: `the chart ${f.chart} is not here` } };
        return renderFrom(q, r.chart, { ...(r.options ?? {}), consent: carriers.get(f.chart) === q.uid });
      }),
    })),
  };
}

// ---------------------------------------------------------------- lint

/** What a chart declares that `from` may name, by list. */
function declared(chart: Chart): Record<"parts" | "signins" | "needs" | "values", Set<string>> {
  return {
    // The MCP servers it gives are parts too (alta-chart §10a): a quest that leaves one out leaves the agents without it.
    parts: new Set([...(chart.parts ?? []), ...mcpParts(chart), ...[altaPart(chart)].filter(p => !!p)].map(p => p!.id)),
    signins: new Set(Object.keys(withAsked(chart).signins ?? {})),
    needs: new Set(Object.keys(needsOf(chart))),
    values: new Set(Object.keys(chart.values ?? {})),
  };
}
const SINGULAR = { parts: "part", signins: "sign-in", needs: "need", values: "value" } as const;

/**
 * Problems of the `from` quests of a game that need their charts (empty = fine). `charts`: the charts the game knows
 * (the build's catalog, the charts of the same pack). Rules: `quest.from` (an unknown chart or id), `quest.from-step`
 * (words for a step this quest does not render, a choice or an input the step does not have), `quest.from-cover` and
 * `quest.from-order` (with the whole game).
 */
export function fromProblems(game: Game, charts: (id: string) => Chart | undefined): string[] {
  const p: string[] = [];
  const req = requiresOf(game);
  const carriers = consentCarriers(game);
  for (const [id, quests] of fromQuests(game)) {
    const chart = charts(id);
    if (!chart) {
      for (const q of quests) p.push(`${q.uid}: from: chart ${id} is not a chart the game knows (the build's catalog, or a chart of the same pack)`);
      continue;
    }
    const has = declared(chart);
    // The ids each quest names, and what it gives words to.
    for (const q of quests) {
      const f = q.from as QuestFrom;
      for (const k of ["parts", "signins", "needs", "values"] as const)
        for (const x of list(f, k)) if (!has[k].has(x)) p.push(`${q.uid}: from: ${k}: ${x} is not a ${SINGULAR[k]} of ${id} (${[...has[k]].join(", ") || "none"})`);
      const can = renderable(chart, f, carriers.get(id) === q.uid);
      for (const s of q.steps ?? []) {
        if (!isGeneratedStepId(s?.id)) continue;
        const at = `${q.uid}/${s.id}`;
        if (!can.has(s.id)) {
          p.push(`${at}: from: ${s.id} is not a step this quest renders from ${id}${s.id === "consent" || s.id.startsWith("requires-") ? " (the consent comes with the quest that requires no other quest of the chart)" : ""}`);
          continue;
        }
        const ids = can.get(s.id);
        if (!ids) continue;
        for (const k of ["choices", "inputs"] as const)
          for (const x of (Array.isArray(s[k]) ? s[k] : []) as { id?: unknown }[])
            if (typeof x?.id === "string" && !ids[k]!.has(x.id)) p.push(`${at}: from: ${k} ${x.id} is not one of the step's (${[...ids[k]!].join(", ") || "none"})`);
      }
    }
    // Cover: every part, sign-in, need and value of the chart, and ready, named by exactly one quest.
    const first = quests[0].uid;
    for (const k of ["parts", "signins", "needs", "values"] as const) for (const x of has[k]) {
      const by = quests.filter(q => list(q.from as QuestFrom, k).includes(x));
      if (!by.length) p.push(`${first}: from: ${id}: the ${SINGULAR[k]} ${x} is named by no quest (each is named by one)`);
      for (const q of by.slice(1)) p.push(`${q.uid}: from: ${id}: the ${SINGULAR[k]} ${x} is named by ${by[0].uid} too (each is named by one)`);
    }
    const ready = quests.filter(q => (q.from as QuestFrom).ready === true);
    if (!ready.length) p.push(`${first}: from: ${id}: ready is named by no quest (one quest ends with the chart's ready proofs)`);
    for (const q of ready.slice(1)) p.push(`${q.uid}: from: ${id}: ready is named by ${ready[0].uid} too (one quest ends with the chart's ready proofs)`);
    // Order: one quest carries the consent; a quest whose steps come after another's in the chart's order requires it.
    const top = roots(quests, req);
    for (const q of top.slice(1)) p.push(`${q.uid}: from: ${id}: ${top[0].uid} and this quest require no other quest of the chart; one carries the consent (add the other to requires)`);
    const plain = installPlan(chart, {}).install;
    const index = (q: QuestDef) => {
      const want = new Set<PlanSelector>([...list(q.from as QuestFrom, "parts").map(x => `part:${x}` as const), ...list(q.from as QuestFrom, "needs").map(x => `need:${x}` as const),
        ...list(q.from as QuestFrom, "values").map(x => `value:${x}` as const), ...list(q.from as QuestFrom, "signins").map(x => `signin:${x}` as const), ...((q.from as QuestFrom).ready === true ? ["ready" as const] : [])]);
      return plain.steps.map((s, i) => [s.id, i] as const).filter(([sid]) => want.has(plain.steps.find(s => s.id === sid)!.selector as PlanSelector));
    };
    const at = new Map(quests.map(q => [q.uid, index(q)]));
    for (const a of quests) for (const b of quests) {
      if (a === b || req(a.uid).has(b.uid)) continue;
      const mine = at.get(a.uid)!, theirs = at.get(b.uid)!;
      if (!mine.length || !theirs.length) continue;
      const last = Math.max(...mine.map(([, i]) => i));
      const before = theirs.find(([, i]) => i < last);
      if (before) p.push(`${a.uid}: from: ${id}: its steps wait for ${before[0]} of ${b.uid}, which it does not require (add ${b.uid} to requires, or move the id)`);
    }
  }
  return p;
}

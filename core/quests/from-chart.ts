/**
 * How the game renders a chart: the chart's install plan (core/charts/plan.ts) as the game's quests. The plan is the
 * protocol's and knows nothing of quests; this file is the only place where its words become game words
 * (GAME_RENDERING): a quest uid, an act, a giver, a reward. The game plays what it returns like any other
 * alta.quests/0.3 fragment.
 *
 *   <branch>.<chart>.install   the plan's `install` section (`<branch>.<space>.<chart>.install` for an instance of a
 *                              space other than `default`, and so for the two below)
 *   <branch>.<chart>.remove    its `remove` section, when the owner asked to remove it and a part has an undo
 *   <branch>.<chart>.rollback  its `rollback` section, after `alta rollback`
 *
 * And a quest with `from` (RFC 0003 §4): its own steps, then the plan's steps of what it names, with its words.
 * A chart may give the game's words for its generated steps in its World extension (`extensions["alta.world"].words`,
 * docs/standards/alta-world-extension-0.1.md): the same replacement, under a quest's own.
 */

import type { Chart } from "../charts/chart";
import { bind } from "../charts/needs";
import { installability, installPlan, type InstallPlan, type PlanOptions, type PlanSelector } from "../charts/plan";
import { isGeneratedStepId } from "../charts/plan-ids";
import type { Choice, Input, Step } from "../steps/step";
import type { QuestDef, QuestFragment, QuestFrom } from "./standard";
import { worldOf, type StepWords } from "../world/extension";

type T2 = { en: string; fr: string };

/** The plan's words → the game's words (what the docs page "How the game renders a chart" lists). */
export const GAME_RENDERING = [
  { chart: "release (install)", game: "quest", how: "<branch>.<chart>.install: the owner's yes (the release is written then), the charts required, then each part preceded by the needs, sign-ins and values it waits for, then the proofs" },
  { chart: "uninstall", game: "quest", how: "<branch>.<chart>.remove: each part's undo, in reverse order" },
  { chart: "rollback", game: "quest", how: "<branch>.<chart>.rollback: the owner's yes, then the parts and proofs of the revision gone back to" },
  { chart: "part", game: "quest step", how: "an action step: its executor's plan card, then the owner's yes" },
  { chart: "sign-in", game: "quest step", how: "an action step that asks the secret or the code at its step, never as a value" },
  { chart: "proof", game: "achievement", how: "a check step that turns green when the proof holds" },
  { chart: "requires", game: "talent tree", how: "a check step per chart required: the tree shows what unlocks what" },
  { chart: "capability", game: "skill", how: "what the chart lets the agents do, shown as a skill once its proofs hold" },
  { chart: "locality, services", game: "a line and a list on the consent step", how: "how much it needs the network, then each online service that applies: why, account or not, what leaves the machine" },
  { chart: "value", game: "quest step", how: "`value-<id>`: a choice (a choice or a yes/no value) or one field (any other kind), kept in the release; filled by `from`, it shows the answer and \"change\"" },
  { chart: "need", game: "a line on the consent step, a choice step, then sign-in steps", how: "the consent step says which provider each need is bound to (\"Thinking with the Claude subscription · change\"); `need-<id>` lists the providers this machine can carry, answered with no question when the player's own pick, their default or the only candidate fits (\"change\" when there is more than one), asked otherwise; then the provider's sign-ins when it is not connected yet, or one sign-in step per site of a browser; a mind signed in to is then bound into the runtime (\"Connect {runtime} to the Claude subscription\", the runtime named by its manifest title)" },
] as const;

/** What the game's quests of a chart are rendered with: the plan's options, and where the quests sit in the game. */
export interface ChartQuestsOptions extends PlanOptions {
  /** The branch the quests join (default "core"). */
  branch?: string;
  /** The act the quests sit in (default 2). */
  act?: number;
  /** The owner asked to remove it: the remove quest is part of the fragment. */
  removing?: boolean;
}

/**
 * The uid of a chart's generated quest (`install`, `remove`, `rollback`) in a branch: `<branch>.<chart>.<what>` for an
 * instance of the machine scope or of the space `default` (their objects keep bare names, RFC 0020 §5), and
 * `<branch>.<space>.<chart>.<what>` for an instance of any other space. A space id and a chart id hold no dot, so the
 * number of segments tells the two apart.
 */
export function chartQuestUid(chart: string, space?: string, what: "install" | "remove" | "rollback" = "install", branch = "core"): string {
  return space && space !== "default" && space !== "machine" ? `${branch}.${space}.${chart}.${what}` : `${branch}.${chart}.${what}`;
}

const INSTANCE_QUEST = /^([a-z0-9_][a-z0-9_-]*)\.(?:([a-z][a-z0-9-]{1,31})\.)?([a-z0-9][a-z0-9-]{0,63})\.(install|remove|rollback)$/;
/**
 * The instance a generated quest's uid names, with its branch and what it does: `{ branch, chart, space?, what }`, or
 * undefined. `space` is absent for the machine scope and `default` (chartQuestUid).
 */
export function chartQuestOf(uid: unknown): { branch: string; chart: string; space?: string; what: "install" | "remove" | "rollback" } | undefined {
  const m = typeof uid === "string" ? INSTANCE_QUEST.exec(uid) : null;
  if (!m || m[2] === "default" || m[2] === "machine") return undefined;
  return { branch: m[1], chart: m[3], ...(m[2] ? { space: m[2] } : {}), what: m[4] as "install" | "remove" | "rollback" };
}

/**
 * The instance whose generated install quest a uid names (`core.<chart>.install`, `core.<space>.<chart>.install`: the
 * branch the server renders installs in), as `<chart>` or `<space>/<chart>`, or undefined. A guide may play it for any
 * chart of the server's catalog, installed or not: the client asks for it (GET /api/game?install=<chart> or
 * <space>/<chart>) and the server renders it, its consent first (alta-onboarding-0.3, "A chart's install").
 */
export function installQuestChart(uid: unknown): string | undefined {
  const q = chartQuestOf(uid);
  return q && q.branch === "core" && q.what === "install" ? (q.space ? `${q.space}/${q.chart}` : q.chart) : undefined;
}

/** The install and remove quests of a chart (and its rollback quest after `alta rollback`), as an alta.quests/0.3 fragment. */
export function chartToQuests(chart: Chart, o: ChartQuestsOptions = {}): QuestFragment {
  return planToQuests(installPlan(chart, o), o, chartWords(chart));
}

/** The game's words for the generated steps of a chart (its World extension's `words`), by step id. */
export const chartWords = (chart: Chart | undefined): Readonly<Record<string, StepWords>> => (chart ? worldOf(chart)?.words ?? {} : {});

/**
 * An install plan as the game's quests: install, then rollback when the plan has one, then remove when asked. `words`:
 * the game's words for its generated steps, by id (chartWords).
 */
export function planToQuests(plan: InstallPlan, o: Pick<ChartQuestsOptions, "branch" | "act" | "removing" | "space"> = {}, words: Readonly<Record<string, StepWords>> = {}): QuestFragment {
  const branch = o.branch ?? "core";
  // An instance of a space other than `default` gets uids that name its space (chartQuestUid).
  const uid = (what: "install" | "remove" | "rollback") => chartQuestUid(plan.chart, o.space, what, branch);
  const qid = (what: string) => (o.space && o.space !== "default" ? `${o.space}--${plan.chart}-${what}` : `${plan.chart}-${what}`);
  const worded = (steps: Step[]) => steps.map(s => withWords(s, words[s.id] as Words | undefined));

  const install: QuestDef = {
    id: qid("install"), uid: uid("install"), act: o.act ?? 2, giver: "operator",
    title: plan.install.title, summary: plan.install.summary, reward: { xp: 40 }, steps: worded(plan.install.steps),
  } as QuestDef;
  const quests = [install];
  if (plan.rollback) quests.push({
    id: qid("rollback"), uid: uid("rollback"), act: o.act ?? 2, giver: "operator", requires: [uid("install")],
    title: plan.rollback.title, summary: plan.rollback.summary, reward: { xp: 0 }, steps: worded(plan.rollback.steps),
  } as QuestDef);
  if (o.removing && plan.remove.steps.length) quests.push({
    id: qid("remove"), uid: uid("remove"), act: o.act ?? 2, giver: "operator", requires: [uid("install")],
    title: plan.remove.title, summary: plan.remove.summary, reward: { xp: 0 }, steps: plan.remove.steps,
  } as QuestDef);
  return { schema: "alta.quests/0.3", branch, quests } as QuestFragment;
}

// ---------------------------------------------------------------- a quest that renders a chart: `from` (RFC 0003 §4)

/** The selectors a `from` names; `consent` when the quest carries the chart's consent (rule `quest.from-order`). */
export function fromSelectors(f: QuestFrom, consent: boolean): Set<PlanSelector> {
  const out = new Set<PlanSelector>(consent ? ["consent"] : []);
  for (const id of f.parts ?? []) out.add(`part:${id}`);
  for (const id of f.needs ?? []) out.add(`need:${id}`);
  for (const id of f.values ?? []) out.add(`value:${id}`);
  for (const id of f.signins ?? []) out.add(`signin:${id}`);
  if (f.ready === true) out.add("ready");
  return out;
}

/** The words a `from` quest may give a generated step, and a choice or an input of it. */
export const FROM_WORD_KEYS = ["id", "title", "hint", "ask", "choices", "inputs"] as const;
export const FROM_ITEM_KEYS = ["id", "label", "hint"] as const;

type Words = { title?: unknown; hint?: unknown; ask?: unknown; choices?: unknown; inputs?: unknown };
type ItemWords = { id?: unknown; label?: unknown; hint?: unknown };
const itemWords = <T extends { id: string; label?: unknown; hint?: unknown }>(items: T[] | null | undefined, given: unknown): T[] | null | undefined => {
  if (!items || !Array.isArray(given)) return items;
  return items.map(x => {
    const w = (given as ItemWords[]).find(g => g?.id === x.id);
    return w ? { ...x, ...(w.label !== undefined ? { label: w.label } : {}), ...(w.hint !== undefined ? { hint: w.hint } : {}) } : x;
  });
};

/**
 * A generated step with the words a quest gives it (RFC 0003 §4, the text replacement of alta-chart §15): its title,
 * hint and ask, the label and hint of its choices and inputs, by id. Never anything else; the consent keeps its hint.
 */
export function withWords(st: Step, w: Words | undefined): Step {
  if (!w) return st;
  return {
    ...st,
    ...(w.title !== undefined ? { title: w.title } : {}),
    ...(w.hint !== undefined && st.id !== "consent" ? { hint: w.hint } : {}),
    ...(w.ask !== undefined ? { ask: w.ask } : {}),
    ...(st.choices ? { choices: itemWords(st.choices as Choice[], w.choices) } : {}),
    ...(st.inputs ? { inputs: itemWords(st.inputs as (Input & { id: string })[], w.inputs) } : {}),
  } as Step;
}

/**
 * A quest with `from`, rendered (RFC 0003 §4): its own steps first (those whose id is not a generated id), then the
 * generated steps of what `from` names, in the chart's order, with the words the quest gives them. `consent`: this
 * quest carries the chart's consent. A chart that cannot be installed here gives no generated step: the quest says why
 * (`fromBlocked`), never done.
 */
export function renderFrom(q: QuestDef, chart: Chart, o: PlanOptions & { consent?: boolean } = {}): QuestDef {
  const f = q.from as QuestFrom;
  const own = q.steps.filter(s => !isGeneratedStepId(s.id));
  const words = new Map(q.steps.filter(s => isGeneratedStepId(s.id)).map(s => [s.id, s as Words]));
  const { from: _f, fromBlocked: _b, ...rest } = q;
  const bindings = o.bindings ?? bind(chart, o.setup ?? {}, o.host);
  const here = o.host ? installability(chart, o.host, o.setup) : { ok: true as const };
  const unmet = Object.values(bindings).find(b => b.status === "unmet");
  const blocked = !here.ok ? { reason: here.reason, detail: here.detail }
    : unmet ? { reason: "NeedUnmet", detail: (unmet.reason as T2 | undefined)?.en ?? unmet.need } : undefined;
  if (blocked) return { ...rest, from: f, steps: own, fromBlocked: blocked } as QuestDef;
  const plan = installPlan(chart, { ...o, bindings });
  const want = fromSelectors(f, !!o.consent);
  const given = chartWords(chart);
  const generated = plan.install.steps.filter(s => want.has(s.selector as PlanSelector)).map(s => withWords(withWords(s, given[s.id] as Words | undefined), words.get(s.id)));
  return { ...rest, from: f, steps: [...own, ...generated] } as QuestDef;
}

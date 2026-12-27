// Alta World's kinds of document for the SDK's `validate` (../kinds.ts): the game and its quest packs, the onboarding
// guide, cinematics, universe packs and universe folders, with the SDK's own rules on quests (step kinds, the charts a
// quest's `from` names); and its part in checking a chart (the environment of the `alta.world` extension, and the same
// rules on the quests it carries, with the rules of the game's step kinds). "@altasystem/sdk/world" registers them
// when imported.

import { fromProblems } from "../../../../core/quests/from";
import { checkGame, checkFragment, upgradeGame, mergeFragments, allQuests, type Branch, type Game, type QuestDef, type QuestFragment } from "../../../../core/quests/standard";
import { appStepKind, stepKindProblem } from "../../../../core/steps/step";
import { checkOnboarding } from "../../../../core/onboarding/onboarding";
import { checkCinematics } from "../../../../core/cinematics/cinematics";
import { checkPack } from "../../../../core/universe/pack";
import { checkUniverse, type Copy, type Universe } from "../../../../core/universe/contract";
import type { Chart } from "../../../../core/charts/chart";
import { AGENT_ROLES, ENTITY_KINDS } from "../../../../core/worldmodel/types";
// Alta World's extension of a chart: importing it registers its validator (core/charts/extensions.ts).
import { worldOf, WORLD_EXTENSION_ID, type WorldEnv } from "../../../../core/world/extension";
import { registerChartApp, registerKind, type Env, type KindInfo } from "../kinds";
import { WORLD_SCHEMAS } from "./schemas";

declare module "../kinds" {
  /** What Alta World's documents are checked against. */
  interface Env {
    /** The game the content joins (default: none; quests and guides are then checked against their own quests only). */
    game?: Game;
    /** The game with the other content checked at the same time: what a quest's `requires` may name (default: `game`).
     *  Without it, the `requires` of a game file are not looked for: a branch alone may ask for a quest of the game it joins. */
    gameAround?: Game;
    /** Scene ids an onboarding may play (its sibling cinematics). */
    sceneIds?: Set<string>;
    /** Every word of the neutral layers (dist/neutral-words.json): a universe's own words must not be one of them. */
    neutralTokens?: Set<string>;
    /** Names and ids of the universes already there. */
    otherNames?: string[];
    denylist?: string[];
  }
}

/** Alta World's kinds, with the page of docs/standards that describes each. */
export const WORLD_KINDS: readonly KindInfo[] = [
  { kind: "game", schemas: ["alta.game/0.1", "alta.game/0.2", "alta.game/0.3"], title: "game (branches of quests)", guide: "docs/standards/alta-game-0.3.md", space: "world" },
  { kind: "quests", schemas: ["alta.quests/0.2", "alta.quests/0.3"], title: "quest pack (fragment of a branch)", guide: "docs/standards/alta-game-0.3.md", space: "world" },
  { kind: "onboarding", schemas: ["alta.onboarding/0.1", "alta.onboarding/0.2", "alta.onboarding/0.3"], title: "onboarding guide", guide: "docs/standards/alta-onboarding-0.3.md", space: "world" },
  { kind: "cinematics", schemas: ["alta.cinematics/0.1"], title: "cinematics", guide: "docs/standards/alta-cinematics-0.1.md", space: "world" },
  { kind: "universe", schemas: ["alta.universe/0.1"], title: "universe pack", guide: "docs/standards/alta-universe-0.1.md", space: "world" },
  { kind: "universe-folder", schemas: [], title: "universe folder (universe.json, vocabulary.json, palette.json, copy/)", guide: "docs/standards/alta-universe-0.1.md", space: "world" },
];

const questUidsOf = (g: Game | undefined) => new Set(g ? allQuests(g).map(x => x.q.uid) : []);

/**
 * SDK rule on top of core: a file's step kind is the protocol's or one a registered app adds, the game's own included
 * (rule `step.kind`, RFC 0009). Core accepts any well-formed kind, because a client feature of the game may draw its
 * own; a file an author writes cannot add one.
 */
function stepKinds(quests: unknown): string[] {
  const p: string[] = [];
  for (const q of Array.isArray(quests) ? quests : []) for (const s of Array.isArray(q?.steps) ? q.steps : []) {
    if (typeof s?.kind !== "string" || !/^[a-z][a-z0-9-]{1,31}$/.test(s.kind)) continue;
    const why = stepKindProblem(s.kind);
    if (why) p.push(`${q.uid}/${s.id}: ${why}`);
  }
  return p;
}

/** The rules of a registered app's step kind on the quests of a chart's extension (core checks them in a game and a
 *  pack; a chart's quests are checked without the game they join). */
function kindRules(quests: unknown[]): string[] {
  const p: string[] = [];
  for (const q of quests as { uid?: string; steps?: unknown }[]) for (const s of Array.isArray(q?.steps) ? q.steps : []) {
    const k = typeof s?.kind === "string" ? appStepKind(s.kind) : undefined;
    if (k?.problems && s?.id) p.push(...k.problems(`${q.uid}/${s.id}`, s));
  }
  return p;
}

/** The rules of `from` that need the charts (core/quests/from.ts): with `env.charts`, else a warning when a quest has `from`. */
function withCharts(game: Game, env: Env, warnings: string[]): string[] {
  if (!allQuests(game).some(x => x.q.from !== undefined)) return [];
  if (!env.charts) { warnings.push("no charts given: the ids of from are not checked against their chart"); return []; }
  const byId = new Map((env.charts as readonly Chart[]).map(c => [c.id, c]));
  return fromProblems(game, id => byId.get(id));
}

/** The fields of a quest and of a step, as the JSON Schema of alta.quests names them. */
const fieldsOf = (def: "quest" | "step") => ["$comment", ...Object.keys((WORLD_SCHEMAS["alta.quests"].$defs as Record<string, { properties: object }>)[def].properties)];
const QUEST_FIELDS = fieldsOf("quest"), STEP_FIELDS = fieldsOf("step");

/** Warnings on quests that core reads without a word: a field it does not know (it is ignored), a `giver` that is no
 *  agent, and, with the game, what names nothing in it: a `requires` (the quest stays locked), an `act`, a skill earned. */
function silentMistakes(quests: unknown, ...games: (Pick<Game, "branches"> | undefined)[]): string[] {
  const w: string[] = [], list = (Array.isArray(quests) ? quests : []).filter((q): q is QuestDef => typeof q?.uid === "string");
  const branches = games.flatMap(g => g?.branches ?? []);
  const known = branches.length > 0 && new Set([...list, ...branches.flatMap(b => b?.quests ?? [])].map(q => q?.uid).concat(branches.flatMap(b => b?.skills ?? []).map(s => s?.id)));
  for (const q of list) {
    for (const k of Object.keys(q)) if (!QUEST_FIELDS.includes(k)) w.push(`${q.uid}: unknown field ${k}: it is ignored`);
    if (q.giver !== undefined && !(AGENT_ROLES as readonly string[]).includes(q.giver)) w.push(`${q.uid}: giver ${q.giver}: one of ${AGENT_ROLES.join(", ")}`);
    if (known) for (const r of Array.isArray(q.requires) ? q.requires : []) if (!known.has(r)) w.push(`${q.uid}: requires ${r}: no quest and no skill of the game has this id, so the quest stays locked`);
    if (known) {
      const acts = branches.filter(b => q.uid.startsWith(`${b?.id ?? (b as { branch?: string })?.branch}.`)).flatMap(b => b.acts ?? []).map(a => a?.id);
      if (q.act !== undefined && acts.length && !acts.includes(q.act)) w.push(`${q.uid}: act ${q.act}: its branch has no act with this id`);
      for (const k of Array.isArray(q.reward?.skills) ? q.reward.skills : []) if (!known.has(k)) w.push(`${q.uid}: skill ${k}: no branch of the game has it, so the player earns nothing named`);
    }
    for (const s of Array.isArray(q.steps) ? q.steps : []) if (typeof s?.id === "string") for (const k of Object.keys(s)) if (!STEP_FIELDS.includes(k)) w.push(`${q.uid}/${s.id}: unknown field ${k}: it is ignored`);
  }
  return w;
}

const around = (env: Env): Game | undefined => { const g = env.gameAround ?? env.game; return g && upgradeGame(g); };

type Raw = { problems: string[]; warnings: string[] };
const CHECKERS: Record<string, (doc: any, env: Env) => Raw> = {
  game: (doc, env) => {
    const warnings: string[] = [];
    const problems = checkGame(doc);
    if (!problems.length) {
      const quests = upgradeGame(doc).branches.flatMap(b => b.quests);
      problems.push(...stepKinds(quests), ...withCharts(upgradeGame(doc), env, warnings));
      warnings.push(...(env.gameAround ? silentMistakes(quests, upgradeGame(doc), around(env)) : silentMistakes(quests)));
    }
    return { problems, warnings };
  },
  quests: (doc, env) => {
    const warnings: string[] = [];
    const game = env.game ? upgradeGame(env.game) : undefined;
    const f = doc as QuestFragment;
    let problems: string[];
    if (game) problems = checkFragment(f, game);
    else {
      warnings.push("no game given: the fragment is checked as a branch of its own");
      problems = f?.schema !== "alta.quests/0.2" && f?.schema !== "alta.quests/0.3" ? ["schema must be alta.quests/0.2 or 0.3"] : [];
      if (!problems.length) problems = checkGame({ schema: `alta.game/0.${String(f.schema).slice(-1)}`, langs: ["en"], branches: [{ id: f.branch, version: "0", title: null, acts: f.acts ?? [], skills: f.skills ?? [], quests: f.quests ?? [] }] });
    }
    problems.push(...stepKinds(f?.quests));
    warnings.push(...(game ? silentMistakes(f?.quests, game, around(env), { branches: [f as unknown as Branch] }) : silentMistakes(f?.quests)));
    // `from` with its charts, against the whole game the fragment joins (cover and order), for the fragment's quests.
    if (!problems.length && Array.isArray(f?.quests)) {
      const whole = game ? mergeFragments(game, [f]) : { schema: "alta.game/0.3", langs: ["en"], branches: [{ id: f.branch, version: "0", title: null, acts: [], skills: [], quests: f.quests }] } as Game;
      const mine = new Set(f.quests.map(q => q?.uid));
      problems.push(...withCharts(whole, env, warnings).filter(x => mine.has(x.split(/[/:]/)[0])));
    }
    return { problems, warnings };
  },
  onboarding: (doc, env) => {
    const warnings: string[] = [];
    const game = env.game ? upgradeGame(env.game) : undefined;
    if (!game) warnings.push("no game given: quest references are not checked");
    return { problems: checkOnboarding(doc, game ? questUidsOf(game) : new Set(anyQuestRefs(doc)), env.sceneIds, game ? { game, ...(env.charts ? { charts: env.charts as readonly Chart[] } : {}) } : {}), warnings };
  },
  cinematics: (doc, env) => {
    const warnings: string[] = [];
    const game = env.game ? upgradeGame(env.game) : undefined;
    if (!game) warnings.push("no game given: quest references are not checked");
    return { problems: checkCinematics(doc, game ? questUidsOf(game) : new Set(Object.keys(doc?.quests ?? {})), ENTITY_KINDS), warnings };
  },
  universe: (doc, env) => {
    const warnings: string[] = [];
    const game = env.game ? upgradeGame(env.game) : undefined;
    if (!env.neutralTokens) warnings.push("neutral words not given: the purity of the universe's own words is not checked");
    if (!game) warnings.push("no game given: the guide's quest references are not checked");
    return {
      problems: checkPack(doc, {
        questUids: game ? questUidsOf(game) : new Set(anyQuestRefs(doc?.onboarding)), neutralTokens: env.neutralTokens ?? new Set(),
        otherNames: env.otherNames ?? [], denylist: env.denylist ?? [],
      }), warnings,
    };
  },
  "universe-folder": doc => {
    const stub = { background() {}, link() {}, entity() {}, avatar() {} };
    return { problems: checkUniverse({ ...doc, copy: (doc?.copy ?? {}) as Record<string, Copy>, renderer: stub } as Universe), warnings: [] };
  },
};

/** Quest uids a guide names (used when no game is given, so only the shape is checked). */
function anyQuestRefs(o: any): string[] {
  return (Array.isArray(o?.beats) ? o.beats : []).flatMap((b: any) => [b?.quest, b?.track]).filter((x: unknown): x is string => typeof x === "string")
    .concat(Object.keys(o?.cutscenes ?? {}));
}

/** Registers Alta World's kinds, and its part in checking a chart: the environment of its extension, and the SDK's
 *  rules on the quests it carries (step kinds and their rules). */
export function registerWorldKinds(): void {
  for (const k of WORLD_KINDS) registerKind(k, CHECKERS[k.kind]);
  registerChartApp({
    id: WORLD_EXTENSION_ID,
    env: (env): WorldEnv => {
      const game = env.game ? upgradeGame(env.game) : undefined;
      return { questUids: questUidsOf(game), game, neutralTokens: env.neutralTokens, otherNames: env.otherNames, denylist: env.denylist };
    },
    check: doc => {
      const quests = (worldOf(doc) as { quests?: { quests?: unknown } } | undefined)?.quests?.quests;
      return Array.isArray(quests) ? [...stepKinds(quests), ...kindRules(quests)] : [];
    },
    warn: (doc, env) => {
      const carried = (worldOf(doc) as { quests?: Branch } | undefined)?.quests;
      return env.game ? silentMistakes(carried?.quests, around(env), { branches: carried ? [carried] : [] }) : silentMistakes(carried?.quests);
    },
  });
}

/** A game with the fragments given added (to check guides and scenes that name a pack's quests). */
export function withFragments(game: Game, fragments: QuestFragment[]): Game {
  return mergeFragments(upgradeGame(game), fragments);
}

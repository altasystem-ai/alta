// Alta World's kinds of document for the SDK's `validate` (../kinds.ts): the game and its quest packs, the onboarding
// guide, cinematics, universe packs and universe folders, with the SDK's own rules on quests (step kinds, mission
// briefs, the charts a quest's `from` names); and its part in checking a chart (the environment of the `alta.world`
// extension, and the same rules on the quests it carries). "@altasystem/sdk/world" registers them when imported.

import { fromProblems } from "../../../../core/quests/from";
import { checkGame, checkFragment, upgradeGame, mergeFragments, allQuests, STEP_KINDS, type Game, type QuestFragment, type Text } from "../../../../core/quests/standard";
import { checkOnboarding } from "../../../../core/onboarding/onboarding";
import { checkCinematics } from "../../../../core/cinematics/cinematics";
import { checkPack } from "../../../../core/universe/pack";
import { checkUniverse, type Copy, type Universe } from "../../../../core/universe/contract";
import type { Chart } from "../../../../core/charts/chart";
import { checkMissionRequest, MISSION_AGENTS } from "../../../../core/missions/missions";
import { ENTITY_KINDS } from "../../../../core/worldmodel/types";
// Alta World's extension of a chart: importing it registers its validator (core/charts/extensions.ts).
import { worldOf, WORLD_EXTENSION_ID, type WorldEnv } from "../../../../core/world/extension";
import { registerChartApp, registerKind, type Env, type KindInfo } from "../kinds";

declare module "../kinds" {
  /** What Alta World's documents are checked against. */
  interface Env {
    /** The game the content joins (default: none; quests and guides are then checked against their own quests only). */
    game?: Game;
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
const texts = (t: Text): string[] => (t ? Object.values(t).filter((x): x is string => typeof x === "string") : []);

/**
 * SDK rule on top of core: a file's step kind is one of the standard's (rule `step.kind`). Core accepts any well-formed
 * kind, because a client feature of the game may draw its own; a file an author writes cannot add one.
 */
function stepKinds(quests: unknown): string[] {
  const p: string[] = [];
  for (const q of Array.isArray(quests) ? quests : []) for (const s of Array.isArray(q?.steps) ? q.steps : []) {
    if (typeof s?.kind === "string" && /^[a-z][a-z0-9-]{1,31}$/.test(s.kind) && !(STEP_KINDS as readonly string[]).includes(s.kind))
      p.push(`${q.uid}/${s.id}: kind unknown ${s.kind} (${STEP_KINDS.join(", ")})`);
  }
  return p;
}

/** SDK rules on top of core: a mission step's brief must be a mission request the server accepts. */
function missionBriefs(quests: { uid: string; steps?: { id: string; kind: string; mission?: { agent?: string; brief: Text } | null }[] }[]): string[] {
  const p: string[] = [];
  for (const q of quests) for (const s of q.steps ?? []) {
    if (s.kind !== "mission" || !s.mission) continue;
    const agent = s.mission.agent ?? "daemon";
    if (s.mission.agent !== undefined && !(MISSION_AGENTS as readonly string[]).includes(agent)) p.push(`${q.uid}/${s.id}: mission.agent must be one of ${MISSION_AGENTS.join(", ")}`);
    for (const text of texts(s.mission.brief)) for (const x of checkMissionRequest({ agent: MISSION_AGENTS[0], text })) if (x !== "unknown agent") p.push(`${q.uid}/${s.id}: mission.brief ${x}`);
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

type Raw = { problems: string[]; warnings: string[] };
const CHECKERS: Record<string, (doc: any, env: Env) => Raw> = {
  game: (doc, env) => {
    const warnings: string[] = [];
    const problems = checkGame(doc);
    if (!problems.length) {
      const quests = upgradeGame(doc).branches.flatMap(b => b.quests);
      problems.push(...stepKinds(quests), ...missionBriefs(quests), ...withCharts(upgradeGame(doc), env, warnings));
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
    problems.push(...stepKinds(f?.quests), ...missionBriefs(Array.isArray(f?.quests) ? f.quests : []));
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
 *  rules on the quests it carries (step kinds, mission briefs). */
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
      return Array.isArray(quests) ? [...stepKinds(quests), ...missionBriefs(quests)] : [];
    },
  });
}

/** A game with the fragments given added (to check guides and scenes that name a pack's quests). */
export function withFragments(game: Game, fragments: QuestFragment[]): Game {
  return mergeFragments(upgradeGame(game), fragments);
}

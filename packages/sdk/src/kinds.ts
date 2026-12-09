// What a content file is (its kind, from its `schema`), and one entry point that validates any of them with the
// validators of core/. The environment (the game the content joins, the neutral words, the other universes) is
// given by the caller: the SDK reads no disk and no network.

import { fromProblems } from "../../../core/quests/from";
import { checkGame, checkFragment, upgradeGame, mergeFragments, allQuests, STEP_KINDS, type Game, type QuestFragment, type Text } from "../../../core/quests/standard";
import { checkOnboarding } from "../../../core/onboarding/onboarding";
import { checkCinematics } from "../../../core/cinematics/cinematics";
import { checkPack } from "../../../core/universe/pack";
import { checkUniverse, type Copy, type Universe } from "../../../core/universe/contract";
import { checkCatalog, checkLicense } from "../../../core/charts/catalog";
import { checkIndex } from "../../../core/charts/index-format";
import { checkRepos } from "../../../core/charts/repos";
import { checkSystem } from "../../../core/system/document";
import { checkChart, chartWarnings, type Chart, type ChartFile } from "../../../core/charts/chart";
import { checkMissionRequest, MISSION_AGENTS } from "../../../core/missions/missions";
import { checkFlow, flowWarnings, type Flow } from "../../../core/flows/flow";
import { EXECUTOR_IDS } from "../../../core/runs/executors";
import { ENTITY_KINDS } from "../../../core/worldmodel/types";
// Alta World's extension of a chart: importing it registers its validator (core/charts/extensions.ts).
import { worldOf, WORLD_EXTENSION_ID, type WorldEnv } from "../../../core/world/extension";
import { explain, type Problem } from "./explain";


export type Kind =
  | "game" | "quests" | "onboarding" | "cinematics" | "universe" | "universe-folder" | "chart" | "catalog" | "license" | "index" | "repos" | "system" | "flow";

/** `key`: the field that names the standard, `schema` unless said (`alta.system/1` says it in `format`). */
export interface KindInfo { kind: Kind; schemas: string[]; title: string; guide: string; key?: "schema" | "format" }
/** Every kind the SDK validates, with the page of docs/standards that describes it. */
export const KINDS: readonly KindInfo[] = [
  { kind: "game", schemas: ["alta.game/0.1", "alta.game/0.2", "alta.game/0.3"], title: "game (branches of quests)", guide: "docs/standards/alta-game-0.3.md" },
  { kind: "quests", schemas: ["alta.quests/0.2", "alta.quests/0.3"], title: "quest pack (fragment of a branch)", guide: "docs/standards/alta-game-0.3.md" },
  { kind: "onboarding", schemas: ["alta.onboarding/0.1", "alta.onboarding/0.2", "alta.onboarding/0.3"], title: "onboarding guide", guide: "docs/standards/alta-onboarding-0.3.md" },
  { kind: "cinematics", schemas: ["alta.cinematics/0.1"], title: "cinematics", guide: "docs/standards/alta-cinematics-0.1.md" },
  { kind: "universe", schemas: ["alta.universe/0.1"], title: "universe pack", guide: "docs/standards/alta-universe-0.1.md" },
  { kind: "universe-folder", schemas: [], title: "universe folder (universe.json, vocabulary.json, palette.json, copy/)", guide: "docs/standards/alta-universe-0.1.md" },
  { kind: "chart", schemas: ["alta.chart/0.1"], title: "Agent Chart (chart.json of a chart folder)", guide: "docs/standards/alta-chart-0.1.md" },
  { kind: "catalog", schemas: ["alta.catalog/0.2"], title: "chart catalog", guide: "docs/standards/alta-chart-0.1.md" },
  { kind: "license", schemas: ["alta.license/0.2"], title: "right of use of a paid chart", guide: "docs/standards/alta-chart-0.1.md" },
  { kind: "index", schemas: ["alta.index/0.1"], title: "index of a charts repository (index.json)", guide: "docs/standards/alta-index-0.1.md" },
  { kind: "repos", schemas: ["alta.repos/0.1"], title: "the repositories a machine reads charts from (repos.json)", guide: "docs/standards/alta-index-0.1.md" },
  { kind: "system", schemas: ["alta.system/1"], key: "format", title: "the state of a machine (system.json)", guide: "docs/standards/alta-system-1.md" },
  { kind: "flow", schemas: ["alta.flow/0.1"], title: "flow of work (flow.json of a flow folder)", guide: "docs/standards/alta-flow-0.1.md" },
];
export const kindInfo = (k: Kind) => KINDS.find(x => x.kind === k)!;

/** The kind of a parsed JSON document, from its `schema` field (or `format`, for a kind that says so); undefined when it is not a content file. */
export function detect(doc: unknown): Kind | undefined {
  if (!doc || typeof doc !== "object") return undefined;
  const d = doc as Record<string, unknown>;
  return KINDS.find(k => { const s = d[k.key ?? "schema"]; return typeof s === "string" && k.schemas.includes(s); })?.kind;
}

/** What a document is checked against. Everything is optional: what is missing is reported as a warning. */
export interface Env {
  /** The game the content joins (default: none; quests and guides are then checked against their own quests only). */
  game?: Game;
  /** Scene ids an onboarding may play (its sibling cinematics). */
  sceneIds?: Set<string>;
  /** Every word of the neutral layers (dist/neutral-words.json): a universe's own words must not be one of them. */
  neutralTokens?: Set<string>;
  /** Names and ids of the universes already there. */
  otherNames?: string[];
  denylist?: string[];
  /** Executors this build knows (default: the closed list of core/runs/executors.ts). */
  executors?: Set<string>;
  /** A chart: the files of its folder (paths relative to it), and the folder's name. Absent: files are not checked. */
  chartFiles?: Record<string, ChartFile>;
  chartFolder?: string;
  /** Other charts known (same repository or catalog): cycles of requires, services owned twice; for a guide, the charts
   *  its `from` quests render (its selectors are checked against them). */
  charts?: readonly Pick<Chart, "id" | "requires" | "services">[];
  /** A flow: the files of its folder (paths relative to it). Absent: briefs and scripts are not checked. */
  flowFiles?: readonly string[];
  /** A flow: the agents of its chart. Absent: the agents of its steps are not checked. */
  flowAgents?: readonly string[];
  /** A shareable chart: the owner's private keyword list (read by the command line from their local file). */
  privacyKeywords?: readonly RegExp[];
}

export interface Result { kind: Kind | undefined; ok: boolean; problems: Problem[]; warnings: Problem[] }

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

/** Messages of the core validators for a document of a known kind. */
export function rawProblems(kind: Kind, doc: any, env: Env = {}): { problems: string[]; warnings: string[] } {
  const warnings: string[] = [];
  const game = env.game ? upgradeGame(env.game) : undefined;
  switch (kind) {
    case "game": {
      const problems = checkGame(doc);
      if (!problems.length) {
        const quests = upgradeGame(doc).branches.flatMap(b => b.quests);
        problems.push(...stepKinds(quests), ...missionBriefs(quests), ...withCharts(upgradeGame(doc), env, warnings));
      }
      return { problems, warnings };
    }
    case "quests": {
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
    }
    case "onboarding":
      if (!game) warnings.push("no game given: quest references are not checked");
      return { problems: checkOnboarding(doc, game ? questUidsOf(game) : new Set(anyQuestRefs(doc)), env.sceneIds, game ? { game, ...(env.charts ? { charts: env.charts as readonly Chart[] } : {}) } : {}), warnings };
    case "cinematics":
      if (!game) warnings.push("no game given: quest references are not checked");
      return { problems: checkCinematics(doc, game ? questUidsOf(game) : new Set(Object.keys(doc?.quests ?? {})), ENTITY_KINDS), warnings };
    case "universe": {
      if (!env.neutralTokens) warnings.push("neutral words not given: the purity of the universe's own words is not checked");
      if (!game) warnings.push("no game given: the guide's quest references are not checked");
      return {
        problems: checkPack(doc, {
          questUids: game ? questUidsOf(game) : new Set(anyQuestRefs(doc?.onboarding)), neutralTokens: env.neutralTokens ?? new Set(),
          otherNames: env.otherNames ?? [], denylist: env.denylist ?? [],
        }), warnings,
      };
    }
    case "universe-folder": {
      const stub = { background() {}, link() {}, entity() {}, avatar() {} };
      const problems = checkUniverse({ ...doc, copy: (doc?.copy ?? {}) as Record<string, Copy>, renderer: stub } as Universe);
      return { problems, warnings };
    }
    case "chart": {
      if (!env.chartFiles) warnings.push("no folder given: the chart's files are not checked");
      const world: WorldEnv = { questUids: questUidsOf(game), game, neutralTokens: env.neutralTokens, otherNames: env.otherNames, denylist: env.denylist };
      const cenv = { files: env.chartFiles, folder: env.chartFolder, others: env.charts, privacyKeywords: env.privacyKeywords, apps: { [WORLD_EXTENSION_ID]: world } };
      const problems = checkChart(doc, cenv);
      warnings.push(...chartWarnings(doc, cenv));
      // The quests of its World extension, with the SDK's own rules on quests (step kinds, mission briefs).
      const quests = (worldOf(doc) as { quests?: { quests?: unknown } } | undefined)?.quests?.quests;
      if (Array.isArray(quests)) problems.push(...stepKinds(quests), ...missionBriefs(quests));
      const src = doc?.source;
      if (src && (/^0{40}$/.test(String(src.commit)) || /^0{64}$/.test(String(src.sha256)))) warnings.push("source: the source is a placeholder (zeros): `alta package` prints the tree digest, git the commit (chart.source-placeholder)");
      return { problems, warnings };
    }
    case "catalog": return { problems: checkCatalog(doc), warnings };
    case "license": return { problems: checkLicense(doc), warnings };
    // A file on disk: its addresses are checked as a remote index's are (https only, no credentials).
    case "index": return { problems: checkIndex(doc), warnings };
    case "repos": return { problems: checkRepos(doc), warnings };
    // The state of a machine, as the server writes it: its own check, the one the server runs before serving it.
    case "system": return { problems: checkSystem(doc), warnings };
    case "flow": {
      const fenv = { files: env.flowFiles, agents: env.flowAgents };
      const problems = checkFlow(doc, fenv);
      if (!problems.length) warnings.push(...flowWarnings(doc as Flow, fenv));
      return { problems, warnings };
    }
  }
}

/** Quest uids a guide names (used when no game is given, so only the shape is checked). */
function anyQuestRefs(o: any): string[] {
  return (Array.isArray(o?.beats) ? o.beats : []).flatMap((b: any) => [b?.quest, b?.track]).filter((x: unknown): x is string => typeof x === "string")
    .concat(Object.keys(o?.cutscenes ?? {}));
}

/** Validates a document: its kind (detected unless given), its problems explained (field, rule, guide). */
export function validate(doc: unknown, env: Env = {}, kind: Kind | undefined = detect(doc)): Result {
  if (!kind) {
    const s = (doc as { schema?: unknown })?.schema;
    const problems = explain("unknown", [typeof s === "string" ? `schema: unknown schema ${s}` : "schema: no schema field"], doc);
    return { kind, ok: false, problems, warnings: [] };
  }
  const { problems, warnings } = rawProblems(kind, doc, env);
  return { kind, ok: problems.length === 0, problems: explain(kind, problems, doc), warnings: explain(kind, warnings, doc, "warning") };
}

/** A game with the fragments given added (to check guides and scenes that name a pack's quests). */
export function withFragments(game: Game, fragments: QuestFragment[]): Game {
  return mergeFragments(upgradeGame(game), fragments);
}

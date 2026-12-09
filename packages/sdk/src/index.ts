// @altasystem/sdk: the standards of Alta OS as a package. Types and validators of core/ (re-exported as they are,
// core/ stays the reference), plus what authors and tools need around them: detect and validate any content file
// with readable problems, JSON Schemas, skeletons, and deterministic packing. Pure: no disk, no network, no client or
// server code. Reading a folder is in "@altasystem/sdk/node".

// ---- the standards (core/)
export * from "../../../core/quests/standard";
export * from "../../../core/onboarding/onboarding";
export * from "../../../core/cinematics/cinematics";
export * from "../../../core/universe/pack";
export * from "../../../core/universe/contract";
export * from "../../../core/charts/chart";
export * from "../../../core/charts/values";
export * from "../../../core/charts/semver";
export * from "../../../core/charts/repairs";
export * from "../../../core/charts/catalog";
export * from "../../../core/charts/extensions";
// Alta World's extension of a chart (importing it registers its validator).
export * from "../../../core/world/extension";
export { isGeneratedStepId } from "../../../core/charts/plan-ids";
export { checkCatalog as checkChartCatalog, checkLicense as checkChartLicense, type Catalog as ChartCatalog, type CatalogEntry as ChartCatalogEntry, type License as ChartLicense, type ChartSource, CHART_ID } from "../../../core/charts/catalog";
export * from "../../../core/missions/missions";
export * from "../../../core/platform/platform";
export * from "../../../core/runs/executors";
export * from "../../../core/runs/inputs";
export * from "../../../core/install/alta-os";
export * from "../../../core/worldmodel/types";
// Names two modules share: the scene of alta.cinematics is `Cutscene`; the older one of alta.onboarding/0.1 is renamed.
export type { Cutscene } from "../../../core/cinematics/cinematics";
export type { Cutscene as OnboardingCutscene } from "../../../core/onboarding/onboarding";
export type { OS } from "../../../core/platform/platform";
export type { EntityKind } from "../../../core/worldmodel/types";

// ---- around them
export { KINDS, kindInfo, detect, validate, rawProblems, withFragments, type Kind, type KindInfo, type Env, type Result } from "./kinds";
export { explain, formatProblem, type Problem } from "./explain";
export { RULES, ruleInfo, ruleUrl, ruleAnchor, guideUrl, DOCS_URL, type RuleInfo, type RuleStandard } from "./rules";
export { chartScaffold, CHART_SCAFFOLD_KINDS, type ChartScaffoldKind } from "./chart-scaffold";
export { scaffold, resolveGenre, GENRES, GENRE_ALIASES, RESERVED_GENRES, ID_RE, type Genre, type ScaffoldOptions, type ScaffoldFile } from "./scaffold";
export { pack, unpack, sha256, treeDigest, checkPackFiles, excluded, PACK_EXCLUDE, TREE_SCHEMA, type PackFile, type Packed } from "./pack";
export { assemblePack, splitPack, packFileOf, PACK_FOLDER_FILES } from "./packfolder";
export { SCHEMAS, schemaFor, validateSchema, schemaFields, type Schema, type SchemaField } from "./schemas";
// "Do it" (alta.game/0.3): what a step can ask, run and prove, and builders of valid steps.
export {
  executorParams, executorTable, EXECUTOR_GUIDE, CHECK_TYPES, HUMAN_INFO, STEP_KIND_INFO, INPUT_KIND_INFO, fromInput, fromAnswer, actionStep, humanStep, stepProblems,
  type ParamInfo, type CheckTypeInfo, type CheckAnswer, type ActionStepOptions, type HumanStepOptions,
} from "./steps";
export { problemContext, closest, atField, type ProblemContext } from "./hints";

/** Version of this package (follows the standards it carries). */
/** The one version of the author tools: the SDK, `alta` (help, version) and the MCP server alta-author. Equal to the
 * version of packages/sdk and tools/cli (tests/cli.test.ts checks it). */
export const SDK_VERSION = "0.3.0";
export { SIGNIN_TEMPLATES, signinStep, signinPack, toolsFor, type SigninTemplate } from "./signin";
export { SIGNIN_TOOLS, SIGNIN_TOOL_IDS, SIGNIN_FLOWS, type SigninFlow, type SigninTool } from "../../../core/runs/signin";

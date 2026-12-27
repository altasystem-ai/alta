// @altasystem/sdk: the protocol (Agent Charts) as a package. Types and validators of core/ (re-exported as they are,
// core/ stays the reference): the chart, its values, needs and extensions, the steps and checks of an install plan,
// executors and inputs, platforms, the index, attestations, runtimes, flows and the state of a machine; plus what
// authors and tools need around them: detect and validate any document with readable problems, JSON Schemas, chart
// skeletons, and deterministic packing. Pure: no disk, no network, no client or server code. Reading a folder is in
// "@altasystem/sdk/node". An app's own formats are in their own entry: the World app's in "@altasystem/sdk/world", which
// adds its kinds, rules and schemas to the ones below when it is imported.

// ---- the standards (core/)
export * from "../../../core/steps/text";
export * from "../../../core/steps/checks";
export * from "../../../core/steps/step";
export * from "../../../core/charts/chart";
export * from "../../../core/charts/values";
export * from "../../../core/charts/semver";
export * from "../../../core/charts/repairs";
export * from "../../../core/charts/catalog";
export * from "../../../core/charts/extensions";
// Alta OS's extension of a chart, the tabs of the page of an instance (importing it registers its validator).
export * from "../../../core/os/extension";
export { isGeneratedStepId } from "../../../core/charts/plan-ids";
export { checkCatalog as checkChartCatalog, checkLicense as checkChartLicense, type Catalog as ChartCatalog, type CatalogEntry as ChartCatalogEntry, type License as ChartLicense, type ChartSource, CHART_ID } from "../../../core/charts/catalog";
export * from "../../../core/platform/platform";
export * from "../../../core/platform/entities";
export * from "../../../core/runs/executors";
export * from "../../../core/runs/inputs";
export * from "../../../core/install/alta-os";
export type { OS } from "../../../core/platform/platform";

// ---- around them
export { KINDS, kindInfo, detect, validate, rawProblems, registerKind, registerChartApp, type Kind, type KindInfo, type Env, type Result, type ChartApp } from "./kinds";
export { explain, formatProblem, registerExplain, type Problem, type ExplainScope } from "./explain";
export { RULES, PROTOCOL_RULES, ruleInfo, ruleUrl, ruleAnchor, guideUrl, spaceUrl, registerRules, registerSpace, DOCS_URL, type RuleInfo, type RuleStandard, type Space } from "./rules";
export { chartScaffold, chartHead, CHART_SCAFFOLD_KINDS, ID_RE, type ChartScaffoldKind, type ScaffoldFile } from "./chart-scaffold";
export { pack, unpack, sha256, treeDigest, checkPackFiles, excluded, PACK_EXCLUDE, TREE_SCHEMA, type PackFile, type Packed } from "./pack";
export { SCHEMAS, schemaFor, validateSchema, schemaFields, registerSchemas, type Schema, type SchemaField } from "./schemas";
export { registerDescriptions } from "./descriptions";
// What a step can ask, run and prove, and builders of valid steps.
export {
  executorParams, executorTable, EXECUTOR_GUIDE, CHECK_TYPES, registerCheckInfo, registerCheckType, HUMAN_INFO, STEP_KIND_INFO, registerStepKindInfo, registerStepKind, INPUT_KIND_INFO, fromInput, fromAnswer, actionStep, humanStep, stepProblems,
  type ParamInfo, type CheckTypeInfo, type StepKindInfo, type CheckAnswer, type ActionStepOptions, type HumanStepOptions,
} from "./steps";
export type { AppCheckType } from "../../../core/steps/checks";
export type { AppStepKind } from "../../../core/steps/step";
export { problemContext, closest, atField, registerSpecific, type ProblemContext } from "./hints";

/** The one version of the author tools: the SDK, `alta` (help, version) and the MCP server alta-author. Equal to the
 * version of packages/sdk and tools/cli (tests/cli.test.ts checks it). */
export const SDK_VERSION = "0.16.0";
export { SIGNIN_TOOLS, SIGNIN_TOOL_IDS, SIGNIN_FLOWS, type SigninFlow, type SigninTool } from "../../../core/runs/signin";

// The check types the apps of this package add (RFC 0008), by entry: announced here so that a check of one of them, met
// where its entry was not imported, is refused with the entry to import. They are registered only by that entry
// (tests/app-checks.test.ts keeps this list equal to what it registers).
import { announceCheckTypes } from "../../../core/steps/checks";
export const APP_CHECK_ENTRIES: readonly { app: string; entry: string; types: readonly string[] }[] = [
  { app: "alta.world", entry: "@altasystem/sdk/world", types: ["entity", "world", "mission", "seen", "item"] },
];
for (const a of APP_CHECK_ENTRIES) announceCheckTypes(a.app, a.entry, a.types);

// The step kinds the apps of this package add (RFC 0009), by entry: announced the same way (tests/app-steps.test.ts
// keeps this list equal to what the entry registers).
import { announceStepKinds } from "../../../core/steps/step";
export const APP_STEP_KIND_ENTRIES: readonly { app: string; entry: string; kinds: readonly string[] }[] = [
  { app: "alta.world", entry: "@altasystem/sdk/world", kinds: ["mission"] },
];
for (const a of APP_STEP_KIND_ENTRIES) announceStepKinds(a.app, a.entry, a.kinds);

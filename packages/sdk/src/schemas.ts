// JSON Schemas (draft 2020-12) of the content standards, for editors and for authors who do not write TypeScript.
// They are written here, next to the lists of core/ they draw from (kinds, executors, check types…), and generated
// into docs/standards/schemas/*.schema.json by `alta schemas` (tested fresh).
//
// A schema checks the shape of one file. What needs more than that file (a step that exists, a word that is not
// neutral, a scene that is defined, an address hidden in a text) is only checked by the validators of core/: for
// those, `alta lint` is the reference. Tested agreement: every valid example passes its schema, and every example
// refused for its shape is refused by both.
//
// `validateSchema` is a small validator of the subset these schemas use (no dependency).

import { OS_EXTENSION_DEFS } from "./os-extension-schema";
import { CHECK_TYPE_IDS, ACCOUNT_SCOPES, BIN_NAME, CHANNEL_STATES, AUTOMATIONS_STATES, INSTALL_PARTS, PART_INPUTS, MINDS, EMBEDDINGS_PROVIDERS, RERANK_PROVIDERS, DATABASE_PROVIDERS, DATABASE_FEATURES, DATABASE_NAME, PERMISSIONS, SIGNIN_MINDS, BROWSER_SITE } from "../../../core/steps/checks";
import { CHOICE_ICON, STEP_KINDS, HUMAN_REASONS } from "../../../core/steps/step";
import { ANSWER_REF, INPUT_ID, INPUT_KINDS, NOT_MAX, TEXT_CAP } from "../../../core/runs/inputs";
import { OSES, ARCHES, NEEDS, HOST_CONDS } from "../../../core/platform/platform";
import { EXECUTOR_IDS } from "../../../core/runs/executors";
import { SIGNIN_TOOL_IDS } from "../../../core/runs/signin";
import { ALERT_PROVIDERS, NEED_KINDS } from "../../../core/charts/needs";
import { describeField, FIELD_DEFAULTS, FIELD_EXAMPLES } from "./descriptions";
import { CHART_DEFS } from "./chart-schema";
import { SHORT_DEFS, SHORT_ROOT } from "./short-schema";
import { CHART_KINDS } from "../../../core/charts/chart";
import { PLUGIN_LEFT } from "../../../core/plugins/plugin";
import { CAP_LEVELS, PROVIDE_KINDS, RUNTIME_CAPABILITIES, RUNTIME_ID } from "../../../core/runtimes/runtime";
import { MCP_TOOL, TOOL_IDS, TOOLS, UNIT } from "../../../core/runtimes/tools";
import { REPAIR_KIND_IDS } from "../../../core/charts/repairs";
import { FLOW_SCHEMA, FLOW_ID, NAME as FLOW_NAME, DURATION as FLOW_DURATION, BRIEF as FLOW_BRIEF, SCRIPT as FLOW_SCRIPT, INPUT_KINDS as FLOW_INPUT_KINDS, STEP_BY, STEP_ASKS, STEP_SPENDS, SERVICE_DATA, MAX_STEPS as FLOW_MAX_STEPS, MAX_ROUNDS as FLOW_MAX_ROUNDS, MAX_RETRIES as FLOW_MAX_RETRIES, MAX_AT_ONCE as FLOW_MAX_AT_ONCE, MAX_TRIGGERS as FLOW_MAX_TRIGGERS, MAX_EMITS as FLOW_MAX_EMITS, CRON as FLOW_CRON, TIME_ZONE as FLOW_TIME_ZONE, LIMIT_OVER as FLOW_LIMIT_OVER, MAX_LIMIT_RUNS as FLOW_MAX_LIMIT_RUNS, MAX_BATCH as FLOW_MAX_BATCH } from "../../../core/flows/flow";
import { MAX_PICK as FLOW_MAX_PICK } from "../../../core/flows/flow";
import { OWNER_VOICE_STATES } from "../../../core/system/owner-voice";
import { ANDROID_PACKAGE, ITEM_KEY, MAX_PHONE_ACTS, MAX_PHONE_APPS, PHONE_NODE } from "../../../core/phones/phone";
import { ACTIVITY_SCHEMA, MAX_CAP as ACTIVITY_MAX_CAP, MAX_RECENT as ACTIVITY_MAX_RECENT } from "../../../core/activity/activity";
import { DECISIONS_FORMAT, DECISION_KINDS, DECISION_ASKS, DECISION_OUTCOMES, DECISION_BY, AGREEMENT_ID, QUIET as DECISIONS_QUIET, GAP as DECISIONS_GAP, MAX_PER_DAY as DECISIONS_MAX_PER_DAY, MAX_CLOSED as DECISIONS_MAX_CLOSED, MAX_SUBJECT as DECISIONS_MAX_SUBJECT } from "../../../core/decisions/queue";
import { AGREEMENTS_SCHEMA, AGREEMENT_WINDOWS, MAX_AGREEMENT_USES, APPROVAL_DIGEST } from "../../../core/decisions/agreements";
import { SPACE_ID } from "../../../core/spaces/space-id";
import { CHART_EVENT, CUSTOM_EVENT, EVENT_ID, EVENT_KEY, EVENT_NAMES, EVENT_SCHEMA, EVENT_SOURCE, MAX_EVENT_KEYS, MAX_EVENT_TEXT } from "../../../core/events/events";
import { BLOCK_KEY, BLOCK_REASONS, BLOCK_STATES, PROFILE_SCHEMA, WHY_MAX, FROM_MAX } from "../../../core/knowledge/profile";
import { ABOUT_MAX, CHART_KIND, DOCUMENT_ID, DOCUMENT_SCHEMA, DOCUMENT_SOURCES, ENGINE_KINDS, FILE_EXTENSIONS, TITLE_MAX } from "../../../core/knowledge/document";
import { SEAL } from "../../../core/knowledge/seal";
import { MAX_REQUIRED_BLOCKS, SECRET, REQUIRED_BLOCK } from "../../../core/flows/flow";
import { ENGINE_LIMITS as THREAD_ENGINE, TASK_NAME as THREAD_TASK, THREAD_AGENT, THREAD_CHART, THREAD_DURATION, THREAD_ID, THREAD_KINDS, THREAD_LIMITS, THREAD_RESULTS, THREAD_SCHEMA, THREAD_STATES } from "../../../core/threads/thread";
import {
  SYSTEM_FORMAT, KNOWLEDGE_SEARCH, MEANING_PROVIDERS, SYNC_STATUSES, HEALTH_STATUSES, REPAIR_POLICIES, ALERT_STATUSES, ALERT_PROVIDER_ID, OBJECT_KINDS, OUTSIDE_KINDS, TODO_NEEDS, TODO_OBJECTS_MAX, SYSTEM_REASONS, REPAIR_RESULTS, TARGET_ID, TODO_STEP,
} from "../../../core/system/document";
import { CONTEXT_AGENT, CONTEXT_FILE_MAX, CONTEXT_INSTRUCTIONS_MAX, MAX_CONTEXT_AGENTS, MAX_CONTEXT_FILES, MAX_PROJECTS, PROJECT_TITLE_MAX } from "../../../core/projects/project";
import { DASHBOARD_SCHEMA, DASHBOARD_TITLE_MAX } from "../../../core/dashboards/dashboard";
import { MAX_MEMORY_FOLLOWED, MAX_MEMORY_LINKS, MAX_MEMORY_MOMENTS, MAX_MEMORY_PAGES, MAX_MEMORY_QUESTIONS, MAX_MEMORY_SOURCES, MEMORY_KINDS, MEMORY_SCHEMA, MEMORY_TEXT_MAX, MEMORY_TITLE_MAX, MEMORY_WHOSE } from "../../../core/memory/memory";
import { CONNECTION_FROM, CONNECTION_ID, CONNECTION_STATUSES, CONNECTION_WAITS, DETAIL_MAX, INSTANCE_REF } from "../../../core/system/connections";
import { MAX_SIGNINS, SIGNIN_STATES, SIGNIN_STEP, SIGNIN_USES } from "../../../core/system/signins";
import { ACCOUNT_ID, ACCOUNT_STATES, MAX_ACCOUNTS, USAGE_WINDOWS, WHO_MAX } from "../../../core/system/accounts";
import { DEFAULT_KINDS, OWN_REASONS } from "../../../core/system/defaults";
import { CONNECTION_KINDS, DIRECTIONS, MIND_TIERS, NEED_ID } from "../../../core/charts/needs";
import { KIT_IDS } from "../../../core/projects/kits";
import { RESERVED_SPACE_IDS, MAX_SPACE_SITES, MAX_SPACES, MAX_TALK, SPACE_ID_PATTERN, SPACE_ROLE, SPACE_TITLE_MAX, SPACES_FORMAT, TALK_FOR, TALK_ID } from "../../../core/spaces/spaces";

export type Schema = { [k: string]: unknown };

export const ref = (name: string) => ({ $ref: `#/$defs/${name}` });
export const obj = (properties: Record<string, Schema>, required: string[] = [], extra: Schema = {}): Schema => ({ type: "object", properties, ...(required.length ? { required } : {}), ...extra });
export const arr = (items: Schema, extra: Schema = {}): Schema => ({ type: "array", items, ...extra });
export const str = (extra: Schema = {}): Schema => ({ type: "string", ...extra });
export const num = (minimum?: number, maximum?: number): Schema => ({ type: "number", ...(minimum !== undefined ? { minimum } : {}), ...(maximum !== undefined ? { maximum } : {}) });
export const nullable = (s: Schema): Schema => ({ anyOf: [s, { type: "null" }] });
const OS_NAMES: Record<string, string> = { macos: "macOS", linux: "Linux", windows: "Windows" };
export const perOS = (s: Schema): Schema => ({ anyOf: [s, { type: "object", description: "One value per system, for a step that differs from one system to another.", properties: Object.fromEntries(OSES.map(o => [o, { description: `The value on ${OS_NAMES[o] ?? o}.`, allOf: [s] }])), additionalProperties: false, minProperties: 1 }] });
export const when = (cond: Schema, then: Schema, otherwise?: Schema): Schema => ({ if: cond, then, ...(otherwise ? { else: otherwise } : {}) });
export const isType = (t: string): Schema => ({ properties: { type: { const: t } }, required: ["type"] });

// The ids `from` names, and the step ids a chart generates (core/charts/plan-ids.ts isGeneratedStepId).
export const FROM_ID = "^[a-z][a-z0-9-]{0,31}$";
const GENERATED_STEP_ID = "^(consent|ready-[1-9][0-9]*|(requires|need|value|signin|part)-[a-z0-9][a-z0-9-]*)$";

// ---------------------------------------------------------------- shared definitions

/** A quantity of bytes as Kubernetes writes it (core/platform/resources.ts parseBytes). */
const QUANTITY = "^\\d+(\\.\\d+)?(Ki|Mi|Gi|Ti|Pi|k|K|M|G|T|P)?$";

const COMMON: Record<string, Schema> = {
  text: { description: "A text by language: { en, fr }.", type: ["object", "null"], additionalProperties: { type: "string" } },
  textRequired: { type: "object", additionalProperties: { type: "string" }, minProperties: 1 },
  os: { enum: [...OSES] },
  resources: obj({
    cpu: { anyOf: [{ type: "number", exclusiveMinimum: 0, maximum: 1024 }, str({ pattern: "^\\d+(\\.\\d+)?m?$" })] },
    memory: { anyOf: [{ type: "number", exclusiveMinimum: 0 }, str({ pattern: QUANTITY })] },
    disk: { anyOf: [{ type: "number", exclusiveMinimum: 0 }, str({ pattern: QUANTITY })] },
    gpu: { const: true },
    arch: arr({ enum: [...ARCHES] }, { minItems: 1 }),
  }, [], { additionalProperties: false, minProperties: 1 }),
  support: obj({
    platforms: arr(obj({ os: ref("os"), arch: arr({ enum: [...ARCHES] }, { minItems: 1 }), min: str({ pattern: "^\\d+(\\.\\d+){0,3}$" }) }, ["os"]), { minItems: 1 }),
    hosted: { enum: ["ok", "limited", "no"] },
    needs: arr({ enum: [...NEEDS] }),
    notes: { type: "object", propertyNames: ref("os"), additionalProperties: ref("text") },
  }, ["platforms"]),
};

const STEP_ID = "^[a-z0-9][a-z0-9-]{0,79}$";
/**
 * What an app adds to the steps of its own files: its check types (RFC 0008: their names, and the conditions on their
 * fields) and its step kinds (RFC 0009: their names, the fields of a step they bring, and the conditions on them).
 */
export interface AppStepsSchema {
  types?: readonly string[]; when?: Schema[];
  kinds?: readonly string[]; fields?: Record<string, Schema>; kindWhen?: Schema[];
}
/** The steps of core/steps/step.ts: in an install plan, in any file that holds steps; with an app's check types and
 *  step kinds for the files of that app (its schemas call it with them). */
export const stepDefs = (app: AppStepsSchema = {}): Record<string, Schema> => ({
  step: {
    ...obj({
      id: str({ pattern: STEP_ID }),
      kind: { enum: [...STEP_KINDS, ...(app.kinds ?? [])] },
      title: ref("text"), hint: ref("text"), ask: ref("text"), cta: ref("text"), lead: ref("text"),
      os: nullable(arr(ref("os"))), arch: nullable(arr({ enum: [...ARCHES] })), optional: { type: "boolean" },
      check: nullable(obj({ type: { enum: [...CHECK_TYPE_IDS, ...(app.types ?? [])] } }, ["type"], {
        allOf: [
          // `tool` (a sign-in tool of core/runs/signin.ts), or `mind` (its first name, claude or codex): one of them.
          when(isType("signin"), { anyOf: [
            { required: ["tool"], not: { required: ["mind"] }, properties: { tool: { enum: [...SIGNIN_TOOL_IDS] } } },
            { required: ["mind"], not: { required: ["tool"] }, properties: { mind: { enum: [...SIGNIN_MINDS] } } },
          ] }),
          when(isType("model"), { required: ["mind"], properties: { mind: { enum: [...MINDS] }, primary: { type: "boolean" } } }),
          when(isType("bin"), { required: ["name"], properties: { name: str({ pattern: BIN_NAME.source }) } }),
          when(isType("permission"), { required: ["name"], properties: { name: { enum: [...PERMISSIONS] } } }),
          when(isType("channel"), { required: ["id"], properties: { id: str({ pattern: "^[a-z][a-z0-9-]{1,31}$" }), state: { enum: [...CHANNEL_STATES] } } }),
          when(isType("account"), { required: ["service"], properties: { service: { enum: Object.keys(ACCOUNT_SCOPES) }, scope: { enum: [...new Set(Object.values(ACCOUNT_SCOPES).flat())] } } }),
          when(isType("backup"), { properties: { maxAgeHours: { type: "number", exclusiveMinimum: 0, maximum: 24 * 366 }, restoreTested: { const: true } } }),
          when(isType("automations"), { required: ["state"], properties: { state: { enum: [...AUTOMATIONS_STATES] } } }),
          when(isType("disk"), { required: ["minFreeGb"], properties: { minFreeGb: { type: "number", exclusiveMinimum: 0, maximum: 1000 } } }),
          when(isType("host"), { required: ["mode"], properties: { mode: { enum: ["local", "hosted"] } } }),
          when(isType("part"), { required: ["id"], properties: { id: { enum: [...INSTALL_PARTS] }, inputs: { type: "object", minProperties: 1, properties: Object.fromEntries(PART_INPUTS.map(k => [k, str({ pattern: "^(need:)?[a-z][a-z0-9-]{0,31}$" })])), additionalProperties: false } } }),
          // chart { id, version? } | { id, value } | { id, need }: one of value and need, never with version.
          when(isType("chart"), { required: ["id"], properties: { id: str({ pattern: "^[a-z][a-z0-9-]{1,40}$" }), value: str({ pattern: "^[a-z][a-z0-9-]{0,31}$" }), need: str({ pattern: "^[a-z][a-z0-9-]{0,31}$" }), undone: str({ pattern: "^undo-[a-z0-9][a-z0-9-]{0,63}$" }), adding: { const: true } },
            not: { anyOf: [{ required: ["value", "need"] }, { required: ["value", "version"] }, { required: ["need", "version"] }] } }),
          when(isType("embeddings"), { required: ["provider"], properties: { provider: { enum: [...EMBEDDINGS_PROVIDERS] } } }),
          when(isType("flow-secret"), { required: ["name"], properties: { name: str({ pattern: SECRET.source }), space: str({ pattern: SPACE_ID.source }) } }),
          when(isType("rerank"), { required: ["provider"], properties: { provider: { enum: [...RERANK_PROVIDERS] } } }),
          when(isType("memory"), { properties: { provider: { enum: [...EMBEDDINGS_PROVIDERS] }, upkeep: { const: true } } }),
          when(isType("database"), { required: ["provider"], properties: { provider: { enum: [...DATABASE_PROVIDERS] }, feature: { enum: [...DATABASE_FEATURES] }, name: str({ pattern: DATABASE_NAME.source }) } }),
          when(isType("transcription"), { required: ["local"], properties: { local: { const: true } } }),
          when(isType("browser"), { required: ["site"], properties: { site: { type: "string", pattern: BROWSER_SITE.source } } }),
          when(isType("alert"), { properties: { provider: { enum: [...ALERT_PROVIDERS] } } }),
          // project-kit { kit }: a kit of the engine's list (RFC 0029 §4).
          when(isType("project-kit"), { required: ["kit"], properties: { kit: { enum: [...KIT_IDS] } } }),
          // all { of }: every check of one list passes (never nested: `check.all`).
          when(isType("all"), { required: ["of"], properties: { of: { type: "array", minItems: 1, maxItems: 16, items: { type: "object", required: ["type"], not: { properties: { type: { const: "all" } }, required: ["type"] } } } } }),
          ...(app.when ?? []),
        ],
      })),
      choices: nullable(arr(obj({
        id: str(), label: ref("text"), hint: ref("text"), recommended: { type: "boolean" }, soon: { type: "boolean" },
        icon: str({ pattern: CHOICE_ICON.source }), host: { enum: [...HOST_CONDS] },
        off: obj({ host: { enum: [...HOST_CONDS] }, why: ref("text") }, ["host", "why"]),
        resources: ref("resources"),
      }, ["id"]))),
      saves: nullable(str()),
      selector: nullable(str({ pattern: "^(consent|ready|(part|need|value|signin):[a-z][a-z0-9-]{0,31})$" })),
      cmd: nullable(perOS(str())),
      open: nullable(perOS(str({ pattern: "^https://" }))),
      when: nullable(obj({ answer: str(), equals: str() }, ["answer", "equals"])),
      agent: nullable(str()),
      run: nullable(perOS(obj({ do: { enum: [...EXECUTOR_IDS] }, args: { type: "object", additionalProperties: ref("argValue") } }, ["do"]))),
      inputs: nullable(arr(ref("input"))),
      resources: nullable(ref("resources")),
      human: nullable({ enum: [...HUMAN_REASONS] }),
      provenBy: nullable(str({ pattern: STEP_ID })),
      ...(app.fields ?? {}),
    }, ["id", "kind"]),
    ...(app.kindWhen?.length ? { allOf: app.kindWhen } : {}),
  },
  stepWords: obj({
    id: str({ pattern: GENERATED_STEP_ID }), title: ref("text"), hint: ref("text"), ask: ref("text"),
    choices: arr(obj({ id: str(), label: ref("text"), hint: ref("text") }, ["id"], { additionalProperties: false })),
    inputs: arr(obj({ id: str(), label: ref("text"), hint: ref("text") }, ["id"], { additionalProperties: false })),
  }, ["id"], { additionalProperties: false }),
  argValue: { description: "A literal, the value of an input of the step ({ input }), or an answer already given ({ answer }).", anyOf: [
    { type: ["string", "number", "boolean"] },
    obj({ input: str({ pattern: INPUT_ID.source }) }, ["input"], { additionalProperties: false }),
    obj({ answer: str({ pattern: ANSWER_REF.source }) }, ["answer"], { additionalProperties: false }),
  ] },
  input: {
    ...obj({
      id: str({ pattern: INPUT_ID.source }), kind: { enum: [...INPUT_KINDS] }, label: ref("textRequired"), hint: ref("text"),
      required: { type: "boolean" }, default: { type: ["string", "number", "boolean"] },
      from: str({ pattern: ANSWER_REF.source }), saves: str({ pattern: ANSWER_REF.source }),
      choices: arr(obj({ id: str(), label: ref("text") }, ["id"]), { minItems: 1 }),
      max: { type: "number" }, min: { type: "number" }, pattern: str({ pattern: "^\\^.*\\$$", maxLength: 200 }),
      must: { enum: ["exist", "dir", "file"] },
      not: obj({ values: arr(str({ minLength: 1, maxLength: TEXT_CAP }), { minItems: 1, maxItems: NOT_MAX }), why: ref("textRequired") }, ["values", "why"], { additionalProperties: false }),
    }, ["id", "kind", "label"], { additionalProperties: false }),
    allOf: [
      // A secret is never prefilled, kept or shown.
      when({ properties: { kind: { const: "secret" } }, required: ["kind"] }, { not: { anyOf: ["default", "from", "saves", "pattern", "choices", "must", "min", "max", "not"].map(k => ({ required: [k] })) } }),
      when({ properties: { kind: { const: "choice" } }, required: ["kind"] }, { required: ["choices"] }, { not: { required: ["choices"] } }),
      when({ properties: { kind: { const: "text" } }, required: ["kind"] }, { properties: { max: { minimum: 1, maximum: TEXT_CAP } } }, { not: { anyOf: [{ required: ["pattern"] }, { required: ["not"] }] } }),
      when({ properties: { kind: { const: "path" } }, required: ["kind"] }, {}, { not: { required: ["must"] } }),
    ],
  },
});
/** The steps with the protocol's check types and step kinds only. */
export const STEP_DEFS: Record<string, Schema> = stepDefs();


const SHA = "^[0-9a-f]{64}$", COMMIT = "^[0-9a-f]{40}$", VERSION = "^\\d+\\.\\d+\\.\\d+([-+][0-9a-zA-Z.-]+)?$", CHART_ID = "^[a-z][a-z0-9-]{1,40}$";
const ISO = "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}(:\\d{2}(\\.\\d+)?)?(Z|[+-]\\d{2}:\\d{2})$";
const CATALOG: Schema = obj({
  schema: { const: "alta.catalog/0.2" }, generatedAt: str({ pattern: ISO }), signature: str(),
  charts: arr({
    ...obj({
      id: str({ pattern: CHART_ID }), version: str({ pattern: VERSION }), kind: { enum: [...CHART_KINDS] }, price: { enum: ["free", "paid"] },
      amount: { type: "number", exclusiveMinimum: 0 }, currency: str({ pattern: "^[A-Z]{3}$" }), sha256: str({ pattern: SHA }),
      path: str({ pattern: "^[a-z0-9][a-z0-9/._-]*$", not: { pattern: "(\.\.|\.json$)" } }), default: { type: "boolean" }, origin: { enum: ["alta", "community"] },
      source: obj({ git: str({ pattern: "^https://[a-zA-Z0-9.-]+(:\d+)?/\S+$" }), ref: str({ pattern: "^[A-Za-z0-9._/-]{1,100}$" }), commit: str({ pattern: COMMIT }), sha256: str({ pattern: SHA }) }, ["git", "commit", "sha256"]),
    }, ["id", "version", "kind", "price", "sha256", "path"]),
    allOf: [
      when({ properties: { price: { const: "paid" } }, required: ["price"] }, { required: ["amount", "currency"] }, { not: { required: ["amount"] } }),
      when({ properties: { origin: { const: "community" } }, required: ["origin"] }, { required: ["source"], not: { properties: { default: { const: true } }, required: ["default"] } }),
    ],
  }),
}, ["schema", "generatedAt", "charts"]);

const LICENSE: Schema = obj({
  schema: { const: "alta.license/0.2" }, chart: str({ pattern: CHART_ID }), version: str({ minLength: 1 }), holder: str({ pattern: "^[A-Za-z0-9_-]{8,128}$" }),
  issuedAt: str({ pattern: ISO }), signature: str({ pattern: "^[A-Za-z0-9_-]{40,200}={0,2}$" }),
}, ["schema", "chart", "version", "holder", "issuedAt", "signature"]);

// The index of a charts repository and a machine's repositories (alta.index/0.1, alta.repos/0.1). The rules that need
// more than one field (versions newest first, an official publisher only in an official repository…) are checkIndex's.
const DAY_ISO = "^\\d{4}-\\d{2}-\\d{2}(T\\d{2}:\\d{2}(:\\d{2}(\\.\\d+)?)?(Z|[+-]\\d{2}:\\d{2}))?$";
const HTTPS = (): Schema => str({ pattern: "^https://[^/@\\s]+(/\\S*)?$" });
const LOC = (): Schema => ({ enum: ["local", "local-first", "cloud"] });
const B64 = "^[A-Za-z0-9+/_-]+={0,2}$";
const TEXT2 = (): Schema => obj({ en: str(), fr: str() }, ["en", "fr"]);
const INDEX: Schema = obj({
  schema: { const: "alta.index/0.1" }, generatedAt: str({ pattern: DAY_ISO }),
  repo: obj({ id: str({ pattern: "^[a-z][a-z0-9-]{1,31}$" }), title: TEXT2(), url: HTTPS(), tier: { enum: ["official", "community"] }, report: HTTPS() }, ["id", "title", "url", "tier", "report"]),
  publishers: {
    type: "object", propertyNames: { pattern: "^[a-z0-9][a-z0-9-]{1,38}$" },
    additionalProperties: obj({
      name: str({ minLength: 1 }), url: HTTPS(), tier: { enum: ["official", "verified", "community"] },
      keys: arr(obj({ id: str({ minLength: 1 }), alg: { const: "ed25519" }, public: str({ pattern: B64 }), revoked: str({ pattern: DAY_ISO }) }, ["id", "alg", "public"])),
    }, ["name", "tier"]),
  },
  charts: {
    type: "object", propertyNames: { pattern: CHART_ID },
    additionalProperties: obj({
      publisher: str(), kind: { enum: [...CHART_KINDS] }, title: TEXT2(), summary: TEXT2(),
      categories: arr(str({ minLength: 1 })), keywords: arr(str({ minLength: 1 })), icon: HTTPS(), homepage: HTTPS(),
      deprecated: { type: "boolean" }, replacedBy: str({ pattern: CHART_ID }), aliases: arr(str({ pattern: CHART_ID })),
      versions: arr(obj({
        version: str({ pattern: VERSION }), created: str({ pattern: DAY_ISO }), digest: str({ pattern: SHA }),
        archive: obj({ url: HTTPS(), sha256: str({ pattern: SHA }), size: { type: "integer", minimum: 1 } }, ["url", "sha256", "size"]),
        source: obj({ git: HTTPS(), commit: str({ pattern: COMMIT }), ref: str({ pattern: "^[A-Za-z0-9._/-]{1,100}$" }), path: str({ pattern: "^[A-Za-z0-9._-]+(/[A-Za-z0-9._-]+)*$" }) }, ["git", "commit"]),
        license: str({ minLength: 1 }), price: { enum: ["free", "paid"] },
        pricing: obj({ model: { enum: ["one-time", "subscription"] }, amount: { type: "number", exclusiveMinimum: 0 }, currency: str({ pattern: "^[A-Z]{3}$" }), interval: { enum: ["month", "year"] } }, ["model", "amount", "currency"]),
        locality: LOC(), localityRange: obj({ best: LOC(), worst: LOC() }, ["best", "worst"]), localityCheck: { enum: ["declared", "linted", "tested"] },
        needs: arr(obj({ id: str({ pattern: "^[a-z][a-z0-9-]{0,31}$" }), kind: { enum: [...NEED_KINDS] }, providers: arr(str()), local: { type: "boolean" }, optional: { type: "boolean" } }, ["id", "kind", "providers", "local"])),
        services: arr(obj({
          id: str({ minLength: 1 }), name: str({ minLength: 1 }), hosts: arr(str({ pattern: "^(\\*\\.)?[a-z0-9.-]+$" })),
          phase: arr({ enum: ["install", "run"] }, { minItems: 1 }), required: { type: "boolean" }, account: { enum: ["none", "free", "paid"] },
        }, ["id", "name", "hosts", "phase", "required", "account"])),
        plugin: obj({
          skills: arr(str({ minLength: 1 })), servers: arr(str({ minLength: 1 })),
          left: arr(obj({ what: { enum: [...PLUGIN_LEFT] }, name: str(), msg: TEXT2() }, ["what", "name", "msg"])),
        }, ["skills", "servers", "left"]),
        capabilities: arr(str()), risk: { enum: ["low", "medium", "high", "critical"] },
        support: obj({ platforms: { type: "array" } }, ["platforms"]), resources: {}, requires: {},
        audit: obj({ status: { enum: ["pass", "review", "warn", "malicious", "pending", "error"] }, at: str({ pattern: DAY_ISO }), by: str() }, ["status"]),
        attestations: arr(obj({ type: { enum: ["publish", "review", "provenance"] }, url: HTTPS(), keyid: str() }, ["type", "url"])),
        changes: TEXT2(),
        withdrawn: obj({ at: str({ pattern: DAY_ISO }), reason: TEXT2() }, ["at", "reason"]),
      }, ["version", "created", "digest", "source", "license", "price", "localityCheck", "services", "capabilities", "support", "audit"]), { minItems: 1 }),
    }, ["publisher", "kind", "title", "summary", "versions"]),
  },
}, ["schema", "generatedAt", "repo", "publishers", "charts"]);

const REPOS: Schema = obj({
  schema: { const: "alta.repos/0.1" },
  repos: arr(obj({
    name: str({ pattern: "^[a-z][a-z0-9-]{1,31}$" }), url: str({ pattern: "^(https://|http://127\\.0\\.0\\.1[:/])\\S+$" }), added: str({ pattern: ISO }),
    key: obj({ alg: { const: "ed25519" }, public: str({ pattern: "^[A-Za-z0-9+/]{43}=$" }) }, ["alg", "public"], { additionalProperties: false }),
    unsigned: { const: true },
  }, ["name", "url", "added"], { additionalProperties: false })),
}, ["schema", "repos"]);

// The manifest of a runtime's adapter (alta.runtime/0.1, docs/standards/alta-runtime-0.1.md); `checkRuntime` is the reference.
const RUNTIME: Schema = obj({
  $comment: { type: "string", description: "A note for people; ignored." },
  schema: { const: "alta.runtime/0.1", description: "The standard: `alta.runtime/0.1`." },
  id: str({ pattern: RUNTIME_ID.source, description: "The adapter's id, also the runtime's word in charts (requires.runtime, needs.runtime.accept)." }),
  title: { ...ref("textRequired"), description: "Its name, in English and French." },
  adapter: str({ description: "The version of the adapter's own code, semver." }),
  runtime: str({ description: "The versions of the runtime program it speaks to, a range (>=, ^, ~)." }),
  chart: str({ pattern: "^runtime-[a-z][a-z0-9-]{1,31}$", description: "The chart that installs it: `runtime-<id>`." }),
  hosts: { ...ref("support"), description: "Where it runs: platforms, hosted." },
  local: { type: "boolean", description: "True: it runs on the machine and needs no online service of its own." },
  capabilities: obj(Object.fromEntries(RUNTIME_CAPABILITIES.map(c => [c, { enum: [...CAP_LEVELS], description: `How it offers ${c}: native, assisted or none.` }])), [...RUNTIME_CAPABILITIES], { additionalProperties: false, description: "Every capability of the closed list, with its level." }),
  provides: obj(Object.fromEntries(PROVIDE_KINDS.map(k => [k, arr(str(), { description: `The providers of a ${k} it can use.` })])), [], { additionalProperties: false, description: "The providers of the needs it can use." }),
  repairs: arr({ enum: [...REPAIR_KIND_IDS] }, { description: "The repair kinds it carries out." }),
  tools: obj({
    map: { type: "object", propertyNames: { anyOf: [{ enum: [...TOOL_IDS] }, { pattern: MCP_TOOL.source }] }, additionalProperties: { anyOf: [str({ pattern: UNIT.source }), arr(str({ pattern: UNIT.source }), { minItems: 1 })] }, description: "Each Alta tool it gives (alta-runtime §6), with its own unit or units; a tool left out: the runtime has none." },
    always: arr({ enum: TOOLS.filter(t => t.inner).map(t => t.id) }, { description: "The inner tools it gives every agent and cannot take away." }),
    mcp: str({ pattern: "\\{server\\}.*\\{tool\\}|\\{tool\\}.*\\{server\\}", description: "How it names an MCP tool, with {server} and {tool}, such as {server}__{tool}; absent, no MCP tool maps." }),
  }, ["map"], { additionalProperties: false, description: "How it gives the Alta tools, by its own units." }),
  home: str({ pattern: "^(~/|/)", description: "Where the runtime keeps its state on the machine (`~/` or absolute), such as ~/.<runtime> (alta-runtime §2.3)." }),
  profile: obj({
    home: str({ pattern: "^(~/|/).*\\{profile\\}", description: "The home of a profile, with {profile} where its name goes, such as ~/.<runtime>-{profile}." }),
    env: str({ pattern: "^[A-Z][A-Z0-9_]{1,63}$", description: "The variable the runtime's program reads to select a profile, such as <RUNTIME>_PROFILE." }),
  }, ["home"], { additionalProperties: false, description: "A named second install of the runtime on the same account (alta-runtime §2.3); absent: the runtime has none." }),
  bin: arr(str({ pattern: "^(~/|/)" }), { description: "Folders where the runtime keeps the programs it installs (`~/` allowed)." }),
  installHosts: arr(str({ pattern: "^(\\*\\.)?[a-z0-9.-]+$" }), { description: "The hosts its installer reaches." }),
  settings: arr(str(), { description: "The runtime settings a step may change (`runtime.config-set`); never a credential." }),
  extension: str({ pattern: "^x-[a-z][a-z0-9-]{1,31}$", description: "The key of its private block in a chart; default `x-<id>`." }),
}, ["schema", "id", "title", "adapter", "runtime", "chart", "hosts", "local", "capabilities", "provides", "repairs", "tools", "home"], { additionalProperties: false });

// The state of a machine (alta.system/1, docs/standards/alta-system-1.md); `checkSystem` is the reference. The rules
// that need more than one field (an id that starts with its release's target and chart, ids and todos listed once, a
// release's axes as the roll-up of its objects, `wanted` equal to `seen` on a synced object) are its own.
const SYS_DATE = "^\\d{4}-\\d{2}-\\d{2}T";
const SYS_SEGMENT = "[A-Za-z0-9][A-Za-z0-9._:-]{0,63}";
// A scope: a space id, or `machine` (RFC 0020).
const scopeUntil = (end: string) => `(?:machine|(?!(?:${RESERVED_SPACE_IDS.join("|")})${end})(?![^/]*--)[a-z][a-z0-9-]{0,30}[a-z0-9])`;
const SYS_SCOPE = scopeUntil("/");
// A project instance's chart segment is `<chart>@<project>` (RFC 0029 §8).
const SYS_OBJECT_ID = `^[a-z][a-z0-9-]{0,31}/${SYS_SCOPE}/[a-z][a-z0-9-]{1,40}(?:@[a-z][a-z0-9-]{1,31})?/(?:(?:${OBJECT_KINDS.filter(k => k !== "proof").join("|")})/${SYS_SEGMENT}|proof/(?:(?:alive|part)/${SYS_SEGMENT}|(?:ready|installed)/[1-9][0-9]{0,3}))$`;
const SYS_TEXT = (): Schema => obj({ en: str({ pattern: "\\S" }), fr: str({ pattern: "\\S" }) }, ["en", "fr"], { additionalProperties: false });
const SYS_REPAIR_ID = "^[a-z][a-z0-9-]{0,40}$";
const SYS_COMPARED = (): Schema => ({ anyOf: [{ type: "boolean" }, str({ pattern: "^[A-Za-z0-9][A-Za-z0-9._+-]{0,63}$" })] });
const SYSTEM: Schema = obj({
  format: { const: SYSTEM_FORMAT }, at: str({ pattern: SYS_DATE }), target: str({ pattern: TARGET_ID.source }), repair: { enum: [...REPAIR_POLICIES] }, alert: obj({ status: { enum: [...ALERT_STATUSES] }, provider: str({ pattern: ALERT_PROVIDER_ID.source }) }, ["status"], { additionalProperties: false }),
  spaces: arr(obj({
    id: str({ pattern: SPACE_ID_PATTERN }), title: str({ pattern: "^[^\\u0000-\\u001f]*\\S[^\\u0000-\\u001f]*$", maxLength: SPACE_TITLE_MAX }),
    sync: { enum: [...SYNC_STATUSES] }, health: { enum: [...HEALTH_STATUSES] },
    roles: { type: "object", propertyNames: { pattern: SPACE_ROLE.source }, additionalProperties: obj({ chart: str({ pattern: CHART_ID }), agent: str({ minLength: 1 }), through: str({ pattern: CHART_ID }) }, ["chart", "agent"], { additionalProperties: false }) },
    missing: arr(obj({ chart: str({ pattern: CHART_ID }), role: str({ pattern: SPACE_ROLE.source }) }, ["chart", "role"], { additionalProperties: false }), { minItems: 1 }),
    idle: arr(obj({ chart: str({ pattern: CHART_ID }), role: str({ pattern: SPACE_ROLE.source }) }, ["chart", "role"], { additionalProperties: false }), { minItems: 1 }),
    // What the space knows (alta-knowledge-0.1 §9): the states of its blocks and counts, never a text.
    knowledge: obj({
      blocks: arr(obj({
        key: str({ pattern: BLOCK_KEY.source }), title: SYS_TEXT(), scope: { enum: ["space", "chart"] }, state: { enum: [...BLOCK_STATES] },
        change: { const: true }, reason: { enum: [...BLOCK_REASONS] }, since: str({ pattern: SYS_DATE }),
      }, ["key", "title", "scope", "state", "since"], { additionalProperties: false })),
      documents: obj({ total: { type: "integer", minimum: 0 }, stale: { type: "integer", minimum: 0 }, disputed: { type: "integer", minimum: 0 }, bytes: { type: "integer", minimum: 0 } }, ["total", "stale", "disputed", "bytes"], { additionalProperties: false }),
      search: { enum: [...KNOWLEDGE_SEARCH] }, full: { const: true },
      meaning: obj({ provider: { enum: [...MEANING_PROVIDERS] }, since: str({ pattern: SYS_DATE }), pending: { type: "integer", minimum: 0 } }, ["provider", "pending"], { additionalProperties: false }),
    }, ["blocks", "documents", "search"], { additionalProperties: false }),
    // Its channel groups as the spaces file names them (alta-system-1 §3a), never a group's address.
    talk: arr(obj({
      id: str({ pattern: TALK_ID.source }), title: str({ pattern: "^[^\\u0000-\\u001f]*\\S[^\\u0000-\\u001f]*$", maxLength: SPACE_TITLE_MAX }),
      provider: str({ pattern: "^[a-z][a-z0-9-]{0,31}$" }), for: { enum: [...TALK_FOR] },
    }, ["id", "title", "provider", "for"], { additionalProperties: false }), { minItems: 1, maxItems: MAX_TALK }),
    // Its projects (RFC 0029 §8): id, title and the axes of its instances; never a path.
    projects: arr(obj({
      id: str({ pattern: SPACE_ID_PATTERN }), title: str({ pattern: "^[^\\u0000-\\u001f]*\\S[^\\u0000-\\u001f]*$", maxLength: PROJECT_TITLE_MAX }),
      sync: { enum: [...SYNC_STATUSES] }, health: { enum: [...HEALTH_STATUSES] },
    }, ["id", "title", "sync", "health"], { additionalProperties: false }), { minItems: 1, maxItems: MAX_PROJECTS }),
  }, ["id", "title", "sync", "health", "roles"], { additionalProperties: false }), { minItems: 1 }),
  releases: arr(obj({
    chart: str({ pattern: CHART_ID }), space: str({ pattern: `^${scopeUntil("$")}$` }), project: str({ pattern: SPACE_ID_PATTERN }), version: str({ pattern: VERSION }), revision: { type: "integer", minimum: 1 }, pinned: { const: true },
    observedRevision: { type: "integer", minimum: 1 }, target: str({ pattern: TARGET_ID.source }),
    sync: { enum: [...SYNC_STATUSES] }, health: { enum: [...HEALTH_STATUSES] },
    // A bundle's members (RFC 0037): each chart it lists and its instance's axes here.
    members: arr(obj({
      chart: str({ pattern: CHART_ID }), optional: { const: true }, installed: { type: "boolean" }, version: str({ pattern: VERSION }),
      sync: { enum: [...SYNC_STATUSES] }, health: { enum: [...HEALTH_STATUSES] },
    }, ["chart", "installed"], { additionalProperties: false })),
    objects: arr({
      ...obj({
        kind: { enum: [...OBJECT_KINDS] }, id: str({ pattern: SYS_OBJECT_ID }), title: SYS_TEXT(), summary: SYS_TEXT(),
        sync: { enum: [...SYNC_STATUSES] }, health: { enum: [...HEALTH_STATUSES] }, reason: { enum: [...SYSTEM_REASONS] },
        message: str({ pattern: "^[^\\r\\n]*\\S[^\\r\\n]*$", maxLength: 200 }), since: str({ pattern: SYS_DATE }),
        wanted: SYS_COMPARED(), seen: SYS_COMPARED(),
        lastRun: obj({ at: str({ pattern: SYS_DATE }), ok: { anyOf: [{ type: "boolean" }, { const: "unknown" }] } }, ["at", "ok"], { additionalProperties: false }),
        readAt: str({ pattern: SYS_DATE }),
        repairs: arr(str({ pattern: SYS_REPAIR_ID })),
        lastRepair: obj({ at: str({ pattern: SYS_DATE }), repair: str({ pattern: SYS_REPAIR_ID }), kind: { enum: [...REPAIR_KIND_IDS] }, result: { enum: [...REPAIR_RESULTS] } }, ["at", "repair", "kind", "result"], { additionalProperties: false }),
      }, ["kind", "id", "title", "health", "since"], { additionalProperties: false }),
      // Every object has a sync, except a proof that is not a part's (`alive`, `ready`, `installed`).
      allOf: [
        when({ properties: { kind: { enum: OBJECT_KINDS.filter(k => k !== "proof") } }, required: ["kind"] }, { required: ["sync"] }),
        when({ properties: { id: { pattern: "/proof/part/" } }, required: ["id"] }, { required: ["sync"] }),
        when({ properties: { id: { pattern: "/proof/(alive|ready|installed)/" } }, required: ["id"] }, { not: { required: ["sync"] } }),
      ],
    }),
  }, ["chart", "space", "version", "revision", "target", "sync", "health", "objects"], { additionalProperties: false })),
  outside: arr(obj({ kind: { enum: [...OUTSIDE_KINDS] }, id: str({ pattern: "\\S", maxLength: 128 }), name: str({ pattern: "\\S", maxLength: 128 }) }, ["kind", "id"], { additionalProperties: false })),
  todo: arr(obj({
    chart: str({ pattern: CHART_ID }), space: str({ pattern: `^${scopeUntil("$")}$` }), project: str({ pattern: SPACE_ID_PATTERN }), step: str({ pattern: TODO_STEP.source }), title: SYS_TEXT(), why: { enum: [...SYSTEM_REASONS] }, message: str({ pattern: "^[^\\r\\n]*\\S[^\\r\\n]*$", maxLength: 200 }), needs: { enum: [...TODO_NEEDS] },
    objects: { ...arr(str({ pattern: SYS_OBJECT_ID })), minItems: 1, maxItems: TODO_OBJECTS_MAX, uniqueItems: true },
    connection: str({ pattern: CONNECTION_ID.source }),
  }, ["chart", "space", "step", "title", "why", "needs"], { additionalProperties: false })),
  // The connections of the machine (RFC 0031 §4): what needs more than one field (an id and what it names, a provider's
  // section and directions, `uses` within `can`, `usedBy` naming releases of the document) is `checkSystem`'s.
  connections: arr(obj({
    id: str({ pattern: CONNECTION_ID.source }), kind: { enum: [...CONNECTION_KINDS] }, provider: str({ pattern: "^[a-z][a-z0-9-]{0,31}$" }), chart: str({ pattern: CHART_ID }),
    title: SYS_TEXT(),
    directions: obj({ can: { ...arr({ enum: [...DIRECTIONS] }), uniqueItems: true }, uses: { ...arr({ enum: [...DIRECTIONS] }), uniqueItems: true } }, ["can", "uses"], { additionalProperties: false }),
    status: { enum: [...CONNECTION_STATUSES] }, waits: { enum: [...CONNECTION_WAITS] }, health: { enum: [...HEALTH_STATUSES] }, reason: { enum: [...SYSTEM_REASONS] },
    from: str({ pattern: `^(?:${CONNECTION_FROM.join("|")}|${CHART_ID.replace(/^\^|\$$/g, "")})$` }),
    usedBy: { ...arr(str({ pattern: INSTANCE_REF.source })), uniqueItems: true },
    space: str({ pattern: SPACE_ID_PATTERN }),
    detail: obj({ en: str({ pattern: "\\S", maxLength: DETAIL_MAX }), fr: str({ pattern: "\\S", maxLength: DETAIL_MAX }) }, ["en", "fr"], { additionalProperties: false }),
    // Its sign-ins (RFC 0038 §3, §5): `renew` is the sign-in's own action, played alone.
    signins: { ...arr(obj({
      id: str({ pattern: SIGNIN_STEP.source }), title: SYS_TEXT(), state: { enum: [...SIGNIN_STATES] },
      at: str({ pattern: SYS_DATE }), expires: str({ pattern: SYS_DATE }), readAt: str({ pattern: SYS_DATE }),
      renew: obj({ use: { enum: [...SIGNIN_USES] }, args: { type: "object" } }, ["use", "args"], { additionalProperties: false }),
    }, ["id", "title", "state"], { additionalProperties: false })), minItems: 1, maxItems: MAX_SIGNINS },
    // Its accounts (RFC 0039 §1): the runtime's logins, in their order of use (none: it keeps this AI's logins and holds
    // none yet); never a secret.
    accounts: { ...arr(obj({
      id: str({ pattern: ACCOUNT_ID.source }), who: str({ pattern: "\\S", maxLength: WHO_MAX }), plan: str({ pattern: "\\S", maxLength: 40 }),
      state: { enum: [...ACCOUNT_STATES] }, until: str({ pattern: SYS_DATE }),
      usage: { ...arr(obj({ window: { enum: [...USAGE_WINDOWS] }, used: { type: "number", minimum: 0, maximum: 1 }, resets: str({ pattern: SYS_DATE }) }, ["window", "used"], { additionalProperties: false })), minItems: 1 },
    }, ["id", "who", "state"], { additionalProperties: false })), maxItems: MAX_ACCOUNTS },
  }, ["id", "kind", "title", "directions", "status", "usedBy"], { additionalProperties: false })),
  // The first setup of the machine (RFC 0031 §5).
  setup: obj({ done: { type: "boolean" }, at: str({ pattern: SYS_DATE }), steps: { type: "integer", minimum: 0 }, left: { type: "integer", minimum: 0 }, behind: { const: true } }, ["done", "steps", "left"], { additionalProperties: false }),
  // The phones of the machine's runtime (RFC 0036): never an address.
  // What the machine knows of the owner's voice (RFC 0082): counts, never the voiceprint.
  ownerVoice: obj({ state: { enum: [...OWNER_VOICE_STATES] }, takes: { type: "integer", minimum: 0 }, seconds: { type: "number", minimum: 0 }, recordings: { type: "integer", minimum: 0 }, at: str() }, ["state", "takes", "seconds", "recordings"]),
  phones: { ...arr(obj({ id: str({ maxLength: 128 }), name: str({ pattern: "\\S", maxLength: 64 }), model: str({ maxLength: 64 }), connected: { type: "boolean" }, accessibility: { type: "boolean" }, files: { const: true }, lastSeen: str({ pattern: SYS_DATE }) }, ["id", "name", "connected", "accessibility"], { additionalProperties: false })) },
  // The machine's default of each kind of account (RFC 0031 §6): a provider of the row's kind, the instances listed once
  // and naming releases of the document, are `checkSystem`'s.
  defaults: arr(obj({
    kind: { enum: [...DEFAULT_KINDS] }, provider: str({ pattern: "^[a-z][a-z0-9-]{0,31}$" }), tier: { enum: [...MIND_TIERS] },
    follow: arr(obj({ instance: str({ pattern: INSTANCE_REF.source }), need: str({ pattern: NEED_ID.source }), provider: str({ pattern: "^[a-z][a-z0-9-]{0,31}$" }), tier: { enum: [...MIND_TIERS] } }, ["instance", "need", "provider"], { additionalProperties: false })),
    own: arr(obj({ instance: str({ pattern: INSTANCE_REF.source }), need: str({ pattern: NEED_ID.source }), provider: str({ pattern: "^[a-z][a-z0-9-]{0,31}$" }), tier: { enum: [...MIND_TIERS] }, why: { enum: [...OWN_REASONS] } }, ["instance", "need", "provider", "why"], { additionalProperties: false })),
  }, ["kind", "follow", "own"], { additionalProperties: false })),
}, ["format", "at", "target", "repair", "alert", "spaces", "releases", "todo", "connections", "setup", "defaults"], { additionalProperties: false });

// The spaces of a machine (alta.spaces/0.1, docs/standards/alta-spaces-0.1.md); `checkSpaces` is the reference: `default`
// first, ids listed once, a binding's provider of its kind, a channel group's provider a channel are its own.
const SPACES_DATE = "^\\d{4}-\\d{2}-\\d{2}T";
const SPACES_TITLE = (): Schema => str({ pattern: "^[^\\u0000-\\u001f]*\\S[^\\u0000-\\u001f]*$", maxLength: SPACE_TITLE_MAX });
const SPACES: Schema = obj({
  format: { const: SPACES_FORMAT },
  spaces: arr(obj({
    id: str({ pattern: SPACE_ID_PATTERN }), title: SPACES_TITLE(), createdAt: str({ pattern: SPACES_DATE }),
    bindings: { type: "object", propertyNames: { enum: [...NEED_KINDS] }, additionalProperties: str({ pattern: "^[a-z][a-z0-9-]{0,31}$" }) },
    talk: arr(obj({ id: str({ pattern: TALK_ID.source }), title: SPACES_TITLE(), provider: str({ pattern: "^[a-z][a-z0-9-]{0,31}$" }), for: { enum: [...TALK_FOR] } }, ["id", "title", "provider", "for"], { additionalProperties: false }), { minItems: 1, maxItems: MAX_TALK }),
    // How the space uses each channel provider (RFC 0031 §3): written by the server only.
    sites: arr(obj({ host: str({ pattern: "^[a-z0-9.-]+\\.[a-z0-9-]{2,63}$" }), at: str({ pattern: SPACES_DATE }) }, ["host", "at"], { additionalProperties: false }), { maxItems: MAX_SPACE_SITES }),
    // Its projects (RFC 0029 §2): written by the server only; the path absolute, real, inside the home.
    projects: arr(obj({ id: str({ pattern: SPACE_ID_PATTERN }), title: SPACES_TITLE(), path: str({ pattern: "^/", maxLength: 1024 }), createdAt: str({ pattern: SPACES_DATE }),
      // What its sessions share (RFC 0042): the owner's instructions, files of the folder, agents of the space.
      context: obj({
        instructions: str({ minLength: 1, maxLength: CONTEXT_INSTRUCTIONS_MAX }),
        files: arr(str({ pattern: "^[^/.\\\\][^\\\\]*$", maxLength: CONTEXT_FILE_MAX }), { minItems: 1, maxItems: MAX_CONTEXT_FILES, uniqueItems: true }),
        agents: arr(str({ pattern: CONTEXT_AGENT.source }), { minItems: 1, maxItems: MAX_CONTEXT_AGENTS, uniqueItems: true }),
      }, [], { additionalProperties: false, minProperties: 1 }),
    }, ["id", "title", "path", "createdAt"], { additionalProperties: false }), { minItems: 1, maxItems: MAX_PROJECTS }),
  }, ["id", "title", "createdAt"], { additionalProperties: false }), { minItems: 1, maxItems: MAX_SPACES }),
}, ["format", "spaces"], { additionalProperties: false });

// The name of an event: one of the catalog, or `custom.` then one to three words (alta-event-0.1 §2).
const EVENT_NAME_PATTERN = `^(${EVENT_NAMES.map(n => n.replace(/\./g, "\\.")).join("|")}|${CUSTOM_EVENT.source.replace(/^\^|\$$/g, "")}|${CHART_EVENT.source.replace(/^\^|\$$/g, "")})$`;
const SAYABLE_PATTERN = `^(${CUSTOM_EVENT.source.replace(/^\^|\$$/g, "")}|${CHART_EVENT.source.replace(/^\^|\$$/g, "")})$`;
const EVENT_VALUE = (): Schema => ({ anyOf: [str({ maxLength: MAX_EVENT_TEXT }), { type: "number" }, { type: "boolean" }] });

// A flow of work (alta.flow/0.1, docs/standards/alta-flow-0.1.md); `checkFlow` is the reference. The rules that need
// more than one field (the order of steps, what a step may read, verdicts, items) are its own.
const FLOW_TEXT = (): Schema => ({ type: "object", properties: { en: str({ pattern: "\\S" }) }, required: ["en"], additionalProperties: { type: "string" } });
const FLOW_NAME_S = (): Schema => str({ pattern: FLOW_NAME.source });
const FLOW_REQUIRES = (): Schema => obj({ blocks: { type: "object", minProperties: 1, maxProperties: MAX_REQUIRED_BLOCKS, propertyNames: { pattern: REQUIRED_BLOCK.source }, additionalProperties: { enum: ["proposed", "confirmed"] } } }, ["blocks"], { additionalProperties: false });
const FLOW: Schema = obj({
  $comment: str(),
  schema: { const: FLOW_SCHEMA }, id: str({ pattern: FLOW_ID.source }), version: str({ pattern: VERSION }),
  title: FLOW_TEXT(), summary: FLOW_TEXT(), chart: str({ pattern: CHART_ID }),
  inputs: { type: "object", propertyNames: { pattern: FLOW_NAME.source }, additionalProperties: obj({
    $comment: str(), kind: { enum: [...FLOW_INPUT_KINDS] }, label: FLOW_TEXT(), hint: FLOW_TEXT(), required: { type: "boolean" },
    accept: arr(str({ pattern: "^[a-z0-9]{1,10}$" }), { minItems: 1 }),
    choices: arr(obj({ id: FLOW_NAME_S(), label: FLOW_TEXT() }, ["id", "label"], { additionalProperties: false }), { minItems: 1 }),
  }, ["kind", "label"], { additionalProperties: false }) },
  on: arr(obj({
    $comment: str(), event: str({ pattern: EVENT_NAME_PATTERN }),
    when: { type: "object", minProperties: 1, propertyNames: { pattern: EVENT_KEY.source }, additionalProperties: EVENT_VALUE() },
    inputs: { type: "object", propertyNames: { pattern: FLOW_NAME.source }, additionalProperties: { anyOf: [str(), arr(str()), obj({ from: str({ pattern: EVENT_KEY.source }) }, ["from"], { additionalProperties: false })] } },
    batch: obj({ max: { type: "integer", minimum: 2, maximum: FLOW_MAX_BATCH }, wait: str({ pattern: FLOW_DURATION.source }) }, ["max", "wait"], { additionalProperties: false }),
    schedule: str({ pattern: FLOW_CRON.source }), tz: str({ pattern: FLOW_TIME_ZONE.source }),
    quiet: str({ pattern: FLOW_DURATION.source }),
    limit: obj({ runs: { type: "integer", minimum: 1, maximum: FLOW_MAX_LIMIT_RUNS }, per: str({ pattern: FLOW_DURATION.source }), over: { enum: [...FLOW_LIMIT_OVER] } }, ["runs", "per"], { additionalProperties: false }),
    key: str({ pattern: EVENT_KEY.source }),
  }, [], { additionalProperties: false, anyOf: [{ required: ["event"] }, { required: ["schedule"] }] }), { minItems: 1, maxItems: FLOW_MAX_TRIGGERS }),
  services: arr(obj({
    $comment: str(), id: FLOW_NAME_S(), title: FLOW_TEXT(), hosts: arr(str({ pattern: "^[a-z0-9.-]+\\.[a-z]{2,63}$" }), { minItems: 1 }),
    data: arr({ enum: [...SERVICE_DATA] }), secret: str({ pattern: "^[A-Z][A-Z0-9_]{1,63}$" }), spends: { enum: [...STEP_SPENDS] },
    limit: obj({ atOnce: { type: "integer", minimum: 1, maximum: FLOW_MAX_AT_ONCE } }, ["atOnce"], { additionalProperties: false }),
  }, ["id", "title", "hosts", "data"], { additionalProperties: false })),
  steps: arr(obj({
    $comment: str(), id: FLOW_NAME_S(), title: FLOW_TEXT(), by: { enum: [...STEP_BY] }, agent: FLOW_NAME_S(),
    run: str({ pattern: FLOW_SCRIPT.source }), service: FLOW_NAME_S(),
    retry: obj({ times: { type: "integer", minimum: 0, maximum: FLOW_MAX_RETRIES }, wait: str({ pattern: FLOW_DURATION.source }) }, ["times"], { additionalProperties: false }),
    emits: arr(obj({
      $comment: str(), event: str({ pattern: SAYABLE_PATTERN }),
      data: { type: "object", propertyNames: { pattern: EVENT_KEY.source }, additionalProperties: { anyOf: [EVENT_VALUE(), obj({ from: FLOW_NAME_S() }, ["from"], { additionalProperties: false })] } },
    }, ["event"], { additionalProperties: false }), { minItems: 1, maxItems: FLOW_MAX_EMITS }),
    ask: { enum: [...STEP_ASKS] }, items: FLOW_NAME_S(),
    pick: obj({ min: { type: "integer", minimum: 0, maximum: FLOW_MAX_PICK }, max: { type: "integer", minimum: 1, maximum: FLOW_MAX_PICK } }, [], { additionalProperties: false }),
    agreeable: { const: true }, to: FLOW_TEXT(), brief: str({ pattern: FLOW_BRIEF.source }), after: arr(FLOW_NAME_S()), each: FLOW_NAME_S(),
    when: obj({ input: FLOW_NAME_S(), is: { enum: ["given", "absent"] } }, ["input", "is"], { additionalProperties: false }),
    partial: { const: true }, reads: arr(FLOW_NAME_S()), writes: arr(FLOW_NAME_S()),
    verdict: obj({ back: FLOW_NAME_S(), max: { type: "integer", minimum: 1, maximum: FLOW_MAX_ROUNDS } }, ["back"], { additionalProperties: false }),
    needs: arr({ enum: [...RUNTIME_CAPABILITIES] }), tools: arr(str()), spends: { enum: [...STEP_SPENDS] }, timeout: str({ pattern: FLOW_DURATION.source }),
    requires: FLOW_REQUIRES(),
    phone: obj({
      $comment: str(),
      node: { anyOf: [str({ pattern: PHONE_NODE.source }), obj({ from: FLOW_NAME_S() }, ["from"], { additionalProperties: false }), obj({ item: str({ pattern: ITEM_KEY.source }) }, ["item"], { additionalProperties: false })] },
      apps: { ...arr(str({ pattern: ANDROID_PACKAGE.source }), { minItems: 1, maxItems: MAX_PHONE_APPS }), uniqueItems: true },
      acts: { type: "integer", minimum: 1, maximum: MAX_PHONE_ACTS },
      covers: FLOW_NAME_S(),
      files: FLOW_NAME_S(),
    }, ["node", "apps"], { additionalProperties: false }),
  }, ["id", "title", "by"], { additionalProperties: false }), { minItems: 1, maxItems: FLOW_MAX_STEPS }),
  outputs: arr(FLOW_NAME_S()),
  requires: FLOW_REQUIRES(),
  skills: arr(FLOW_NAME_S()),
}, ["schema", "id", "version", "title", "inputs", "steps"], { additionalProperties: false });

// The owner's queue of decisions (alta.decisions/0.1, docs/standards/alta-decisions-0.1.md); `checkDecisions` is the
// reference. The rules that need more than one field (an id that matches its kind and its ref, an ask, an outcome and
// a closer the kind allows, an id open twice) are its own.
const DEC_DATE = "^\\d{4}-\\d{2}-\\d{2}T";
const DEC_TEXT = (): Schema => ({ type: "object", properties: { en: str({ pattern: "\\S", maxLength: 200 }), fr: str({ maxLength: 200 }) }, required: ["en"], additionalProperties: str({ maxLength: 200 }) });
const DEC_ID = "^(step:[a-z0-9][a-z0-9-]{5,63}:[a-z][a-z0-9-]{0,31}(@[a-z][a-z0-9-]{0,31})?|todo:[a-z][a-z0-9-]{0,31}/[a-z][a-z0-9-]{1,40}:[a-z0-9-]+|block:[a-z][a-z0-9-]{1,31}:([a-z][a-z0-9-]{1,40}/)?[a-z][a-z0-9-]{0,31})$";
const DEC_SPACE = (): Schema => str({ pattern: SPACE_ID.source });
const DEC_COMMON = (): Record<string, Schema> => ({
  id: str({ pattern: DEC_ID }), kind: { enum: [...DECISION_KINDS] }, space: DEC_SPACE(), chart: str({ pattern: CHART_ID }),
  title: DEC_TEXT(), subject: str({ pattern: "^[^\\r\\n]*\\S[^\\r\\n]*$", maxLength: DECISIONS_MAX_SUBJECT }),
});
const DECISIONS: Schema = obj({
  format: { const: DECISIONS_FORMAT }, at: str({ pattern: DEC_DATE }), target: str({ pattern: TARGET_ID.source }),
  open: arr(obj({
    ...DEC_COMMON(), ask: { enum: [...DECISION_ASKS] }, count: { type: "integer", minimum: 1, maximum: FLOW_MAX_PICK }, needs: { enum: [...TODO_NEEDS] },
    agreeable: { const: true }, since: str({ pattern: DEC_DATE }), reminded: { enum: [0, 1, 2] }, later: str({ pattern: DEC_DATE }),
    ref: { anyOf: [
      obj({ run: str({ pattern: "^[a-z0-9][a-z0-9-]{5,63}$" }), flow: str({ pattern: FLOW_ID.source }), key: str({ pattern: "^[a-z][a-z0-9-]{0,31}(@[a-z][a-z0-9-]{0,31})?$" }) }, ["run", "flow", "key"], { additionalProperties: false }),
      obj({ chart: str({ pattern: CHART_ID }), step: str({ pattern: TODO_STEP.source }) }, ["chart", "step"], { additionalProperties: false }),
      obj({ space: DEC_SPACE(), block: str({ pattern: BLOCK_KEY.source }) }, ["space", "block"], { additionalProperties: false }),
    ] },
  }, ["id", "kind", "title", "ask", "since", "reminded", "ref"], { additionalProperties: false })),
  closed: arr(obj({
    ...DEC_COMMON(), outcome: { enum: [...DECISION_OUTCOMES] }, by: { enum: [...DECISION_BY] }, agreement: str({ pattern: AGREEMENT_ID.source }), at: str({ pattern: DEC_DATE }),
  }, ["id", "kind", "title", "outcome", "by", "at"], { additionalProperties: false }), { maxItems: DECISIONS_MAX_CLOSED }),
  waiting: obj({
    total: { type: "integer", minimum: 0 },
    spaces: { type: "object", propertyNames: { pattern: SPACE_ID.source }, additionalProperties: { type: "integer", minimum: 1 } },
  }, ["total", "spaces"], { additionalProperties: false }),
  notify: obj({
    perDay: { type: "integer", minimum: 0, maximum: DECISIONS_MAX_PER_DAY }, quiet: str({ pattern: DECISIONS_QUIET.source }), gap: str({ pattern: DECISIONS_GAP.source }),
    used: { type: "integer", minimum: 0 }, next: str({ pattern: DEC_DATE }),
  }, ["perDay", "quiet", "gap", "used"], { additionalProperties: false }),
}, ["format", "at", "target", "open", "closed", "waiting", "notify"], { additionalProperties: false });

// The owner's standing agreements (alta.agreements/0.1, docs/standards/alta-decisions-0.1.md); `checkAgreements` is the
// reference: an end within 90 days of the give, the instance, the flow, the step and its approval are its own.
const AGREEMENTS: Schema = obj({
  schema: { const: AGREEMENTS_SCHEMA }, paused: { type: "boolean" },
  agreements: arr(obj({
    id: str({ pattern: AGREEMENT_ID.source }), space: DEC_SPACE(), chart: str({ pattern: CHART_ID }), flow: str({ pattern: FLOW_ID.source }),
    step: FLOW_NAME_S(), answer: { const: "yes" },
    limits: obj({ uses: { type: "integer", minimum: 1, maximum: MAX_AGREEMENT_USES }, per: { enum: [...AGREEMENT_WINDOWS] } }, ["uses", "per"], { additionalProperties: false }),
    until: str({ pattern: DEC_DATE }), digest: str({ pattern: APPROVAL_DIGEST.source }), givenAt: str({ pattern: DEC_DATE }),
  }, ["id", "chart", "flow", "step", "answer", "limits", "until", "digest", "givenAt"], { additionalProperties: false })),
}, ["schema", "paused", "agreements"], { additionalProperties: false });

// An event of the machine (alta.event/0.1, docs/standards/alta-event-0.1.md); `checkEvent` is the reference: the
// facts each name of the catalog carries are its own.
const EVENT: Schema = obj({
  schema: { const: EVENT_SCHEMA }, id: str({ pattern: EVENT_ID.source }), name: str({ pattern: EVENT_NAME_PATTERN }),
  at: str({ format: "date-time" }), source: str({ pattern: EVENT_SOURCE.source }), space: str({ pattern: SPACE_ID_PATTERN }),
  data: { type: "object", maxProperties: MAX_EVENT_KEYS, propertyNames: { pattern: EVENT_KEY.source }, additionalProperties: EVENT_VALUE() },
}, ["schema", "id", "name", "at", "source", "data"], { additionalProperties: false });

// The knowledge of a space (alta-knowledge-0.1): the profile, and a document's header (its lines, read as an object).
// `checkProfile` and `checkDocumentHeader` are the reference: who may write which kind, a seal with `confirmed`.
const KDATE = "^\\d{4}-\\d{2}-\\d{2}T";
const PROFILE_TEXT = (): Schema => str({ minLength: 1, maxLength: 4000 });
const PROFILE: Schema = obj({
  $comment: str(), schema: { const: PROFILE_SCHEMA }, space: str({ pattern: SPACE_ID.source }),
  blocks: { type: "object", propertyNames: { pattern: BLOCK_KEY.source }, additionalProperties: obj({
    rev: { type: "integer", minimum: 0 },
    confirmed: obj({ text: PROFILE_TEXT(), at: str({ pattern: KDATE }), by: { const: "owner" }, rev: { type: "integer", minimum: 1 }, seal: str({ pattern: SEAL.source }) }, ["text", "at", "by", "rev", "seal"], { additionalProperties: false }),
    proposed: obj({ text: PROFILE_TEXT(), by: str({ pattern: CHART_ID }), agent: str({ pattern: "^[a-z][a-z0-9-]{0,31}$" }), at: str({ pattern: KDATE }), why: str({ maxLength: WHY_MAX }), from: arr(str({ pattern: DOCUMENT_ID.source }), { minItems: 1, maxItems: FROM_MAX }) }, ["text", "by", "at"], { additionalProperties: false }),
    declined: obj({ at: str({ pattern: KDATE }), by: str({ pattern: CHART_ID }) }, ["at", "by"], { additionalProperties: false }),
  }, ["rev"], { additionalProperties: false }) },
}, ["schema", "space", "blocks"], { additionalProperties: false });
const DOCUMENT_HEADER: Schema = obj({
  schema: { const: DOCUMENT_SCHEMA }, id: str({ pattern: DOCUMENT_ID.source }), title: str({ minLength: 1, maxLength: TITLE_MAX, pattern: "^[^\\r\\n]+$" }),
  kind: { anyOf: [{ enum: [...ENGINE_KINDS] }, str({ pattern: CHART_KIND.source })] }, source: { enum: [...DOCUMENT_SOURCES] },
  by: { anyOf: [{ enum: ["owner", "engine"] }, str({ pattern: CHART_ID })] }, agent: str({ pattern: "^[a-z][a-z0-9-]{0,31}$" }),
  at: str({ pattern: KDATE }), confirmed: { type: "boolean" }, seal: str({ pattern: SEAL.source }),
  about: arr(str({ pattern: BLOCK_KEY.source }), { minItems: 1, maxItems: ABOUT_MAX, uniqueItems: true }),
  supersedes: str({ pattern: DOCUMENT_ID.source }), disputes: { anyOf: [str({ pattern: DOCUMENT_ID.source }), str({ pattern: BLOCK_KEY.source })] },
  run: str({ pattern: "^[a-z0-9][a-z0-9-]{5,63}$" }), thread: str({ pattern: THREAD_ID.source }), file: str({ pattern: `^files/d-[0-9]{8}-[a-z0-9]{6}\\.(${FILE_EXTENSIONS.join("|")})$` }),
}, ["schema", "id", "title", "kind", "source", "by", "at", "confirmed"], { additionalProperties: false, allOf: [
  when({ properties: { confirmed: { const: true } }, required: ["confirmed"] }, { required: ["seal"] }),
] });
// The memory a chart keeps for its owner (alta.memory/0.1, docs/standards/alta-memory-0.1.md); `checkMemory` is the
// reference (the ids named by a path and by a link, the order of a path).
const MEMORY_LINE = (maxLength: number) => str({ pattern: "^[^\\u0000-\\u001f\\u007f]*\\S[^\\u0000-\\u001f\\u007f]*$", maxLength });
const MEMORY_TEXT = () => str({ maxLength: MEMORY_TEXT_MAX });
const MEMORY_COUNT = (): Schema => ({ type: "integer", minimum: 0 });
const CLOSED = { additionalProperties: false };
const MEMORY: Schema = obj({
  schema: { const: MEMORY_SCHEMA },
  at: str({ format: "date-time" }),
  counts: obj({ sources: MEMORY_COUNT(), read: MEMORY_COUNT() }, ["sources", "read"], CLOSED),
  stopped: { const: true },
  sources: arr(obj({ id: MEMORY_LINE(200), kind: MEMORY_LINE(40), title: MEMORY_LINE(MEMORY_TITLE_MAX) }, ["id", "kind", "title"], CLOSED), { maxItems: MAX_MEMORY_SOURCES }),
  pages: arr(obj({
    id: MEMORY_LINE(200), kind: { enum: [...MEMORY_KINDS] }, title: MEMORY_LINE(MEMORY_TITLE_MAX), about: MEMORY_TEXT(), today: MEMORY_TEXT(), evolution: MEMORY_TEXT(),
    whose: obj({ is: { enum: [...MEMORY_WHOSE] }, person: MEMORY_LINE(MEMORY_TITLE_MAX), sure: { type: "boolean" } }, ["is", "sure"], CLOSED),
    path: arr(obj({ date: str({ format: "date" }), source: MEMORY_LINE(200), said: MEMORY_TEXT(), quote: MEMORY_TEXT(), who: MEMORY_LINE(80), change: MEMORY_TEXT() }, ["date", "source", "said"], CLOSED), { minItems: 1, maxItems: MAX_MEMORY_MOMENTS }),
  }, ["id", "kind", "title", "path"], CLOSED), { maxItems: MAX_MEMORY_PAGES }),
  links: arr({ type: "array", prefixItems: [MEMORY_LINE(200), MEMORY_LINE(200), { type: "number", exclusiveMinimum: 0 }], minItems: 3, maxItems: 3 }, { maxItems: MAX_MEMORY_LINKS }),
  followed: arr(obj({
    id: MEMORY_LINE(200), title: MEMORY_LINE(MEMORY_TITLE_MAX), on: { type: "boolean" }, looked: str({ format: "date-time" }), arrived: str({ format: "date-time" }),
    taken: MEMORY_COUNT(), waiting: MEMORY_COUNT(), problem: MEMORY_TEXT(),
  }, ["id", "title", "on", "taken", "waiting"], CLOSED), { maxItems: MAX_MEMORY_FOLLOWED }),
  questions: arr(obj({ statement: MEMORY_TEXT(), why: MEMORY_TEXT() }, ["statement"], CLOSED), { maxItems: MAX_MEMORY_QUESTIONS }),
}, ["schema", "at", "counts", "sources", "pages", "links"], CLOSED);

// The manifest of a dashboard an agent made (alta.dashboard/0.1, docs/standards/alta-dashboard-0.1.md);
// `checkDashboard` is the reference.
const DASHBOARD_LINE = () => str({ pattern: "^[^\\u0000-\\u001f\\u007f]*\\S[^\\u0000-\\u001f\\u007f]*$", maxLength: DASHBOARD_TITLE_MAX });
const DASHBOARD: Schema = obj({
  schema: { const: DASHBOARD_SCHEMA },
  title: { anyOf: [DASHBOARD_LINE(), obj({ en: DASHBOARD_LINE(), fr: DASHBOARD_LINE() }, ["en", "fr"], { additionalProperties: false })] },
  agent: str({ pattern: CONTEXT_AGENT.source }),
  updatedAt: str({ format: "date-time" }),
}, ["schema", "title"], { additionalProperties: false });

// A thread between two agents of one space (alta.thread/0.1, docs/standards/alta-thread-0.1.md), as the engine writes
// it; `checkThread` is the reference (the state and its fields, the order of the turns).
const THREAD_SIDE = () => obj({ chart: str({ pattern: THREAD_CHART.source }), agent: str({ pattern: THREAD_AGENT.source }) }, ["chart", "agent"], { additionalProperties: false });
const THREAD: Schema = obj({
  schema: { const: THREAD_SCHEMA }, id: str({ pattern: THREAD_ID.source }), space: str({ pattern: "^[a-z][a-z0-9-]{1,31}$" }),
  kind: { enum: [...THREAD_KINDS] }, task: str({ pattern: THREAD_TASK.source }),
  subject: str({ minLength: 1, maxLength: THREAD_ENGINE.subject }),
  from: THREAD_SIDE(), to: THREAD_SIDE(),
  parent: str({ pattern: THREAD_ID.source }), depth: { type: "integer", minimum: 0, maximum: THREAD_ENGINE.depth },
  state: { enum: [...THREAD_STATES] }, waiting: { enum: ["from", "to"] },
  limits: obj({ turns: { type: "integer", minimum: THREAD_LIMITS.turns.min, maximum: THREAD_LIMITS.turns.max }, timeout: str({ pattern: THREAD_DURATION.source }) }, ["turns", "timeout"], { additionalProperties: false }),
  turns: arr(obj({
    n: { type: "integer", minimum: 1, maximum: THREAD_LIMITS.turns.max }, by: { enum: ["from", "to"] }, at: str({ format: "date-time" }),
    ms: { type: "integer", minimum: 0 }, chars: { type: "integer", minimum: 0, maximum: THREAD_ENGINE.turnChars },
    files: arr(str({ pattern: "^files/[1-9][0-9]{0,2}/[^/\\\\]{1,200}$" }), { maxItems: THREAD_ENGINE.turnFiles }),
  }, ["n", "by", "at", "chars"], { additionalProperties: false }), { maxItems: THREAD_LIMITS.turns.max }),
  result: obj({
    state: { enum: [...THREAD_RESULTS] }, note: str({ maxLength: THREAD_ENGINE.note }),
    files: arr(str({ pattern: "^result/[^/\\\\]{1,200}$" })),
  }, ["state"], { additionalProperties: false }),
  opened: str({ format: "date-time" }), closed: str({ format: "date-time" }),
}, ["schema", "id", "space", "kind", "subject", "from", "to", "depth", "state", "limits", "turns", "opened"], {
  additionalProperties: false,
  allOf: [
    when({ properties: { state: { const: "waiting" } }, required: ["state"] }, { required: ["waiting"], not: { anyOf: [{ required: ["result"] }, { required: ["closed"] }] } }),
    when({ properties: { state: { const: "closed" } }, required: ["state"] }, { required: ["result", "closed"], not: { required: ["waiting"] } }),
    when({ properties: { kind: { const: "task" } }, required: ["kind"] }, { required: ["task"] }, { not: { required: ["task"] } }),
  ],
});

// The activity of a space on a day (alta.activity/0.1, docs/standards/alta-activity-0.1.md); `checkActivity` is the
// reference. Built by the engine from the events; never an author's.
const ACT_COUNT = (): Schema => ({ type: "integer", minimum: 0 });
const ACT_AGENT = "^([a-z][a-z0-9-]{1,40}/)?[a-z][a-z0-9-]{0,63}$";
const ACTIVITY: Schema = obj({
  schema: { const: ACTIVITY_SCHEMA }, space: str({ pattern: SPACE_ID_PATTERN }), day: str({ pattern: "^\\d{4}-\\d{2}-\\d{2}$" }), tz: str({ minLength: 1 }),
  at: str({ pattern: DEC_DATE }),
  cap: obj({
    perAgent: { type: "integer", minimum: 0, maximum: ACTIVITY_MAX_CAP }, perSpace: { type: "integer", minimum: 0, maximum: ACTIVITY_MAX_CAP },
    used: ACT_COUNT(), reached: { type: "boolean" },
  }, ["perAgent", "perSpace", "used", "reached"], { additionalProperties: false }),
  agents: arr(obj({
    agent: str({ pattern: ACT_AGENT }), chart: str({ pattern: CHART_ID }), messages: ACT_COUNT(), capped: { type: "boolean" },
    asked: ACT_COUNT(), answered: ACT_COUNT(), failed: ACT_COUNT(), refused: ACT_COUNT(),
    threads: obj({ opened: ACT_COUNT(), turns: ACT_COUNT() }, ["opened", "turns"], { additionalProperties: false }),
    last: str({ pattern: DEC_DATE }),
  }, ["agent", "messages", "capped", "asked", "answered", "failed", "refused", "threads"], { additionalProperties: false })),
  charts: arr(obj({
    chart: str({ pattern: CHART_ID }),
    runs: obj({ started: ACT_COUNT(), done: ACT_COUNT(), failed: ACT_COUNT(), cancelled: ACT_COUNT() }, ["started", "done", "failed", "cancelled"], { additionalProperties: false }),
    decisions: obj({ opened: ACT_COUNT(), closed: ACT_COUNT() }, ["opened", "closed"], { additionalProperties: false }),
  }, ["chart", "runs", "decisions"], { additionalProperties: false })),
  events: ACT_COUNT(),
  recent: arr(obj({
    at: str({ pattern: DEC_DATE }), name: str({ pattern: EVENT_NAME_PATTERN }), agent: str({ pattern: ACT_AGENT }), chart: str({ pattern: CHART_ID }),
    run: str(), flow: str(), thread: str(), decision: str(), outcome: str(), by: str(),
  }, ["at", "name"], { additionalProperties: false }), { maxItems: ACTIVITY_MAX_RECENT }),
  words: obj({ en: str({ pattern: "\\S" }), fr: str({ pattern: "\\S" }) }, ["en", "fr"], { additionalProperties: false }),
}, ["schema", "day", "tz", "at", "cap", "agents", "charts", "events", "recent", "words"], { additionalProperties: false });

export function document(id: string, title: string, root: Schema, defs: Record<string, Schema>): Schema {
  return { $schema: "https://json-schema.org/draft/2020-12/schema", $id: `${id}.schema.json`, title, ...root, $defs: { ...COMMON, ...defs } };
}

/** The schemas, by file name (written to docs/standards/schemas/<name>.schema.json): the protocol's, then those an app
 *  registered (`registerSchemas`). */
export const SCHEMAS: Record<string, Schema> = {
  "alta.chart": document("alta.chart", "alta.chart/0.2: an Agent Chart (chart.json of a chart folder)", SHORT_ROOT, { ...CHART_DEFS, ...SHORT_DEFS }),
  "alta.catalog": document("alta.catalog", "alta.catalog/0.2: the catalog of charts a reader offers", CATALOG, {}),
  "alta.license": document("alta.license", "alta.license/0.2: the right of use of a paid chart", LICENSE, {}),
  "alta.index": document("alta.index", "alta.index/0.1: the index of a charts repository (index.json)", INDEX, {}),
  "alta.runtime": document("alta.runtime", "alta.runtime/0.1: the manifest of a runtime's adapter (runtimes/<id>/runtime.json)", RUNTIME, {}),
  "alta.repos": document("alta.repos", "alta.repos/0.1: the repositories a machine reads charts from (repos.json)", REPOS, {}),
  "alta.flow": document("alta.flow", "alta.flow/0.1: a flow of work (flow.json of a flow folder)", FLOW, {}),
  "alta.event": document("alta.event", "alta.event/0.1: an event of the machine (a line of the events journal)", EVENT, {}),
  "alta.spaces": document("alta.spaces", "alta.spaces/0.1: the spaces of a machine (spaces.json)", SPACES, {}),
  "alta.profile": document("alta.profile", "alta.profile/0.1: the profile of a space (knowledge/profile.json), written by the owner's server", PROFILE, {}),
  "alta.document": document("alta.document", "alta.document/0.1: the header of a document of a space (the lines between two --- at the top of the file)", DOCUMENT_HEADER, {}),
  "alta.dashboard": document("alta.dashboard", "alta.dashboard/0.1: the manifest of a dashboard an agent made (dashboards/<name>.json, beside its page <name>.html)", DASHBOARD, {}),
  "alta.memory": document("alta.memory", "alta.memory/0.1: the memory a chart keeps for its owner (memory/memory.json, in the folder of its instance)", MEMORY, {}),
  "alta.thread": document("alta.thread", "alta.thread/0.1: a thread between two agents of one space (thread.json, written by the engine)", THREAD, {}),
  "alta.system": document("alta.system", "alta.system/1: the state of a machine, per installed chart and per object, on two axes (system.json)", SYSTEM, {}),
  "alta.decisions": document("alta.decisions", "alta.decisions/0.1: the owner's queue of decisions, every space together (decisions.json)", DECISIONS, {}),
  "alta.activity": document("alta.activity", "alta.activity/0.1: what the agents of a space did on a day, and the cap of their messages (GET /api/activity, built by the engine)", ACTIVITY, {}),
  "alta.agreements": document("alta.agreements", "alta.agreements/0.1: the owner's standing agreements, a yes with limits to one review of a flow (agreements.json)", AGREEMENTS, {}),
  "alta.os-extension": document("alta.os-extension", "Alta OS's extension of a chart (extensions[\"alta.os\"] of a chart.json, alta-os-extension 0.1): the tabs of the page of an instance", { $ref: "#/$defs/osExtension" }, OS_EXTENSION_DEFS),
};
export interface SchemaField {
  /** `<definition>.<field>…`, e.g. `step.check.type`; `*` stands for a key the author chooses (an id). */
  path: string;
  name: string;
  node: Schema;
  /** The object node that declares the field. */
  parent: Schema;
  /** A condition that only narrows a field declared above (e.g. a field that only one value of `kind` takes): not a field of its own. */
  refines: boolean;
  /** Declared under a condition (`if` … `then`): the field exists only in that case. */
  conditional?: Schema;
}

/** Every field of a schema: the properties of its definitions and its root, each once (a shared node is walked once). */
export function schemaFields(doc: Schema): SchemaField[] {
  const out: SchemaField[] = [];
  const seen = new Set<Schema>();
  const walk = (n: Schema, path: string, refineOf: Set<string> | null, refineAll: boolean, cond?: Schema) => {
    if (!n || typeof n !== "object" || seen.has(n) || n.$ref) return;
    seen.add(n);
    const props = n.properties as Record<string, Schema> | undefined;
    if (props) for (const [k, v] of Object.entries(props)) {
      const p = path ? `${path}.${k}` : k;
      const refines = refineAll || !!refineOf?.has(k);
      out.push({ path: p, name: k, node: v, parent: n, refines, ...(cond ? { conditional: cond } : {}) });
      walk(v, p, null, refines);
    }
    if (n.items && typeof n.items === "object") walk(n.items as Schema, path, null, refineAll, cond);
    if (n.additionalProperties && typeof n.additionalProperties === "object") walk(n.additionalProperties as Schema, `${path}.*`, null, refineAll, cond);
    const own = new Set([...(props ? Object.keys(props) : []), ...(refineOf ?? [])]);
    for (const sub of (n.anyOf as Schema[] | undefined) ?? []) walk(sub, path, refineOf, refineAll, cond);
    for (const sub of (n.allOf as Schema[] | undefined) ?? []) {
      if (sub.if) {
        for (const b of [sub.then, sub.else] as (Schema | undefined)[]) if (b) walk(b, path, own, refineAll, b === sub.then ? (sub.if as Schema) : undefined);
      } else walk(sub, path, own, refineAll, cond);
    }
  };
  for (const [name, d] of Object.entries((doc.$defs as Record<string, Schema>) ?? {})) walk(d, name, null, false);
  const { $defs: _d, ...root } = doc;
  walk(root, String(doc.$id ?? "").replace(/\.schema\.json$/, "").replace(/^alta\./, ""), null, false);
  return out;
}

// Every field gets its description (descriptions.ts), once, on the node that declares it; each definition too.
function describe(file: string, doc: Schema): void {
  const own = describeField(file.replace(/^alta\./, ""));
  const viaRef = typeof doc.$ref === "string" ? describeField(doc.$ref.replace("#/$defs/", "")) : undefined;
  if (own ?? viaRef) doc.description = own ?? viaRef;
  for (const [name, d] of Object.entries(doc.$defs as Record<string, Schema>)) { const t = describeField(name); if (t) d.description = t; }
  for (const f of schemaFields(doc)) {
    if (f.refines) continue;
    const t = describeField(f.path);
    if (t) f.node.description = t;
    if (f.path in FIELD_DEFAULTS) f.node.default = FIELD_DEFAULTS[f.path];
    if (FIELD_EXAMPLES[f.path]) f.node.examples = FIELD_EXAMPLES[f.path];
  }
}
for (const [file, doc] of Object.entries(SCHEMAS)) describe(file, doc);

/** Adds an app's schemas (their fields described with what the app registered in descriptions.ts first). */
export function registerSchemas(schemas: Record<string, Schema>): void {
  for (const [file, doc] of Object.entries(schemas)) {
    if (SCHEMAS[file]) continue;
    describe(file, doc);
    SCHEMAS[file] = doc;
  }
}

/** The schema of a document, by its `schema` field (or `format`: `alta.system/1`). */
export function schemaFor(schemaField: string): Schema | undefined {
  const name = schemaField.split("/")[0];
  return SCHEMAS[name];
}

// ---------------------------------------------------------------- a validator of the subset used above

const typeOf = (v: unknown) => (v === null ? "null" : Array.isArray(v) ? "array" : Number.isInteger(v) ? "integer" : typeof v);
const typeOk = (v: unknown, t: string) => { const a = typeOf(v); return a === t || (t === "number" && a === "integer"); };
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const regex = new Map<string, RegExp>();
const re = (p: string) => { let r = regex.get(p); if (!r) regex.set(p, (r = new RegExp(p, "u"))); return r; };

/** Problems of a value against a schema (empty = valid): `<path>: <reason>`. */
export function validateSchema(schema: Schema, value: unknown): string[] {
  const root = schema;
  const out: string[] = [];
  const resolve = (s: Schema): Schema => {
    const r = s.$ref as string | undefined;
    if (!r) return s;
    const name = r.replace(/^#\/\$defs\//, "");
    const d = (root.$defs as Record<string, Schema> | undefined)?.[name];
    if (!d) throw new Error(`schema: unknown $ref ${r}`);
    return resolve(d);
  };
  const walk = (s0: Schema, v: unknown, path: string, errs: string[]) => {
    const s = resolve(s0);
    const at = path || "(root)";
    if (s.type !== undefined) {
      const ts = Array.isArray(s.type) ? (s.type as string[]) : [s.type as string];
      if (!ts.some(t => typeOk(v, t))) { errs.push(`${at}: must be ${ts.join(" or ")}`); return; }
    }
    if (s.const !== undefined && !equal(v, s.const)) errs.push(`${at}: must be ${JSON.stringify(s.const)}`);
    if (Array.isArray(s.enum) && !s.enum.some(e => equal(e, v))) errs.push(`${at}: must be one of ${s.enum.map(e => JSON.stringify(e)).join(", ")}`);
    if (typeof v === "string") {
      if (typeof s.pattern === "string" && !re(s.pattern).test(v)) errs.push(`${at}: must match ${s.pattern}`);
      if (typeof s.minLength === "number" && [...v].length < s.minLength) errs.push(`${at}: at least ${s.minLength} characters`);
      if (typeof s.maxLength === "number" && [...v].length > s.maxLength) errs.push(`${at}: at most ${s.maxLength} characters`);
    }
    if (typeof v === "number") {
      if (typeof s.minimum === "number" && v < s.minimum) errs.push(`${at}: at least ${s.minimum}`);
      if (typeof s.maximum === "number" && v > s.maximum) errs.push(`${at}: at most ${s.maximum}`);
      if (typeof s.exclusiveMinimum === "number" && v <= s.exclusiveMinimum) errs.push(`${at}: more than ${s.exclusiveMinimum}`);
    }
    if (Array.isArray(v)) {
      if (typeof s.minItems === "number" && v.length < s.minItems) errs.push(`${at}: at least ${s.minItems} items`);
      if (typeof s.maxItems === "number" && v.length > s.maxItems) errs.push(`${at}: at most ${s.maxItems} items`);
      if (s.uniqueItems === true && new Set(v.map(x => JSON.stringify(x))).size !== v.length) errs.push(`${at}: items must be unique`);
      if (s.items) v.forEach((x, i) => walk(s.items as Schema, x, `${path}[${i}]`, errs));
    }
    if (v && typeof v === "object" && !Array.isArray(v)) {
      const o = v as Record<string, unknown>;
      for (const k of (s.required as string[] | undefined) ?? []) if (!(k in o)) errs.push(`${path ? `${path}.${k}` : k}: required`);
      if (typeof s.minProperties === "number" && Object.keys(o).length < s.minProperties) errs.push(`${at}: at least ${s.minProperties} properties`);
      const props = (s.properties as Record<string, Schema> | undefined) ?? {}, byPattern = Object.entries((s.patternProperties as Record<string, Schema> | undefined) ?? {});
      const kept = (k: string) => byPattern.filter(([r]) => re(r).test(k)).map(([, x]) => x);
      for (const [k, x] of Object.entries(o)) {
        const p = path ? `${path}.${k}` : k;
        if (s.propertyNames) { const e: string[] = []; walk(s.propertyNames as Schema, k, p, e); if (e.length) errs.push(`${p}: name not allowed`); }
        if (props[k]) walk(props[k], x, p, errs);
        else if (kept(k).length) for (const x1 of kept(k)) walk(x1, x, p, errs);
        else if (s.additionalProperties === false) errs.push(`${p}: not allowed`);
        else if (s.additionalProperties && typeof s.additionalProperties === "object") walk(s.additionalProperties as Schema, x, p, errs);
      }
    }
    for (const sub of (s.allOf as Schema[] | undefined) ?? []) walk(sub, v, path, errs);
    if (Array.isArray(s.anyOf)) {
      const tries = (s.anyOf as Schema[]).map(sub => { const e: string[] = []; walk(sub, v, path, e); return e; });
      if (!tries.some(e => !e.length)) errs.push(...tries.reduce((a, b) => (b.length < a.length ? b : a)));
    }
    if (s.not) { const e: string[] = []; walk(s.not as Schema, v, path, e); if (!e.length) errs.push(`${at}: not allowed here`); }
    if (s.if) {
      const e: string[] = [];
      walk(s.if as Schema, v, path, e);
      if (!e.length && s.then) walk(s.then as Schema, v, path, errs);
      if (e.length && s.else) walk(s.else as Schema, v, path, errs);
    }
  };
  walk(root, value, "", out);
  return out;
}

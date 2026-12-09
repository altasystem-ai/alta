// JSON Schemas (draft 2020-12) of the content standards, for editors and for authors who do not write TypeScript.
// They are written here, next to the lists of core/ they draw from (kinds, executors, quest types…), and generated
// into docs/standards/schemas/*.schema.json by `alta schemas` (tested fresh).
//
// A schema checks the shape of one file. What needs the rest of the world (a quest that exists, a word that is not
// neutral, a scene that is defined, an address hidden in a text) is only checked by the validators of core/: for
// those, `alta lint` is the reference. Tested agreement: every valid example passes its schema, and every example
// refused for its shape is refused by both.
//
// `validateSchema` is a small validator of the subset these schemas use (no dependency).

import { CHECK_TYPE_IDS, ACCOUNT_SCOPES, BIN_NAME, CHANNEL_STATES, INSTALL_PARTS, PART_INPUTS, MINDS, EMBEDDINGS_PROVIDERS, PERMISSIONS, SEEN_KEY, SIGNIN_MINDS } from "../../../core/steps/checks";
import { STEP_KINDS, HUMAN_REASONS } from "../../../core/steps/step";
import { QUEST_TYPES } from "../../../core/quests/standard";
import { ANSWER_REF, INPUT_ID, INPUT_KINDS, NOT_MAX, TEXT_CAP } from "../../../core/runs/inputs";
import { OSES, ARCHES, NEEDS, HOST_CONDS } from "../../../core/platform/platform";
import { EXECUTOR_IDS } from "../../../core/runs/executors";
import { SIGNIN_TOOL_IDS } from "../../../core/runs/signin";
import { ALERT_PROVIDERS, NEED_KINDS } from "../../../core/charts/needs";
import { ENTITY_KINDS, AGENT_ROLES } from "../../../core/worldmodel/types";
import { SHOT_FX } from "../../../core/cinematics/cinematics";
import { GLYPH_SHAPES, GROUND_STYLES, PARTICLES, LINK_STYLES, FONTS } from "../../../core/universe/pack";
import { MISSION_AGENTS } from "../../../core/missions/missions";
import { describeField, FIELD_DEFAULTS, FIELD_EXAMPLES } from "./descriptions";
import { CHART_DEFS, CHART_ROOT } from "./chart-schema";
import { WORLD_EXTENSION_DEFS } from "./world-extension-schema";
import { CHART_KINDS } from "../../../core/charts/chart";
import { CAP_LEVELS, PROVIDE_KINDS, RUNTIME_CAPABILITIES, RUNTIME_ID } from "../../../core/runtimes/runtime";
import { MCP_TOOL, TOOL_IDS, TOOLS, UNIT } from "../../../core/runtimes/tools";
import { REPAIR_KIND_IDS } from "../../../core/charts/repairs";
import { FLOW_SCHEMA, FLOW_ID, NAME as FLOW_NAME, DURATION as FLOW_DURATION, BRIEF as FLOW_BRIEF, SCRIPT as FLOW_SCRIPT, INPUT_KINDS as FLOW_INPUT_KINDS, STEP_BY, STEP_ASKS, STEP_SPENDS, SERVICE_DATA, MAX_STEPS as FLOW_MAX_STEPS, MAX_ROUNDS as FLOW_MAX_ROUNDS, MAX_RETRIES as FLOW_MAX_RETRIES } from "../../../core/flows/flow";
import {
  SYSTEM_FORMAT, SYNC_STATUSES, HEALTH_STATUSES, REPAIR_POLICIES, ALERT_STATUSES, ALERT_PROVIDER_ID, OBJECT_KINDS, OUTSIDE_KINDS, TODO_NEEDS, SYSTEM_REASONS, REPAIR_RESULTS, TARGET_ID, TODO_STEP,
} from "../../../core/system/document";

export type Schema = { [k: string]: unknown };

const ref = (name: string) => ({ $ref: `#/$defs/${name}` });
const obj = (properties: Record<string, Schema>, required: string[] = [], extra: Schema = {}): Schema => ({ type: "object", properties, ...(required.length ? { required } : {}), ...extra });
const arr = (items: Schema, extra: Schema = {}): Schema => ({ type: "array", items, ...extra });
const str = (extra: Schema = {}): Schema => ({ type: "string", ...extra });
const num = (minimum?: number, maximum?: number): Schema => ({ type: "number", ...(minimum !== undefined ? { minimum } : {}), ...(maximum !== undefined ? { maximum } : {}) });
const nullable = (s: Schema): Schema => ({ anyOf: [s, { type: "null" }] });
const OS_NAMES: Record<string, string> = { macos: "macOS", linux: "Linux", windows: "Windows" };
const perOS = (s: Schema): Schema => ({ anyOf: [s, { type: "object", description: "One value per system, for a step that differs from one system to another.", properties: Object.fromEntries(OSES.map(o => [o, { description: `The value on ${OS_NAMES[o] ?? o}.`, allOf: [s] }])), additionalProperties: false, minProperties: 1 }] });
const when = (cond: Schema, then: Schema, otherwise?: Schema): Schema => ({ if: cond, then, ...(otherwise ? { else: otherwise } : {}) });
const isType = (t: string): Schema => ({ properties: { type: { const: t } }, required: ["type"] });

// The ids `from` names, and the step ids a chart generates (core/charts/plan-ids.ts isGeneratedStepId).
const FROM_ID = "^[a-z][a-z0-9-]{0,31}$";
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
const QUEST_DEFS: Record<string, Schema> = {
  step: {
    ...obj({
      id: str({ pattern: STEP_ID }),
      kind: { enum: [...STEP_KINDS] },
      title: ref("text"), hint: ref("text"), ask: ref("text"), cta: ref("text"), lead: ref("text"),
      os: nullable(arr(ref("os"))), arch: nullable(arr({ enum: [...ARCHES] })), optional: { type: "boolean" },
      check: nullable(obj({ type: { enum: [...CHECK_TYPE_IDS] } }, ["type"], {
        allOf: [
          // `tool` (a sign-in tool of core/runs/signin.ts), or `mind` (its first name, claude or codex): one of them.
          when(isType("signin"), { anyOf: [
            { required: ["tool"], not: { required: ["mind"] }, properties: { tool: { enum: [...SIGNIN_TOOL_IDS] } } },
            { required: ["mind"], not: { required: ["tool"] }, properties: { mind: { enum: [...SIGNIN_MINDS] } } },
          ] }),
          when(isType("model"), { required: ["mind"], properties: { mind: { enum: [...MINDS] } } }),
          when(isType("seen"), { required: ["key"], properties: { key: str({ pattern: SEEN_KEY.source }) } }),
          when(isType("bin"), { required: ["name"], properties: { name: str({ pattern: BIN_NAME.source }) } }),
          when(isType("permission"), { required: ["name"], properties: { name: { enum: [...PERMISSIONS] } } }),
          when(isType("channel"), { required: ["id"], properties: { id: str({ pattern: "^[a-z][a-z0-9-]{1,31}$" }), state: { enum: [...CHANNEL_STATES] } } }),
          when(isType("account"), { required: ["service"], properties: { service: { enum: Object.keys(ACCOUNT_SCOPES) }, scope: { enum: [...new Set(Object.values(ACCOUNT_SCOPES).flat())] } } }),
          when(isType("backup"), { properties: { maxAgeHours: { type: "number", exclusiveMinimum: 0, maximum: 24 * 366 }, restoreTested: { const: true } } }),
          when(isType("host"), { required: ["mode"], properties: { mode: { enum: ["local", "hosted"] } } }),
          when(isType("part"), { required: ["id"], properties: { id: { enum: [...INSTALL_PARTS] }, inputs: { type: "object", minProperties: 1, properties: Object.fromEntries(PART_INPUTS.map(k => [k, str({ pattern: "^(need:)?[a-z][a-z0-9-]{0,31}$" })])), additionalProperties: false } } }),
          // chart { id, version? } | { id, value } | { id, need }: one of value and need, never with version.
          when(isType("chart"), { required: ["id"], properties: { id: str({ pattern: "^[a-z][a-z0-9-]{1,40}$" }), value: str({ pattern: "^[a-z][a-z0-9-]{0,31}$" }), need: str({ pattern: "^[a-z][a-z0-9-]{0,31}$" }) },
            not: { anyOf: [{ required: ["value", "need"] }, { required: ["value", "version"] }, { required: ["need", "version"] }] } }),
          when(isType("embeddings"), { required: ["provider"], properties: { provider: { enum: [...EMBEDDINGS_PROVIDERS] } } }),
          when(isType("transcription"), { required: ["local"], properties: { local: { const: true } } }),
          when(isType("alert"), { properties: { provider: { enum: [...ALERT_PROVIDERS] } } }),
          // all { of }: every check of one list passes (never nested: `check.all`).
          when(isType("all"), { required: ["of"], properties: { of: { type: "array", minItems: 1, maxItems: 16, items: { type: "object", required: ["type"], not: { properties: { type: { const: "all" } }, required: ["type"] } } } } }),
        ],
      })),
      choices: nullable(arr(obj({
        id: str(), label: ref("text"), hint: ref("text"), recommended: { type: "boolean" }, host: { enum: [...HOST_CONDS] },
        off: obj({ host: { enum: [...HOST_CONDS] }, why: ref("text") }, ["host", "why"]),
        resources: ref("resources"),
      }, ["id"]))),
      saves: nullable(str()),
      selector: nullable(str({ pattern: "^(consent|ready|(part|need|value|signin):[a-z][a-z0-9-]{0,31})$" })),
      cmd: nullable(perOS(str())),
      open: nullable(perOS(str({ pattern: "^https://" }))),
      when: nullable(obj({ answer: str(), equals: str() }, ["answer", "equals"])),
      agent: nullable(str()),
      mission: nullable(obj({ agent: { enum: [...MISSION_AGENTS] }, brief: ref("text"), editable: { type: "boolean" }, target: str() }, ["brief"])),
      run: nullable(perOS(obj({ do: { enum: [...EXECUTOR_IDS] }, args: { type: "object", additionalProperties: ref("argValue") } }, ["do"]))),
      inputs: nullable(arr(ref("input"))),
      resources: nullable(ref("resources")),
      human: nullable({ enum: [...HUMAN_REASONS] }),
      provenBy: nullable(str({ pattern: STEP_ID })),
    }, ["id", "kind"]),
    allOf: [
      when({ properties: { kind: { const: "mission" } }, required: ["kind"] }, { required: ["mission"], properties: { mission: { type: "object" } } },
        { properties: { mission: { type: "null" } } }),
    ],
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
  quest: {
    ...obj({
      id: str(), uid: str({ minLength: 1 }), act: { type: "integer" }, giver: str(), main: { type: "boolean" },
      title: ref("text"), summary: ref("text"), quote: ref("text"), why: ref("text"), ask: ref("text"),
      requires: nullable(arr(str())), level: { type: "integer" },
      reward: obj({ xp: num(0), skills: arr(str()) }, ["xp"]),
      steps: arr({ anyOf: [ref("step"), ref("stepWords")] }),
      type: { enum: [...QUEST_TYPES] },
      reset: obj({ every: { enum: ["day", "week"] }, at: str({ pattern: "^\\d{2}:\\d{2}$" }), weekday: { type: "integer", minimum: 1, maximum: 7 } }, ["every"]),
      repeat: obj({ cooldownS: num(0), max: { type: "integer", minimum: 1 } }),
      origin: obj({ kind: { enum: ["item", "entity", "probe", "task"] }, ref: str(), since: str() }, ["kind", "ref"]),
      target: str(), expires: str(), support: ref("support"),
      from: obj({
        chart: str({ pattern: "^[a-z][a-z0-9-]{1,40}$" }),
        parts: arr(str({ pattern: FROM_ID }), { minItems: 1, uniqueItems: true }),
        signins: arr(str({ pattern: FROM_ID }), { minItems: 1, uniqueItems: true }),
        needs: arr(str({ pattern: FROM_ID }), { minItems: 1, uniqueItems: true }),
        values: arr(str({ pattern: FROM_ID }), { minItems: 1, uniqueItems: true }),
        ready: { const: true },
      }, ["chart"], { additionalProperties: false }),
    }, ["uid", "steps", "reward"]),
    allOf: [
      // Without `from`, every entry of `steps` is a step; with it, an entry for a generated step gives words only.
      when({ required: ["from"] }, {}, { properties: { steps: { items: ref("step") } } }),
      when({ properties: { type: { const: "daily" } }, required: ["type"] }, { required: ["reset"] }, { not: { required: ["reset"] } }),
      when({ properties: { type: { const: "repeatable" } }, required: ["type"] }, { properties: { reward: { properties: { xp: { maximum: 30 } } } } }, { not: { required: ["repeat"] } }),
      when({ properties: { type: { const: "instant" } }, required: ["type"] }, { properties: { steps: { minItems: 1, maxItems: 1 }, reward: { properties: { xp: { minimum: 10, maximum: 30 } } } } }),
      when({ properties: { type: { enum: ["repair", "personal"] } }, required: ["type"] }, { required: ["origin"] }),
      when({ properties: { type: { const: "personal" } }, required: ["type"] }, { properties: { reward: { properties: { xp: { maximum: 5 } } } } }),
    ],
  },
  act: obj({ id: { type: "integer" }, title: ref("text"), sub: ref("text"), level: { type: "integer" }, optional: { type: "boolean" } }, ["id"]),
  skill: obj({ id: str(), title: ref("text"), desc: ref("text"), agent: str(), after: str() }, ["id"]),
  branch: obj({
    id: str({ minLength: 1 }), version: str(), title: ref("text"), summary: ref("text"), why: ref("text"),
    acts: arr(ref("act")), skills: arr(ref("skill")), quests: arr(ref("quest")),
    item: str(), generated: { type: "boolean" }, support: ref("support"),
  }, ["id"]),
  fragment: obj({ schema: { enum: ["alta.quests/0.2", "alta.quests/0.3"] }, branch: str({ minLength: 1 }), acts: arr(ref("act")), skills: arr(ref("skill")), quests: arr(ref("quest")) }, ["schema", "branch", "quests"]),
};

const ONB_DEFS: Record<string, Schema> = {
  words: {
    description: "A guide's own words for a step's choices or fields, by id (0.3).", type: "object",
    additionalProperties: obj({ label: ref("textRequired"), hint: ref("textRequired") }, [], { additionalProperties: false, minProperties: 1 }),
  },
  beat: {
    ...obj({
      id: str({ minLength: 1 }), kind: { enum: ["say", "quest", "tour"] },
      say: { anyOf: [ref("text"), arr(ref("text"))] }, quest: str(), auto: { enum: ["app-open", "hosted"] },
      steps: { type: "object", additionalProperties: obj({
        say: ref("text"), sayDone: ref("text"),
        input: obj({ saves: str({ pattern: "^[a-z0-9][a-z0-9.\\-_]{0,79}$" }), placeholder: ref("text"), ask: ref("text") }, ["saves"]),
        setup: str({ pattern: "^[a-z0-9][a-z0-9.\\-]{0,63}$" }), cutscene: str(), title: ref("textRequired"), hint: ref("text"), lead: ref("textRequired"),
        choices: ref("words"), inputs: ref("words"),
      }) },
      stops: arr(obj({ walk: str(), say: ref("text"), tick: str(), host: { enum: [...HOST_CONDS] } }, ["walk"])),
      done: ref("text"), track: str(), wait: { enum: ["done", "started"] }, host: { enum: [...HOST_CONDS] },
      only: arr(str({ pattern: "^([a-z0-9][a-z0-9-]{0,79}|(part|need|value|signin):[a-z][a-z0-9-]{0,31})$" }), { minItems: 1, uniqueItems: true }),
    }, ["id", "kind"]),
    allOf: [
      when({ properties: { kind: { const: "quest" } }, required: ["kind"] }, { required: ["quest"] }),
      when({ properties: { kind: { const: "tour" } }, required: ["kind"] }, { required: ["stops"], properties: { stops: { minItems: 1 } } }),
    ],
  },
  onboarding: {
    ...obj({
      schema: { enum: ["alta.onboarding/0.1", "alta.onboarding/0.2", "alta.onboarding/0.3"] }, narrator: str(),
      beats: arr(ref("beat"), { minItems: 1 }),
      cutscenes: { type: "object", additionalProperties: obj({ title: ref("textRequired"), recap: arr(ref("textRequired"), { minItems: 1 }), video: str({ pattern: "^(/|https://)" }) }, ["title", "recap"]) },
    }, ["schema", "beats"]),
  },
};

const SCENE_ID = "^[a-z0-9][a-z0-9.\\-_]{0,63}$";
const CIN_DEFS: Record<string, Schema> = {
  shot: {
    anyOf: [
      obj({ kind: { const: "card" }, dur: ref("dur"), title: ref("text"), text: ref("text") }, ["kind", "dur"], { anyOf: [{ required: ["title"] }, { required: ["text"] }] }),
      obj({ kind: { const: "pan" }, dur: ref("dur"), to: str(), zoom: num(0.3, 3) }, ["kind", "dur", "to"]),
      obj({ kind: { const: "line" }, dur: ref("dur"), who: { enum: [...AGENT_ROLES] }, text: ref("textRequired") }, ["kind", "dur", "text"]),
      obj({ kind: { const: "fx" }, dur: ref("dur"), name: { enum: [...SHOT_FX] } }, ["kind", "dur", "name"]),
      obj({ kind: { const: "reveal" }, dur: ref("dur"), entity: str() }, ["kind", "dur", "entity"]),
    ],
  },
  dur: { type: "number", exclusiveMinimum: 0, maximum: 30 },
  scene: obj({
    title: ref("textRequired"), recap: arr(ref("textRequired"), { minItems: 1 }),
    video: str({ pattern: "^(/[^/]|https://)" }), page: str({ pattern: "^/[a-zA-Z0-9]" }), shots: arr(ref("shot")),
  }, ["title", "recap"]),
  cinematics: obj({
    schema: { const: "alta.cinematics/0.1" }, trailer: str(),
    quests: { type: "object", additionalProperties: obj({ intro: str(), outro: str() }) },
    types: { type: "object", propertyNames: { enum: [...QUEST_TYPES] }, additionalProperties: str() },
    items: { type: "object", propertyNames: { pattern: "^[a-z][a-z0-9-]{1,40}$" }, additionalProperties: str() },
    scenes: { type: "object", propertyNames: { pattern: SCENE_ID }, additionalProperties: ref("scene") },
  }, ["schema", "scenes"]),
};

const PALETTE_KEYS = ["bg", "bg2", "ink", "muted", "accent", "ok", "warn", "bad", "mock", "panel", "panelInk", "line"];
const glyphProps = (layers: boolean): Record<string, Schema> => ({
  shape: { enum: [...GLYPH_SHAPES] }, size: num(8, 120), fill: ref("fill"), stroke: ref("fill"),
  sides: { type: "integer", minimum: 3, maximum: 12 }, glow: num(0, 1), spin: num(-1, 1), wobble: num(-1, 1),
  ...(layers ? { layers: arr(ref("layer"), { maxItems: 3 }) } : {}),
});
const KINDS_DRAWN = ENTITY_KINDS.filter(k => k !== "core" && k !== "agent");
const ROLES_DRAWN = AGENT_ROLES.filter(r => r !== "daemon");
const term = (extra: string[] = []) => obj({ label: str({ minLength: 1 }), gloss: str(), ...Object.fromEntries(extra.map(e => [e, str({ minLength: 1 })])) }, ["label", ...extra]);
const UNI_DEFS: Record<string, Schema> = {
  fill: { anyOf: [{ enum: PALETTE_KEYS }, str({ pattern: "^#[0-9a-fA-F]{6}$" })] },
  glyph: obj(glyphProps(true), ["shape", "size", "fill"]),
  layer: obj(glyphProps(false), ["shape", "size", "fill"], { not: { required: ["layers"] } }),
  link: obj({ style: { enum: [...LINK_STYLES] }, width: num(0.5, 8), color: ref("fill") }, ["style", "width", "color"]),
  art: obj({
    schema: { const: "alta.art/0.1" },
    ground: obj({
      style: { enum: [...GROUND_STYLES] }, colors: arr(ref("fill"), { minItems: 1, maxItems: 6 }),
      particles: obj({ shape: { enum: [...PARTICLES] }, count: { type: "integer", minimum: 0, maximum: 1500 }, drift: arr(num(-50, 50), { minItems: 2, maxItems: 2 }), twinkle: { type: "boolean" } }, ["shape", "count", "drift"]),
    }, ["style", "colors"]),
    core: ref("glyph"), avatar: ref("glyph"),
    agents: obj(Object.fromEntries(ROLES_DRAWN.map(r => [r, ref("glyph")])), [...ROLES_DRAWN]),
    kinds: obj(Object.fromEntries(KINDS_DRAWN.map(k => [k, ref("glyph")])), [...KINDS_DRAWN]),
    links: obj({ flow: ref("link"), cycle: ref("link"), control: ref("link") }, ["flow", "cycle", "control"]),
    light: obj({ vignette: num(0, 1), fog: num(0, 1) }),
  }, ["schema", "ground", "core", "avatar", "agents", "kinds", "links"]),
  universe: obj({
    schema: { const: "alta.universe/0.1" },
    manifest: obj({
      id: str({ pattern: "^[a-z][a-z0-9-]{1,31}$" }), order: { type: "number" }, name: str({ minLength: 1 }), tagline: str(), version: str(),
      languages: arr(str()), fonts: obj({ display: { enum: [...FONTS] }, body: { enum: [...FONTS] } }, ["display", "body"]),
      distinctive: arr(str({ minLength: 1 }), { minItems: 4 }),
    }, ["id", "name", "fonts", "distinctive"]),
    vocabulary: obj({
      kinds: obj(Object.fromEntries(ENTITY_KINDS.map(k => [k, term()])), [...ENTITY_KINDS]),
      roles: obj(Object.fromEntries(AGENT_ROLES.map(r => [r, term(["creature"])])), [...AGENT_ROLES]),
      avatar: term(), level: term(), xp: term(), edge: term(), world: term(),
    }, ["kinds", "roles", "avatar", "level", "xp", "edge", "world"]),
    palette: obj(Object.fromEntries(PALETTE_KEYS.map(k => [k, str({ pattern: "^#[0-9a-fA-F]{6}$" })])), PALETTE_KEYS),
    copy: obj({ en: { type: "object" }, fr: { type: "object" } }, ["en"]),
    art: ref("art"),
    skin: obj({ radius: num(0, 24), border: num(0, 3), panelAlpha: num(0, 1), font: { enum: [...FONTS] }, caps: { type: "boolean" } }, ["radius", "border", "panelAlpha", "font"]),
    onboarding: ref("onboarding"),
    cinematics: ref("cinematics"),
  }, ["schema", "manifest", "vocabulary", "palette", "copy", "art", "onboarding"]),
};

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
        capabilities: arr(str()), risk: { enum: ["low", "medium", "high"] },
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

const GAME: Schema = obj({ schema: { enum: ["alta.game/0.1", "alta.game/0.2", "alta.game/0.3"] }, langs: arr({ enum: ["en", "fr"] }), branches: arr(ref("branch")) }, ["schema", "branches"]);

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
const SYS_OBJECT_ID = `^[a-z][a-z0-9-]{0,31}/[a-z][a-z0-9-]{1,40}/(?:(?:${OBJECT_KINDS.filter(k => k !== "proof").join("|")})/${SYS_SEGMENT}|proof/(?:(?:alive|part)/${SYS_SEGMENT}|(?:ready|installed)/[1-9][0-9]{0,3}))$`;
const SYS_TEXT = (): Schema => obj({ en: str({ pattern: "\\S" }), fr: str({ pattern: "\\S" }) }, ["en", "fr"], { additionalProperties: false });
const SYS_REPAIR_ID = "^[a-z][a-z0-9-]{0,40}$";
const SYS_COMPARED = (): Schema => ({ anyOf: [{ type: "boolean" }, str({ pattern: "^[A-Za-z0-9][A-Za-z0-9._+-]{0,63}$" })] });
const SYSTEM: Schema = obj({
  format: { const: SYSTEM_FORMAT }, at: str({ pattern: SYS_DATE }), target: str({ pattern: TARGET_ID.source }), repair: { enum: [...REPAIR_POLICIES] }, alert: obj({ status: { enum: [...ALERT_STATUSES] }, provider: str({ pattern: ALERT_PROVIDER_ID.source }) }, ["status"], { additionalProperties: false }),
  releases: arr(obj({
    chart: str({ pattern: CHART_ID }), version: str({ pattern: VERSION }), revision: { type: "integer", minimum: 1 }, pinned: { const: true },
    observedRevision: { type: "integer", minimum: 1 }, target: str({ pattern: TARGET_ID.source }),
    sync: { enum: [...SYNC_STATUSES] }, health: { enum: [...HEALTH_STATUSES] },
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
  }, ["chart", "version", "revision", "target", "sync", "health", "objects"], { additionalProperties: false })),
  outside: arr(obj({ kind: { enum: [...OUTSIDE_KINDS] }, id: str({ pattern: "\\S", maxLength: 128 }), name: str({ pattern: "\\S", maxLength: 128 }) }, ["kind", "id"], { additionalProperties: false })),
  todo: arr(obj({
    chart: str({ pattern: CHART_ID }), step: str({ pattern: TODO_STEP.source }), title: SYS_TEXT(), why: { enum: [...SYSTEM_REASONS] }, needs: { enum: [...TODO_NEEDS] },
  }, ["chart", "step", "title", "why", "needs"], { additionalProperties: false })),
}, ["format", "at", "target", "repair", "alert", "releases", "todo"], { additionalProperties: false });

// A flow of work (alta.flow/0.1, docs/standards/alta-flow-0.1.md); `checkFlow` is the reference. The rules that need
// more than one field (the order of steps, what a step may read, verdicts, items) are its own.
const FLOW_TEXT = (): Schema => ({ type: "object", properties: { en: str({ pattern: "\\S" }) }, required: ["en"], additionalProperties: { type: "string" } });
const FLOW_NAME_S = (): Schema => str({ pattern: FLOW_NAME.source });
const FLOW: Schema = obj({
  $comment: str(),
  schema: { const: FLOW_SCHEMA }, id: str({ pattern: FLOW_ID.source }), version: str({ pattern: VERSION }),
  title: FLOW_TEXT(), summary: FLOW_TEXT(), chart: str({ pattern: CHART_ID }),
  inputs: { type: "object", propertyNames: { pattern: FLOW_NAME.source }, additionalProperties: obj({
    $comment: str(), kind: { enum: [...FLOW_INPUT_KINDS] }, label: FLOW_TEXT(), hint: FLOW_TEXT(), required: { type: "boolean" },
    accept: arr(str({ pattern: "^[a-z0-9]{1,10}$" }), { minItems: 1 }),
    choices: arr(obj({ id: FLOW_NAME_S(), label: FLOW_TEXT() }, ["id", "label"], { additionalProperties: false }), { minItems: 1 }),
  }, ["kind", "label"], { additionalProperties: false }) },
  services: arr(obj({
    $comment: str(), id: FLOW_NAME_S(), title: FLOW_TEXT(), hosts: arr(str({ pattern: "^[a-z0-9.-]+\\.[a-z]{2,63}$" }), { minItems: 1 }),
    data: arr({ enum: [...SERVICE_DATA] }), secret: str({ pattern: "^[A-Z][A-Z0-9_]{1,63}$" }), spends: { enum: [...STEP_SPENDS] },
  }, ["id", "title", "hosts", "data"], { additionalProperties: false })),
  steps: arr(obj({
    $comment: str(), id: FLOW_NAME_S(), title: FLOW_TEXT(), by: { enum: [...STEP_BY] }, agent: FLOW_NAME_S(),
    run: str({ pattern: FLOW_SCRIPT.source }), service: FLOW_NAME_S(),
    retry: obj({ times: { type: "integer", minimum: 0, maximum: FLOW_MAX_RETRIES }, wait: str({ pattern: FLOW_DURATION.source }) }, ["times"], { additionalProperties: false }),
    ask: { enum: [...STEP_ASKS] }, brief: str({ pattern: FLOW_BRIEF.source }), after: arr(FLOW_NAME_S()), each: FLOW_NAME_S(),
    when: obj({ input: FLOW_NAME_S(), is: { enum: ["given", "absent"] } }, ["input", "is"], { additionalProperties: false }),
    reads: arr(FLOW_NAME_S()), writes: arr(FLOW_NAME_S()),
    verdict: obj({ back: FLOW_NAME_S(), max: { type: "integer", minimum: 1, maximum: FLOW_MAX_ROUNDS } }, ["back"], { additionalProperties: false }),
    needs: arr({ enum: [...RUNTIME_CAPABILITIES] }), tools: arr(str()), spends: { enum: [...STEP_SPENDS] }, timeout: str({ pattern: FLOW_DURATION.source }),
  }, ["id", "title", "by"], { additionalProperties: false }), { minItems: 1, maxItems: FLOW_MAX_STEPS }),
  outputs: arr(FLOW_NAME_S()),
}, ["schema", "id", "version", "title", "inputs", "steps"], { additionalProperties: false });

function document(id: string, title: string, root: Schema, defs: Record<string, Schema>): Schema {
  return { $schema: "https://json-schema.org/draft/2020-12/schema", $id: `${id}.schema.json`, title, ...root, $defs: { ...COMMON, ...defs } };
}

/** The schemas, by file name (written to docs/standards/schemas/<name>.schema.json). */
export const SCHEMAS: Readonly<Record<string, Schema>> = {
  "alta.game": document("alta.game", "alta.game/0.3 (reads 0.2 and 0.1): branches, acts, quests, steps", GAME, QUEST_DEFS),
  "alta.quests": document("alta.quests", "alta.quests/0.3 (reads 0.2): quests added to an existing branch", ref("fragment"), QUEST_DEFS),
  "alta.onboarding": document("alta.onboarding", "alta.onboarding/0.3 (reads 0.2 and 0.1): the guide", ref("onboarding"), ONB_DEFS),
  "alta.cinematics": document("alta.cinematics", "alta.cinematics/0.1: trailers and scenes", ref("cinematics"), CIN_DEFS),
  "alta.universe": document("alta.universe", "alta.universe/0.1: a universe pack (data only)", ref("universe"), { ...UNI_DEFS, ...ONB_DEFS, ...CIN_DEFS }),
  "alta.chart": document("alta.chart", "alta.chart/0.1: an Agent Chart (chart.json of a chart folder)", CHART_ROOT, CHART_DEFS),
  "alta.world-extension": document("alta.world-extension", "Alta World's extension of a chart (extensions[\"alta.world\"] of a chart.json, alta-world-extension 0.1)", ref("worldExtension"), WORLD_EXTENSION_DEFS),
  "alta.catalog": document("alta.catalog", "alta.catalog/0.2: the catalog of charts the game reads", CATALOG, {}),
  "alta.license": document("alta.license", "alta.license/0.2: the right of use of a paid chart", LICENSE, {}),
  "alta.index": document("alta.index", "alta.index/0.1: the index of a charts repository (index.json)", INDEX, {}),
  "alta.runtime": document("alta.runtime", "alta.runtime/0.1: the manifest of a runtime's adapter (runtimes/<id>/runtime.json)", RUNTIME, {}),
  "alta.repos": document("alta.repos", "alta.repos/0.1: the repositories a machine reads charts from (repos.json)", REPOS, {}),
  "alta.flow": document("alta.flow", "alta.flow/0.1: a flow of work (flow.json of a flow folder)", FLOW, {}),
  "alta.system": document("alta.system", "alta.system/1: the state of a machine, per installed chart and per object, on two axes (system.json)", SYSTEM, {}),
};
export interface SchemaField {
  /** `<definition>.<field>…`, e.g. `step.check.type`; `*` stands for a key the author chooses (an id). */
  path: string;
  name: string;
  node: Schema;
  /** The object node that declares the field. */
  parent: Schema;
  /** A condition that only narrows a field declared above (e.g. the xp of a daily quest): not a field of its own. */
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
for (const [file, doc] of Object.entries(SCHEMAS)) {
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
      const props = (s.properties as Record<string, Schema> | undefined) ?? {};
      for (const [k, x] of Object.entries(o)) {
        const p = path ? `${path}.${k}` : k;
        if (s.propertyNames) { const e: string[] = []; walk(s.propertyNames as Schema, k, p, e); if (e.length) errs.push(`${p}: name not allowed`); }
        if (props[k]) walk(props[k], x, p, errs);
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

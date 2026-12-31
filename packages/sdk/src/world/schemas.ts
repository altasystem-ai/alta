// The JSON Schemas of Alta World's formats (quests, the game, the onboarding guide, cinematics, universe packs, the
// `alta.world` extension of a chart), drawn with the helpers of ../schemas.ts and the steps of the protocol (a quest's
// steps are the protocol's). "@altasystem/sdk/world" registers them, after their descriptions, so `alta schemas` writes
// them too. What needs the rest of the world (a quest that exists, a word that is not neutral) is checked by the
// validators of core/: for those, `alta lint` is the reference.

import { QUEST_TYPES } from "../../../../core/quests/standard";
import { ENTITY_KINDS, AGENT_ROLES } from "../../../../core/worldmodel/types";
import { SHOT_FX } from "../../../../core/cinematics/cinematics";
import { GLYPH_SHAPES, GROUND_STYLES, PARTICLES, LINK_STYLES, FONTS } from "../../../../core/universe/pack";
import { HOLDS, HOST_CONDS } from "../../../../core/platform/platform";
import { EXECUTORS } from "../../../../core/runs/executors";
import { arr, document, FROM_ID, isType, nullable, num, obj, ref, stepDefs, str, when, type Schema } from "../schemas";
import { SEEN_KEY, WORLD_CHECK_TYPE_IDS } from "../../../../core/world/checks";
import { WORLD_STEP_KIND_IDS } from "../../../../core/world/steps";
import { MISSION_AGENTS } from "../../../../core/missions/missions";
import { WORLD_EXTENSION_DEFS } from "./extension-schema";

/** The steps of the game's files: the protocol's, with the game's check types (core/world/checks.ts) and step kinds
 *  (core/world/steps.ts: `mission`, its field and the rule that ties them). */
const WORLD_STEP_DEFS = stepDefs({
  types: WORLD_CHECK_TYPE_IDS,
  when: [when(isType("seen"), { required: ["key"], properties: { key: str({ pattern: SEEN_KEY.source }) } })],
  kinds: WORLD_STEP_KIND_IDS,
  fields: { mission: nullable(obj({ agent: { enum: [...MISSION_AGENTS] }, brief: ref("text"), editable: { type: "boolean" }, target: str() }, ["brief"])) },
  kindWhen: [when({ properties: { kind: { const: "mission" } }, required: ["kind"] }, { required: ["mission"], properties: { mission: { type: "object" } } },
    { properties: { mission: { type: "null" } } })],
});

/** An id of a guide's screen or line, and a step of a guide named by its beat (`<beat>/<step>`). */
const SCREEN_ID = () => str({ pattern: "^[a-z][a-z0-9-]{0,31}$" }), STEP_REF = () => str({ pattern: "^[^/]+/[^/]+$" });
const QUEST_DEFS: Record<string, Schema> = {
  ...WORLD_STEP_DEFS,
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
  screens: obj({
    questions: arr(obj({
      id: SCREEN_ID(), title: ref("textRequired"), lead: ref("textRequired"),
      asks: arr(obj({ step: STEP_REF(), heading: ref("textRequired"), ideas: arr(str({ minLength: 1 }), { minItems: 1 }), machineIdeas: { const: true },
        when: obj({ step: STEP_REF(), is: arr(str(), { minItems: 1 }) }, ["step", "is"]),
        switch: obj({ on: str({ minLength: 1 }), off: str({ minLength: 1 }) }, ["on", "off"]),
        downloads: arr(obj({ choice: str(), mb: { type: "number", minimum: 0 }, here: { const: true } }, ["choice", "mb"]), { minItems: 1 }),
        off: arr(obj({ choice: str(), when: obj({ step: STEP_REF(), is: arr(str(), { minItems: 1 }) }, ["step", "is"]), why: ref("textRequired") }, ["choice", "when", "why"]), { minItems: 1 }) }, ["step"]), { minItems: 1 }),
    }, ["id", "title", "asks"])),
    install: arr(obj({
      id: SCREEN_ID(), icon: str(), title: ref("textRequired"), why: ref("textRequired"), steps: arr(STEP_REF(), { minItems: 1 }),
      when: obj({ step: STEP_REF(), is: arr(str(), { minItems: 1 }) }, ["step", "is"]),
      asks: ref("textRequired"), optional: obj({ on: { type: "boolean" }, answer: STEP_REF() }, ["on"]),
      size: { type: "number", minimum: 0 }, disk: { type: "number", minimum: 0 }, minutes: { type: "number", minimum: 0 },
      saves: arr(obj({ has: { enum: [...HOLDS] }, size: { type: "number", exclusiveMinimum: 0 } }, ["has", "size"]), { minItems: 1 }),
      models: arr(obj({ has: { enum: [...HOLDS] }, size: { type: "number", exclusiveMinimum: 0 }, memory: { type: "number", exclusiveMinimum: 0 } }, ["has", "size"]), { minItems: 1 }),
      there: obj({ title: ref("textRequired"), why: ref("textRequired") }, ["title"]),
      background: { type: "boolean" },
      ahead: obj({ after: STEP_REF(), do: { enum: EXECUTORS.filter(x => x.ahead).map(x => x.id) }, args: { type: "object", additionalProperties: str() } }, ["after", "do", "args"]),
    }, ["id", "title", "steps"]), { minItems: 1 }),
    card: obj({ icon: STEP_REF(), name: STEP_REF(), kind: STEP_REF(), facts: arr(obj({ label: ref("textRequired"), steps: arr(STEP_REF(), { minItems: 1 }) }, ["label", "steps"])) }, ["name", "facts"]),
    answers: arr(obj({ step: STEP_REF(), is: str({ minLength: 1 }), as: STEP_REF() }, ["step"])),
    time: ref("textRequired"),
  }, ["questions", "install"]),
  onboarding: {
    ...obj({
      schema: { enum: ["alta.onboarding/0.1", "alta.onboarding/0.2", "alta.onboarding/0.3"] }, narrator: str(),
      beats: arr(ref("beat"), { minItems: 1 }),
      cutscenes: { type: "object", additionalProperties: obj({ title: ref("textRequired"), recap: arr(ref("textRequired"), { minItems: 1 }), video: str({ pattern: "^(/|https://)" }) }, ["title", "recap"]) },
      screens: ref("screens"),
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

const GAME: Schema = obj({ schema: { enum: ["alta.game/0.1", "alta.game/0.2", "alta.game/0.3"] }, langs: arr({ enum: ["en", "fr"] }), branches: arr(ref("branch")) }, ["schema", "branches"]);

/** Alta World's schemas, by file name. */
export const WORLD_SCHEMAS: Record<string, Schema> = {
  "alta.game": document("alta.game", "alta.game/0.3 (reads 0.2 and 0.1): branches, acts, quests, steps", GAME, QUEST_DEFS),
  "alta.quests": document("alta.quests", "alta.quests/0.3 (reads 0.2): quests added to an existing branch", ref("fragment"), QUEST_DEFS),
  "alta.onboarding": document("alta.onboarding", "alta.onboarding/0.3 (reads 0.2 and 0.1): the guide", ref("onboarding"), ONB_DEFS),
  "alta.cinematics": document("alta.cinematics", "alta.cinematics/0.1: trailers and scenes", ref("cinematics"), CIN_DEFS),
  "alta.universe": document("alta.universe", "alta.universe/0.1: a universe pack (data only)", ref("universe"), { ...UNI_DEFS, ...ONB_DEFS, ...CIN_DEFS }),
  "alta.world-extension": document("alta.world-extension", "Alta World's extension of a chart (extensions[\"alta.world\"] of a chart.json, alta-world-extension 0.1)", ref("worldExtension"), WORLD_EXTENSION_DEFS),
};

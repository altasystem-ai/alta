// The JSON Schema of Alta World's extension of a chart (`extensions["alta.world"]` of a chart.json,
// docs/standards/alta-world-extension-0.1.md), with a description on every field. It is a schema of its own, not a
// part of alta.chart: the chart format checks only the envelope of an extension (alta-chart §3a) and names no app.
// What needs the game (a quest uid already taken, the quests and the universe against their own formats) is checked
// by the extension's validator (core/world/extension.ts), and `alta lint` is the reference.

import { AGENT_ROLES, ENTITY_KINDS } from "../../../../core/platform/entities";

type Schema = { [k: string]: unknown };
const d = (description: string, s: Schema): Schema => ({ ...s, description });
const obj = (properties: Record<string, Schema>, required: string[] = [], extra: Schema = {}): Schema => ({ type: "object", properties: { $comment: d("A note for people; ignored and never shown.", { type: "string" }), ...properties }, ...(required.length ? { required } : {}), additionalProperties: false, ...extra });
const arr = (items: Schema, extra: Schema = {}): Schema => ({ type: "array", items, ...extra });
const str = (extra: Schema = {}): Schema => ({ type: "string", ...extra });

const TEXT_EN: Schema = { type: "object", properties: { en: d("The English text.", { type: "string" }), fr: d("The French text.", { type: "string" }) }, required: ["en"] };
const STEP_ITEM_WORDS = (what: string): Schema => d(`The words of its ${what}, by id.`, arr(obj({ id: d("The id of the choice or the input.", str()), label: d("Its label.", TEXT_EN), hint: d("Its hint.", TEXT_EN) }, ["id"])));

export const WORLD_EXTENSION_DEFS: Record<string, Schema> = {
  worldExtension: d("Alta World's extension of a chart (docs/standards/alta-world-extension-0.1.md): data the game reads, never run.", obj({
    spawn: d("The entity it adds to the map once installed.", obj({ entity: d("The entity.", obj({
      id: d("Its id: never a core entity (`core`, `agent:…`).", str({ minLength: 1 })),
      kind: d("A neutral kind other than core and agent.", { enum: ENTITY_KINDS.filter(k => k !== "core" && k !== "agent") }),
      name: d("Its name on the machine.", str({ minLength: 1 })),
      role: d("The agent it belongs to.", { enum: [...AGENT_ROLES] }),
    }, ["id", "kind", "name"])) }, ["entity"])),
    quests: d("The quests it adds: an alta.quests/0.2 or 0.3 fragment, or a branch of alta.game.", { type: "object" }),
    universe: d("A universe pack (alta.universe/0.1).", { type: "object" }),
    scene: d("The cutscene played once it is installed (alta.cinematics/0.1).", { type: "object" }),
    requires: d("What the player must have earned in the game first.", obj({ skills: d("Quest skills.", arr(str({ minLength: 1 }), { minItems: 1 })) }, ["skills"])),
    words: d("The game's words for the generated steps of its install plan, by step id (consent, need-<id>, value-<id>, signin-<id>, part-<id>, ready-<n>).", {
      type: "object", propertyNames: { pattern: "^(consent|ready-[1-9][0-9]*|(requires|need|value|signin|part)-[a-z0-9][a-z0-9-]*)$" },
      additionalProperties: obj({ title: d("Its title.", TEXT_EN), hint: d("Its hint (never the consent's).", TEXT_EN), ask: d("Its question.", TEXT_EN), choices: STEP_ITEM_WORDS("choices"), inputs: STEP_ITEM_WORDS("inputs") }),
    }),
  })),
};

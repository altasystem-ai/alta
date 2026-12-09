// The check types Alta World adds to the protocol's (core/world/checks.ts registers them), described for authors and
// for the World space of the docs, like the protocol's in ../steps.ts. "@altasystem/sdk/world" adds them to
// CHECK_TYPES when it is imported. Its step kinds (core/world/steps.ts registers them) likewise, added to STEP_KIND_INFO.
import { f, type CheckTypeInfo, type StepKindInfo } from "../steps";

export const WORLD_CHECK_INFO: readonly CheckTypeInfo[] = [
  { type: "entity", fields: [f("id", "an entity of the system map"), f("state", "the states that pass, e.g. `[\"running\"]`")], passes: "that entity of the map is in one of these states.", answeredBy: "renderer", space: "world", since: "0.1", declarable: true, example: { type: "entity", id: "agent:daemon", state: ["running"] } },
  { type: "world", fields: [f("kind", "a kind of entity"), f("state", "the states that count", false), f("min", "at least this many (default 1)", false), f("max", "at most this many", false)], passes: "the map has between `min` and `max` entities of that kind (in those states).", answeredBy: "renderer", space: "world", since: "0.1", declarable: true, example: { type: "world", kind: "automation", state: ["running"], min: 1 } },
  { type: "mission", fields: [], passes: "the agent sent by this mission step came back with an answer.", answeredBy: "renderer", space: "world", since: "0.2", declarable: true, example: { type: "mission" } },
  { type: "seen", fields: [f("key", "`trailer`, or a scene key such as `intro:core.wake`")], passes: "the player watched or skipped that scene in the game (or the step's own action succeeded, for a key that is not a scene).", answeredBy: "renderer", space: "world", since: "0.2", declarable: true, example: { type: "seen", key: "trailer" } },
  { type: "item", fields: [f("id", "a store item id")], passes: "that store item is installed.", answeredBy: "renderer-or-server", space: "world", since: "0.2", declarable: true, example: { type: "item", id: "evening-routine" } },
];

/** The step kinds Alta World adds to the protocol's (RFC 0009). */
export const WORLD_STEP_KIND_INFO: readonly StepKindInfo[] = [
  { kind: "mission", means: "Sends one of the player's agents away with written instructions (`mission`); done when it comes back with an answer (the check `mission`).", space: "world", field: "mission" },
];

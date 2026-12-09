// Alta World's check types (RFC 0008): the proofs only the game can answer, from what its client holds. The protocol
// knows none of them (core/steps/checks.ts): the game registers them here, in code, and every reader that plays or
// checks the game's files imports this file (core/quests/standard.ts does, so the server and the client have them; the
// SDK registers them with "@altasystem/sdk/world", and the CLI through it).
//
//   entity  { id, state[] }               an entity of the map is in one of these states
//   world   { kind, state?, min?, max? }  the map has between min and max entities of a kind
//   mission {}                            the agent a mission step sent came back with an answer
//   seen    { key }                       the player watched or skipped a scene, or the step's own action succeeded
//   item    { id }                        a store item is installed (the client when it knows, else the server)
//
// None of them is a chart's proof: a proof reads the machine. Their words are in content/copy/<lang>/system.json
// (`system.check.<type>`), like the protocol's.

import { ENTITY_KINDS } from "../platform/entities";
import { registerCheckType, type AppCheckType, type Check } from "../steps/checks";

/** The app that registers these types (the id of its chart extension, core/world/extension.ts). */
export const WORLD_APP_ID = "alta.world";
/** The entry of the SDK that registers them for a script, named when one is met where they are not registered. */
export const WORLD_ENTRY = "@altasystem/sdk/world";

/** A scene key of `seen`: "trailer" (the trailer of any world), or a key the game saves ("intro:core.wake"). */
export const SEEN_KEY = /^(trailer|[a-z]{1,16}:[a-z0-9.\-_]{1,80})$/;

const has = (c: Check, k: string) => c[k] !== undefined && c[k] !== null;

/** The game's check types, as it registers them. */
export const WORLD_CHECK_TYPES: readonly AppCheckType[] = [
  {
    type: "entity", app: WORLD_APP_ID, entry: WORLD_ENTRY, answeredBy: "renderer",
    problems: (at, c) => (typeof c.id !== "string" || !Array.isArray(c.state) ? [`${at}: entity check needs id and state[]`] : []),
  },
  {
    type: "world", app: WORLD_APP_ID, entry: WORLD_ENTRY, answeredBy: "renderer",
    problems: (at, c) => (!(ENTITY_KINDS as readonly string[]).includes(String(c.kind)) ? [`${at}: world check needs a known kind`] : []),
    sentences: ["", "state", "max", "max.state"],
    variant: c => [has(c, "max") && "max", has(c, "state") && "state"].filter(Boolean).join("."),
    defaults: { min: "1" },
  },
  { type: "mission", app: WORLD_APP_ID, entry: WORLD_ENTRY, answeredBy: "renderer" },
  {
    type: "seen", app: WORLD_APP_ID, entry: WORLD_ENTRY, answeredBy: "renderer",
    problems: (at, c) => (!SEEN_KEY.test(String(c.key ?? "")) ? [`${at}: seen check needs a scene key`] : []),
  },
  // The client resolves it when it knows the installed items; the server's table has no file for it yet.
  { type: "item", app: WORLD_APP_ID, entry: WORLD_ENTRY, answeredBy: "renderer-or-server" },
];
/** Their names. */
export const WORLD_CHECK_TYPE_IDS = WORLD_CHECK_TYPES.map(t => t.type);

/** Registers the game's check types with the protocol (idempotent). */
export function registerWorldChecks(): void {
  for (const t of WORLD_CHECK_TYPES) registerCheckType(t);
}

registerWorldChecks();

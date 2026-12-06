// The forge as a library (tools/forge/dist/lib.js): what the game's server (server/routes/forge.mjs,
// server/routes/universes.mjs) and the command line use. Built from the SDK and core/, no runtime dependency.
export { forge, packFiles, cleanDescription, cleanAxes, ForgeInputError, MIN_DESCRIPTION, MAX_DESCRIPTION, type Forged, type ForgeOptions } from "./forge";
export { repoEnv, checkForged, DENYLIST, type ForgeEnv, type ForgeCheck } from "./check";
export { createStore, type ForgeStore, type Stored, type PackState } from "./store";
export { askClaude, requestBody, ForgeApiError, MODEL, API_URL } from "./claude";
export { fakeSpec, themeOf } from "./fake";
export { normalizeSpec, specSchema, AXES, type Axis, type WorldSpec } from "./spec";
export { assemble, idOf, FORGE_VERSION } from "./assemble";
export { formatProblem } from "../../../packages/sdk/src/index";

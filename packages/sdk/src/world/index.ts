// @altasystem/sdk/world: Alta World's formats as a package, on top of the protocol ("@altasystem/sdk"). Types and
// validators of the game's core/ (quests, the onboarding guide, cinematics, universe packs, missions, the world
// model, the `alta.world` extension of a chart), their skeletons, rules, schemas and field descriptions.
// Importing this entry registers them with the protocol's entry: `validate` then knows the game's kinds, `explain`
// their messages, `RULES` and `SCHEMAS` their rules and schemas, `CHECK_TYPES` and the steps' validators the game's
// check types (entity, world, mission, seen, item), `STEP_KIND_INFO` and `alta lint` the game's step kind (mission),
// and a chart's `alta.world` extension is validated.

// ---- the standards (core/)
export * from "../../../../core/quests/standard";
export * from "../../../../core/onboarding/onboarding";
export * from "../../../../core/cinematics/cinematics";
export * from "../../../../core/universe/pack";
export * from "../../../../core/universe/contract";
export * from "../../../../core/missions/missions";
export * from "../../../../core/worldmodel/types";
// Alta World's extension of a chart (importing it registers its validator).
export * from "../../../../core/world/extension";
// Names two modules share: the scene of alta.cinematics is `Cutscene`; the older one of alta.onboarding/0.1 is renamed.
export type { Cutscene } from "../../../../core/cinematics/cinematics";
export type { Cutscene as OnboardingCutscene } from "../../../../core/onboarding/onboarding";
export type { EntityKind } from "../../../../core/worldmodel/types";

// ---- around them
export { WORLD_KINDS, withFragments } from "./kinds";
export { WORLD_RULES } from "./rules";
export { WORLD_SCHEMAS } from "./schemas";
export { WORLD_FIELD_DESCRIPTIONS } from "./descriptions";
export { WORLD_CHECK_INFO, WORLD_STEP_KIND_INFO } from "./checks";
export { scaffold, resolveGenre, GENRES, GENRE_ALIASES, RESERVED_GENRES, CARRIES, ID_RE, type Genre, type Carry, type ScaffoldOptions, type ScaffoldFile } from "./scaffold";
export { assemblePack, splitPack, packFileOf, PACK_FOLDER_FILES } from "./packfolder";
export { SIGNIN_TEMPLATES, signinStep, signinPack, toolsFor, type SigninTemplate } from "./signin";

// ---- registration
import { registerSpace, registerRules, DOCS_URL } from "../rules";
import { registerDescriptions } from "../descriptions";
import { registerCheckInfo, registerStepKindInfo } from "../steps";
import { WORLD_CHECK_INFO, WORLD_STEP_KIND_INFO } from "./checks";
import { registerWorldChecks } from "../../../../core/world/checks";
import { registerWorldStepKinds } from "../../../../core/world/steps";
import { registerSchemas } from "../schemas";
import { registerSpecific } from "../hints";
import { registerWorldKinds } from "./kinds";
import { registerWorldExplain } from "./explain";
import { WORLD_RULES } from "./rules";
import { WORLD_SCHEMAS } from "./schemas";
import { WORLD_FIELD_DEFAULTS, WORLD_FIELD_DESCRIPTIONS, WORLD_FIELD_EXAMPLES, worldListDescription } from "./descriptions";

/** The address of the World space of the docs (its errors page explains the rules above). */
export const WORLD_DOCS_URL = `${DOCS_URL}/world`;
/** The specifications of the game's formats the World space publishes (docs/standards/<slug>.md). */
export const WORLD_SPEC_SLUGS = ["alta-game-0.3", "alta-game-0.2", "alta-onboarding-0.3", "alta-onboarding-0.2", "alta-cinematics-0.1", "alta-universe-0.1", "missions", "client-extension-points", "alta-world-extension-0.1"];

registerSpace("world", WORLD_DOCS_URL, WORLD_SPEC_SLUGS);
// The game's check types: with the protocol (core/world/checks.ts, also registered by importing it), and their descriptions.
registerWorldChecks();
registerCheckInfo(WORLD_CHECK_INFO);
// The game's step kinds: with the protocol (core/world/steps.ts), and their descriptions.
registerWorldStepKinds();
registerStepKindInfo(WORLD_STEP_KIND_INFO);
registerRules(WORLD_RULES);
registerDescriptions({ fields: WORLD_FIELD_DESCRIPTIONS, lists: worldListDescription, defaults: WORLD_FIELD_DEFAULTS, examples: WORLD_FIELD_EXAMPLES });
registerSchemas(WORLD_SCHEMAS);
registerWorldKinds();
registerWorldExplain();
registerSpecific(/^(game\.v3-field|quest\.)/);

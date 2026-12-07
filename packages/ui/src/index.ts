// @altasystem/ui: the elements of the Alta UI library (Custom Elements, light DOM, CSS in styles/). Importing this
// module defines nothing: import "@altasystem/ui/register" for that, or define elements one by one.
export { AltaElement, define } from "./base";
export { configure, pageConfig } from "./config";
export type { ClassMap, PageConfig } from "./config";
export { MANIFEST, byName } from "./manifest";
export type { ComponentEntry } from "./manifest";
export { AltaProvider, SCHEMES, THEMES } from "./elements/provider";
export { AltaPlanCard } from "./elements/plan-card";
export { AltaAgreement, ASK_KINDS } from "./elements/agreement";
export type { Ask } from "./elements/agreement";
export { AltaRunProgress } from "./elements/run-progress";
export { AltaProofBadge, PROOF_ROLES } from "./elements/proof-badge";
export { AltaCondition, CONDITION_SIZES } from "./elements/condition";
export { AltaSecretField, SECRET_STATES } from "./elements/secret-field";
export { AltaChoiceGroup } from "./elements/choice-group";
export { AltaResourceGate } from "./elements/resource-gate";
export { AltaValuesForm } from "./elements/values-form";
export { AltaSignin } from "./elements/signin";
export { AltaStepChain } from "./elements/step-chain";
export type { ChainQuestInput } from "./elements/step-chain";
export { AltaNarratorLine } from "./elements/narrator-line";
export { AltaUnlockTags } from "./elements/unlock-tags";
export { AltaAchievementToast } from "./elements/achievement-toast";
export type { ToastInput } from "./elements/achievement-toast";
export { AltaQuestRail } from "./elements/quest-rail";
export type { RailQuest } from "./elements/quest-rail";
export { AltaJourney } from "./elements/journey";
export { AltaTerminal } from "./elements/terminal";

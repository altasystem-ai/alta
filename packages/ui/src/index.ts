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
export { ICONS, iconSvg } from "./icons";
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
export { timePicker } from "./time-picker";
export type { TimePicker, TimeWords } from "./time-picker";
export { AltaSetup, type ChannelSteps } from "./elements/setup";
export { AltaTerminal } from "./elements/terminal";
export { AltaSystemList, SYSTEM_LIST_STATES } from "./elements/system-list";
export { AltaSystemDrawer, SYSTEM_DRAWER_STATES } from "./elements/system-drawer";
export { AltaConnectionList, CONNECTION_LIST_STATES } from "./elements/connection-list";
export { AltaFlowList, FLOW_LIST_STATES } from "./elements/flow-list";
export { AltaRunList, RUN_LIST_STATES } from "./elements/run-list";
export { AltaFlowHeader, FLOW_HEADER_STATES } from "./elements/flow-header";
export { AltaRunHeader, RUN_HEADER_STATES } from "./elements/run-header";
export { AltaFlowStep, FLOW_STEP_STATES } from "./elements/flow-step";
export { AltaFlowStart, FLOW_START_STATES } from "./elements/flow-start";
export { AltaChartCatalog, CHART_CATALOG_STATES } from "./elements/chart-catalog";
export { AltaChartPreview, CHART_PREVIEW_STATES } from "./elements/chart-preview";
export { AltaChartDetail, CHART_DETAIL_STATES } from "./elements/chart-detail";
// The drawings of the Flows console (SVG strings): a mark per run or step state, an icon per doer, for a page that
// draws the graph itself (React Flow) with the same marks as the elements.
export { BY_ICONS, MARKS } from "./elements/flows-common";

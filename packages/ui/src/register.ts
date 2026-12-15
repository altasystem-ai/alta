// Defines every element of the library (or one at a time: import the element's own module and call `define`).
import { define } from "./base";
import { AltaAgreement } from "./elements/agreement";
import { AltaChoiceGroup } from "./elements/choice-group";
import { AltaResourceGate } from "./elements/resource-gate";
import { AltaSecretField } from "./elements/secret-field";
import { AltaValuesForm } from "./elements/values-form";
import { AltaCondition } from "./elements/condition";
import { AltaPlanCard } from "./elements/plan-card";
import { AltaProofBadge } from "./elements/proof-badge";
import { AltaProvider } from "./elements/provider";
import { AltaRunProgress } from "./elements/run-progress";
import { AltaSignin } from "./elements/signin";
import { AltaStepChain } from "./elements/step-chain";
import { AltaNarratorLine } from "./elements/narrator-line";
import { AltaUnlockTags } from "./elements/unlock-tags";
import { AltaAchievementToast } from "./elements/achievement-toast";
import { AltaQuestRail } from "./elements/quest-rail";
import { AltaJourney } from "./elements/journey";
import { AltaSetup } from "./elements/setup";
import { AltaTerminal } from "./elements/terminal";
import { AltaSystemList } from "./elements/system-list";
import { AltaSystemDrawer } from "./elements/system-drawer";
import { AltaConnectionList } from "./elements/connection-list";
import { AltaFlowList } from "./elements/flow-list";
import { AltaRunList } from "./elements/run-list";
import { AltaFlowHeader } from "./elements/flow-header";
import { AltaRunHeader } from "./elements/run-header";
import { AltaFlowStep } from "./elements/flow-step";
import { AltaFlowStart } from "./elements/flow-start";
import { AltaChartCatalog } from "./elements/chart-catalog";
import { AltaChartPreview } from "./elements/chart-preview";
import { AltaChartDetail } from "./elements/chart-detail";

export const ELEMENTS: [string, CustomElementConstructor][] = [
  ["alta-provider", AltaProvider],
  ["alta-plan-card", AltaPlanCard],
  ["alta-agreement", AltaAgreement],
  ["alta-run-progress", AltaRunProgress],
  ["alta-proof-badge", AltaProofBadge],
  ["alta-condition", AltaCondition],
  ["alta-secret-field", AltaSecretField],
  ["alta-choice-group", AltaChoiceGroup],
  ["alta-resource-gate", AltaResourceGate],
  ["alta-values-form", AltaValuesForm],
  ["alta-signin", AltaSignin],
  ["alta-step-chain", AltaStepChain],
  ["alta-narrator-line", AltaNarratorLine],
  ["alta-unlock-tags", AltaUnlockTags],
  ["alta-achievement-toast", AltaAchievementToast],
  ["alta-quest-rail", AltaQuestRail],
  ["alta-journey", AltaJourney],
  ["alta-setup", AltaSetup],
  ["alta-terminal", AltaTerminal],
  ["alta-system-list", AltaSystemList],
  ["alta-system-drawer", AltaSystemDrawer],
  ["alta-connection-list", AltaConnectionList],
  ["alta-flow-list", AltaFlowList],
  ["alta-run-list", AltaRunList],
  ["alta-flow-header", AltaFlowHeader],
  ["alta-run-header", AltaRunHeader],
  ["alta-flow-step", AltaFlowStep],
  ["alta-flow-start", AltaFlowStart],
  ["alta-chart-catalog", AltaChartCatalog],
  ["alta-chart-preview", AltaChartPreview],
  ["alta-chart-detail", AltaChartDetail],
];

export function registerAll() { for (const [tag, cls] of ELEMENTS) define(tag, cls); }
registerAll();

// @altasystem/ui-core: the headless half of the Alta UI library. Pure state machines of the flows the chart standard
// needs (plan → agreement → run → proof, sign-in, choice, values, step chain, rail sizes, a guide's journey), the client of the owner's
// server, the words in English and French. The machines need no DOM; nothing here draws.
export { CHART_SCHEMA, CONDITION_STATES, CONDITION_WORDS, REASONS, WORST_FIRST, conditionWord, textOf, worst } from "./model";
export type { ConditionState, ConditionView, ConditionWord, GrantView, Reason, RepairView, Text, UnlockItem, ValueKind, ValueSpec } from "./model";
export { patch, run, trace } from "./machine";
export type { FxContext, Machine, Perform, Store } from "./machine";
export { EASE, MOTION, duration, motionOff } from "./motion";
export type { MotionToken } from "./motion";
export { agentsSource, type AgentDraftSkill, type AgentDraftView, type AgentDraftWaiting, type AgentSources, type AgentsSource } from "./agents";
export { LANGS, REGISTERS, VARIANTS, WORD_SETS, baseLang, configureStrings, en, fill, fr, hasKey, stringStyle, t } from "./strings/index";
export type { HostT, Register, StringKey, StringTables, Strings, WordSet, WordStyle } from "./strings/index";

export { AltaError, SECRETS_COMING, TURNED_OFF, clientOver, createAltaClient } from "./client";
export type { AltaClient, ChartAnswered, ChartChangePlan, ChartChangeStep, ChartEdition, ChartPreferences, ChartUpdatePlan, ClientOptions, ExecutorRow, Method, Plan, RunState, RunView, Settle, SecretChecked, SigninTried, Target, Transport } from "./client";
export {
  AGREEMENT_STATES, PLAN_CARD_STATES, POLL, PROGRESS_STATES, PROOF_STATES, RUN_STATES, activity, activityPhrase, agreementState, canUndo,
  createRunStore, failLines, runPrinted, stopReason, planCardState, planProblems, progressState, proofState, runEffects, runMachine, runNow, windowGone,
} from "./flows/run";
export type { AgreementState, PlanCardState, ProgressState, ProofResult, ProofState, RunE, RunInput, RunPhase, RunS, RunStoreOptions, RunX } from "./flows/run";
export { FIELD_STATES, VALUES_STATES, fieldProblem, fieldState, fieldsOf, formProblems, formState, planValues, sayProblem, shownField, startValues } from "./flows/values";
export type { FieldSpec, FieldState, Problem, Value, Values, ValuesState } from "./flows/values";
export { CHOICE_GROUP_STATES, CHOICE_STATES, GATE_STATES, OFF_REASONS, choiceRows, gate, groupState, pickable } from "./flows/choice";
export type { ChoiceGroupState, ChoiceRow, ChoiceState, GateState, OffReason } from "./flows/choice";
export { SIGNIN_BLOCKS, SIGNIN_FLOWS, SIGNIN_STATES, SIGNIN_WAITS, createSigninStore, derive as signinDerive, hostCan, kindsOf, minutesLeft, minutesOf, shownLink, signinMachine, spell } from "./flows/signin";
export type { SigninBlock, SigninE, SigninFlow, SigninInput, SigninS, SigninState, SigninStoreOptions, SigninStores, SigninWait, SigninX } from "./flows/signin";
export { CHAIN_STATES, STEP_KINDS, STEP_STATES, applies, chainMachine, chainSteps, changeable, currentOf, kindOf, releaseAnswerOf, releaseOf, stepState } from "./flows/chain";
export type { ChainE, ChainQuest, ChainS, ChainState, ChainStep, QuestStepLike, ReleaseAnswer, StepKind, StepState } from "./flows/chain";
export {
  JOURNEY_STATES, JOURNEY_STEP_STATES, accountsKept, createJourneyStore, evaluateGame, guideInstalls, journey, journeyChainSteps, journeyClient, journeyMachine, notAgreed, proveFromGame, saveAnswers,
} from "./flows/journey";
export type { GameAnswer, JourneyE, JourneyOptions, JourneyS, JourneyState, JourneyStep, JourneyStepState, JourneyStoreOptions, JourneyView, JourneyX, SaveAnswer } from "./flows/journey";
export { ROW_STATES, SETUP_PHASES, answersOf, broughtBy, cardOf, fieldOf, givenAnswer, installClock, leftOut, networkSeen, networkText, nextOf, onMachine, proposed, questionsOf, planOf, runMinutesLeft, readyOf, refOfStep, rowsOf, screensOf, weightOf } from "./flows/screens";
export type { Asked, AskedScreen, GuideScreens, InstallClock, InstallRow, MadeCard, NetworkSeen, Pace, QuestionScreen, RowView, ScreenAsk, SetupPhase, TimedNow, TimedRow } from "./flows/screens";
export { AHEAD_SPEED, aheadOf, followAhead } from "./flows/ahead";
export type { AheadS } from "./flows/ahead";
export { RAIL, RAIL_SIZES, SHEET_DETENTS, clampWidth, railMachine, railRead, railSaved, railWidth } from "./flows/rail";
export type { RailE, RailS, RailSize, SheetDetent } from "./flows/rail";
export {
  ASKS, PANEL, PANEL_NEEDS, PANEL_STATES, PANEL_VIEWS, SUB_STEP_STATES, TERMINAL_MARKS, maskLine, minutesLeftOf, panelMachine, runGlance, runNeed, signinNeed,
  subSteps, terminalMark, terminalPieces,
} from "./flows/panel";
export type { RunGlance, PanelE, PanelNeed, PanelS, PanelState, PanelView, PanelX, SubStep, SubStepState, TerminalMark } from "./flows/panel";
// The System view, over the system state document alta.system/1 (the core's shapes, re-exported).
export {
  HEALTH_MARK, HEALTH_STATUSES, OBJECT_KINDS, REPAIR_RESULTS, SYNC_MARK, SYNC_REASONS, SYNC_STATUSES, SYSTEM_FORMAT, SYSTEM_GROUPS,
  SYSTEM_REASONS, SYSTEM_TABS, TODO_NEEDS, checkSystem, itemOf, liveOrDemo, loadSystem, localId, SYSTEM_STALE_MINUTES, isStale, todoObject, systemSource, systemSourceOver,
  systemView, tabCounts, tabGroups, tabItems,
} from "./flows/system";
export { alertText, statusWord, systemReasonWords } from "./flows/system-words";
// The connections of the machine (RFC 0031): its channels, sources and accounts, as the settings list them.
export { CONNECTION_GROUPS, CONNECTION_KINDS, SHOWN_DIRECTIONS, connectionById, connectionGroups, connectionRow, loadConnections, userOf } from "./flows/connections";
export type { ConnectionAction, ConnectionGroup, ConnectionGroupView, ConnectionKind, ConnectionRowView, ConnectionUser, ConnectionsData, ConnectionSigninState, ConnectionSigninView, Direction, SigninPlay, SystemConnection } from "./flows/connections";
// The machine's defaults (RFC 0031 §6): which provider does what, who keeps their own, and changing one.
export { accountsView, kindProviders, planRevisions, providerKind, providerSection, providerTitle, tierWords } from "./flows/accounts";
export type { BindingChoice, BindingFollow, BindingKept, BindingPlan, BindingResult, BindingService, DefaultRowView, OwnReason, OwnRowView, SystemDefault } from "./flows/accounts";
// An account already connected that a chart needs: shown, then kept or changed.
export { heldAccount, type HeldAccount } from "./flows/held";
// The Charts view: the catalog (RFC 0019), the guide that adds a chart, the page of a chart added.
export { CATALOG_TABS, CHART_CATEGORIES, addable, answeredRequires, cardLine, catalogView, modelWords, setupUses, useChips, chartDetailOf, chartGuideOf, providerSigninSteps, valueEditOf, valuesWith, installQuestOf, sizeWords } from "./flows/charts";
export type { CardLine, CatalogTab, CatalogView, SetupUse, UseChip, ChartCategory, ChartDetail, DetailLately, DetailSetting, ValueEdit, OnMac } from "./flows/charts";
export type {
  CatalogChart, ChartListing, ListedChart, Compared, HealthStatus, SystemAlert, ObjectKind, OutsideObject, RepairPolicy, RepairResult, SyncStatus, SystemAction, SystemDocument,
  SystemGroup, SystemGroupView, SystemItem, SystemObject, SystemReason, SystemRelease, SystemSource, SystemTab, SystemView, Todo,
} from "./flows/system";
// The Flows console, over the routes of /api/flows (the flows, their runs, a flow laid out as a graph, a step's words).
export {
  GRAPH, RUN_POLL, RUN_STATES as FLOW_RUN_STATES, START_NODE, STEP_STATES as FLOW_STEP_STATES, aggregateState, byWord, durationWords, flowGraph,
  askingFlow, flowsLiveOrDemo, flowsSource, flowsSourceOver, fullDate, instancesOf, isFolderChanged, itemLabel, eachWords, pollEvery, runDuration, shownState, stateWord, stepsWords, textIn,
  triesAllowed, SHOWN_STEP_STATES as FLOW_SHOWN_STEP_STATES, whenWords, whoWords,
} from "./flows/flows";
export type {
  AnswerBody, AskingRow, FileView, Flow, FlowDetail, FlowGraph, FlowStep, FlowStepView, FlowSummary, FlowsEngine, FlowsIndex, FlowsRefusal, FlowsSource,
  FlowsText, GraphEdge, GraphItem, GraphNode, InstanceView, Run as FlowRun, RunDetail, RunsIndex, RunSummary, StartBody, StepBy,
  RunState as FlowRunState, StepRun as FlowStepRun, StepState as FlowStepState, ShownStepState as FlowShownStepState,
} from "./flows/flows";
// The pages of spaces: the spaces of the machine's document, the owner's gestures on a space, and the reads of a space's
// knowledge, decisions and threads (alta-spaces-0.1, alta-knowledge-0.1, alta-decisions-0.1, alta-thread-0.1).
export { DEFAULT_SPACE, LEAD_ROLE, SPACE_TITLE_MAX, TALK_FOR, TALK_ID, channelProviders, isSpaceId, PROJECT_REFUSALS, CONTEXT_FILES_MAX, CONTEXT_INSTRUCTIONS_MAX, fileSize, projectIdFrom, projectInstanceId, spaceInstances, spaceIdFrom, spacesSource, spacesSourceOver, spacesView, titledSpaces, waitingCount } from "./flows/spaces";
export type {
  Closed as DecisionClosed, Decision, Decisions, DocumentHeader, DocumentPage, DocumentQuery, DocumentRow, DocumentStatus, DocumentView, InstanceAgent, InstanceRow, InstanceTodo, KnowledgeTitles, ProfileBlock, Project, ProjectAsk, ProjectContext, ProjectContextPatch, ProjectFolder, ProjectFolderEntry, ProjectRefusal, ProjectRemovePlan, ProjectRemoved, ProjectRow, Space,
  SpaceProfile, SpaceRemovePlan, SpaceRemoved, SpaceRow, SpacesSource, SpacesView, SystemProject, SystemSpace, Talk, TalkFor, Thread, ThreadResultState, ThreadView, ThreadsList, Waiting,
  BlockState, BlockReason,
} from "./flows/spaces";
export { blockPath, heldRows, knowledgeSource, knowledgeSourceOver } from "./flows/spaces-knowledge";
export type { BlockGesture, DocumentGesture, HeldRow, KnowledgeSource, OwnerFile, OwnerNote } from "./flows/spaces-knowledge";
export * from "./flows/spaces-decisions";
// The tab Threads of a space and the page of one instance (alta-thread-0.1 §8, the flows, documents and values of an instance).
export { documentsByKind, flowOfInstance, instanceDecisions, instanceFlows, kindTitle, resultDocument, sideOf, spacesThreadsSource, spacesThreadsSourceOver, threadGestures, threadLine, threadsInOrder, threadsOfChart } from "./flows/spaces-threads";
export type { SpacesThreadsSource, ThreadLine, ThreadSide } from "./flows/spaces-threads";
// The skills made on this machine (alta-skill-0.1): the list as a space sees it, the text of one.
export { skillsSource, skillsSourceOver } from "./flows/skills";
export { agentLabel } from "./flows/skills";
export type { SkillAgent, SkillRevisionRow, SkillRow, SkillsSource } from "./flows/skills";
// The dashboards the agents of a space made (alta-dashboard-0.1): the list, the frame that shows one.
export { DASHBOARD_SANDBOX, dashboardFrameSrc, dashboardPlaces, dashboardsIn, dashboardsSource, dashboardsSourceOver } from "./flows/dashboards";
export type { DashboardRow, DashboardsSource } from "./flows/dashboards";
// The memory a chart of a space keeps for its owner (alta-memory-0.1): its index, one page, the moments of some months.
export { memorySource, memorySourceOver } from "./flows/memory";
export type { MemoryFlows, MemoryFollowed, MemoryIndex, MemoryIndexPage, MemoryKind, MemoryLine, MemoryPageWhole, MemoryQuestion, MemorySource, MemorySourceOf, MemoryView, MemoryWhose } from "./flows/memory";
// The microphone of the page: a recording for a plan card, as the server takes it.
export { MAX_RECORDING_BYTES, MAX_RECORDING_SECONDS, recordVoice, toWav, type Recording, type RecordingStop } from "./microphone";
// The automations of a space: what its agents do on their own and when, their runs, the times of a week.
export {
  MAX_AUTOMATION_TEXT, MAX_AUTOMATION_TITLE, WEEKDAYS, WEEK_FOLD, automationAgents, automationFailed, automationGroups, automationsSource, automationsSourceOver, cronOk,
  cronWordsOf, dayIn, dayPlus, dayStart, isWeekdays, minutesIn, nextTimes, shapeOf, weekCells, weekOf, whenOfShape, zoneInstant,
} from "./flows/automations";
export type { AutomationDraft, AutomationGiven, AutomationOne, AutomationRow, AutomationsList, AutomationsSource, RunRow, Week, WeekCell, When, CronShape, WhenShape } from "./flows/automations";
// The sessions of a space: the owner's sessions with the machine's agents, their live stream, what they ask.
export {
  SESSION_TEXT_MAX, agentKey, agentsOf, fetchStream, recentSessions, sentLeft, sessionCatchUp, sessionEventDecoder, sessionGroups, sessionLive, sessionParts, sessionReduce,
  sessionsSource, sessionsSourceOver, spaceAgents, stepsStatus, streamRetryMs, turnWait, waitingSessions,
  SIDE_MAX, homeSessions, openTiles, parsePatch, sessionTail, tilesOf, tilesWith, tilesWithout, writtenPaths,
} from "./flows/sessions";
export type {
  SessionAgent, SessionAsk, SessionAskKind, SessionChanges, SessionEvent, SessionGroups, SessionItem, SessionLive, SessionModes, SessionPart, SessionPlanEntry, SessionRow,
  SessionState, SessionStepStatus, SessionStreamHandlers, SessionTool, SessionView, SessionsPage, SessionsQuery, SessionsSource, StreamTransport, TurnWait,
  HomeSessions, PatchHunk, PatchLine,
} from "./flows/sessions";
export { activitySource, activitySourceOver, agentTitle, capShare, dayShift, eventTitle } from "./flows/activity";
export type { Activity, ActivityCap, ActivitySource, AgentActivity, ChartActivity, RecentEvent } from "./flows/activity";
export { flowKey, instanceTabs, sectionDecisions, sectionDocuments, sectionFlows, sectionValues, viewOf } from "./flows/spaces-views";
export type { InstanceTab, OsSection, OsView, SectionFlow } from "./flows/spaces-views";
// Adding a chart to a space, and the client of the setup for one space (alta-spaces-0.1 §7).
export { addRows, PROJECT_SCOPE, instanceKey, questSpace, requiresInSpace, spaceCatalogSource, spaceCatalogSourceOver, spaceClient, spaceTalk, whyNot } from "./flows/spaces-add";
export type { AddRow, AddWhy, SpaceCatalogSource, SpaceChart, TalkPick } from "./flows/spaces-add";
// A secret field registers itself here; nothing exported reads a field (takeSecret stays inside the package).
export { bindSecret, isSecretHandle, safeSecretTarget, unbindSecret } from "./secret";
// QR codes for a link a phone opens instead (the sign-in panel), no dependency.
export { qrMatrix, qrSvgPath } from "./qr";
export type { QrEcl } from "./qr";

/** The package version: 0.MINOR follows the chart standard's 0.MINOR. */
export const VERSION = "0.7.0";

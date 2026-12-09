// Alta World's step kinds (RFC 0009): the steps only the game can play, drawn by its client. The protocol knows none
// of them (core/steps/step.ts): the game registers them here, in code, next to its check types (core/world/checks.ts),
// and every reader that plays or checks the game's files imports this file (core/quests/standard.ts does, so the server
// and the client have them; the SDK registers them with "@altasystem/sdk/world", and the CLI through it).
//
//   mission { agent?, brief, editable?, target? }   sends one of the player's agents away with written instructions;
//                                                   proven by the check `mission` (the agent came back with an answer)
//
// A chart's install plan never builds one: a chart's steps are the protocol's.

import type { Text } from "../steps/text";
import { registerStepKind, type AppStepKind, type Step } from "../steps/step";
import { checkMissionRequest, MISSION_AGENTS } from "../missions/missions";
import { WORLD_APP_ID, WORLD_ENTRY } from "./checks";

/** Sending an agent: who goes, with which instructions, towards what on the map. */
export interface MissionSpec {
  agent?: string;            // default: the giver; "daemon" becomes "main" on the server
  brief: Text;               // prefilled instructions
  editable?: boolean;        // default true
  target?: string;           // entity id the orb goes to; default QuestDef.target, else the edge of the world
}

// The field of a mission step, on the protocol's Step (a field the protocol refuses on a step of another kind once the
// kind is registered).
declare module "../steps/step" {
  interface Step {
    /** World (RFC 0009): what a `mission` step sends, and to whom. Only on a step of kind `mission`. */
    mission?: MissionSpec | null;
  }
}

const texts = (t: Text | undefined): string[] => (t && typeof t === "object" ? Object.values(t).filter((x): x is string => typeof x === "string") : []);

/** The rules of a mission step: its brief (a mission request the server accepts, in each language) and its agent. */
function missionProblems(at: string, s: Step): string[] {
  const m = s.mission;
  if (!m?.brief) return [`${at}: a mission step needs mission.brief`];
  const p: string[] = [];
  if (m.agent !== undefined && !(MISSION_AGENTS as readonly string[]).includes(m.agent)) p.push(`${at}: mission.agent must be one of ${MISSION_AGENTS.join(", ")}`);
  for (const text of texts(m.brief)) for (const x of checkMissionRequest({ agent: MISSION_AGENTS[0], text })) if (x !== "unknown agent") p.push(`${at}: mission.brief ${x}`);
  return p;
}

/** The game's step kinds, as it registers them. */
export const WORLD_STEP_KINDS: readonly AppStepKind[] = [
  { kind: "mission", app: WORLD_APP_ID, entry: WORLD_ENTRY, field: "mission", problems: missionProblems, proof: { type: "mission" } },
];
/** Their names. */
export const WORLD_STEP_KIND_IDS = WORLD_STEP_KINDS.map(k => k.kind);

/** Registers the game's step kinds with the protocol (idempotent). */
export function registerWorldStepKinds(): void {
  for (const k of WORLD_STEP_KINDS) registerStepKind(k);
}

registerWorldStepKinds();

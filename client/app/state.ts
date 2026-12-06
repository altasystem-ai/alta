// The single state of the client: every module reads and writes it here, so a change is seen everywhere at once.

import type { Layout, Placed } from "../../core/layout/layout";
import { upgradeGame, type CheckResult, type evaluate, type Game, type Lang, type OS, type Save as QuestSave } from "../../core/quests/standard";
import type { Host } from "../../core/platform/platform";
import type { Universe } from "../../core/universe/contract";
import type { AgentRole, WorldState } from "../../core/worldmodel/types";
import snapshot from "../../content/branches.json";
import { loadUniverses } from "./universes";

export type Save = QuestSave & {
  universe?: string; introSeen?: boolean; lang?: Lang; tracked?: string[]; onb?: { at?: string; done?: boolean };
  /** A choice taken back ("Change"): its answer before, by answer key, until a new one is picked (quests/redo.ts). */
  changed?: Record<string, string>;
  /** Steps to run again because a choice their action reads changed: their earlier proof is set aside until then. */
  redo?: string[];
};
/** The core's tabs, or the id of a tab registered by a feature (app/registry.ts). */
export type WinTab = "quests" | "character" | "skills" | "openclaw" | (string & {});
/** The core's panels, or a panel registered by a feature (`arg` is given to its renderer). */
export type PanelState = { type: "inspect"; id: string } | { type: "giver"; role: string } | { type: "feature"; name: string; arg?: unknown };

export const ROLES: AgentRole[] = ["daemon", "architect", "operator", "reviewer", "guardian"];
export const ROLE_COLOR = (r: string) => `var(--c-${ROLES.includes(r as AgentRole) ? r : "daemon"})`;
export const ROLE_HEX: Record<string, string> = { daemon: "#f0cf8a", architect: "#7ccf6b", operator: "#ff6a3d", reviewer: "#d9def2", guardian: "#4fb3ff" };

const { list, problems } = loadUniverses();
if (problems.length) console.warn("universes refused:", problems);
export const universes = list;

/** Start of the clock that moves orbiting things and pulses. */
export const t0 = performance.now();

export const S = {
  U: universes[0] as Universe,
  world: undefined as unknown as WorldState,
  lay: undefined as unknown as Layout,
  save: {} as Save,
  lang: (navigator.language.startsWith("fr") ? "fr" : "en") as Lang,
  game: upgradeGame(snapshot) as Game,
  /** The game as the server sends it, before the branches of the quest sources are added. */
  baseGame: upgradeGame(snapshot) as Game,
  checks: {} as Record<string, CheckResult>,
  proven: {} as Record<string, string>,
  os: (/Win/.test(navigator.platform) ? "windows" : /Linux/.test(navigator.platform) ? "linux" : "macos") as OS,
  identity: null as string | null,
  /** OpenClaw's default model as the server last read it ("ollama/qwen3:4b"), shown beside the mind in Configure. */
  mindModel: null as string | null,
  allowAsk: false,
  /** What the server may do (server/lib/caps.mjs) and the host it runs on (core/platform Host). */
  caps: { ask: false, setup: false, install: false, forge: false, pay: false, repair: false } as Record<string, boolean>,
  host: undefined as Host | undefined,
  /** Server data for generated quests (lot Q2) and installed items (lot S1), from /api/game. */
  sources: {} as Record<string, unknown>,
  installed: undefined as Record<string, "installed" | "disabled" | "archived"> | undefined,
  /** Missions by step key (lot M fills it). */
  missions: {} as Record<string, "out" | "ok" | "failed">,
  controlUi: null as string | null,
  /** The server answered once and stopped answering. */
  offline: false,
  controlUiEmbed: false,
  gameSource: "content/branches.json (snapshot, no server)",
  ev: undefined as unknown as ReturnType<typeof evaluate>,
  mapKey: "",
  gameKey: "",
  /** Where the avatar walks to, and the thing to open on arrival. */
  target: null as { x: number; y: number; open?: Placed } | null,
  hover: null as Placed | null,
  mouse: { x: -1, y: -1 },
  userZoom: 1,
  minimapHidden: false,
  panel: null as PanelState | null,
  /** The big window: its tab, the quest shown, and on a phone whether that quest was picked (else the list shows). */
  win: null as { tab: WinTab; uid?: string; branch?: string; arg?: unknown; picked?: boolean } | null,
};

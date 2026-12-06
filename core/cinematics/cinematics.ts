// The cinematics standard (alta.cinematics/0.1, PLAN-V2 §2.3): trailers of a world, quest intros and outros, a scene
// by quest type, a scene by store item. One file per world (universes/<id>/cinematics.json) and a neutral fallback
// (content/cinematics.json). A scene plays, in this order: its video when it can be read, else its page (same origin,
// in a frame), else its shots (played by the game's engine), else its recap as a narrated card. "Skip" always shows
// the recap, then "Continue". A scene already seen (Save.seen) never plays again by itself; it stays in the menu.

import type { QuestType, Text } from "../quests/standard";
import { QUEST_TYPES } from "../quests/standard";
import type { AgentRole } from "../worldmodel/types";
import { AGENT_ROLES } from "../worldmodel/types";

export type Shot =
  | { kind: "card"; dur: number; title?: Text; text?: Text }                  // title card
  | { kind: "pan"; dur: number; to: string; zoom?: number }                   // camera to an entity id, "centre", "edge" or "wide"
  | { kind: "line"; dur: number; who?: AgentRole; text: Text }                // a line, with the agent's portrait
  | { kind: "fx"; dur: number; name: "burst" | "flash" | "rings" | "letterbox" }
  | { kind: "reveal"; dur: number; entity: string };                          // an entity appears (store spawn)
export const SHOT_KINDS = ["card", "pan", "line", "fx", "reveal"] as const;
export const SHOT_FX = ["burst", "flash", "rings", "letterbox"] as const;
const PAN_PLACES = ["centre", "edge", "wide"];

export interface Cutscene {
  title: Text;
  /** Required: what is read when the scene is skipped. */
  recap: Text[];
  /** A served path, or https. */
  video?: string;
  /** A same-origin path played in a frame. */
  page?: string;
  /** Played by the game's engine while there is no video. */
  shots?: Shot[];
}

export interface Cinematics {
  schema: "alta.cinematics/0.1";
  /** Scene id of the world's trailer (first entry, and the "Replay" menu). */
  trailer?: string;
  quests?: Record<string, { intro?: string; outro?: string }>;
  types?: Partial<Record<QuestType, string>>;
  items?: Record<string, string>;
  scenes: Record<string, Cutscene>;
}

/** Longest scene the engine plays (seconds): a trailer is 30 to 60 s, a scene a few seconds. */
export const MAX_SCENE_S = 120;
const ID = /^[a-z0-9][a-z0-9.\-_]{0,63}$/;
const isText = (x: unknown) => !!x && typeof x === "object" && Object.values(x as object).some(v => typeof v === "string" && v.length > 0);

/** Problems of one scene (empty = playable). */
export function checkScene(id: string, c: Cutscene, entityIds?: Set<string>): string[] {
  const p: string[] = [];
  if (!c || typeof c !== "object") return [`scene ${id}: not an object`];
  if (!isText(c.title)) p.push(`scene ${id}: title needed`);
  if (!Array.isArray(c.recap) || !c.recap.length || !c.recap.every(isText)) p.push(`scene ${id}: recap needed (what is read when skipped)`);
  if (c.video !== undefined && !/^(\/[^/]|https:\/\/)/.test(c.video)) p.push(`scene ${id}: video must be a served path or https`);
  if (c.page !== undefined && !/^\/[a-z0-9]/i.test(c.page)) p.push(`scene ${id}: page must be a same-origin path`);
  if (c.shots !== undefined) {
    if (!Array.isArray(c.shots)) return [...p, `scene ${id}: shots must be a list`];
    let total = 0;
    c.shots.forEach((s, i) => {
      const at = `scene ${id} shot ${i}`;
      if (!SHOT_KINDS.includes(s?.kind as any)) { p.push(`${at}: unknown kind ${String((s as any)?.kind)}`); return; }
      if (typeof s.dur !== "number" || s.dur <= 0 || s.dur > 30) p.push(`${at}: dur must be 0 to 30 s`);
      total += typeof s.dur === "number" ? s.dur : 0;
      if (s.kind === "line" && (!isText(s.text) || (s.who !== undefined && !AGENT_ROLES.includes(s.who)))) p.push(`${at}: a line needs text and a known agent`);
      if (s.kind === "fx" && !SHOT_FX.includes(s.name)) p.push(`${at}: unknown effect ${s.name}`);
      if (s.kind === "pan" && (typeof s.to !== "string" || (!PAN_PLACES.includes(s.to) && entityIds && !entityIds.has(s.to)))) p.push(`${at}: pan to an entity, centre, edge or wide`);
      if (s.kind === "pan" && s.zoom !== undefined && (s.zoom < 0.3 || s.zoom > 3)) p.push(`${at}: zoom 0.3 to 3`);
      if (s.kind === "reveal" && typeof s.entity !== "string") p.push(`${at}: reveal needs an entity`);
      if (s.kind === "card" && !isText(s.title) && !isText(s.text)) p.push(`${at}: a card needs a title or a text`);
    });
    if (total > MAX_SCENE_S) p.push(`scene ${id}: longer than ${MAX_SCENE_S} s`);
  }
  return p;
}

/**
 * Problems of a cinematics file (empty = playable): every reference names a scene, quest references name known
 * quests, types are quest types, `entityKinds` is accepted for future checks of reveals (any id is allowed today,
 * since store items bring their own).
 */
export function checkCinematics(c: unknown, questUids: Set<string>, entityKinds: readonly string[] = [], entityIds?: Set<string>): string[] {
  const o = c as Cinematics;
  const p: string[] = [];
  void entityKinds;
  if (!o || typeof o !== "object") return ["not an object"];
  if (o.schema !== "alta.cinematics/0.1") p.push("schema must be alta.cinematics/0.1");
  if (!o.scenes || typeof o.scenes !== "object") return [...p, "scenes missing"];
  const ids = new Set(Object.keys(o.scenes));
  for (const id of ids) {
    if (!ID.test(id)) p.push(`scene id malformed: ${id}`);
    p.push(...checkScene(id, o.scenes[id], entityIds));
  }
  const ref = (where: string, id: unknown) => { if (typeof id !== "string" || !ids.has(id)) p.push(`${where}: unknown scene ${String(id)}`); };
  if (o.trailer !== undefined) ref("trailer", o.trailer);
  for (const [uid, q] of Object.entries(o.quests ?? {})) {
    if (!questUids.has(uid)) p.push(`quests.${uid}: unknown quest`);
    if (q.intro !== undefined) ref(`quests.${uid}.intro`, q.intro);
    if (q.outro !== undefined) ref(`quests.${uid}.outro`, q.outro);
  }
  for (const [type, id] of Object.entries(o.types ?? {})) {
    if (!QUEST_TYPES.includes(type as QuestType)) p.push(`types.${type}: unknown quest type`);
    ref(`types.${type}`, id);
  }
  for (const [item, id] of Object.entries(o.items ?? {})) {
    if (!/^[a-z][a-z0-9-]{1,40}$/.test(item)) p.push(`items.${item}: malformed item id`);
    ref(`items.${item}`, id);
  }
  return p;
}

/** The scene that ends a quest: cinematics outro, else the 0.1 onboarding cutscene, else the scene of its type. */
export function outroOf(uid: string, type: QuestType, cin?: Cinematics, legacy?: Record<string, Cutscene>): Cutscene | undefined {
  const id = cin?.quests?.[uid]?.outro;
  if (id && cin?.scenes[id]) return cin.scenes[id];
  if (legacy?.[uid]) return legacy[uid];
  const tid = cin?.types?.[type];
  return tid ? cin?.scenes[tid] : undefined;
}

/** How a scene plays: video, page, shots, or the narrated recap. */
export const playMode = (c: Cutscene): "video" | "page" | "shots" | "recap" => c.video ? "video" : c.page ? "page" : c.shots?.length ? "shots" : "recap";

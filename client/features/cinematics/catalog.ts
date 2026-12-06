// What a world's scenes are and when they play by themselves: pure functions over an alta.cinematics/0.1 file, the
// save's `seen` keys and the address. No DOM (tests use them in Node).
//   trailer:<world>  the world's trailer, at the first entry into that world
//   intro:<uid>      a quest's intro, the first time its detail opens while it is open or active
//   outro:<uid>      a quest's end (its own, else the scene of its type), when it completes
// A scene already seen never plays again by itself; every scene stays in the replay menu.

import { outroOf, type Cinematics, type Cutscene } from "../../../core/cinematics/cinematics";
import type { QuestType } from "../../../core/quests/standard";

export interface Entry { key: string; kind: "trailer" | "intro" | "outro" | "type"; scene: string; uid?: string; type?: QuestType }

export const asCinematics = (x: unknown): Cinematics | undefined =>
  x && typeof x === "object" && (x as Cinematics).schema === "alta.cinematics/0.1" && (x as Cinematics).scenes ? x as Cinematics : undefined;

export const trailerKey = (world: string) => `trailer:${world}`;
export const introKey = (uid: string) => `intro:${uid}`;
export const outroKey = (uid: string) => `outro:${uid}`;

/** Every scene of the menu, in order: the trailer, then intro and end of each quest, then the scenes of types. */
export function entries(cin: Cinematics | undefined, world: string): Entry[] {
  if (!cin) return [];
  const out: Entry[] = [];
  if (cin.trailer && cin.scenes[cin.trailer]) out.push({ key: trailerKey(world), kind: "trailer", scene: cin.trailer });
  for (const [uid, q] of Object.entries(cin.quests ?? {})) {
    if (q.intro && cin.scenes[q.intro]) out.push({ key: introKey(uid), kind: "intro", scene: q.intro, uid });
    if (q.outro && cin.scenes[q.outro]) out.push({ key: outroKey(uid), kind: "outro", scene: q.outro, uid });
  }
  for (const [type, id] of Object.entries(cin.types ?? {})) if (id && cin.scenes[id]) out.push({ key: `type:${type}`, kind: "type", scene: id, type: type as QuestType });
  return out;
}

export function introOf(uid: string, cin: Cinematics | undefined): { id: string; scene: Cutscene } | undefined {
  const id = cin?.quests?.[uid]?.intro;
  return id && cin!.scenes[id] ? { id, scene: cin!.scenes[id] } : undefined;
}

/** The end of a quest from the cinematics file only: its own outro, else the scene of its type. */
export function outroFor(uid: string, type: QuestType, cin: Cinematics | undefined): { id: string; scene: Cutscene } | undefined {
  if (!cin) return undefined;
  const scene = outroOf(uid, type, cin);
  if (!scene) return undefined;
  const id = Object.keys(cin.scenes).find(k => cin.scenes[k] === scene)!;
  return { id, scene };
}

/** The trailer plays by itself at the first entry, unless the address asks for no intro (tests, the forced guide). */
export const trailerAllowed = (q: URLSearchParams) => !q.has("nointro") && !q.has("guide") && !q.has("notrailer");
/** Intros and ends of quests play by themselves unless the address asks for no intro. */
export const scenesAllowed = (q: URLSearchParams) => !q.has("nointro") && !q.has("noscenes");
/** Playback speed from the address (?cinespeed=4), for previews and tests; 1 otherwise. */
export function speedOf(q: URLSearchParams): number {
  const n = Number(q.get("cinespeed"));
  return Number.isFinite(n) && n >= 0.25 && n <= 20 ? n : 1;
}

/** Should a scene play by itself? Never twice, never while the guide plays (it plays its own scenes). */
export const shouldAutoPlay = (key: string, seen: (k: string) => boolean, guiding: boolean) => !guiding && !seen(key);

/** Total length of a scene's shots, in seconds. */
export const sceneLength = (c: Cutscene) => (c.shots ?? []).reduce((n, s) => n + (typeof s.dur === "number" ? s.dur : 0), 0);

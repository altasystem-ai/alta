// Cutscenes in the game: every scene goes through the one player (features/cinematics/player.ts) with the game's
// host: the active world's texts and agents, the live camera for `pan`, entities on screen for `reveal`, served
// videos read with the token. A 0.1 cutscene of the guide (onboarding `cutscenes[uid]`) is replaced by the quest's
// end from the world's cinematics file when there is one. "Skip" always shows the recap in text.

import type { Cutscene as LegacyCutscene } from "../../core/onboarding/onboarding";
import type { Cutscene } from "../../core/cinematics/cinematics";
import type { Palette } from "../features/cinematics/backdrop";
import { $ } from "../app/dom";
import { T, agentName, kindLabel } from "../app/i18n";
import { ROLE_HEX, S } from "../app/state";
import { markSeen, seen } from "../app/save";
import { registry } from "../app/registry";
import * as fx from "../fx";
import { avatar, cam, centre, positions } from "../world/scene";
import { guide, guideOn, say } from "./guide";
import { playScene, type ShotPlay, type StageHost } from "../features/cinematics/player";
import { asCinematics, outroKey, speedOf } from "../features/cinematics/catalog";
import { gameHooks } from "../features/cinematics/hooks";

const ease = (t: number) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const cssVar = (v: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

/** Where a `pan` or a `reveal` points: an entity id, else an agent's role, else a kind; or a place of the map. */
function placeOf(to: string): { x: number; y: number; zoom: number; label?: string } | null {
  const all = positions();
  const p = all.find(x => x.e.id === to) ?? all.find(x => x.e.role === to && (x.e.kind === "agent" || x.e.kind === "core")) ?? all.find(x => x.e.kind === to);
  if (p) return { x: p.x, y: p.y, zoom: 1.35, label: p.e.kind === "agent" || p.e.kind === "core" ? agentName(p.e.role ?? "daemon") : `${kindLabel(p.e)} · ${p.e.name}` };
  const lay = S.lay;
  if (!lay) return null;
  if (to === "centre") { const core = all.find(x => x.e.kind === "core"); return { x: core?.x ?? 0, y: core?.y ?? 0, zoom: 1.1 }; }
  if (to === "edge") return { x: 0, y: lay.edgeY, zoom: 0.9 };
  if (to === "wide") return { x: (lay.bounds.minX + lay.bounds.maxX) / 2, y: (lay.bounds.minY + lay.bounds.maxY) / 2, zoom: 0.55 };
  return null;
}

/** The camera follows the avatar: a pan glides the avatar (held still) and the zoom, and both come back at the end. */
let held: { x: number; y: number; zoom: number } | null = null;
function pan(to: string, zoom: number | undefined, ms: number): Promise<void> {
  const p = placeOf(to);
  if (!p) return Promise.resolve();
  held ??= { x: avatar.x, y: avatar.y, zoom: S.userZoom };
  S.target = null;
  const from = { x: avatar.x, y: avatar.y, z: S.userZoom }, dest = { x: p.x, y: p.y + 60, z: zoom ?? p.zoom };
  const t0 = performance.now(), span = Math.max(200, ms * 0.8);
  return new Promise(resolve => {
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / span), e = ease(k);
      avatar.x = from.x + (dest.x - from.x) * e; avatar.y = from.y + (dest.y - from.y) * e; S.userZoom = from.z + (dest.z - from.z) * e;
      avatar.moving = false;
      if (k < 1 && held) requestAnimationFrame(step); else resolve();
    };
    requestAnimationFrame(step);
  });
}
function release() {
  if (!held) return;
  avatar.x = held.x; avatar.y = held.y; S.userZoom = held.zoom;
  held = null;
}

/** A served video under /api/ needs the token: it is read once and played from memory. */
async function media(src: string): Promise<string> {
  if (!src.startsWith("/api/")) return src;
  const r = await fetch(src, { headers: { "X-Alta-Token": sessionStorage.getItem("alta.token") ?? "" } });
  if (!r.ok) throw new Error(`${src}: ${r.status}`);
  return URL.createObjectURL(await r.blob());
}

const host: StageHost = {
  text: x => say(x),
  label: k => T(k === "skip" ? "onb.skip" : k === "next" ? "onb.next" : "onb.recap"),
  agent: role => ({ name: role ? agentName(role) : "", color: (role && cssVar(`--c-${role}`)) || ROLE_HEX[role ?? "daemon"] || "#fff" }),
  pan,
  spot(entity) {
    const p = placeOf(entity);
    if (!p) return null;
    const c = centre();
    return { x: c.x + (p.x - cam.x) * cam.zoom, y: c.y + (p.y - cam.y) * cam.zoom, label: p.label };
  },
  media,
};

/** Shot kinds registered by features (registerShot) come before the built-in ones. */
const shotOf = (kind: string): ShotPlay | undefined => {
  const f = registry.shots.get(kind);
  const app = gameHooks.app;
  return f && app ? ((s, env) => f(s, env.layer, app)) : undefined;
};

// One scene at a time: a second one waits for the first.
let chain: Promise<unknown> = Promise.resolve();
function run(c: Cutscene, o: { backdrop?: "own" | "world"; id?: string }): Promise<"ended" | "skipped"> {
  const next = chain.then(async () => {
    const els = { box: $("cut"), stage: $("cutStage"), skip: $("cutSkip") as HTMLButtonElement };
    try {
      return await playScene(els, c, host, {
        backdrop: o.backdrop ?? "world", id: o.id, speed: speedOf(new URLSearchParams(location.search)),
        palette: S.U.palette as unknown as Partial<Palette>, shot: shotOf,
      });
    } finally { release(); }
  });
  chain = next.catch(() => {});
  return next;
}

/** The uid of a 0.1 cutscene of the guide, when `c` is one. */
function legacyUid(c: LegacyCutscene): string | undefined {
  const cuts = guide().cutscenes ?? {};
  return Object.keys(cuts).find(uid => cuts[uid] === c);
}

/**
 * Plays a scene (same signature as before: the guide and the engine await it). Called with a cutscene of the guide
 * (its 0.1 `cutscenes`), it plays the quest's end from the world's cinematics file instead when there is one, and
 * never again by itself once seen (the guide may replay it). `sceneResult` tells how it ended.
 */
export async function playCutscene(c: LegacyCutscene | Cutscene, o: { backdrop?: "own" | "world"; id?: string } = {}): Promise<void> {
  await sceneResult(c, o);
}
export function sceneResult(c: LegacyCutscene | Cutscene, o: { backdrop?: "own" | "world"; id?: string } = {}): Promise<"ended" | "skipped" | "seen"> {
  const uid = o.id ? undefined : legacyUid(c);
  if (uid) {
    const key = outroKey(uid);
    if (seen(key) && !guideOn()) return Promise.resolve("seen");
    markSeen(key);
    const cin = asCinematics(S.U.cinematics), id = cin?.quests?.[uid]?.outro;
    if (cin && id && cin.scenes[id]) return run(cin.scenes[id], { backdrop: "world", id });
  }
  return run(c as Cutscene, o);
}

// The cinematics feature plays through the game's host without importing the game.
Object.assign(gameHooks, {
  play: (c: Cutscene, o: { backdrop: "own" | "world"; id?: string }) => run(c, o),
  queue: (fn: () => Promise<void>) => fx.queue(fn),
  guiding: () => guideOn() || !!(S.save.onb && !S.save.onb.done && document.body.classList.contains("guiding")),
});

// Extension points of the client (PLAN-V2 §3.1), fixed in P0b: a feature (client/features/<name>/index.ts) adds a
// window tab, a journal section, a quest decorator, a quest source, an entity action, a step kind, a world layer, a
// party badge, a poll, a shot of the cinematics engine, a boot step, a key or a universe, without touching the core.
// The core of the client reads these lists; nothing here touches the DOM (tests use it in Node).

import type { Branch, QuestView, Save, StepView } from "../../core/quests/standard";
import type { Camera, Draw, Universe } from "../../core/universe/contract";
import type { Layout } from "../../core/layout/layout";
import type { Entity, AgentRole, WorldState } from "../../core/worldmodel/types";
import type { Shot } from "../../core/cinematics/cinematics";
import type { Bus } from "./bus";

/** What a feature receives: the state, the bus, texts, the server, the save and the interface. Built in app/app.ts. */
export interface App {
  S: any;
  bus: Bus;
  T: (key: string, vars?: Record<string, string | number>) => string;
  L: (x: unknown) => string;
  api: { call: (path: string, init?: RequestInit) => Promise<any> };
  save: SaveApi;
  ui: UiApi;
  world: WorldApi;
}
export interface SaveApi {
  persist(): void;
  tick(key: string, on: boolean): void;
  answer(key: string, value: string): void;
  track(uid: string, on: boolean): void;
  /** Turns in a repeatable quest (core turnIn) and saves. */
  completeQuest(uid: string): boolean;
  markSeen(key: string): void;
  seen(key: string): boolean;
}
export interface UiApi {
  el: <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, txt?: string) => HTMLElementTagNameMap[K];
  button: (label: string, cls: string, fn: (b: HTMLButtonElement) => void, disabled?: boolean) => HTMLButtonElement;
  toast(msg: string): void;
  openWindow(tab: string, arg?: unknown): void;
  openPanel(type: string, arg?: unknown): void;
  refresh(): void;
}
export interface WorldApi {
  walkTo(id: string): void;
  /** Where an entity is drawn, in world coordinates. */
  positionOf(id: string): { x: number; y: number; r: number } | null;
  cam: Camera;
}
export interface Feature { id: string; init(app: App): void | Promise<void> }

export interface WindowTab {
  id: string; order: number; key?: string; icon: string; label(): string;
  /** Also a slot of the action bar. */
  slot?: boolean;
  render(body: HTMLElement, arg?: unknown): void;
  badge?(): string | null;
  /** Shown only while this is true (for example a hosted world only); always shown when absent. */
  when?(): boolean;
}
/** The feature tabs shown now. */
export const shownTabs = (): WindowTab[] => r.tabs.filter(t => !t.when || t.when());
export interface EntityAction { label: string; primary?: boolean; run(): void }
export interface StepCtx { view: QuestView; step: StepView; locked: boolean; refresh(): void }
export interface SourceCtx { world: WorldState; save: Save; now: number; server: Record<string, unknown> }
export interface JournalSection { id: string; order: number; title(): string; match(v: QuestView): boolean; header?(box: HTMLElement): void }
export interface WorldLayer {
  id: string; z: "below" | "above";
  draw(d: Draw, cam: Camera, lay: Layout): void;
  pick?(wx: number, wy: number): { tip: string; click(): void } | null;
}
export type QuestPlace = "card" | "tracker" | "detail";

const r = {
  features: [] as string[],
  tabs: [] as WindowTab[],
  panels: new Map<string, (box: HTMLElement, arg: unknown) => void>(),
  entityActions: [] as ((e: Entity) => EntityAction | null)[],
  stepKinds: new Map<string, (ctx: StepCtx) => HTMLElement | null>(),
  sources: new Map<string, (ctx: SourceCtx) => Branch | null>(),
  decorators: [] as ((v: QuestView, where: QuestPlace, node: HTMLElement) => void)[],
  sections: [] as JournalSection[],
  layers: [] as WorldLayer[],
  badges: [] as ((role: AgentRole) => { text: string; cls: string } | null)[],
  boot: [] as { order: number; fn: () => Promise<void> }[],
  polls: [] as { everyMs: number; fn: () => Promise<boolean> }[],
  shots: new Map<string, (shot: Shot, stage: HTMLElement, app: App) => Promise<void>>(),
  keys: new Map<string, () => void>(),
  universes: [] as Universe[],
};
/** Read-only view of what is registered (the core of the client reads it). */
export const registry: Readonly<typeof r> = r;

const once = <T>(map: Map<string, T>, id: string, v: T, what: string) => {
  if (map.has(id)) throw new Error(`${what} ${id} is registered twice`);
  map.set(id, v);
};
const unique = <T extends { id: string }>(list: T[], v: T, what: string) => {
  if (list.some(x => x.id === v.id)) throw new Error(`${what} ${v.id} is registered twice`);
  list.push(v);
};
/** Ids of the core's own tabs and keys: a feature cannot take them. */
export const CORE_TABS = ["quests", "character", "skills", "openclaw"];
export const CORE_KEYS = ["w", "a", "s", "d", "z", "q", "e", "l", "c", "k", "m", "u", "o", "enter", "escape", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

export function registerWindowTab(t: WindowTab): void {
  if (CORE_TABS.includes(t.id)) throw new Error(`tab ${t.id} belongs to the core`);
  if (t.key) {
    const k = t.key.toLowerCase();
    if (CORE_KEYS.includes(k) || r.keys.has(k) || r.tabs.some(x => x.key?.toLowerCase() === k)) throw new Error(`key ${t.key} is already taken`);
  }
  unique(r.tabs, t, "tab");
  r.tabs.sort((a, b) => a.order - b.order);
}
export function registerPanel(type: string, render: (box: HTMLElement, arg: unknown) => void): void {
  if (type === "inspect" || type === "giver") throw new Error(`panel ${type} belongs to the core`);
  once(r.panels, type, render, "panel");
}
export function registerEntityAction(fn: (e: Entity) => EntityAction | null): void { r.entityActions.push(fn); }
export function registerStepKind(kind: string, render: (ctx: StepCtx) => HTMLElement | null): void { once(r.stepKinds, kind, render, "step kind"); }
/** A source of generated quests: a branch whose id starts with "_" (generated: true), rebuilt at every evaluation. */
export function registerQuestSource(id: string, fn: (ctx: SourceCtx) => Branch | null): void { once(r.sources, id, fn, "quest source"); }
export function registerQuestDecorator(fn: (v: QuestView, where: QuestPlace, node: HTMLElement) => void): void { r.decorators.push(fn); }
export function registerJournalSection(s: JournalSection): void { unique(r.sections, s, "journal section"); r.sections.sort((a, b) => a.order - b.order); }
export function registerWorldLayer(l: WorldLayer): void { unique(r.layers, l, "world layer"); }
export function registerPartyBadge(fn: (role: AgentRole) => { text: string; cls: string } | null): void { r.badges.push(fn); }
export function registerBootStep(order: number, fn: () => Promise<void>): void { r.boot.push({ order, fn }); r.boot.sort((a, b) => a.order - b.order); }
/** A poll of the server: `fn` returns true when something changed (the quests are then evaluated again). */
export function registerPoll(everyMs: number, fn: () => Promise<boolean>): void { r.polls.push({ everyMs: Math.max(1000, everyMs), fn }); }
export function registerShot(kind: string, play: (shot: Shot, stage: HTMLElement, app: App) => Promise<void>): void { once(r.shots, kind, play, "shot"); }
export function registerKey(key: string, fn: () => void): void {
  const k = key.toLowerCase();
  if (CORE_KEYS.includes(k) || r.tabs.some(x => x.key?.toLowerCase() === k)) throw new Error(`key ${key} is already taken`);
  once(r.keys, k, fn, "key");
}
/** A universe added at run time (a pack, lot W); it must hold the contract (checked by the caller). */
export function registerUniverse(u: Universe): void {
  if (r.universes.some(x => x.manifest.id === u.manifest.id)) throw new Error(`universe ${u.manifest.id} is registered twice`);
  r.universes.push(u);
}

/** Loads features: each module exports `feature` (or default). A feature that fails is reported and left out. */
export async function initFeatures(mods: Record<string, unknown>, app: App): Promise<string[]> {
  for (const [path, mod] of Object.entries(mods).sort(([a], [b]) => a.localeCompare(b))) {
    const f = ((mod as any)?.feature ?? (mod as any)?.default) as Feature | undefined;
    if (!f?.id || typeof f.init !== "function") { console.warn(`feature ${path}: no feature exported`); continue; }
    try { await f.init(app); r.features.push(f.id); } catch (e) { console.warn(`feature ${f.id} failed:`, e); }
  }
  return r.features;
}

/** The generated branches of every source, for one evaluation. A source that throws is left out. */
export function sourceBranches(ctx: SourceCtx): Branch[] {
  const out: Branch[] = [];
  for (const [id, fn] of r.sources) {
    try {
      const b = fn(ctx);
      // Generated branches have reserved ids ("_repair", "_system", "_personal"…): their uids start with them.
      if (b && b.id.startsWith("_")) out.push({ ...b, generated: true });
      else if (b) console.warn(`quest source ${id}: a generated branch id starts with _`);
    } catch (e) { console.warn(`quest source ${id}:`, e); }
  }
  return out;
}

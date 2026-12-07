// Typed events between the parts of the client. Features never import each other: they talk through this bus.
// No DOM here (the bus is used by tests in Node).

import type { QuestView } from "../../core/quests/standard";

export interface Events {
  /** After every evaluation of the quests. */
  state: void;
  /** The world changed (new map). */
  world: void;
  universe: { id: string };
  lang: { lang: string };
  save: void;
  "quest:done": { view: QuestView; xp: number };
  "quest:reopened": { view: QuestView };
  "level:up": { level: number };
  "mission:sent": { id: string; agent: string; key?: string };
  "mission:back": { id: string; ok: boolean };
  "item:installed": { id: string };
  /** A step proven by a `seen` check asks for its scene ("trailer", or a saved key such as "intro:core.wake"). */
  "scene:play": { key: string; done?: () => void };
  "guide:start": void;
  "guide:end": void;
  /** The server said which executors this version has (the quest panel is drawn again). */
  "runs:table": void;
  /** A run of the quest panel started or changed state (the narrator says why a run stopped). */
  "rail:run": void;
  /** The quest panel on demand opened, closed or shows a seal (alta-panel): the narrator's bubble follows it. */
  "rail:panel": { state: "closed" | "open" | "sealing"; need: string; step: string | null };
}
export type EventName = keyof Events;
type Handler<K extends EventName> = (payload: Events[K]) => void;

export interface Bus {
  on<K extends EventName>(name: K, fn: Handler<K>): () => void;
  emit<K extends EventName>(name: K, ...payload: Events[K] extends void ? [] : [Events[K]]): void;
}

export function createBus(): Bus {
  const handlers = new Map<EventName, Set<Handler<any>>>();
  return {
    on(name, fn) {
      if (!handlers.has(name)) handlers.set(name, new Set());
      handlers.get(name)!.add(fn);
      return () => handlers.get(name)?.delete(fn);
    },
    emit(name, ...payload) {
      for (const fn of [...(handlers.get(name) ?? [])]) {
        // A feature that throws never breaks the game or the other listeners.
        try { fn(payload[0] as any); } catch (e) { console.warn(`bus ${String(name)}:`, e); }
      }
    },
  };
}

export const bus = createBus();

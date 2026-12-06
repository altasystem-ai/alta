// Places the neutral entities in a 2D world, deterministically: the same state always gives the same places,
// so switching universes keeps every element where it was. Units are world pixels, origin at the centre.

import type { Entity, WorldState } from "../worldmodel/types";

export interface Placed {
  e: Entity;
  x: number;
  y: number;
  /** Radius within which the player can interact with it. */
  r: number;
  /** For automations: the entity they circle around, and their angle and distance. */
  around?: { x: number; y: number; angle: number; dist: number };
}

export interface Link {
  from: string;
  to: string;
  kind: "flow" | "cycle" | "control";
}

export interface Layout {
  placed: Placed[];
  links: Link[];
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
  /** Where the player starts. */
  spawn: { x: number; y: number };
  /** The edge band where devices, accounts and interfaces sit (the outside world). */
  edgeY: number;
}

const RING_ANGLES: Record<string, number> = { architect: -135, operator: -45, reviewer: 45, guardian: 135 };
/** Radius of the ring of the four core agents around the centre. */
export const RING = 400;
const rad = (d: number) => (d * Math.PI) / 180;

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

export function layout(world: WorldState): Layout {
  const placed: Placed[] = [];
  const links: Link[] = [];
  const bounds = { minX: -1400, minY: -1000, maxX: 1400, maxY: 1000 };
  const edgeY = -820;
  const byId = new Map<string, Placed>();
  const put = (p: Placed) => { placed.push(p); byId.set(p.e.id, p); };

  const core = world.entities.find(e => e.kind === "core");
  if (core) put({ e: core, x: 0, y: 0, r: 90 });

  for (const e of world.entities.filter(e => e.kind === "agent")) {
    const a = rad(RING_ANGLES[e.role ?? ""] ?? 0);
    put({ e, x: Math.cos(a) * RING, y: Math.sin(a) * RING, r: 70 });
  }
  const ring = ["architect", "operator", "reviewer", "guardian"];
  for (let i = 0; i < ring.length; i++) links.push({ from: `agent:${ring[i]}`, to: `agent:${ring[(i + 1) % ring.length]}`, kind: "cycle" });

  const modules = world.entities.filter(e => e.kind === "module" || e.kind === "proposed").sort((a, b) => a.id.localeCompare(b.id));
  modules.forEach((e, i) => {
    const a = rad(-90 + (360 * (i + 0.5)) / Math.max(modules.length, 1));
    const rr = 640 + (i % 2) * 90;
    put({ e, x: Math.cos(a) * rr * 1.25, y: Math.sin(a) * rr * 0.92 + 40, r: 70 });
  });

  const edge = world.entities.filter(e => e.kind === "account" || e.kind === "interface" || e.kind === "device")
    .sort((a, b) => (a.kind + a.id).localeCompare(b.kind + b.id));
  edge.forEach((e, i) => {
    const x = -1050 + (2100 * (i + 0.5)) / Math.max(edge.length, 1);
    put({ e, x, y: edgeY, r: 70 });
    links.push({ from: e.id, to: "agent:daemon", kind: "flow" });
  });

  // Automations circle their agent; the ones with no agent circle the centre, wider.
  const groups = new Map<string, Entity[]>();
  for (const e of world.entities.filter(e => e.kind === "automation" || e.kind === "automation-orphan")) {
    const key = e.kind === "automation-orphan" ? "orphan" : e.role ? `agent:${e.role}` : "system";
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }
  for (const [key, list] of groups) {
    list.sort((a, b) => a.name.localeCompare(b.name));
    const anchor = key === "system" || key === "orphan" ? { x: 0, y: 0 } : byId.get(key) ?? { x: 0, y: 0 };
    list.forEach((e, i) => {
      const base = key === "system" ? 250 : key === "orphan" ? 1000 : key === "agent:daemon" ? 155 + (i % 2) * 30 : 105 + (i % 2) * 32;
      const angle = (2 * Math.PI * i) / list.length + hash(e.id) * 0.4;
      const dist = base;
      put({ e, x: anchor.x + Math.cos(angle) * dist, y: anchor.y + Math.sin(angle) * dist, r: 34,
        around: { x: anchor.x, y: anchor.y, angle, dist } });
    });
  }

  const market = world.entities.find(e => e.kind === "market");
  if (market) put({ e: market, x: 1080, y: 760, r: 110 });

  world.entities.filter(e => e.kind === "peer").forEach((e, i) => put({ e, x: 1300, y: -300 + i * 220, r: 90 }));

  return { placed, links, bounds, spawn: { x: 0, y: 320 }, edgeY };
}

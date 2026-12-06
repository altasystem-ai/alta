// The universe contract: what a universe folder (universes/<id>/) must provide, and how the core reads it.
// A universe gives words, colours, texts and a renderer. It never changes the state, the quests or the rules.

import type { Layout, Placed } from "../layout/layout";
import { AGENT_ROLES, ENTITY_KINDS, type AgentRole, type EntityKind, type WorldState } from "../worldmodel/types";

export interface Term { label: string; gloss?: string }

export interface UniverseManifest {
  id: string;
  /** Position in the switcher; the lowest opens first. */
  order: number;
  name: string;
  tagline: string;
  version: string;
  languages: string[];
  fonts: { display: string; body: string };
  /** Words that only this universe uses. The core, the content and the client must never contain them (tested). */
  distinctive: string[];
}

export interface Vocabulary {
  kinds: Record<EntityKind, Term>;
  roles: Record<AgentRole, Term & { creature: string }>;
  /** Name of the player's avatar when it has no name yet, and of a level and of xp. */
  avatar: Term;
  level: Term;
  xp: Term;
  /** The edge of the world where devices and accounts sit, and the whole world. */
  edge: Term;
  world: Term;
}

export type Palette = Record<"bg" | "bg2" | "ink" | "muted" | "accent" | "ok" | "warn" | "bad" | "mock" | "panel" | "panelInk" | "line", string>;

export type Copy = Record<string, string | string[]>;

export interface Camera { x: number; y: number; w: number; h: number; zoom: number }

export interface Draw {
  ctx: CanvasRenderingContext2D;
  /** Seconds since start. */
  t: number;
  palette: Palette;
}

export interface Renderer {
  /** Draws the ground of the world, in world coordinates (the camera transform is already applied). */
  background(d: Draw, cam: Camera, layout: Layout, world: WorldState): void;
  link(d: Draw, a: Placed, b: Placed, kind: "flow" | "cycle" | "control"): void;
  /** Draws one entity at (p.x, p.y). `pulse` is 0..1, the phase of its rhythm for automations. */
  entity(d: Draw, p: Placed, focus: boolean, pulse: number): void;
  avatar(d: Draw, x: number, y: number, facing: number, moving: boolean): void;
  /** Optional layer above everything (light, fog, particles), in world coordinates. */
  foreground?(d: Draw, cam: Camera, layout: Layout): void;
}

export interface Universe {
  manifest: UniverseManifest;
  vocabulary: Vocabulary;
  palette: Palette;
  copy: Record<string, Copy>;
  renderer: Renderer;
  /** Optional stylesheet for the interface, applied only while the universe is active. */
  skin?: string;
  /** Optional guided onboarding of this world (alta.onboarding/0.1, see core/onboarding). */
  onboarding?: unknown;
  /** Optional scenes of this world (alta.cinematics/0.1, see core/cinematics). */
  cinematics?: unknown;
}

export class UniverseError extends Error {}

const PALETTE_KEYS = ["bg", "bg2", "ink", "muted", "accent", "ok", "warn", "bad", "mock", "panel", "panelInk", "line"];

/** Checks a universe against the contract; returns the list of problems (empty when it holds). */
export function checkUniverse(u: Universe): string[] {
  const p: string[] = [];
  const m = u.manifest;
  if (!m || !/^[a-z][a-z0-9-]{1,31}$/.test(m.id ?? "")) p.push("manifest.id missing or malformed");
  if (!m?.name) p.push("manifest.name missing");
  if (!Array.isArray(m?.distinctive) || !m.distinctive.length) p.push("manifest.distinctive must list the universe's own words");
  for (const k of ENTITY_KINDS) if (!u.vocabulary?.kinds?.[k]?.label) p.push(`vocabulary.kinds.${k} missing`);
  for (const r of AGENT_ROLES) {
    if (!u.vocabulary?.roles?.[r]?.label) p.push(`vocabulary.roles.${r} missing`);
    if (!u.vocabulary?.roles?.[r]?.creature) p.push(`vocabulary.roles.${r}.creature missing`);
  }
  for (const k of ["avatar", "level", "xp", "edge", "world"] as const) if (!u.vocabulary?.[k]?.label) p.push(`vocabulary.${k} missing`);
  for (const k of PALETTE_KEYS) if (!/^#[0-9a-fA-F]{6}$/.test((u.palette as any)?.[k] ?? "")) p.push(`palette.${k} must be #rrggbb`);
  for (const lang of m?.languages ?? []) if (!u.copy?.[lang]) p.push(`copy/${lang}.json missing`);
  for (const f of ["background", "link", "entity", "avatar"] as const) if (typeof (u.renderer as any)?.[f] !== "function") p.push(`renderer.${f} missing`);
  return p;
}

/** A text of the active universe, else the neutral text, else the key itself (visible, so a gap is never hidden). */
export function text(key: string, universe: Copy | undefined, neutral: Copy, vars: Record<string, string> = {}): string {
  const raw = universe?.[key] ?? neutral[key] ?? key;
  const s = Array.isArray(raw) ? raw.join("\n") : raw;
  return s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? `{${k}}`);
}

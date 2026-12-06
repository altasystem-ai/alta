// The universe pack (alta.universe/0.1, PLAN-V2 §2.4): a whole world as data, never code. A generated world (the
// world creator, lot W) or a store item gives words, colours, texts, a guide, scenes and an art direction; one
// parametric renderer (universes/_kit/parametric.ts, lot W) draws it. No TypeScript, no CSS, no address in a pack.

import type { AgentRole, EntityKind } from "../worldmodel/types";
import { AGENT_ROLES, ENTITY_KINDS } from "../worldmodel/types";
import { checkUniverse, type Copy, type Palette, type Renderer, type Universe, type UniverseManifest, type Vocabulary } from "./contract";
import { checkOnboarding, type Onboarding } from "../onboarding/onboarding";
import { checkCinematics, type Cinematics } from "../cinematics/cinematics";

export type Fill = keyof Palette | `#${string}`;
export const GLYPH_SHAPES = ["orb", "ring", "poly", "star", "crystal", "blob", "spire", "shell", "leaf", "flame", "drop", "gear"] as const;
export interface Glyph {
  shape: (typeof GLYPH_SHAPES)[number];
  size: number;                          // 8 to 120
  fill: Fill; stroke?: Fill; sides?: number /* 3 to 12 */; glow?: number /* 0 to 1 */;
  spin?: number; wobble?: number;        // -1 to 1
  layers?: Glyph[];                      // at most 3, one level
}
export const GROUND_STYLES = ["void", "gradient", "bands", "grid", "noise"] as const;
export const PARTICLES = ["dot", "streak", "flake", "bubble", "leaf", "ember"] as const;
export const LINK_STYLES = ["line", "dash", "dots", "wave"] as const;
export interface ArtDirection {
  schema: "alta.art/0.1";
  ground: { style: (typeof GROUND_STYLES)[number]; colors: Fill[];
            particles?: { shape: (typeof PARTICLES)[number]; count: number; drift: [number, number]; twinkle?: boolean } };
  core: Glyph; avatar: Glyph;
  agents: Record<Exclude<AgentRole, "daemon">, Glyph>;
  kinds: Record<Exclude<EntityKind, "core" | "agent">, Glyph>;
  links: Record<"flow" | "cycle" | "control", { style: (typeof LINK_STYLES)[number]; width: number; color: Fill }>;
  light?: { vignette?: number; fog?: number };
}
export const FONTS = ["grotesk", "serif", "mono", "rounded"] as const;
export interface SkinTokens { radius: number; border: number; panelAlpha: number; font: (typeof FONTS)[number]; caps?: boolean }

export interface UniversePack {
  schema: "alta.universe/0.1";
  manifest: UniverseManifest & { generated?: { by: string; at: string; forge: string; promptSha256: string } };
  vocabulary: Vocabulary;
  palette: Palette;
  copy: { en: Copy; fr?: Copy };
  art: ArtDirection;
  skin?: SkinTokens;
  onboarding: Onboarding;
  cinematics?: Cinematics;
}

export const MAX_PACK_BYTES = 256 * 1024;
/** Strings a pack may never hold: no address, no markup, no stylesheet call. */
const FORBIDDEN = [/http/i, /url\(/i, /</, /javascript:/i];
const FONT_FAMILIES: Record<(typeof FONTS)[number], string> = {
  grotesk: "ui-sans-serif, system-ui, sans-serif", serif: "ui-serif, Georgia, serif", mono: "ui-monospace, Menlo, monospace", rounded: "ui-rounded, system-ui, sans-serif",
};

const inRange = (n: unknown, a: number, b: number) => typeof n === "number" && Number.isFinite(n) && n >= a && n <= b;
const PALETTE_KEYS = ["bg", "bg2", "ink", "muted", "accent", "ok", "warn", "bad", "mock", "panel", "panelInk", "line"];
const fillOk = (f: unknown) => typeof f === "string" && (PALETTE_KEYS.includes(f) || /^#[0-9a-fA-F]{6}$/.test(f));

function checkGlyph(at: string, g: Glyph | undefined, p: string[], depth = 0) {
  if (!g || typeof g !== "object") { p.push(`${at}: glyph missing`); return; }
  if (!GLYPH_SHAPES.includes(g.shape)) p.push(`${at}.shape unknown`);
  if (!inRange(g.size, 8, 120)) p.push(`${at}.size 8 to 120`);
  if (!fillOk(g.fill)) p.push(`${at}.fill must be a palette key or #rrggbb`);
  if (g.stroke !== undefined && !fillOk(g.stroke)) p.push(`${at}.stroke must be a palette key or #rrggbb`);
  if (g.sides !== undefined && !(Number.isInteger(g.sides) && inRange(g.sides, 3, 12))) p.push(`${at}.sides 3 to 12`);
  if (g.glow !== undefined && !inRange(g.glow, 0, 1)) p.push(`${at}.glow 0 to 1`);
  for (const k of ["spin", "wobble"] as const) if (g[k] !== undefined && !inRange(g[k], -1, 1)) p.push(`${at}.${k} -1 to 1`);
  if (g.layers !== undefined) {
    if (depth > 0) p.push(`${at}.layers: one level only`);
    else if (!Array.isArray(g.layers) || g.layers.length > 3) p.push(`${at}.layers: at most 3`);
    else g.layers.forEach((l, i) => checkGlyph(`${at}.layers.${i}`, l, p, 1));
  }
}

/** Problems of an art direction (empty = drawable). */
export function checkArt(a: ArtDirection | undefined): string[] {
  const p: string[] = [];
  if (!a || a.schema !== "alta.art/0.1") return ["art.schema must be alta.art/0.1"];
  if (!GROUND_STYLES.includes(a.ground?.style)) p.push("art.ground.style unknown");
  if (!Array.isArray(a.ground?.colors) || !a.ground.colors.length || a.ground.colors.length > 6 || !a.ground.colors.every(fillOk)) p.push("art.ground.colors: 1 to 6 fills");
  const pt = a.ground?.particles;
  if (pt && (!PARTICLES.includes(pt.shape) || !(Number.isInteger(pt.count) && inRange(pt.count, 0, 1500)) || !Array.isArray(pt.drift) || pt.drift.length !== 2 || !pt.drift.every(d => inRange(d, -50, 50)))) p.push("art.ground.particles malformed");
  checkGlyph("art.core", a.core, p);
  checkGlyph("art.avatar", a.avatar, p);
  for (const r of AGENT_ROLES) if (r !== "daemon") checkGlyph(`art.agents.${r}`, a.agents?.[r as Exclude<AgentRole, "daemon">], p);
  for (const k of ENTITY_KINDS) if (k !== "core" && k !== "agent") checkGlyph(`art.kinds.${k}`, a.kinds?.[k as Exclude<EntityKind, "core" | "agent">], p);
  for (const l of ["flow", "cycle", "control"] as const) {
    const x = a.links?.[l];
    if (!x || !LINK_STYLES.includes(x.style) || !inRange(x.width, 0.5, 8) || !fillOk(x.color)) p.push(`art.links.${l} malformed`);
  }
  if (a.light && ((a.light.vignette !== undefined && !inRange(a.light.vignette, 0, 1)) || (a.light.fog !== undefined && !inRange(a.light.fog, 0, 1)))) p.push("art.light: 0 to 1");
  return p;
}

/** Every string of a value, with its path. */
function strings(v: unknown, at = ""): [string, string][] {
  if (typeof v === "string") return [[at, v]];
  if (Array.isArray(v)) return v.flatMap((x, i) => strings(x, `${at}[${i}]`));
  if (v && typeof v === "object") return Object.entries(v).flatMap(([k, x]) => [...strings(k, `${at}.<key>`), ...strings(x, at ? `${at}.${k}` : k)]);
  return [];
}

/** Lower-case words of a text (letters and digits, accents kept). */
export const words = (s: string) => s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/**
 * Problems of a pack (empty = it can be loaded). `env.questUids`: the game's quests; `env.neutralTokens`: every word
 * of the neutral layers (core/, content/, client/): a distinctive word of the pack must not be one of them;
 * `env.otherNames`: names and ids of the universes already there; `env.denylist`: refused names (games, studios,
 * characters).
 */
export function checkPack(pk: unknown, env: { questUids: Set<string>; neutralTokens: Set<string>; otherNames: string[]; denylist: string[] }): string[] {
  const o = pk as UniversePack;
  const p: string[] = [];
  if (!o || typeof o !== "object") return ["not an object"];
  if (o.schema !== "alta.universe/0.1") p.push("schema must be alta.universe/0.1");
  const size = new TextEncoder().encode(JSON.stringify(o)).length;
  if (size > MAX_PACK_BYTES) p.push(`pack larger than ${MAX_PACK_BYTES} bytes`);
  for (const [at, s] of strings(o)) if (FORBIDDEN.some(re => re.test(s))) p.push(`${at}: no address, markup or url() in a pack`);
  const m = o.manifest;
  if (!m) return [...p, "manifest missing"];
  // The contract a hand-written universe holds, with a stand-in renderer.
  const stub = { background() {}, link() {}, entity() {}, avatar() {} };
  p.push(...checkUniverse({ manifest: m, vocabulary: o.vocabulary, palette: o.palette, copy: o.copy as Record<string, Copy>, renderer: stub } as Universe));
  if (!o.copy?.en) p.push("copy.en missing");
  p.push(...checkArt(o.art));
  if (o.skin && (!inRange(o.skin.radius, 0, 24) || !inRange(o.skin.border, 0, 3) || !inRange(o.skin.panelAlpha, 0, 1) || !FONTS.includes(o.skin.font))) p.push("skin malformed");
  for (const f of [m.fonts?.display, m.fonts?.body]) if (!(FONTS as readonly string[]).includes(f as string)) p.push("manifest.fonts: display and body are one of grotesk, serif, mono, rounded (no downloaded font)");
  // Purity: the world's own words are its own.
  const own = [...(m.distinctive ?? []), m.name].filter(Boolean).map(w => w.toLowerCase());
  if ((m.distinctive ?? []).length < 4) p.push("manifest.distinctive: at least 4 words of its own");
  for (const w of own) for (const t of words(w)) if (env.neutralTokens.has(t)) p.push(`"${w}" is a neutral word: a universe word must not appear in core, content or client`);
  const lower = (s: string) => s.toLowerCase();
  if (env.otherNames.map(lower).includes(lower(m.id ?? "")) || env.otherNames.map(lower).includes(lower(m.name ?? ""))) p.push("id or name already used by another universe");
  const all = strings(o).map(([, s]) => lower(s)).join("\n");
  for (const d of env.denylist) if (d && new RegExp(`(^|[^\\p{L}\\p{N}])${d.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^\\p{L}\\p{N}])`, "u").test(all)) p.push(`refused name: ${d}`);
  // The guide and the scenes: the same beats and quests as the neutral guide, only the texts change.
  const scenes = new Set(Object.keys(o.cinematics?.scenes ?? {}));
  p.push(...checkOnboarding(o.onboarding, env.questUids, o.cinematics ? scenes : undefined).map(x => `onboarding: ${x}`));
  if (o.cinematics) p.push(...checkCinematics(o.cinematics, env.questUids, ENTITY_KINDS).map(x => `cinematics: ${x}`));
  return p;
}

/** A pack as a universe: its art is drawn by the renderer the caller makes (the parametric renderer of lot W). */
export function universeFromPack(pk: UniversePack, makeRenderer: (art: ArtDirection) => Renderer): Universe {
  const family = (f: string) => FONT_FAMILIES[f as (typeof FONTS)[number]] ?? FONT_FAMILIES.grotesk;
  return {
    manifest: { ...pk.manifest, fonts: { display: family(pk.manifest.fonts.display), body: family(pk.manifest.fonts.body) } }, vocabulary: pk.vocabulary, palette: pk.palette, copy: pk.copy as Record<string, Copy>,
    renderer: makeRenderer(pk.art), onboarding: pk.onboarding, cinematics: pk.cinematics,
  };
}

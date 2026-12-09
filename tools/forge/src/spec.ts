// The world spec: what the forge asks for (from the Claude API, or from the offline fake) before it assembles a
// universe pack. Data only: names, words, colours, shapes and lines of text. The forge never asks for, takes or
// writes code; the pack is drawn by the parametric renderer (universes/_kit/parametric.ts).

import type { ArtDirection, Glyph } from "../../../packages/sdk/src/world/index";
import { AGENT_ROLES, ENTITY_KINDS, FONTS, GLYPH_SHAPES, GROUND_STYLES, LINK_STYLES, PARTICLES } from "../../../packages/sdk/src/world/index";

export interface Bi { en: string; fr: string }
/** A word of the world, in English, with its French form (shown when the game is in French). */
export interface Term { label: string; gloss?: string; fr?: { label: string; gloss?: string } }
export type Font = (typeof FONTS)[number];
export const PALETTE_KEYS = ["bg", "bg2", "ink", "muted", "accent", "ok", "warn", "bad", "mock", "panel", "panelInk", "line"] as const;
/** The marketing axes a variant of the guide can be made for (examples/axes, PLAN-V4 §2.3). */
export const AXES = ["agent", "cockpit", "fleet", "open", "play", "store"] as const;
export type Axis = (typeof AXES)[number];

export interface WorldSpec {
  name: string;
  tagline: Bi;
  /** Words that belong to this world only (4 to 10). */
  distinctive: string[];
  fonts: { display: Font; body: Font };
  palette: Record<(typeof PALETTE_KEYS)[number], string>;
  kinds: Record<(typeof ENTITY_KINDS)[number], Term>;
  roles: Record<(typeof AGENT_ROLES)[number], Term & { creature: string; fr?: { label: string; gloss?: string; creature?: string } }>;
  avatar: Term; level: Term; xp: Term; edge: Term; world: Term;
  /** Three lines read when the world opens, and one line per quest giver. */
  intro: Bi[];
  givers: Record<(typeof AGENT_ROLES)[number], Bi>;
  /** The guide's voice: its first lines, the line when the main agent wakes, its last lines. */
  hello: Bi[];
  awake: Bi;
  farewell: Bi[];
  /** The trailer: two cards, three lines (by agent), two recap lines. */
  trailer: { cards: Bi[]; lines: { who: (typeof AGENT_ROLES)[number]; text: Bi }[]; recap: Bi[] };
  art: ArtDirection;
  /** First lines of the guide for each axis asked for. */
  axes?: Partial<Record<Axis, Bi[]>>;
}

const HEX = /^#[0-9a-fA-F]{6}$/;
const str = (x: unknown, max = 400): string | undefined => (typeof x === "string" && x.trim() && x.length <= max ? x.trim() : undefined);
const bi = (x: unknown, d: Bi, max = 300): Bi => {
  const o = x as Partial<Bi> | undefined;
  return { en: str(o?.en, max) ?? d.en, fr: str(o?.fr, max) ?? d.fr };
};
const bis = (x: unknown, d: Bi[], min: number, max: number): Bi[] => {
  if (!Array.isArray(x) || x.length < min) return d;
  return x.slice(0, max).map((v, i) => bi(v, d[i % d.length]));
};
const term = (x: unknown, d: Term): Term => {
  const o = x as Partial<Term> | undefined;
  const own = str(o?.label, 60);
  const label = own ?? d.label, gloss = str(o?.gloss, 160) ?? d.gloss;
  // The French form: the answer's own; else, when the answer named the word, that name (never the offline world's
  // French word for another name); else the offline one.
  const frLabel = str(o?.fr?.label, 60) ?? (own ? own : d.fr?.label);
  const frGloss = str(o?.fr?.gloss, 160) ?? (own ? undefined : d.fr?.gloss);
  const t: Term = gloss ? { label, gloss } : { label };
  if (frLabel) t.fr = frGloss ? { label: frLabel, gloss: frGloss } : { label: frLabel };
  return t;
};
const num = (x: unknown, a: number, b: number, d: number | undefined) => (typeof x === "number" && Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : d);
const fill = (x: unknown, d: string) => (typeof x === "string" && (HEX.test(x) || (PALETTE_KEYS as readonly string[]).includes(x)) ? x : d);

function glyph(x: unknown, d: Glyph, depth = 0): Glyph {
  const o = (x ?? {}) as Partial<Glyph>;
  const g: Glyph = {
    shape: (GLYPH_SHAPES as readonly string[]).includes(o.shape as string) ? o.shape! : d.shape,
    size: num(o.size, 8, 120, d.size)!,
    fill: fill(o.fill, d.fill as string) as Glyph["fill"],
  };
  const stroke = o.stroke !== undefined ? fill(o.stroke, "") : (d.stroke as string | undefined);
  if (stroke) g.stroke = stroke as Glyph["fill"];
  const sides = o.sides !== undefined ? Math.round(num(o.sides, 3, 12, 6)!) : d.sides;
  if (sides !== undefined) g.sides = sides;
  for (const k of ["glow"] as const) { const v = num(o[k], 0, 1, d[k]); if (v !== undefined) g[k] = v; }
  for (const k of ["spin", "wobble"] as const) { const v = num(o[k], -1, 1, d[k]); if (v !== undefined) g[k] = v; }
  const layers = Array.isArray(o.layers) ? o.layers : d.layers;
  if (depth === 0 && layers?.length) g.layers = layers.slice(0, 3).map((l, i) => glyph(l, d.layers?.[i] ?? { ...d, layers: undefined }, 1));
  return g;
}

function art(x: unknown, d: ArtDirection): ArtDirection {
  const o = (x ?? {}) as Partial<ArtDirection>;
  const gr = (o.ground ?? {}) as Partial<ArtDirection["ground"]>;
  const colors = Array.isArray(gr.colors) && gr.colors.length ? gr.colors.slice(0, 6).map((c, i) => fill(c, d.ground.colors[i % d.ground.colors.length] as string)) : d.ground.colors;
  const pt = gr.particles as ArtDirection["ground"]["particles"] | undefined;
  const dp = d.ground.particles;
  const particles = pt && dp ? {
    shape: (PARTICLES as readonly string[]).includes(pt.shape) ? pt.shape : dp.shape,
    count: Math.round(num(pt.count, 0, 1500, dp.count)!),
    drift: [num(pt.drift?.[0], -50, 50, dp.drift[0])!, num(pt.drift?.[1], -50, 50, dp.drift[1])!] as [number, number],
    twinkle: typeof pt.twinkle === "boolean" ? pt.twinkle : dp.twinkle,
  } : dp;
  const links = Object.fromEntries((["flow", "cycle", "control"] as const).map(k => {
    const l = (o.links?.[k] ?? {}) as Partial<ArtDirection["links"]["flow"]>, dl = d.links[k];
    return [k, { style: (LINK_STYLES as readonly string[]).includes(l.style as string) ? l.style! : dl.style, width: num(l.width, 0.5, 8, dl.width)!, color: fill(l.color, dl.color as string) }];
  })) as ArtDirection["links"];
  const out: ArtDirection = {
    schema: "alta.art/0.1",
    ground: { style: (GROUND_STYLES as readonly string[]).includes(gr.style as string) ? gr.style! : d.ground.style, colors: colors as ArtDirection["ground"]["colors"], ...(particles ? { particles } : {}) },
    core: glyph(o.core, d.core), avatar: glyph(o.avatar, d.avatar),
    agents: Object.fromEntries((["architect", "operator", "reviewer", "guardian"] as const).map(r => [r, glyph(o.agents?.[r], d.agents[r])])) as ArtDirection["agents"],
    kinds: Object.fromEntries(Object.keys(d.kinds).map(k => [k, glyph((o.kinds as Record<string, unknown> | undefined)?.[k], (d.kinds as Record<string, Glyph>)[k])])) as ArtDirection["kinds"],
    links,
  };
  const vig = num(o.light?.vignette, 0, 1, d.light?.vignette), fog = num(o.light?.fog, 0, 1, d.light?.fog);
  if (vig !== undefined || fog !== undefined) out.light = { ...(vig !== undefined ? { vignette: vig } : {}), ...(fog !== undefined ? { fog } : {}) };
  return out;
}

/**
 * A spec made whole and safe: every field of `raw` that holds is kept, every other one comes from `base` (the
 * offline spec of the same description). Strings are cut, numbers clamped, unknown fields dropped.
 */
export function normalizeSpec(raw: unknown, base: WorldSpec, axes: readonly Axis[] = []): WorldSpec {
  const o = (raw ?? {}) as Partial<WorldSpec>;
  const words = Array.isArray(o.distinctive) ? o.distinctive.map(w => str(w, 24)).filter((w): w is string => !!w && /^[\p{L}][\p{L}'-]*$/u.test(w)).slice(0, 10) : [];
  const fonts = (f: unknown, d: Font) => ((FONTS as readonly string[]).includes(f as string) ? (f as Font) : d);
  const spec: WorldSpec = {
    name: str(o.name, 32)?.replace(/[^\p{L}\p{N} '-]/gu, "").trim() || base.name,
    tagline: bi(o.tagline, base.tagline, 120),
    distinctive: words.length >= 4 ? words : base.distinctive,
    fonts: { display: fonts(o.fonts?.display, base.fonts.display), body: fonts(o.fonts?.body, base.fonts.body) },
    palette: Object.fromEntries(PALETTE_KEYS.map(k => [k, typeof o.palette?.[k] === "string" && HEX.test(o.palette[k]) ? o.palette[k] : base.palette[k]])) as WorldSpec["palette"],
    kinds: Object.fromEntries(ENTITY_KINDS.map(k => [k, term(o.kinds?.[k], base.kinds[k])])) as WorldSpec["kinds"],
    roles: Object.fromEntries(AGENT_ROLES.map(r => {
      const x = o.roles?.[r] as Partial<Term & { creature: string }> | undefined;
      const t = term(x, base.roles[r]) as WorldSpec["roles"][typeof r];
      t.creature = str(x?.creature, 40) ?? base.roles[r].creature;
      const fc = str((x?.fr as { creature?: unknown } | undefined)?.creature, 40) ?? (str(x?.creature, 40) ?? base.roles[r].fr?.creature);
      if (t.fr && fc) t.fr = { ...t.fr, creature: fc };
      return [r, t];
    })) as WorldSpec["roles"],
    avatar: term(o.avatar, base.avatar), level: term(o.level, base.level), xp: term(o.xp, base.xp), edge: term(o.edge, base.edge), world: term(o.world, base.world),
    intro: bis(o.intro, base.intro, 2, 4),
    givers: Object.fromEntries(AGENT_ROLES.map(r => [r, bi(o.givers?.[r], base.givers[r])])) as WorldSpec["givers"],
    hello: bis(o.hello, base.hello, 2, 4),
    awake: bi(o.awake, base.awake),
    farewell: bis(o.farewell, base.farewell, 1, 3),
    trailer: {
      cards: bis(o.trailer?.cards, base.trailer.cards, 2, 3),
      lines: Array.isArray(o.trailer?.lines) && o.trailer!.lines.length >= 2
        ? o.trailer!.lines.slice(0, 4).map((l, i) => ({ who: (AGENT_ROLES as readonly string[]).includes(l?.who) ? l.who : base.trailer.lines[i % base.trailer.lines.length].who, text: bi(l?.text, base.trailer.lines[i % base.trailer.lines.length].text) }))
        : base.trailer.lines,
      recap: bis(o.trailer?.recap, base.trailer.recap, 1, 3),
    },
    art: art(o.art, base.art),
  };
  if (axes.length) spec.axes = Object.fromEntries(axes.map(a => [a, bis(o.axes?.[a], base.axes?.[a] ?? spec.hello, 1, 4)]));
  return spec;
}

const BI = { type: "object", additionalProperties: false, required: ["en", "fr"], properties: { en: { type: "string" }, fr: { type: "string" } } };
const FR_TERM = { type: "object", additionalProperties: false, required: ["label", "gloss"], properties: { label: { type: "string" }, gloss: { type: "string" } } };
const TERM = { type: "object", additionalProperties: false, required: ["label", "gloss", "fr"], properties: { label: { type: "string" }, gloss: { type: "string" }, fr: FR_TERM } };
const GLYPH = {
  type: "object", additionalProperties: false, required: ["shape", "size", "fill"],
  properties: { shape: { type: "string", enum: [...GLYPH_SHAPES] }, size: { type: "number" }, fill: { type: "string" }, stroke: { type: "string" }, sides: { type: "integer" }, glow: { type: "number" }, spin: { type: "number" }, wobble: { type: "number" } },
};
const obj = (keys: readonly string[], v: unknown) => ({ type: "object", additionalProperties: false, required: [...keys], properties: Object.fromEntries(keys.map(k => [k, v])) });

/** The JSON Schema the Claude API answers in (structured output). Loose where `normalizeSpec` repairs. */
export function specSchema(axes: readonly Axis[] = []) {
  const props: Record<string, unknown> = {
    name: { type: "string" }, tagline: BI, distinctive: { type: "array", items: { type: "string" } },
    fonts: obj(["display", "body"], { type: "string", enum: [...FONTS] }),
    palette: obj(PALETTE_KEYS, { type: "string" }),
    kinds: obj(ENTITY_KINDS, TERM),
    roles: obj(AGENT_ROLES, { type: "object", additionalProperties: false, required: ["label", "gloss", "creature", "fr"], properties: { label: { type: "string" }, gloss: { type: "string" }, creature: { type: "string" }, fr: { ...FR_TERM, required: ["label", "gloss", "creature"], properties: { ...FR_TERM.properties, creature: { type: "string" } } } } }),
    avatar: TERM, level: TERM, xp: TERM, edge: TERM, world: TERM,
    intro: { type: "array", items: BI }, givers: obj(AGENT_ROLES, BI), hello: { type: "array", items: BI }, awake: BI, farewell: { type: "array", items: BI },
    trailer: {
      type: "object", additionalProperties: false, required: ["cards", "lines", "recap"],
      properties: { cards: { type: "array", items: BI }, recap: { type: "array", items: BI }, lines: { type: "array", items: { type: "object", additionalProperties: false, required: ["who", "text"], properties: { who: { type: "string", enum: [...AGENT_ROLES] }, text: BI } } } },
    },
    art: {
      type: "object", additionalProperties: false, required: ["ground", "core", "avatar", "agents", "kinds", "links"],
      properties: {
        ground: {
          type: "object", additionalProperties: false, required: ["style", "colors", "particles"],
          properties: {
            style: { type: "string", enum: [...GROUND_STYLES] }, colors: { type: "array", items: { type: "string" } },
            particles: { type: "object", additionalProperties: false, required: ["shape", "count", "drift", "twinkle"], properties: { shape: { type: "string", enum: [...PARTICLES] }, count: { type: "integer" }, drift: { type: "array", items: { type: "number" } }, twinkle: { type: "boolean" } } },
          },
        },
        core: GLYPH, avatar: GLYPH,
        agents: obj(["architect", "operator", "reviewer", "guardian"], GLYPH),
        kinds: obj(ENTITY_KINDS.filter(k => k !== "core" && k !== "agent"), GLYPH),
        links: obj(["flow", "cycle", "control"], { type: "object", additionalProperties: false, required: ["style", "width", "color"], properties: { style: { type: "string", enum: [...LINK_STYLES] }, width: { type: "number" }, color: { type: "string" } } }),
        light: { type: "object", additionalProperties: false, required: ["vignette", "fog"], properties: { vignette: { type: "number" }, fog: { type: "number" } } },
      },
    },
  };
  if (axes.length) props.axes = obj(axes, { type: "array", items: BI });
  return { type: "object", additionalProperties: false, required: Object.keys(props), properties: props };
}

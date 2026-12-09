// From a world spec to a universe pack (alta.universe/0.1), by the SDK: the skeleton comes from `scaffold("universe")`
// (the same one `alta world new universe` writes), then every field is filled from the spec. The guide and the scenes keep
// the beats, quests and scenes of the neutral ones (content/onboarding.json, content/cinematics.json): only the
// texts change. Variants of the guide, one per axis asked for, are made the same way. Data only, never code.

import { scaffold, type UniversePack, type Text } from "../../../packages/sdk/src/world/index";
import neutralGuide from "../../../content/onboarding.json";
import neutralScenes from "../../../content/cinematics.json";
import type { Axis, Bi, Term, WorldSpec } from "./spec";

export const FORGE_VERSION = "0.1.0";

const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const asText = (b: Bi): Text => ({ en: b.en, fr: b.fr });

/** The manifest id of a name: lower case, letters and digits (accents dropped), 2 to 32 characters. */
export function idOf(name: string): string {
  const s = name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const id = /^[a-z]/.test(s) ? s : `w-${s}`;
  return (id.length < 2 ? `${id}-world` : id).slice(0, 32).replace(/-+$/, "");
}

/** The guide of the world: the neutral beats, in the world's voice. */
function guideOf(spec: WorldSpec): any {
  const g = clone(neutralGuide) as any;
  for (const b of g.beats ?? []) {
    if (b.id === "hello" && b.kind === "say") b.say = spec.hello.map(asText);
    if (b.kind === "quest" && b.quest === "core.wake") b.done = asText(spec.awake);
    if (b.id === "next" && b.kind === "say") b.say = spec.farewell.map(asText);
  }
  return g;
}

/** The scenes of the world: the neutral scenes, with the world's own trailer. */
function scenesOf(spec: WorldSpec): any {
  const c = clone(neutralScenes) as any;
  const id = c.trailer ?? "trailer";
  c.trailer = id;
  const [card1, card2] = spec.trailer.cards;
  c.scenes[id] = {
    title: { en: spec.name, fr: spec.name },
    recap: spec.trailer.recap.map(asText),
    shots: [
      { kind: "fx", dur: 1, name: "letterbox" },
      { kind: "card", dur: 3.5, title: asText(card1) },
      { kind: "pan", dur: 4, to: "wide", zoom: 0.7 },
      ...spec.trailer.lines.map((l, i) => [
        { kind: "pan", dur: 3, to: i === 0 ? "centre" : "centre", zoom: 1 + i * 0.15 },
        { kind: "line", dur: 4.5, who: l.who, text: asText(l.text) },
      ]).flat(),
      { kind: "fx", dur: 1.2, name: "rings" },
      { kind: "card", dur: 3.5, title: asText(card2 ?? card1), text: asText(spec.tagline) },
    ],
  };
  // The main agent's waking: its own last line.
  const wake = c.quests?.["core.wake"]?.outro;
  if (wake && c.scenes[wake]?.shots) c.scenes[wake].shots = [...c.scenes[wake].shots, { kind: "line", dur: 3.5, who: "daemon", text: asText(spec.awake) }];
  return c;
}

/** The variant of the guide for one axis: the world's guide, opened by the axis's lines, shortened where the axis wants it. */
export function variantOf(guide: any, axis: Axis, lines: Bi[]): any {
  const g = clone(guide);
  const hello = g.beats.find((b: any) => b.id === "hello");
  if (hello) hello.say = lines.map(asText);
  if (axis === "agent") g.beats = g.beats.filter((b: any) => b.kind !== "tour");         // short: no tour, straight to the agent
  if (axis === "cockpit") g.beats = g.beats.filter((b: any) => b.kind !== "tour" && !(b.kind === "quest" && b.quest === "core.wake"));
  if (axis === "fleet") {                                                                  // the team first
    const tour = g.beats.findIndex((b: any) => b.kind === "tour");
    const wake = g.beats.findIndex((b: any) => b.kind === "quest" && b.quest === "core.wake");
    if (tour > wake && wake >= 0) { const [t] = g.beats.splice(tour, 1); g.beats.splice(wake, 0, t); }
  }
  return g;
}

/** The words of the world in one language, as copy keys: vocab.kind.<k>, vocab.role.<r>, vocab.avatar, … (and .gloss). */
export function vocabCopy(spec: WorldSpec, lang: "en" | "fr"): Record<string, string> {
  const out: Record<string, string> = {};
  const put = (key: string, t: Term & { creature?: string; fr?: { label: string; gloss?: string; creature?: string } }) => {
    const w = lang === "fr" && t.fr ? t.fr : t;
    out[key] = w.label;
    if (w.gloss) out[`${key}.gloss`] = w.gloss;
    if (w.creature) out[`${key}.creature`] = w.creature;
  };
  for (const [k, t] of Object.entries(spec.kinds)) put(`vocab.kind.${k}`, t);
  for (const [r, t] of Object.entries(spec.roles)) put(`vocab.role.${r}`, t);
  for (const k of ["avatar", "level", "xp", "edge", "world"] as const) put(`vocab.${k}`, spec[k]);
  return out;
}

export interface Assembled { pack: UniversePack; variants: Partial<Record<Axis, unknown>> }

/** The pack of a spec. `meta` is written in manifest.generated (who made it, when, from which prompt digest). */
export function assemble(spec: WorldSpec, meta: { by: string; at: string; promptSha256: string; order?: number }): Assembled {
  const id = idOf(spec.name);
  // The SDK's skeleton: the same files `alta world new universe <id>` writes.
  const files = Object.fromEntries(scaffold("universe", { id }).map(f => [f.path, JSON.parse(f.content)]));
  const manifest = {
    ...files["universe.json"], id, order: meta.order ?? 50, name: spec.name, tagline: spec.tagline.en, version: "0.1.0",
    languages: ["en", "fr"], fonts: { display: spec.fonts.display, body: spec.fonts.body }, distinctive: spec.distinctive,
    generated: { by: meta.by, at: meta.at, forge: FORGE_VERSION, promptSha256: meta.promptSha256 },
  };
  // The vocabulary holds the English words (the contract's form); their French forms go in copy/fr as vocab.* keys.
  const en = <T extends Term>(t: T): Omit<T, "fr"> => { const { fr: _fr, ...rest } = t; return rest; };
  const vocabulary = {
    ...files["vocabulary.json"],
    kinds: Object.fromEntries(Object.entries(spec.kinds).map(([k, t]) => [k, en(t)])),
    roles: Object.fromEntries(Object.entries(spec.roles).map(([r, t]) => [r, en(t)])),
    avatar: en(spec.avatar), level: en(spec.level), xp: en(spec.xp), edge: en(spec.edge), world: en(spec.world),
  };
  const copy = (lang: "en" | "fr") => ({
    "ui.title": spec.name,
    tagline: spec.tagline[lang],
    intro: spec.intro.map(b => b[lang]),
    ...Object.fromEntries(Object.entries(spec.givers).map(([r, b]) => [`giver.${r}`, b[lang]])),
    ...vocabCopy(spec, lang),
  });
  const guide = guideOf(spec);
  const pack = {
    schema: "alta.universe/0.1",
    manifest, vocabulary, palette: spec.palette,
    copy: { en: copy("en"), fr: copy("fr") },
    art: spec.art,
    onboarding: guide,
    cinematics: scenesOf(spec),
  } as unknown as UniversePack;
  const variants: Partial<Record<Axis, unknown>> = {};
  for (const [axis, lines] of Object.entries(spec.axes ?? {}) as [Axis, Bi[]][]) variants[axis] = variantOf(guide, axis, lines);
  return { pack, variants };
}

// Contrast of the UI library's themes (docs/ui/DESIGN.md §6.1): 4.5:1 for text, 3:1 for marks, control outlines and
// the focus ring. `galaxy` is checked with each universe's palette and skin (as the game dresses it) and with its own
// fallbacks; `alta` in Jour and in Nuit.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { color, contrast, decls, over, type RGBA } from "./helpers/ui-css";

const ROOT = join(__dirname, "..");
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
const tokens = decls(read("packages/ui/styles/tokens.css"), s => s.startsWith(":where(:root"));
const galaxy = decls(read("packages/ui/styles/themes/galaxy.css"), s => s === '[data-aui-theme="galaxy"]');
const altaCss = read("packages/ui/styles/themes/alta.css");
const altaDay = decls(altaCss, s => s === '[data-aui-theme="alta"]');
const altaNight = decls(altaCss, s => s.startsWith('[data-aui-theme="alta"][data-aui-scheme="dark"]'));
const gameRoot = decls(read("client/styles/base.css"), s => s === ":root");

const UNIVERSES = readdirSync(join(ROOT, "universes")).filter(d => !d.startsWith("_"));
function universeScope(u: string): Record<string, string> {
  const palette = JSON.parse(read(`universes/${u}/palette.json`)) as Record<string, string>;
  const skin = decls(read(`universes/${u}/skin.css`), s => s === ":root");
  return { ...gameRoot, ...Object.fromEntries(Object.entries(palette).map(([k, v]) => [`--${k}`, v])), ...skin };
}

/** The pairs every theme must hold: [foreground, background, minimum, what]. */
const PAIRS: [string, string, number, string][] = [
  ["--aui-color-ink", "--aui-color-surface", 4.5, "text on a sheet"],
  ["--aui-color-ink", "--aui-color-canvas", 4.5, "text on the page"],
  ["--aui-color-ink-soft", "--aui-color-surface", 4.5, "secondary text"],
  ["--aui-color-muted", "--aui-color-surface", 4.5, "meta text, greyed reasons"],
  ["--aui-color-muted", "--aui-color-surface-2", 4.5, "a disabled action's words"],
  ["--aui-action-ink", "--aui-action-bg", 4.5, "the primary action"],
  ["--aui-chip-ink", "--aui-chip-bg", 4.5, "a chip"],
  ["--aui-color-bad", "--aui-color-surface", 4.5, "a failure sentence"],
  ["--aui-rail-ink", "--aui-rail-bg", 4.5, "text in the rail"],
  ["--aui-color-line-strong", "--aui-color-surface", 3, "a control's outline"],
  ["--aui-color-focus", "--aui-color-surface", 3, "the focus ring"],
  ...["unknown", "unsupported", "blocked", "needs-input", "planned", "running", "ready", "drifted", "repairing", "failed"]
    .map(c => [`--aui-condition-${c}`, "--aui-color-surface", 3, `the ${c} mark`] as [string, string, number, string]),
];

function check(scope: Record<string, string>): string[] {
  const canvas = over(color("var(--aui-color-canvas)", scope), [0, 0, 0, 1]);
  const solid = (v: string, under: RGBA = canvas) => over(color(`var(${v})`, scope), under);
  const bad: string[] = [];
  for (const [fg, bg, min, what] of PAIRS) {
    const b = solid(bg);
    // A translucent rail or surface is checked over the page, as it is drawn.
    const r = contrast(solid(fg, b), b);
    if (r < min) bad.push(`${what}: ${fg} on ${bg} = ${r.toFixed(2)} < ${min}`);
  }
  return bad;
}

describe("UI contrast", () => {
  it("the neutral defaults", () => expect(check(tokens)).toEqual([]));
  it("galaxy with its own fallbacks (outside the game)", () => expect(check({ ...tokens, ...galaxy })).toEqual([]));
  for (const u of UNIVERSES) it(`galaxy dressed by the universe ${u}`, () => expect(check({ ...universeScope(u), ...tokens, ...galaxy })).toEqual([]));
  it("alta, Jour", () => expect(check({ ...tokens, ...altaDay })).toEqual([]));
  it("alta, Nuit", () => expect(check({ ...tokens, ...altaDay, ...altaNight })).toEqual([]));
  it("the reader resolves what the themes write", () => {
    expect(color("color-mix(in srgb, #ffffff 50%, #000000)", {}).slice(0, 3).map(Math.round)).toEqual([128, 128, 128]);
    expect(color("var(--x, var(--y, #102030))", {})).toEqual([16, 32, 48, 1]);
    expect(Math.round(contrast([0, 0, 0, 1], [255, 255, 255, 1]))).toBe(21);
  });
});

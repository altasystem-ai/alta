// The tokens of the UI library (packages/ui/styles): every token a stylesheet reads exists; structure and motion use
// no colour, duration or radius literal; themes never set a duration (reduced motion would lose to them); the motion
// numbers of ui-core equal the CSS; the Tailwind files are generated from the tokens and the manifest, up to date.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MOTION, EASE } from "../packages/ui-core/src/motion";
import { decls } from "./helpers/ui-css";

const ROOT = join(__dirname, "..");
const css = (p: string) => readFileSync(join(ROOT, "packages/ui/styles", p), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const tokensCss = css("tokens.css");
const declared = new Set([...tokensCss.matchAll(/(--aui-[a-z0-9-]+)\s*:/g)].map(m => m[1]));
const COMPONENTS = readdirSync(join(ROOT, "packages/ui/styles/components")).filter(f => f.endsWith(".css")).map(f => `components/${f}`);
const FILES = ["base.css", "motion.css", "themes/galaxy.css", "themes/alta.css", ...COMPONENTS];

describe("UI tokens", () => {
  it("every --aui-* a stylesheet reads is declared in tokens.css", () => {
    const missing: string[] = [];
    for (const f of FILES) {
      // A component's own local variable (set in its file, or by its element, with a fallback) is not a token.
      const local = new Set([...css(f).matchAll(/(--aui-[a-z0-9-]+)\s*:/g)].map(m => m[1]));
      for (const m of css(f).matchAll(/var\((--aui-[a-z0-9-]+)(,)?/g)) if (!declared.has(m[1]) && !local.has(m[1]) && !m[2]) missing.push(`${f}: ${m[1]}`);
    }
    expect(missing).toEqual([]);
  });
  it("themes only set declared tokens, and never a duration", () => {
    for (const f of ["themes/galaxy.css", "themes/alta.css"]) {
      const set = [...css(f).matchAll(/(--aui-[a-z0-9-]+)\s*:/g)].map(m => m[1]);
      expect(set.filter(t => !declared.has(t)), f).toEqual([]);
      expect(set.filter(t => t.startsWith("--aui-dur-")), f).toEqual([]);
    }
  });
  it("structure and motion hold no colour, duration or radius literal", () => {
    for (const f of ["base.css", "motion.css", ...COMPONENTS]) {
      const text = css(f);
      expect(text.match(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(|(?<![-\w])(white|black|red|green|blue|gray|grey)(?![-\w])/gi) ?? [], `${f}: colours`).toEqual([]);
      const timing = [...text.matchAll(/(?:transition|animation)[a-z-]*\s*:([^;]+);/g)].map(m => m[1]).filter(v => /\b\d*\.?\d+m?s\b/.test(v));
      expect(timing, `${f}: durations`).toEqual([]);
      const radius = [...text.matchAll(/border-radius\s*:([^;]+);/g)].map(m => m[1]).filter(v => !/^\s*(var\(|0\s*$|inherit|50%)/.test(v));
      expect(radius, `${f}: radii`).toEqual([]);
    }
  });
  it("the motion numbers of ui-core are the CSS tokens", () => {
    const t = decls(readFileSync(join(ROOT, "packages/ui/styles/tokens.css"), "utf8"), s => s.startsWith(":where(:root"));
    for (const [k, ms] of Object.entries(MOTION)) expect(t[`--aui-dur-${k}`], k).toBe(`${ms}ms`);
    for (const [k, v] of Object.entries(EASE)) expect(t[`--aui-ease-${k}`]?.replace(/\s/g, ""), k).toBe(v.replace(/\s/g, ""));
  });
  it("the colour, type, space, radius, shadow and motion tokens have a Tailwind name; the files are up to date", async () => {
    // @ts-ignore: a plain .mjs script
    const gen = await import("../packages/ui/gen.mjs");
    for (const t of declared) if (/^--aui-(color|condition|font|text|space|radius|shadow|dur|ease)-/.test(t)) expect(gen.twName(t), t).toBeTruthy();
    expect(await gen.generate({ check: true })).toEqual([]);
    const v4 = readFileSync(join(ROOT, "packages/ui/styles/tailwind.css"), "utf8");
    expect(v4).toContain("--color-aui-accent: var(--aui-color-accent);");
    // Tailwind v4 reads a duration under --transition-duration-* only: `duration-aui-base` gives no CSS from another name.
    expect(v4).toContain("--transition-duration-aui-base: var(--aui-dur-base);");
    expect(v4).toContain('@custom-variant aui-condition-ready (&[data-condition="ready"], [data-condition="ready"] &);');
    expect(v4.startsWith("/* Generated")).toBe(true);
  });
  it("index.css imports every component stylesheet", () => {
    const index = css("index.css");
    for (const f of COMPONENTS) expect(index, f).toContain(`@import "./${f}";`);
  });
  it("all library CSS is in the aui layers", () => {
    for (const f of FILES) {
      const text = css(f).trim();
      // Outside @layer blocks there is nothing but whitespace.
      let depth = 0, outside = "";
      for (let i = 0; i < text.length; i++) {
        if (text.startsWith("@layer", i) && depth === 0) { const open = text.indexOf("{", i), semi = text.indexOf(";", i); if (semi !== -1 && semi < open) { i = semi; continue; } depth = 1; i = open; continue; }
        const c = text[i];
        if (depth) { if (c === "{") depth++; else if (c === "}") depth--; }
        else outside += c;
      }
      expect(outside.trim(), f).toBe("");
    }
  });
});

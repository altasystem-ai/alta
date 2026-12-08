// The contract of the UI library (docs/ui/DESIGN.md §2.5): the manifest is the public API, and the elements, the
// strings, the stylesheets and the Tailwind variants agree with it. A state a stylesheet names exists; a part it
// names is the component's; a string prefix a component reads has words in both languages; the closed lists of the
// flows are the manifest's lists; the chart conditions are the standard's.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MANIFEST, CONDITIONS } from "../packages/ui/src/manifest";
import { CONDITION_REASONS, CONDITION_STATES } from "../core/charts/conditions";
import { en, fr, REASONS, CONDITION_STATES as UI_STATES, CONDITION_WORDS, AGREEMENT_STATES, PLAN_CARD_STATES, PROGRESS_STATES, PROOF_STATES } from "../packages/ui-core/src/index";

const ROOT = join(__dirname, "..");
const UI = join(ROOT, "packages/ui");
const STYLE_DIR = join(UI, "styles/components");
const sheets = readdirSync(STYLE_DIR).filter(f => f.endsWith(".css")).map(f => readFileSync(join(STYLE_DIR, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, ""));
const register = readFileSync(join(UI, "src/register.ts"), "utf8");
/** Parts every component may carry from base.css (shared primitives). */
const SHARED_PARTS = ["action", "submit", "chip", "details-toggle", "log-toggle", "command"];

/** [component, attribute, value] for every `[data-aui="x"]…[data-<attr>="v"]` inside one selector. */
function uses(): { comp: string; attr: string; value: string; sel: string }[] {
  const out: { comp: string; attr: string; value: string; sel: string }[] = [];
  for (const css of sheets) for (const m of css.matchAll(/([^{}]+)\{[^{}]*\}/g)) {
    for (const sel of m[1].split(/,(?![^(]*\))/)) {
      const comps = [...sel.matchAll(/\[data-aui="([a-z-]+)"\]/g)].map(x => x[1]);
      if (new Set(comps).size !== 1) continue;
      for (const a of sel.matchAll(/\[data-(state|part)="([a-z0-9-]+)"\]/g)) out.push({ comp: comps[0], attr: a[1], value: a[2], sel: sel.trim() });
    }
  }
  return out;
}

describe("UI contract", () => {
  it("each entry: an alta- tag, its files exist, its element is registered", () => {
    for (const c of MANIFEST) {
      expect(c.tag).toBe(`alta-${c.name === "condition" ? "condition" : c.name}`);
      for (const f of c.files) expect(existsSync(join(UI, f)), `${c.name}: ${f}`).toBe(true);
      expect(register, c.tag).toContain(`["${c.tag}",`);
      for (const e of c.events) expect(e, c.name).toMatch(/^alta-[a-z-]+$/);
      expect(new Set(c.states).size, `${c.name}: states are unique`).toBe(c.states.length);
    }
  });
  it("the string prefixes a component reads have words, in English and in French", () => {
    for (const c of MANIFEST) for (const p of c.strings) {
      expect(Object.keys(en).some(k => k.startsWith(p)), `${c.name}: ${p}`).toBe(true);
      expect(Object.keys(fr).some(k => k.startsWith(p)), `${c.name}: ${p} (fr)`).toBe(true);
    }
  });
  it("the flows' closed lists are the manifest's", () => {
    const states = (n: string) => MANIFEST.find(c => c.name === n)?.states;
    expect(states("plan-card")).toEqual([...PLAN_CARD_STATES]);
    expect(states("agreement")).toEqual([...AGREEMENT_STATES]);
    expect(states("run-progress")).toEqual([...PROGRESS_STATES]);
    expect(states("proof-badge")).toEqual([...PROOF_STATES]);
    expect(states("condition")).toEqual([...CONDITION_WORDS]);
    expect([...CONDITIONS]).toEqual([...CONDITION_WORDS]);
  });
  it("the conditions are the core's: the same states, the same reasons, each reason with words", () => {
    expect([...UI_STATES]).toEqual([...CONDITION_STATES]);
    expect([...REASONS]).toEqual([...CONDITION_REASONS]);
    for (const r of REASONS) {
      expect(en[`condition.reason.${r}` as keyof typeof en], r).toBeTruthy();
      expect(fr[`condition.reason.${r}` as keyof typeof fr], `${r} (fr)`).toBeTruthy();
    }
  });
  it("a state a stylesheet names exists; a part it names is the component's", () => {
    const bad: string[] = [];
    for (const u of uses()) {
      const c = MANIFEST.find(x => x.name === u.comp);
      if (!c) continue;
      // A part's own state (a choice card's `data-state`) is listed in the manifest's data as "<part>:state".
      const partStates = Object.entries(c.data ?? {}).filter(([k]) => k.endsWith(":state")).flatMap(([, v]) => v);
      if (u.attr === "state" && !c.states.includes(u.value) && !partStates.includes(u.value)) bad.push(`${u.comp}: state ${u.value} (${u.sel})`);
      const nested = (c.nests ?? []).flatMap(n => MANIFEST.find(x => x.name === n)?.parts ?? []);
      if (u.attr === "part" && !c.parts.includes(u.value) && !nested.includes(u.value) && !SHARED_PARTS.includes(u.value)) bad.push(`${u.comp}: part ${u.value} (${u.sel})`);
    }
    expect(bad).toEqual([]);
  });
  it("the elements write only their manifest's parts", () => {
    const bad: string[] = [];
    for (const c of MANIFEST) {
      const src = readFileSync(join(UI, c.files[0]), "utf8");
      // this.node("key", "tag") → part "key"; this.node("key", "tag", "part") → "part"; null → none.
      for (const m of src.matchAll(/this\.(?:node|button)\(\s*(`[^`]*`|"[^"]*")\s*,\s*("([^"]*)"|`[^`]*`)(?:\s*,\s*(null|"([^"]*)"))?/g)) {
        const isButton = m[0].startsWith("this.button");
        const part = isButton ? m[3] : m[4] === "null" ? null : m[5] ?? (m[1].startsWith('"') ? m[1].slice(1, -1) : null);
        if (part && !c.parts.includes(part) && !SHARED_PARTS.includes(part)) bad.push(`${c.name}: ${part}`);
      }
    }
    expect(bad).toEqual([]);
  });
});

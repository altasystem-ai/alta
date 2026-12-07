// A chart's texts address nobody (docs/standards/alta-chart-0.1.md, "Texts address nobody", rule chart.texts-address):
// no tu or vous in French (an error), no you or your in English (a warning). The tone belongs to the journey that
// shows the chart. Every chart of this repository, and every chart of the standard's examples, passes.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { addressWords, chartProblems, chartTexts } from "../core/charts/chart";
import { RULES } from "../packages/sdk/src/rules";

const ROOT = join(import.meta.dirname, "..");
const load = (p: string): any => JSON.parse(readFileSync(join(ROOT, p, "chart.json"), "utf8"));
const brief = () => load("tests/fixtures/charts/pinned-brief");
const address = (c: unknown) => chartProblems(c).filter(p => p.rule === "chart.texts-address");
const fr = (s: string) => addressWords({ en: "", fr: s }).fr;
const en = (s: string) => addressWords({ en: s, fr: "" }).en;

describe("addressWords", () => {
  it("finds each French word of tu and vous, in any case", () => {
    for (const w of ["tu", "te", "ton", "ta", "tes", "toi", "vous", "votre", "vos"]) {
      expect(fr(`Un mot : ${w} ici.`), w).toEqual([w]);
      expect(fr(`${w[0].toUpperCase()}${w.slice(1)} au début`), w).toEqual([`${w[0].toUpperCase()}${w.slice(1)}`]);
      expect(fr(`À la fin, ${w.toUpperCase()}`), w).toEqual([w.toUpperCase()]);
    }
  });
  it("finds the elision t', with a straight or a curly apostrophe, and the words after a hyphen", () => {
    expect(fr("Un agent qui t'écrit chaque matin.")).toEqual(["t'"]);
    expect(fr("T’envoie le brief.")).toEqual(["T’"]);
    expect(fr("Connecte-toi, puis repose-vous.")).toEqual(["toi", "vous"]);
    expect(fr("« Ton fuseau » (tes notes)")).toEqual(["Ton", "tes"]);
  });
  it("leaves the words that only contain them", () => {
    for (const s of ["La tuile du toit", "Un statut, un total, une tonalité", "Les tâches notées sont complètes", "Une tasse de thé", "Tester la tension",
      "Vousoyer n'est pas un mot", "Les votes et les Vosges", "Tout, toute, tous", "L'auteur et l'été", "Quatre tonnes", "Un tutoriel, un atelier", "Le Tessin, la Toile"])
      expect(fr(s), s).toEqual([]);
    expect(fr("Ce qu'on lui demande d'écrire, aujourd'hui")).toEqual([]);
  });
  it("finds you, your, yours and yourself in English, and leaves the words that contain them", () => {
    expect(en("An agent that writes to you every morning.")).toEqual(["you"]);
    expect(en("Your time zone, yours, and see for YOURSELF")).toEqual(["Your", "yours", "YOURSELF"]);
    expect(en("A youthful bayou, the young and you'd")).toEqual([]);
    expect(en("An agent that writes every morning.")).toEqual([]);
  });
});

describe("chart.texts-address", () => {
  it("is an error in French and a warning in English, on the field of the Text", () => {
    const c = brief();
    c.summary = { en: "An agent that writes to you every morning.", fr: "Un agent qui t'écrit chaque matin." };
    expect(address(c)).toEqual([
      expect.objectContaining({ rule: "chart.texts-address", field: "summary.fr", msg: expect.stringContaining(`"t'"`) }),
      expect.objectContaining({ rule: "chart.texts-address", field: "summary.en", level: "warning" }),
    ]);
    expect(address(c)[0].level).toBeUndefined();
  });
  it("walks every Text of the chart, with no special case", () => {
    const c = brief();
    const bad = { en: "Your words", fr: "Tes mots" };
    c.title = bad;
    c.why = bad;
    c.changes = bad;
    c.agents[0].summary = bad;
    c.proofs.alive[0].title = bad;
    c.skills = [{ slug: "notes", path: "skills/notes", title: bad }];
    c.values = { tz: { kind: "choice", label: bad, hint: bad, choices: [{ id: "a", label: bad }, { id: "b", label: { en: "B", fr: "B" } }] } };
    c.signins.claude.why = bad;
    c.external.services[0].purpose = bad;
    const at = address(c).filter(p => p.level !== "warning").map(p => p.field);
    for (const f of ["title.fr", "why.fr", "changes.fr", "agents[0].summary.fr", "proofs.alive[0].title.fr", "skills[0].title.fr", "values.tz.label.fr", "values.tz.hint.fr", "values.tz.choices[0].label.fr", "signins.claude.why.fr", "external.services[0].purpose.fr"])
      expect(at, f).toContain(f);
    expect(chartTexts(c).length).toBeGreaterThanOrEqual(at.length);
  });
  it("leaves out the pieces of other standards a chart carries: its quests, its universe, its scene", () => {
    const c = load("examples/chart-agent/video-editor");
    expect(JSON.stringify(c.branch)).toMatch(/Ton premier montage/);
    expect(address(c)).toEqual([]);
    expect(chartTexts(c).some(([at]) => /^(branch|scene|universe)\b/.test(at))).toBe(false);
  });
  it("has its rule, its fix and its anchor", () => {
    const r = RULES.find(x => x.id === "chart.texts-address");
    expect(r).toMatchObject({ standard: "chart" });
    expect(r!.fix).toMatch(/Un agent qui écrit chaque matin/);
    expect(readFileSync(join(ROOT, "docs/standards/alta-chart-0.1.md"), "utf8")).toMatch(/\| `chart.texts-address` \|/);
  });
});

describe("every chart of this repository addresses nobody", () => {
  const charts = execFileSync("git", ["ls-files", "*chart.json"], { cwd: ROOT, encoding: "utf8" }).split("\n").filter(f => /(^|\/)chart\.json$/.test(f));
  it("there are charts", () => expect(charts.length).toBeGreaterThan(20));
  for (const f of charts)
    it(f, () => {
      const c = JSON.parse(readFileSync(join(ROOT, f), "utf8"));
      expect(address(c).map(p => `${p.level ?? "error"} ${p.field}`)).toEqual([]);
    });
  it("and so does every chart of the standard's examples", () => {
    const md = readFileSync(join(ROOT, "docs/standards/alta-chart-0.1.md"), "utf8");
    const blocks = [...md.matchAll(/```json\n([\s\S]*?)```/g)].map(m => m[1]).filter(b => b.includes("\"en\""));
    expect(blocks.length).toBeGreaterThan(3);
    for (const b of blocks)
      for (const m of b.matchAll(/"en":\s*"((?:[^"\\]|\\.)*)",\s*"fr":\s*"((?:[^"\\]|\\.)*)"/g))
        expect(addressWords({ en: m[1], fr: m[2] }), m[0]).toEqual({ en: [], fr: [] });
  });
});

describe("the alta.system/1 documents carry chart texts: they address nobody too", () => {
  for (const f of ["examples/system/system.json", "content/demo/system.demo.json"])
    it(f, () => {
      const texts = chartTexts(JSON.parse(readFileSync(join(ROOT, f), "utf8")));
      expect(texts.length).toBeGreaterThan(0);
      expect(texts.map(([at, t]) => [at, addressWords(t)]).filter(([, w]: any) => w.fr.length || w.en.length)).toEqual([]);
    });
});

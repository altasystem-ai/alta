// A chart's texts address nobody (docs/standards/alta-chart-extensions-0.2.md, "Texts address nobody", rule chart.texts-address):
// no tu or vous in French (an error), no you or your in English (a warning). The tone belongs to the journey that
// shows the chart. Every chart of this repository, and every chart of the standard's examples, passes. So do the words
// the library writes around a chart, which every piece (World, Company, the CLI) reads as they are: the steps
// chartToQuests generates, the provider, risk, locality and data words, and the copy of states and reasons. And so do
// the words the server writes on its own: the plan cards of its executors (server/exec/, the runtimes' exec/, the run
// engine's own words in server/runs/, the
// install words of server/exec/alta.mjs). What World alone shows addresses the player, in French with "tu": the
// journey (content/branches.json, the narrator's voice) and the copy of runs (content/copy/*/runs.json).
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { addressWords, chartProblems, chartTexts } from "../core/charts/chart";
import { bind, NEED_WHY, PROVIDERS, type Setup } from "../core/charts/needs";
import { mainPart } from "../core/charts/bindings";
import { DATA_WORDS, LOCALITY_WORDS } from "../core/charts/external";
import { riskLines, riskOf, RISK_WORDS } from "../core/charts/risk";
import { NEED_TITLE } from "../core/charts/plan";
import { chartToQuests } from "../core/quests/from-chart";
import { REF_HOSTS, type Host } from "../core/platform/platform";
import { readChart } from "../packages/sdk/src/node";
import { RULES } from "../packages/sdk/src/rules";
import { chartAt, pinnedBrief } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const load = (p: string): any => chartAt(join(ROOT, p, "chart.json"));
const brief = () => pinnedBrief();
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
  it("leaves out what a chart carries for apps (its extensions: the game's quests, universe and scene)", () => {
    const c = load("examples/chart-agent/teaser-editor");
    expect(JSON.stringify(c.extensions["alta.world"].quests)).toMatch(/Ton premier montage/);
    expect(address(c)).toEqual([]);
    expect(chartTexts(c).some(([at]) => /^extensions\b/.test(at))).toBe(false);
  });
  it("has its rule, its fix and its anchor", () => {
    const r = RULES.find(x => x.id === "chart.texts-address");
    expect(r).toMatchObject({ standard: "chart" });
    expect(r!.fix).toMatch(/Un agent qui écrit chaque matin/);
    expect(readFileSync(join(ROOT, "docs/standards/alta-chart-extensions-0.2.md"), "utf8")).toMatch(/\| `chart.texts-address` \|/);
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
    const md = readFileSync(join(ROOT, "docs/standards/alta-chart-extensions-0.2.md"), "utf8");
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

/** The Texts of a value (any `{ en, fr }` in it) whose words address the reader, with where they are. */
const addressing = (x: unknown): string[] => {
  const out: string[] = [];
  const walk = (y: unknown, at: string) => {
    if (Array.isArray(y)) y.forEach((z, i) => walk(z, `${at}[${i}]`));
    else if (y && typeof y === "object") {
      const o = y as Record<string, unknown>;
      if (typeof o.en === "string" || typeof o.fr === "string") {
        const w = addressWords(o);
        if (w.fr.length || w.en.length) out.push(`${at}: ${JSON.stringify({ en: o.en, fr: o.fr })}`);
      }
      for (const [k, v] of Object.entries(o)) walk(v, at ? `${at}.${k}` : k);
    }
  };
  walk(x, "");
  return out;
};

describe("the shared words of the library address nobody", () => {
  const langs = readdirSync(join(ROOT, "content/copy"), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
  it("there are languages", () => expect(langs).toEqual(expect.arrayContaining(["en", "fr"])));
  for (const lang of langs)
    // runs.json is the copy of runs that World shows the player: it keeps "tu" (decided on 2026-12-08).
    for (const file of ["conditions.json", "system.json"])
      it(`content/copy/${lang}/${file}`, () => {
        const copy = JSON.parse(readFileSync(join(ROOT, "content/copy", lang, file), "utf8")) as Record<string, string>;
        expect(Object.keys(copy).length).toBeGreaterThan(0);
        const words = (s: string) => { const w = addressWords({ [lang]: s }); return [...w.fr, ...w.en]; };
        expect(Object.entries(copy).filter(([, s]) => words(s).length)).toEqual([]);
      });

  it("the tables: need titles and whys, providers, locality, data and risk words", () => {
    expect(addressing({ NEED_TITLE, NEED_WHY, PROVIDERS, LOCALITY_WORDS, DATA_WORDS, RISK_WORDS })).toEqual([]);
  });

  // Every chart of the repository, rendered for every kind of setup and host: what each provider, each risk and each
  // generated step (consent, needs, values, sign-ins, sites, parts, main, ready, remove, rollback) says.
  const setups: Setup[] = [
    {},
    { localOnly: true },
    { owner: { mind: "claude", channel: "telegram", browser: "owner-chrome" }, enabled: ["owner-chrome"] },
    { owner: { mind: "codex", channel: "inbox" }, connected: ["codex"] },
    { owner: { mind: "local" } },
  ];
  const hosts: (Host | undefined)[] = [undefined, REF_HOSTS.local, REF_HOSTS["hosted-free"]];
  const files = execFileSync("git", ["ls-files", "*chart.json"], { cwd: ROOT, encoding: "utf8" }).split("\n").filter(f => /(^|\/)chart\.json$/.test(f));
  const charts = files.map(f => [f, readChart(join(ROOT, dirname(f)))] as const).filter(([, c]) => !chartProblems(c).some(p => p.level !== "warning"));
  it("there are valid charts, the system chart among them", () => {
    expect(charts.length).toBeGreaterThan(20);
    expect(charts.some(([f]) => f === "engine/chart.json")).toBe(true);
  });
  for (const [f, c] of charts)
    it(`what chartToQuests generates for ${f}`, () => {
      const found = new Set<string>();
      for (const setup of setups)
        for (const host of hosts) {
          const bindings = bind(c, setup, host);
          const o = { setup, host, bindings, removing: true, rollback: { from: "0.0.1" } };
          for (const x of [chartToQuests(c, o), chartToQuests(c, { ...o, change: "control" as const }), bindings, riskLines(riskOf(c)), mainPart(c)])
            for (const a of addressing(x)) found.add(a);
        }
      expect([...found]).toEqual([]);
    });
});

/** Every string literal of a JavaScript file (a template literal with its holes as `${}`), with its line. */
const literals = (file: string): [number, string][] => {
  const src = ts.createSourceFile(file, readFileSync(join(ROOT, file), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const out: [number, string][] = [];
  const visit = (n: ts.Node) => {
    const s = ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) ? n.text
      : ts.isTemplateExpression(n) ? [n.head.text, ...n.templateSpans.map(x => x.literal.text)].join("${}") : null;
    if (s !== null) out.push([src.getLineAndCharacterOfPosition(n.getStart()).line + 1, s]);
    ts.forEachChild(n, visit);
  };
  visit(src);
  return out;
};

/**
 * The texts of the server that may keep addressing someone: only a text that cannot be said without it, each with a
 * comment saying why. An entry is `<file>: <the literal as written>`. Empty: every text addresses nobody.
 */
const KEPT = new Set<string>([]);

describe("the words the server writes on its own address nobody", () => {
  const files = execFileSync("git", ["ls-files", "server/exec/*.mjs", "server/runs/*.mjs", "runtimes/*/exec/*.mjs"], { cwd: ROOT, encoding: "utf8" }).split("\n").filter(Boolean);
  it("there are executors, the Alta install words among them", () => {
    expect(files.length).toBeGreaterThan(40);
    expect(files).toEqual(expect.arrayContaining(["server/exec/alta.mjs", "server/exec/alert-connect.mjs", "runtimes/openclaw/exec/main-name.mjs"]));
  });
  // A literal says nothing of its language: both word lists are looked for in each one.
  for (const f of files)
    it(f, () => {
      const found = literals(f)
        .filter(([, s]) => !KEPT.has(`${f}: ${s}`))
        .map(([line, s]) => { const w = addressWords({ en: s, fr: s }); return { line, s, w: [...w.fr, ...w.en] }; })
        .filter(x => x.w.length)
        .map(x => `${f}:${x.line} [${x.w.join(", ")}] ${x.s}`);
      expect(found).toEqual([]);
    });
  it("the kept texts are still there", () => {
    for (const k of KEPT) {
      const at = k.indexOf(": ");
      expect(literals(k.slice(0, at)).map(([, s]) => s), k).toContain(k.slice(at + 2));
    }
  });
});

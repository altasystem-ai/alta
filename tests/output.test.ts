// What a chart makes, in blocks (`output`, alta-chart §9b, RFC 0057): the format and its rule, and the lists the engine's
// command (engine/lib/alta_output.py, tested by engine/tests/test_alta_output.py) shares with core/charts/output.ts.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chartProblems } from "../core/charts/chart";
import { BLOCK_TYPES, DENSITIES, PAGE_SIZES, RENDERINGS } from "../core/charts/output";
import { readChartFolder } from "../packages/sdk/src/node";
import { chartAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const EXAMPLE = join(ROOT, "examples/chart-module/reading-digest");
const edit = (f: (o: any, d: any) => void): any => { const d = chartAt(join(EXAMPLE, "chart.json")); f(d.output, d); return d; };
const fields = (c: any, files?: any) => chartProblems(c, files ? { files } : {}).filter(p => p.rule === "chart.output").map(p => p.field);

describe("output", () => {
  it("the example passes", () => expect(fields(edit(() => {}), readChartFolder(EXAMPLE))).toEqual([]));

  it.each<[string, (o: any, d: any) => void]>([
    ["output", (_, d) => { d.output = "page"; delete d.automations[0].edition; }],
    ["output.html", o => { o.html = "x"; }],
    ["output.renderings", o => { o.renderings = []; delete o.page; delete o.editions.daily.renderings; }],
    ["output.page", o => { delete o.page; }],
    ["output.page", o => { o.renderings = ["message"]; }],
    ["output.page.size", o => { o.page.size = "B5"; }],
    ["output.page.maxPages", o => { o.page.maxPages = 0; }],
    ["output.page.density", o => { o.page.density = ["tiny"]; }],
    ["output.page.theme", o => { o.page.theme = "look.html"; }],
    ["output.sections.reads.type", o => { o.sections.reads.type = "table"; }],
    ["output.sections.reads.title", o => { o.sections.reads.title = { en: "Reads" }; }],
    ["output.sections.reads.maxChars", o => { o.sections.reads.maxChars = 100; }],
    ["output.sections.idea.max", o => { o.sections.idea.max = 2; }],
    ["output.sections.idea.template", o => { o.sections.idea.template = "<b>"; }],
    ["output.sections.idea.renderings", o => { o.sections.idea.renderings = ["speech"]; }],
    ["output.sections.Big", o => { o.sections.Big = o.sections.idea; }],
    ["output.editions.daily.sections", o => { o.editions.daily.sections.push("weather"); }],
    ["output.editions.daily.required", o => { o.editions.daily.required = ["weather"]; }],
    ["output.editions.daily.renderings", o => { o.editions.daily.renderings = ["speech"]; }],
    ["output.cut", o => { o.cut = ["idea"]; }],
    ["output.custom.max", o => { o.custom = { max: 9 }; }],
    ["output.custom.types", o => { o.custom = { types: ["html"] }; }],
    ["output.renamed", o => { o.renamed = { links: "gone" }; }],
    ["automations[0].edition", (_, d) => { d.automations[0].edition = "weekly"; }],
    ["automations[0].edition", (_, d) => { delete d.output; }],
  ])("refuses %s", (field, f) => expect(fields(edit(f))).toEqual([field]));

  it("a theme loads nothing from outside", () => {
    const css = (text: string) => fields(edit(() => {}), { ...readChartFolder(EXAMPLE), "digest.css": { size: text.length, text } });
    expect(css("h1 { background: url(data:image/png;base64,AA) }")).toEqual([]);
    for (const x of ['h1 { background: url("data:image/png;base64,AA") }', "@font-face { src: url( 'data:font/woff2;base64,AA' ) }", 'li::before { content: "\\2014" }']) expect(css(x)).toEqual([]);
    for (const x of ["h1 { background: u\\72 l(https://example.com/a.png) }", 'h1 { background: image-set("https://example.com/a.png" 1x) }', "@\\69mport 'a.css';"]) expect(css(x)).toEqual(["output.page.theme"]);
    for (const x of ["@import 'a.css';", "h1 { background: url(https://example.com/a.png) }", "</style><script>"]) expect(css(x)).toEqual(["output.page.theme"]);
  });

  it("the agent of an edition can write a file and run a command", () => {
    const by = (permissions: any) => fields(edit((_, d) => { d.automations[0].agent = "reader"; d.agents = [{ id: "reader", permissions }]; }));
    expect(by({ tools: { allow: ["fs.read", "fs.write", "shell.run"] } })).toEqual([]);
    expect(by({ tools: { allow: ["fs.read", "fs.write"] } })).toEqual(["automations[0].agent"]);
    expect(by({ exec: { mode: "deny" } })).toEqual(["automations[0].agent"]);
  });

  it("the engine's command has the same closed lists", () => {
    const py = readFileSync(join(ROOT, "engine/lib/alta_output.py"), "utf8");
    const list = (name: string) => [...new RegExp(`^${name} = \\((.*)\\)$`, "m").exec(py)![1].matchAll(/"([^"]+)"/g)].map(m => m[1]);
    expect(list("RENDERINGS")).toEqual([...RENDERINGS]);
    expect(list("DENSITIES")).toEqual([...DENSITIES]);
    expect(list("SIZES")).toEqual([...PAGE_SIZES]);
    const shapes = /^SHAPES = \{([^]*?)^\}/m.exec(py)![1];
    expect([...shapes.matchAll(/^ {4}"([a-z]+)":/gm)].map(m => m[1]).sort()).toEqual([...BLOCK_TYPES].sort());
  });
});

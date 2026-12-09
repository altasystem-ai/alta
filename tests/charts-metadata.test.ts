// Marketplace metadata on a chart (docs/standards/alta-chart-0.1.md §3, "Marketplace metadata"): publisher, homepage,
// keywords, categories, icon, changes, and the SPDX warning on the license. All optional; one case per rule.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chartProblems, CHART_CATEGORIES, isSpdx } from "../core/charts/chart";
import { CHART_ROOT } from "../packages/sdk/src/chart-schema";
import { RULES } from "../packages/sdk/src/rules";

const ROOT = join(import.meta.dirname, "..");
const load = (p: string): any => JSON.parse(readFileSync(join(ROOT, p, "chart.json"), "utf8"));
const brief = () => load("examples/chart-agent/morning-brief");
const errors = (c: unknown, env = {}) => chartProblems(c, env).filter(p => p.level !== "warning");
const rules = (c: unknown, env = {}) => [...new Set(errors(c, env).map(p => p.rule))];
const warnRules = (c: unknown) => chartProblems(c).filter(p => p.level === "warning").map(p => p.rule);

describe("marketplace metadata", () => {
  it("the example carries publisher, homepage, keywords and categories, and passes", () => {
    const c = brief();
    expect(c.publisher).toMatchObject({ id: "example-author" });
    expect(rules(c)).toEqual([]);
  });
  it("chart.publisher: an id, a name, an https url, never an e-mail", () => {
    expect(rules({ ...brief(), publisher: { id: "Bad Id", name: "x" } })).toContain("chart.publisher");
    expect(rules({ ...brief(), publisher: { id: "me", name: "" } })).toContain("chart.publisher");
    expect(rules({ ...brief(), publisher: { id: "me", name: "me@example.com" } })).toContain("chart.publisher");
    expect(rules({ ...brief(), publisher: { id: "me", name: "Me", url: "http://example.com" } })).toContain("chart.publisher");
    expect(rules({ ...brief(), publisher: { id: "me", name: "Me", email: "me@example.com" } })).toContain("chart.unknown-key");
    expect(rules({ ...brief(), publisher: "me" })).toContain("chart.publisher");
  });
  it("chart.homepage: https without credentials", () => {
    expect(rules({ ...brief(), homepage: "ftp://example.com" })).toContain("chart.homepage");
    expect(rules({ ...brief(), homepage: "https://u:p@example.com" })).toContain("chart.homepage");
    expect(rules({ ...brief(), homepage: "https://example.com/x" })).toEqual([]);
  });
  it("chart.keywords: at most 8, lower case with dashes, no duplicate", () => {
    expect(rules({ ...brief(), keywords: Array.from({ length: 9 }, (_, i) => `k${i}`) })).toContain("chart.keywords");
    expect(rules({ ...brief(), keywords: ["Video"] })).toContain("chart.keywords");
    expect(rules({ ...brief(), keywords: ["video", "video"] })).toContain("chart.keywords");
    expect(rules({ ...brief(), keywords: ["video", "morning-brief"] })).toEqual([]);
  });
  it("chart.categories: 1 to 3 of the closed list", () => {
    expect(CHART_CATEGORIES).toEqual(["assistant", "writing", "research", "media", "home", "work", "developer", "system"]);
    expect(rules({ ...brief(), categories: ["game"] })).toContain("chart.categories");
    expect(rules({ ...brief(), categories: [] })).toContain("chart.categories");
    expect(rules({ ...brief(), categories: ["assistant", "work", "home", "media"] })).toContain("chart.categories");
    expect(rules({ ...brief(), categories: ["fun"] })).toContain("chart.categories");
    expect(rules({ ...brief(), categories: ["work", "home"] })).toEqual([]);
  });
  it("chart.icon: a .png or .webp of the folder, 256 KB at most, never SVG", () => {
    expect(rules({ ...brief(), icon: "icon.svg" })).toContain("chart.icon");
    expect(rules({ ...brief(), icon: "../icon.png" })).toContain("chart.icon");
    expect(rules({ ...brief(), icon: "icon.png" })).toEqual([]);
    const files = { "chart.json": { size: 10 }, "icon.png": { size: 300 * 1024 } };
    const c = { ...brief(), icon: "icon.png" };
    expect(rules(c, { files }).filter(r => r === "chart.icon")).toEqual(["chart.icon"]);
    expect(rules(c, { files: { "chart.json": { size: 10 } } })).toContain("chart.icon");
    expect(rules(c, { files: { "icon.png": { size: 1000 } } }).filter(r => r === "chart.icon")).toEqual([]);
  });
  it("chart.changes: English and French", () => {
    expect(rules({ ...brief(), changes: { en: "Faster." } })).toContain("chart.changes");
    expect(rules({ ...brief(), changes: { en: "Faster.", fr: "Plus rapide." } })).toEqual([]);
  });
  it("chart.license-spdx: a warning, never an error", () => {
    for (const l of ["MIT", "Apache-2.0", "MIT OR Apache-2.0", "(MIT AND BSD-3-Clause)", "GPL-2.0-or-later WITH Classpath-exception-2.0", "LicenseRef-Proprietary"]) expect(isSpdx(l), l).toBe(true);
    for (const l of ["Proprietary", "MIT OR", "mit", "MIT AND AND ISC", ""]) expect(isSpdx(l), l).toBe(false);
    const c = { ...brief(), license: "Proprietary" };
    expect(rules(c)).toEqual([]);
    expect(warnRules(c)).toContain("chart.license-spdx");
  });
  it("the JSON schema knows every new key, and every rule has a fix", () => {
    const props = (CHART_ROOT as { properties: Record<string, unknown> }).properties;
    for (const k of ["locality", "external", "publisher", "homepage", "keywords", "categories", "icon", "changes"]) expect(props[k], k).toBeDefined();
    const ids = new Map(RULES.map(r => [r.id, r]));
    for (const id of ["chart.publisher", "chart.homepage", "chart.keywords", "chart.categories", "chart.icon", "chart.changes", "chart.license-spdx"]) {
      expect(ids.get(id)?.fix, id).toBeTruthy();
      expect(ids.get(id)?.standard, id).toBe("chart");
    }
  });
});

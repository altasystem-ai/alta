import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { APACHE_FOLDERS, FILES, exportFiles, exportTo, rewriteLinks, SOURCE_REPO } from "../scripts/export-agent-charts.mjs";

const dirs: string[] = [];
const tmp = () => { const d = mkdtempSync(join(tmpdir(), "agent-charts-")); dirs.push(d); return d; };
afterEach(() => { for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true }); });

describe("export-agent-charts", () => {
  it("exports only Apache-2.0 files of the standard, with README, LICENSE and NOTICE", () => {
    for (const [src] of FILES) expect(APACHE_FOLDERS.some((f: string) => src.startsWith(f)), src).toBe(true);
    const paths = exportFiles().map(([p]: [string]) => p);
    expect(paths).toEqual([...paths].sort());
    expect(paths).toContain("spec/alta-chart-0.1.md");
    expect(paths).toContain("schemas/alta.chart.schema.json");
    expect(paths).toContain("conformance/expect.json");
    expect(paths).toContain("conformance/hello/chart.json");
    for (const p of ["README.md", "LICENSE", "NOTICE"]) expect(paths).toContain(p);
    const files = new Map<string, string>(exportFiles());
    expect(files.get("LICENSE")).toMatch(/Apache License\s+Version 2\.0, January 2004[\s\S]*END OF TERMS AND CONDITIONS/);
    expect(files.get("README.md")).toMatch(/^# Agent Charts: the open package format for AI agents\n/);
    expect(files.get("README.md")).not.toMatch(/kubernetes|helm/i);
    for (const [p, text] of files) expect(text, p).not.toMatch(/\/(?:Users|home)\/(?!<)[A-Za-z0-9._-]+\//);
  });

  it("leaves no relative link to a file that is not exported", () => {
    const files = new Map<string, string>(exportFiles());
    for (const [p, text] of files) {
      if (!p.endsWith(".md")) continue;
      for (const m of text.matchAll(/\]\(([^)\s#]+)(#[^)]*)?\)/g)) {
        if (/^[a-z]+:/i.test(m[1])) continue;
        const target = join(p, "..", m[1]);
        expect(files.has(target) || [...files.keys()].some(k => k.startsWith(target.replace(/\/$/, "") + "/")), `${p} -> ${m[1]}`).toBe(true);
      }
    }
  });

  it("rewrites links: exported pages stay relative, others point to the source repository", () => {
    const text = "[a](alta-runtime-0.1.md#_2) [b](platform.md) [c](https://x.test/) [d](#top)";
    expect(rewriteLinks(text, "docs/standards/alta-chart-0.1.md", "spec/alta-chart-0.1.md"))
      .toBe(`[a](alta-runtime-0.1.md#_2) [b](${SOURCE_REPO}/blob/main/docs/standards/platform.md) [c](https://x.test/) [d](#top)`);
  });

  it("is deterministic and refuses a folder that is not empty", () => {
    const a = tmp(), b = tmp();
    mkdirSync(join(b, ".git"));
    const pa = exportTo(a), pb = exportTo(b);
    expect(pa).toEqual(pb);
    for (const p of pa) expect(readFileSync(join(a, p))).toEqual(readFileSync(join(b, p)));
    const c = tmp();
    writeFileSync(join(c, "x"), "");
    expect(() => exportTo(c)).toThrow(/not empty/);
  });
});

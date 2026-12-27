// `alta lint` on a file whose fields are not of the type the standard gives them, and on a folder with a link that
// loops: a problem is said where it is, and the command never stops on an exception (the server reads charts with the
// same code, so one of them there would take the whole catalogue with it).
import { mkdtempSync, cpSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { unpack, validate } from "../packages/sdk/src/index";
import { packDir, readChart, readChartFolder } from "../packages/sdk/src/node";
import { check } from "../tools/cli/src/check";

const ROOT = new URL("..", import.meta.url).pathname;
const tmp = mkdtempSync(join(tmpdir(), "alta-shapes-"));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));
const EXAMPLE = join(ROOT, "examples/chart-agent/teaser-editor");
const ENGINE = "extensions.ai.altasystem.engine";

/** A copy of an example whose engine extension is changed. */
const changed = (name: string, change: (engine: any) => void) => {
  const dir = join(tmp, name);
  cpSync(EXAMPLE, dir, { recursive: true });
  const file = join(dir, "chart.json"), c = JSON.parse(readFileSync(file, "utf8"));
  change(c.extensions["ai.altasystem.engine"]);
  writeFileSync(file, JSON.stringify(c));
  return dir;
};

/** Every value of a document replaced by one of another type, one at a time: the ones on which the check throws. */
const thrown = (doc: any, env: object): string[] => {
  const out: string[] = [], paths: (string | number)[][] = [];
  const walk = (x: any, p: (string | number)[]) => { if (p.length) paths.push(p); if (x && typeof x === "object") for (const k of Object.keys(x)) walk(x[k], [...p, k]); };
  walk(doc, []);
  for (const p of paths) for (const bad of [null, 7, {}, [null]]) {
    const d = structuredClone(doc);
    let at = d;
    for (const k of p.slice(0, -1)) at = at[k];
    at[p.at(-1)!] = bad;
    try { validate(d, env); } catch (e) { out.push(`${p.join(".")} = ${JSON.stringify(bad)}: ${(e as Error).message}`); }
  }
  return out;
};

describe("a field of the wrong type", () => {
  it.each([
    ["needs", (e: any) => { e.needs = [null]; }, `${ENGINE}.needs`],
    ["parts", (e: any) => { e.parts = null; }, `${ENGINE}.parts`],
    ["ready", (e: any) => { e.proofs = { ready: 7 }; }, `${ENGINE}.proofs.ready`],
    ["platforms", (e: any) => { e.support = { platforms: [null] }; }, `${ENGINE}.support.platforms[0]`],
    ["support", (e: any) => { e.support = {}; }, `${ENGINE}.support.platforms`],
  ])("%s: alta lint names it, and the machine still reads the chart's name", async (name, change, field) => {
    const dir = changed(name, change);
    const r = await check([dir]);
    expect(r.ok).toBe(false);
    expect(r.files[0].problems.map(p => p.field)).toContain(field);
    expect(readChart(dir)).toMatchObject({ id: "teaser-editor" });
  });

  it.each(["engine", "examples/chart-agent/teaser-editor", "examples/chart-flow/course-localization-crew"])("anywhere in the chart %s is said, never thrown", folder => {
    const dir = join(ROOT, folder);
    expect(thrown(JSON.parse(readFileSync(join(dir, "chart.json"), "utf8")), { chartFiles: readChartFolder(dir) })).toEqual([]);
  }, 60_000);

  it("anywhere in a flow or a catalog too", () => {
    for (const f of ["examples/chart-flow/course-localization-crew/flows/course-localization/flow.json", "examples/catalog.json"])
      expect(thrown(JSON.parse(readFileSync(join(ROOT, f), "utf8")), {}), f).toEqual([]);
  }, 60_000);
});

describe("a folder with a link that loops", () => {
  it("is read once", async () => {
    const dir = join(tmp, "loop", "teaser-editor");
    cpSync(EXAMPLE, dir, { recursive: true });
    const before = await check([dir]), tree = packDir(dir).tree;
    symlinkSync(".", join(dir, "again"));
    symlinkSync("itself", join(dir, "itself"));
    const after = await check([dir]);
    expect(after.files).toHaveLength(before.files.length);
    expect(after.files[0].problems.map(p => p.message).join()).toMatch(/itself is a link that leaves the chart folder/);
    expect(packDir(dir).tree).toBe(tree);
  });
});

describe("an archive that is not one", () => {
  it.each([["a size below zero", "-0001000\0"], ["a size past its end", "77777777777\0"], ["no size", "none\0"]])("%s is refused", (_, size) => {
    const { archive } = packDir(EXAMPLE), bad = archive.slice();
    bad.set(new TextEncoder().encode(size.padEnd(12, "\0")), 124);
    expect(() => unpack(bad)).toThrow(/not an archive/);
  });
});

// The two packages of the UI library build: one ES module per entry, core/ bundled, no runtime dependency;
// @altasystem/ui keeps @altasystem/ui-core external (a page never loads two copies of the machines).
import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = join(__dirname, "..");
const json = (p: string) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));

describe("UI packages", () => {
  it("are private for now, scoped @altasystem, version 0.x, with no runtime dependency", () => {
    for (const [p, name] of [["packages/ui-core/package.json", "@altasystem/ui-core"], ["packages/ui/package.json", "@altasystem/ui"]]) {
      const pkg = json(p);
      expect(pkg.name).toBe(name);
      expect(pkg.private).toBe(true);
      expect(pkg.version).toMatch(/^0\.\d+\.\d+$/);
      expect(pkg.dependencies ?? {}).toEqual({});
    }
    expect(json("packages/ui/package.json").peerDependencies).toEqual({ "@altasystem/ui-core": json("packages/ui-core/package.json").version });
  });
  it("type-check on their own", () => {
    for (const p of ["packages/ui-core/tsconfig.json", "packages/ui/tsconfig.json"]) {
      const r = spawnSync(process.execPath, [join(ROOT, "node_modules/typescript/bin/tsc"), "--noEmit", "-p", join(ROOT, p)], { encoding: "utf8" });
      expect(r.stdout + r.stderr, p).toBe("");
    }
  }, 60000);
  it("build, and the built modules load", async () => {
    // @ts-ignore: a plain .mjs script
    const { buildUiCore } = await import("../packages/ui-core/build.mjs");
    // @ts-ignore: a plain .mjs script
    const { buildUi } = await import("../packages/ui/build.mjs");
    await buildUiCore({ types: true });
    await buildUi({ types: true });
    const core = join(ROOT, "packages", "ui-core", "dist");
    const built = await import(pathToFileURL(join(core, "index.js")).href);
    expect(built.CHART_SCHEMA).toBe("alta.chart/0.1");
    expect(built.t("rail.size.wide", undefined, "fr")).toBe("Large");
    expect(existsSync(join(core, "types", "packages", "ui-core", "src", "index.d.ts"))).toBe(true);
    expect(readFileSync(join(core, "index.js"), "utf8")).not.toMatch(/^import .* from "(?!\.)/m);
    const ui = join(ROOT, "packages", "ui", "dist");
    for (const f of ["index.js", "register.js"]) {
      const code = readFileSync(join(ui, f), "utf8");
      // Only relative chunks and the peer package are imported; the machines' own code is not inside.
      for (const m of code.matchAll(/^import .* from "([^"]+)"/gm)) expect(m[1].startsWith(".") || m[1] === "@altasystem/ui-core", `${f}: ${m[1]}`).toBe(true);
      expect(code).not.toMatch(/function trace\(/);
    }
    expect(existsSync(join(ui, "types", "packages", "ui", "src", "index.d.ts"))).toBe(true);
  }, 120000);
});

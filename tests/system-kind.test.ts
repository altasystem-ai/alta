// RFC 0004 (review of lot 1): the system chart is found by its kind `system`, never by an id named in code. The chart
// that carries the alive proof and repairs of the providers it binds (carriesFor) is the installed release whose chart
// file has kind `system`; the folder rule lets an Alta system chart live in engine/ whatever its id. And the demo
// document (content/demo/system.demo.json, what GET /api/system serves in demo) passes checkSystem.
// A temporary home with the sandbox; nothing runs on this machine.
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";
import { checkSystem } from "../core/system/document";
import { compare } from "../core/charts/semver";
import { chartProblems, rootFolder } from "../core/charts/chart";

const env = sandboxEnv();
Object.assign(process.env, env);
const ROOT = join(__dirname, "..");

/** An installed release of `chart` (its chart file written in a folder of its own), bound to `bindings`. */
function installed(chart: Record<string, unknown>, bindings: Record<string, string>) {
  const folder = mkdtempSync(join(tmpdir(), "chart-"));
  writeFileSync(join(folder, "chart.json"), JSON.stringify(chart));
  const d = join(env.ALTA_USER_HOME, ".local/state/alta/charts", String(chart.id));
  mkdirSync(d, { recursive: true });
  writeFileSync(join(d, "release.json"), JSON.stringify({ chart: chart.id, version: "1.0.0", revision: 1, values: {}, installedAt: "2026-12-01T08:00:00Z", conditions: {}, folder, bindings }));
}

describe("the system chart, by its kind", () => {
  let C: any;
  beforeAll(async () => {
    // A system chart whose id is not alta-os, binding claude; another chart binding claude and ollama.
    installed({ id: "my-os", kind: "system" }, { mind: "claude" });
    installed({ id: "notes", kind: "agent" }, { mind: "claude", local: "ollama" });
    C = await import("../server/lib/charts.mjs" as any);
  });

  it("the installed release whose chart has kind system", () => {
    expect(C.systemRelease()?.chart).toBe("my-os");
  });

  it("the system chart carries every provider; another chart only those the system chart does not bind", () => {
    const sys = C.carriesFor({ id: "my-os", kind: "system" });
    expect([sys("claude"), sys("ollama")]).toEqual([true, true]);
    const other = C.carriesFor({ id: "notes", kind: "agent" });
    expect([other("claude"), other("ollama")]).toEqual([false, true]);
    // The id alone says nothing: a chart named alta-os that is not of kind system carries only what is left.
    expect(C.carriesFor({ id: "alta-os", kind: "agent" })("claude")).toBe(false);
  });

  it("an Alta system chart may be the folder engine/, whatever its id; the core agents agents/", () => {
    expect(rootFolder({ id: "my-os", kind: "system", origin: "alta" })).toBe("engine");
    expect(rootFolder({ id: "alta-os", kind: "agent", origin: "alta" })).toBeUndefined();
    expect(rootFolder({ id: "my-os", kind: "system", origin: "community" })).toBeUndefined();
    expect(rootFolder({ id: "core-agents", kind: "team", origin: "alta" })).toBe("agents");
    const os = JSON.parse(readFileSync(join(ROOT, "engine/chart.json"), "utf8"));
    const idRule = (c: unknown) => chartProblems(c as never, { folder: "engine" } as never).filter(p => p.rule === "chart.id");
    expect(idRule(os)).toEqual([]);
    expect(idRule({ ...os, kind: "module" }).map(p => p.msg)).toEqual(["the folder is named engine: the folder name equals the id"]);
  });
});

describe("the demo document", () => {
  it("content/demo/system.demo.json passes checkSystem", () => {
    const doc = JSON.parse(readFileSync(join(ROOT, "content/demo/system.demo.json"), "utf8"));
    expect(checkSystem(doc)).toEqual([]);
    // The demo world's charts, each one a chart of this repository with its version.
    const folders: Record<string, string> = { "alta-os": "engine", "core-agents": "agents" };
    for (const r of doc.releases) {
      const c = JSON.parse(readFileSync(join(ROOT, folders[r.chart] ?? `modules/${r.chart}`, "chart.json"), "utf8"));
      // The one waiting for an update (its automatic updates off) is one version behind its chart.
      if (r.chart === "rhythms") expect([c.id, r.pinned, compare(r.version, c.version)]).toEqual([r.chart, true, -1]);
      else expect([c.id, c.version]).toEqual([r.chart, r.version]);
    }
  });

  it("the packaged app carries it (content/ is in the app's files)", () => {
    expect(readFileSync(join(ROOT, "electron-builder.yml"), "utf8")).toMatch(/^ {2}- content\/\*\*\/\*$/m);
  });
});

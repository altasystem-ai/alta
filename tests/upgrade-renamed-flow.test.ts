// A new version of a chart that renames the flow of a part (same part id, another flow) takes the old flow away
// (alta-chart §15): its folder, its page and what starts it would otherwise stay, and both flows would run. In a
// temporary home, with the flows of the machine under it.

import { cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";

const ROOT = join(import.meta.dirname, "..");
const env = sandboxEnv();
const HOME = env.ALTA_USER_HOME;
Object.assign(process.env, env, { ALTA_FLOWS_HOME: join(HOME, ".local/state/alta/flows") });
const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "terminal", "audio", "keychain"] };
const NOW = "learn-topic";

/** The chart `library` as an earlier version, its flow under another name: the folder an install keeps. */
const earlier = (version: string, flow: string) => {
  const kept = join(HOME, ".local/share/alta/charts/.versions/library", version);
  rmSync(kept, { recursive: true, force: true });
  cpSync(join(ROOT, "modules/library"), kept, { recursive: true });
  renameSync(join(kept, "flows", NOW), join(kept, "flows", flow));
  for (const f of [join(kept, "chart.json"), join(kept, "flows", flow, "flow.json")]) writeFileSync(f, readFileSync(f, "utf8").replaceAll(`"${NOW}"`, `"${flow}"`).replaceAll(`flows/${NOW}`, `flows/${flow}`).replace(/"version": "[^"]+"/, `"version": "${version}"`));
  return kept;
};
const there = (flow: string) => existsSync(join(HOME, ".local/state/alta/flows/flows", flow, "flow.json"));

describe("a flow renamed by a new version, in a part that keeps its id", () => {
  let R: any, FA: any, FR: any;
  const dir = join(HOME, ".local/state/alta/charts/library");
  const install = (revisions: [string, string][], extra: object = {}) => {
    mkdirSync(join(dir, "releases"), { recursive: true });
    revisions.forEach(([version, flow], i) => {
      const kept = earlier(version, flow), at = `2026-12-0${i + 1}T00:00:00.000Z`;
      const rec = { chart: "library", revision: i + 1, version, digest: R.digest(kept), values: {}, reason: i ? "upgrade" : "install", kept };
      writeFileSync(join(dir, `releases/${i + 1}.json`), JSON.stringify({ ...rec, date: at }));
      writeFileSync(join(dir, "release.json"), JSON.stringify({ ...rec, ...extra, space: "machine", installedAt: at, conditions: {}, folder: kept }));
    });
  };
  const retiring = () => R.template({ id: "library" }, mac).plan.install.steps.filter((s: any) => s.id.startsWith("retire-")).map((s: any) => [s.id, s.run]);
  beforeAll(async () => {
    R = await import("../server/lib/releases.mjs" as any);
    FA = (await import("../server/exec/flow-add.mjs" as any)).default;
    FR = (await import("../server/exec/flow-remove.mjs" as any)).default;
  });

  it("the upgrade has a step that takes the old flow off, and running it leaves the new one alone", async () => {
    install([["0.0.1", "study-topic"]]);
    expect(await FA.run({ chart: "library", flow: "study-topic" })).toEqual({ ok: true });
    expect(there("study-topic")).toBe(true);
    expect(retiring()).toEqual([["retire-flow-was-study-topic", { do: "flow.remove", args: { flow: "study-topic", chart: "library" } }]]);
    expect(R.template({ id: "library" }, mac).changes.retired).toContain("flow-was-study-topic");
    const steps = R.template({ id: "library" }, mac).plan.install.steps.map((s: any) => s.id);
    expect(steps.indexOf("retire-flow-was-study-topic")).toBeGreaterThan(steps.indexOf("part-flow"));
    install([["0.0.1", "study-topic"], ["0.0.2", NOW]]);   // as the upgrade leaves it
    expect(await FA.run({ chart: "library", flow: NOW })).toEqual({ ok: true });
    expect(await FR.run({ chart: "library", flow: "study-topic" })).toEqual({ ok: true });
    expect([there("study-topic"), there(NOW)]).toEqual([false, true]);
  });
  it("renamed twice before the first step ran: each old flow keeps its own step", () => {
    install([["0.0.3", "study-first"], ["0.0.4", "study-second"]], { retiring: [{ id: "flow-was-study-first", revision: 1 }] });
    expect(retiring().map(([id]: [string]) => id).sort()).toEqual(["retire-flow-was-study-first", "retire-flow-was-study-second"]);
  });
  it("the same flow, whatever else the version changes: nothing is taken away", () => {
    install([["0.0.5", NOW]]);
    expect(retiring()).toEqual([]);
  });
});

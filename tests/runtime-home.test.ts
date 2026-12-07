// Where a runtime lives (docs/standards/alta-runtime-0.1.md §2.3): the server started with a runtime profile works with
// that install only. The adapter openclaw writes, locates and shows ~/.openclaw-<profile>; every child gets
// OPENCLAW_PROFILE; the engine is told ALTA_RUNTIME_HOME; nothing lands in ~/.openclaw. Its own file: the profile is
// read when the server's modules load.

import { existsSync, mkdirSync, mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";

const ROOT = join(import.meta.dirname, "..");
const home = mkdtempSync(join(tmpdir(), "world-runtime-home-"));
Object.assign(process.env, sandboxEnv(home, { WORLD_CHARTS: join(ROOT, "examples/chart-agent"), ALTA_RUNTIME_PROFILE: "work" }));
const R = await import("../server/runtimes/index.mjs" as any);
const { renderInput } = await import("../server/runtimes/render-input.mjs" as any);
const { childEnv } = await import("../server/lib/bins.mjs" as any);
const { script } = await import("../server/exec/terminal.mjs" as any);
const { engineEnv } = await import("../server/lib/alta-os.mjs" as any);
const { activeInstall } = await import("../server/checks/fresh.mjs" as any);
const state = join(home, ".local/state/alta");
const profileHome = join(home, ".openclaw-work");

function installRelease(id: string, folder: string) {
  mkdirSync(join(state, "charts", id), { recursive: true });
  writeFileSync(join(state, "charts", id, "release.json"), JSON.stringify({ chart: id, version: "1.0.0", digest: "0".repeat(64), values: {}, installedAt: "2026-12-01T00:00:00Z",
    conditions: {}, folder: join(ROOT, folder), render: { timezone: "Europe/Paris" } }));
}

describe("a runtime profile (--runtime-profile work)", () => {
  it("locate answers the profile's home, with or without an agent", () => {
    expect(R.call("openclaw", "locate", {}, "check")).toEqual({ runtime: { home: profileHome, profile: "work" } });
    expect(R.runtimePaths("openclaw")).toEqual({ home: profileHome, profile: "work" });
    expect(R.locate("openclaw", "keeper")).toMatchObject({ runtime: { home: profileHome, profile: "work" }, home: join(profileHome, "workspace-keeper"), work: join(profileHome, "workspace-keeper") });
  });
  it("the engine is started with the runtime, its home and its profile", async () => {
    expect(R.runtimeEnv("openclaw")).toEqual({ ALTA_RUNTIME: "openclaw", ALTA_RUNTIME_HOME: profileHome, ALTA_RUNTIME_PROFILE: "work" });
    expect(await engineEnv()).toMatchObject({ ALTA_RUNTIME_HOME: profileHome, ALTA_RUNTIME_PROFILE: "work" });
  });
  it("every child, and a Terminal window, selects the same install (OPENCLAW_PROFILE)", () => {
    expect(childEnv().OPENCLAW_PROFILE).toBe("work");
    expect(script("/usr/local/bin/openclaw", ["onboard"], "Alta", undefined)).toContain("export OPENCLAW_PROFILE='work'\n");
  });
  it("an agent is written into the profile's home; nothing lands in ~/.openclaw", async () => {
    installRelease("morning-brief", "examples/chart-agent/morning-brief");
    const input = renderInput({ chart: "morning-brief", agent: "brief" });
    const card = await R.call("openclaw", "agent.render", input, "plan");
    expect(card.writes[0]).toBe("~/.openclaw-work/workspace-brief/");
    expect(card.command).toContain("--workspace ~/.openclaw-work/workspace-brief");
    expect(await R.call("openclaw", "agent.render", input, "apply", { log: () => {} })).toMatchObject({ ok: true });
    expect(readdirSync(join(profileHome, "workspace-brief"))).toContain("SOUL.md");
    expect(R.locate("openclaw", "brief").files.map((f: any) => f.path)).toContain("SOUL.md");
    expect(existsSync(join(home, ".openclaw"))).toBe(false);
  });
  it("the fresh-start check looks for the install in the profile's home, not ~/.openclaw", () => {
    const h = mkdtempSync(join(tmpdir(), "world-runtime-home-fresh-"));
    mkdirSync(join(h, ".openclaw", "workspace"), { recursive: true });
    expect(activeInstall(h)).toEqual([]);
    mkdirSync(join(h, ".openclaw-work", "workspace"), { recursive: true });
    expect(activeInstall(h)).toEqual(["OpenClaw state in ~/.openclaw-work"]);
  });
  it("a runtime without profiles refuses one instead of using its default home", () => {
    expect(() => R.call("hermes", "locate", {}, "check")).toThrow(/has no profiles/);
    expect(R.runtimePaths("hermes")).toBeNull();
    expect(R.runtimeEnv("hermes")).toEqual({});
  });
});

// The check `module` reads the system map: a module whose own check did not answer in time is not read, never broken.
import { describe, expect, it } from "vitest";
import moduleCheck from "../server/checks/module.mjs";

const read = (state: string) => moduleCheck({ type: "module", id: "a-module" }, { map: { installs: [{ module: "a-module", state }] } }, "");

describe("the check of a module", () => {
  it.each([["running", "pass"], ["degraded", "fail"], ["incomplete", "fail"], ["unknown", "unverifiable"]])("%s on the map: %s", async (state, status) => {
    expect((await read(state)).status).toBe(status);
  });
});

describe("why a module does not run", () => {
  const row = (r: any) => moduleCheck({ type: "module", id: "a-module" }, { map: { installs: [{ module: "a-module", ...r }] } }, "");
  it("not on the map: says so", async () => {
    expect(await moduleCheck({ type: "module", id: "a-module" }, { map: { installs: [] } }, "")).toEqual({ status: "fail", detail: "module a-module not on the system map" });
  });
  it("degraded: the map's check answer and when it was measured", async () => {
    expect(await row({ state: "degraded", check: { check: "fail", detail: "exit 1", measured_at: "2026-12-21T15:20:00Z" } }))
      .toEqual({ status: "fail", detail: "module a-module is degraded: its check: fail (exit 1); measured 2026-12-21T15:20:00Z" });
  });
  it("incomplete: what it still misses", async () => {
    const r = await row({ state: "incomplete", check: { check: "ok", measured_at: "t" }, missing: [{ kind: "bins", name: "whisper-cli", ok: false }, { kind: "paths", name: "x", ok: null }] });
    expect(r.detail).toBe("module a-module is incomplete: missing: bins whisper-cli; measured t");
  });
});

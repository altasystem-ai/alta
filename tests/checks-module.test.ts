// The `module` check reads the system map; when a module does not run, it says why, as the map has it.
import { describe, expect, it } from "vitest";
// @ts-ignore: a server module, plain JS
import module from "../server/checks/module.mjs";

const map = (row: any) => ({ map: { installs: [{ module: "voice", ...row }] } });

describe("check module", () => {
  it("running: passes", async () => {
    expect(await module({ id: "voice" }, map({ state: "running" }), "")).toMatchObject({ status: "pass" });
  });
  it("not on the map: fails, and says so", async () => {
    expect(await module({ id: "voice" }, { map: { installs: [] } }, "")).toEqual({ status: "fail", detail: "module voice not on the system map" });
  });
  it("degraded: the map's check answer and when it was measured", async () => {
    const r = await module({ id: "voice" }, map({ state: "degraded", check: { check: "fail", detail: "exit 1", measured_at: "2026-12-21T15:20:00Z" } }), "");
    expect(r).toEqual({ status: "fail", detail: "module voice is degraded: its check: fail (exit 1); measured 2026-12-21T15:20:00Z" });
  });
  it("incomplete: what it still misses", async () => {
    const r = await module({ id: "voice" }, map({ state: "incomplete", check: { check: "ok", measured_at: "t" }, missing: [{ kind: "bins", name: "whisper-cli", ok: false }, { kind: "paths", name: "x", ok: null }] }), "");
    expect(r.detail).toBe("module voice is incomplete: missing: bins whisper-cli; measured t");
  });
});

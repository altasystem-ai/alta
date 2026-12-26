// The check `module` reads the system map: a module whose own check did not answer in time is not read, never broken.
import { describe, expect, it } from "vitest";
import moduleCheck from "../server/checks/module.mjs";

const read = (state: string) => moduleCheck({ type: "module", id: "a-module" }, { map: { installs: [{ module: "a-module", state }] } }, "");

describe("the check of a module", () => {
  it.each([["running", "pass"], ["degraded", "fail"], ["incomplete", "fail"], ["unknown", "unverifiable"]])("%s on the map: %s", async (state, status) => {
    expect((await read(state)).status).toBe(status);
  });
});

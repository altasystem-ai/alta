// The engine's own manifest check (engine/lib/alta_runtime.py) knows the same capabilities as core: a capability added
// to one and not the other makes the engine refuse a runtime that core accepts.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { RUNTIME_CAPABILITIES } from "../core/runtimes/runtime";

describe("runtime capabilities: core and the engine agree", () => {
  it("the same list in engine/lib/alta_runtime.py as in core/runtimes/runtime.ts", () => {
    const py = readFileSync(new URL("../engine/lib/alta_runtime.py", import.meta.url), "utf8");
    const m = py.match(/^CAPABILITIES = \(([^)]*)\)/m);
    expect(m).toBeTruthy();
    const listed = [...m![1].matchAll(/"([^"]+)"/g)].map(x => x[1]);
    expect(listed).toEqual([...RUNTIME_CAPABILITIES]);
  });
});

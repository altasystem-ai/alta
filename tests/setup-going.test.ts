// The installs agreed to and not over, kept in the save (server/charts/going.mjs): what the setup says of itself, and
// what still goes on in the background.
import { describe, expect, it, vi } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.ALTA_USER_HOME = mkdtempSync(join(tmpdir(), "alta-going-"));
const { behindOf, goingOf, said, setupGoing, tellShell } = await import("../server/charts/going.mjs");
const AT = "2026-12-24T06:00:00.000Z", KEY = "answers.going.memory-upkeep";
const save = (v: string) => ({ answers: { [KEY]: v, "answers.setup.voice": "yes" } });

describe("an install agreed to and not over", () => {
  it("is read from the save; the setup goes on until only the background is left", () => {
    expect(goingOf(save(`${AT} alta-os memory-upkeep`))).toEqual([{ key: KEY, behind: false, charts: ["alta-os", "memory-upkeep"] }]);
    expect(setupGoing(save(`${AT} alta-os memory-upkeep`))).toBe(true);
    expect(setupGoing(save(`${AT} behind memory-upkeep`))).toBe(false);
    expect(setupGoing(save(`${AT} briefing`))).toBe(false);
    for (const v of ["", "no", `${AT}`, `${AT} ../x`]) expect(goingOf(save(v))).toEqual([]);
  });
  it("the app is told when the setup starts and when it ends, once each", () => {
    const ipc = vi.fn();
    tellShell(ipc);
    for (const v of [`${AT} alta-os x`, `${AT} alta-os x`, `${AT} behind x`, ""]) said(save(v));
    expect(ipc.mock.calls.map(c => c[0])).toEqual([{ type: "setup-going", on: true }, { type: "setup-going", on: false }]);
  });
  it("what is left in the background is said by the machine's document, until it is over", async () => {
    expect(behindOf(save(`${AT} behind memory-upkeep`))).toBe(true);
    expect(behindOf(save(`${AT} alta-os memory-upkeep`))).toBe(false);
    expect(behindOf(save(""))).toBe(false);
  });
});

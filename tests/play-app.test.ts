// scripts/vm-test/play-app.mjs, the app used on a test VM: how its steps are counted. What was not played is never said
// to have passed, and a failure stops only what needs it. The steps themselves meet a real VM only.
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// @ts-expect-error a script without types
const { STEPS, Skip, heard, line, playAll, summary } = await import("../scripts/vm-test/play-app.mjs");
type Row = { step: string; status: string; why?: string; how?: string; shot?: string };
const steps = [{ id: "a", says: "" }, { id: "b", says: "", needs: ["a"] }, { id: "c", says: "", needs: ["b"] }, { id: "d", says: "" }];
const play = (what: Record<string, () => string>): Promise<Row[]> => playAll(steps, async (s: { id: string }) => what[s.id]!(), async (s: { id: string }) => `${s.id}.png`);

describe("play-app", () => {
  it("a failure stops the steps that need it, and only them", async () => {
    const rows = await play({ a: () => { throw new Error("broken"); }, b: () => "b", c: () => "c", d: () => "d" });
    expect(rows.map(r => r.status)).toEqual(["FAIL", "SKIPPED", "SKIPPED", "PASS"]);
    expect(rows[0]).toMatchObject({ why: "broken", shot: "a.png" });
    expect(summary(rows)).toBe("RESULT: 1 passed, 1 failed, 2 not tested (b, c)");
  });
  it("a missing account is not a pass, and says how to connect it", async () => {
    const rows = await play({ a: () => { throw new Skip("no account", "npm run test:accounts"); }, b: () => "b", c: () => "c", d: () => "d" });
    expect(rows.map(r => r.status)).toEqual(["SKIPPED", "PASS", "PASS", "PASS"]);
    expect(line(rows[0])).toContain("no account · to test it: npm run test:accounts");
  });
  it("every need is a step played before", () => {
    const ids: string[] = STEPS.map((s: { id: string }) => s.id);
    for (const [i, s] of STEPS.entries()) for (const n of s.needs ?? []) expect(ids.indexOf(n), `${s.id} needs ${n}`).toSatisfy((at: number) => at >= 0 && at < i);
  });
  it("counts the words a transcription holds", () => {
    expect(heard("The blue train", '{"text":"the BLUE train."}')).toBe(1);
    expect(heard("The blue train", "a red car")).toBe(0);
  });
  it("refuses a step it does not know", () => {
    const r = spawnSync(process.execPath, [resolve("scripts/vm-test/play-app.mjs"), "--vm", "x", "--only", "nope"], { encoding: "utf8" });
    expect(r.status).toBe(2);
    expect(r.stderr).toContain("unknown step nope");
  });
});

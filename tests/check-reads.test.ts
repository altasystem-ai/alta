// The checks of GET /api/game, read cheaply: a program's same read runs once for every check of a round that asks it,
// a round runs only the checks it has no result for (one more chart's install quest asked waits for that chart's
// checks alone), and "Check again" reads everything again, once. A server in a temporary home, the fakes only.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { calls, launchServer, sandboxEnv, type Running } from "./helpers/server";

let s: Running;
const get = async (path: string) => {
  const r = await fetch(s.base + path, { headers: { "x-alta-token": "test-token" } });
  expect(r.status).toBe(200);
  return r.json();
};
const reads = (from: number) => calls(s.home).slice(from).filter(c => c.bin === "openclaw").map(c => c.argv.join(" "));
const twice = (list: string[]) => list.filter((x, i) => list.indexOf(x) !== i);

beforeAll(async () => {
  const env = sandboxEnv(undefined, { FAKE_OPENCLAW_DELAY_MS: "150" });
  s = await launchServer(["--allow-install", "--allow-setup"], { env, home: env.ALTA_USER_HOME });
}, 20000);
afterAll(() => s?.stop());

describe("the checks of the game", () => {
  it("runs each read of a program once in a round, however many checks ask it", async () => {
    const g = await get("/api/game");
    expect(Object.keys(g.checks).length).toBeGreaterThan(0);
    const first = reads(0);
    expect(first).toContain("agents list --json");
    expect(twice(first)).toEqual([]);
  }, 30000);
  it("serves the results it holds, and runs only the checks it has none for", async () => {
    const before = calls(s.home).length;
    await get("/api/game");
    expect(calls(s.home).length).toBe(before);
    const g = await get("/api/game?install=cto");
    expect(g.game.branches.flatMap((b: any) => b.quests).some((q: any) => q.uid === "core.cto.install")).toBe(true);
    // The agents' list was read a moment ago: the chart's checks share it.
    expect(reads(before)).not.toContain("agents list --json");
  }, 30000);
  it("reads every check again on \"Check again\", each read once", async () => {
    const before = calls(s.home).length;
    await get("/api/game?fresh=1");
    const again = reads(before);
    expect(again).toContain("agents list --json");
    expect(twice(again)).toEqual([]);
  }, 30000);
  it("waits only for the checks of the quests a page plays, and serves the others as last read", async () => {
    const all = await get("/api/game?install=cto");
    const quest = all.game.branches.flatMap((b: any) => b.quests).find((q: any) => q.uid === "core.cto.install");
    expect(quest.steps.some((x: any) => x.check)).toBe(true);
    await new Promise(r => setTimeout(r, 2100));   // "Check again" is taken once every 2 s
    const g = await get("/api/game?fresh=1&install=cto&quest=core.cto.install");
    expect(g.checking).toBe(true);
    expect(Object.keys(g.checks).sort()).toEqual(Object.keys(all.checks).sort());
    // The others have run again behind: read a moment later, everything is fresh.
    await expect.poll(async () => (await get("/api/game?install=cto&quest=core.cto.install")).checking, { timeout: 20000, interval: 300 }).toBeUndefined();
    // Without a quest, "Check again" waits for every check.
    await new Promise(r => setTimeout(r, 2100));
    expect((await get("/api/game?fresh=1")).checking).toBeUndefined();
  }, 60000);
});

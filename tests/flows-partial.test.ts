// A step that joins items and goes on without those whose steps failed (`partial`, alta-flow-0.1 §4). The pure rules
// of the run, then the same flow played to its end on the local engine.
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { checkFlow, type Flow } from "../core/flows/flow";
import { agentMessage, begin, ioOf, leftOut, ready, retryProblem, scriptInput, settle, startRun, type Outcome, type Run } from "../core/flows/run";

const T = "2026-12-24T09:00:00.000Z";
const flow = (over: Record<string, unknown> = {}): Flow => ({
  schema: "alta.flow/0.1", id: "sources", version: "0.1.0", title: { en: "Sources", fr: "Sources" }, inputs: {},
  steps: [
    { id: "find", title: { en: "Find", fr: "Trouver" }, by: "script", run: "scripts/find.mjs", writes: ["list"] },
    { id: "read", title: { en: "Read", fr: "Lire" }, by: "script", run: "scripts/read.mjs", after: ["find"], each: "list", reads: ["list"], writes: ["notes"] },
    { id: "review", title: { en: "Review", fr: "Relire" }, by: "script", run: "scripts/review.mjs", after: ["read"], each: "list", reads: ["notes"], verdict: { back: "read", max: 1 } },
    { id: "join", title: { en: "Join", fr: "Croiser" }, by: "script", run: "scripts/join.mjs", after: ["review"], partial: true, reads: ["notes"], writes: ["map"], ...over },
    { id: "keep", title: { en: "Keep", fr: "Garder" }, by: "script", run: "scripts/keep.mjs", after: ["join"], reads: ["notes", "map"], writes: ["shelf"] },
  ],
  outputs: ["shelf"],
} as Flow);

const play = (f: Flow, run: Run, key: string, o: Outcome) => settle(f, begin(f, run, key, T), key, o, T);
const listed = (f: Flow, ids: string[]) => play(f, startRun(f, "20261224-partial", {}, T), "find", { ok: true, items: { list: ids.map(id => ({ id })) } });

describe("a join that goes on without the items that failed", () => {
  it("the join waits for the others, then starts without the item that failed; the run ends done and says which", () => {
    const f = flow();
    expect(checkFlow(f)).toEqual([]);
    let r = listed(f, ["a", "b", "c"]);
    r = play(f, r, "read@a", { ok: false, error: "no answer" });
    expect(ready(f, r)).toEqual(["read@b", "read@c"]);
    r = play(f, r, "read@b", { ok: true });
    r = play(f, r, "review@b", { ok: true, verdict: "yes" });
    r = play(f, r, "read@c", { ok: true });
    expect(ready(f, r)).toEqual(["review@c"]);   // c still goes: the join waits for it
    r = play(f, r, "review@c", { ok: true, verdict: "no", comment: "wrong" });   // one round at most: c is refused for good
    expect(ready(f, r)).toEqual(["join"]);
    expect(r.state).toBe("running");
    expect(ioOf(f, r, "join").reads.notes).toEqual({ b: "work/notes@b" });   // c's note was written, but refused
    expect(leftOut(f, r, "join")).toEqual({ a: "read@a: no answer", c: "review@c: 1 rounds without a yes" });
    expect(agentMessage(f, r, "join", "/run", "Join.")).toContain("Left out, because one of their steps failed (go on without them, and say so):\n- a: read@a: no answer");
    r = play(f, r, "join", { ok: true });
    expect(ioOf(f, r, "keep").reads.notes).toEqual({ b: "work/notes@b" });
    expect((scriptInput(f, r, "keep", "/run") as any).left).toHaveProperty("a");
    r = play(f, r, "keep", { ok: true });
    expect(r).toMatchObject({ state: "done", endedAt: T });
    expect(r.error).toBeUndefined();
    expect(r.steps["read@a"].state).toBe("failed");
    expect(retryProblem(r)).toMatch(/the run is done/);
  });

  it("every item failed: nothing to join, the run fails", () => {
    const f = flow();
    let r = listed(f, ["a", "b"]);
    r = play(f, r, "read@a", { ok: false, error: "x" });
    expect(r.state).toBe("running");
    r = play(f, r, "read@b", { ok: false, error: "y" });
    expect(r).toMatchObject({ state: "failed", error: "x", failedStep: "read@a" });
  });

  it("the join itself fails: the run fails, items left out or not", () => {
    const f = flow();
    let r = listed(f, ["a", "b"]);
    r = play(f, r, "read@a", { ok: false, error: "x" });
    r = play(f, r, "read@b", { ok: true });
    r = play(f, r, "review@b", { ok: true, verdict: "yes" });
    r = play(f, r, "join", { ok: false, error: "z" });
    expect(r.state).toBe("failed");
  });

  it("without partial, one item that fails holds the join back, as before", () => {
    const f = flow({ partial: undefined });
    let r = listed(f, ["a", "b"]);
    r = play(f, r, "read@a", { ok: false, error: "x" });
    r = play(f, r, "read@b", { ok: true });
    r = play(f, r, "review@b", { ok: true, verdict: "yes" });
    expect(r).toMatchObject({ state: "failed", error: "x", failedStep: "read@a" });
    expect(leftOut(f, r, "join")).toEqual({});
  });

  it("partial is true, on a join only (flow.partial)", () => {
    const rule = (f: Flow) => checkFlow(f).join("\n");
    expect(rule(flow({ partial: false }))).toContain("flow.partial");
    expect(rule(flow({ each: "list" }))).toContain("flow.partial");
    expect(rule(flow({ after: ["find"], reads: ["list"] }))).toContain("flow.partial");
  });
});

describe("on the local engine", () => {
  const home = mkdtempSync(join(tmpdir(), "alta-partial-"));
  const before = { HOME: process.env.HOME, ALTA_USER_HOME: process.env.ALTA_USER_HOME, ALTA_FLOWS_HOME: process.env.ALTA_FLOWS_HOME };
  beforeAll(() => { process.env.HOME = home; process.env.ALTA_USER_HOME = home; process.env.ALTA_FLOWS_HOME = join(home, "flows"); });
  afterAll(() => { for (const [k, v] of Object.entries(before)) if (v === undefined) delete process.env[k]; else process.env[k] = v; });

  it("one source of three fails: the run ends done with the two others", async () => {
    const folder = join(home, "sources");
    mkdirSync(join(folder, "scripts"), { recursive: true });
    const script = (name: string, body: string) => writeFileSync(join(folder, "scripts", `${name}.mjs`),
      `import { mkdirSync, readFileSync, writeFileSync } from "node:fs";\nconst i = JSON.parse(readFileSync(0, "utf8"));\nfor (const d of Object.values(i.writes)) mkdirSync(d, { recursive: true });\n${body}\n`);
    script("find", `writeFileSync(i.writes.list + "/items.json", JSON.stringify({ items: [{ id: "a" }, { id: "b" }, { id: "c" }] }));`);
    script("read", `if (i.item === "b") { console.error("unreadable"); process.exit(1); } writeFileSync(i.writes.notes + "/note.md", i.item);`);
    script("review", `console.log('{"verdict":"yes"}');`);
    script("join", `writeFileSync(i.writes.map + "/map.json", JSON.stringify({ notes: Object.keys(i.reads.notes), left: i.left }));`);
    script("keep", `writeFileSync(i.writes.shelf + "/shelf.json", "{}");`);
    writeFileSync(join(folder, "flow.json"), JSON.stringify(flow()));
    const store = await import("../server/flows/store.mjs" as any);
    const { createLocalEngine } = await import("../server/flows/local.mjs" as any);
    store.approve(folder);
    const engine = createLocalEngine({});
    const run = engine.start({ folder, inputs: {}, id: "20261224-local" });
    await engine.idle(run.id);
    const now = engine.get(run.id);
    expect(now.state).toBe("done");
    const { readFileSync } = await import("node:fs");
    const map = JSON.parse(readFileSync(engine.file(run.id, "work/map/map.json"), "utf8"));
    expect(map.notes).toEqual(["a", "c"]);
    expect(map.left.b).toContain("unreadable");
  });
});

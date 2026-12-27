// The guard's sync repair (RFC 0004 lot 4e), in a temporary home with the fakes: an object the last document showed
// missing (`ObjectMissing`) whose part is `safe` (an automation that spends nothing, executor marked repair "auto") is
// put back once by applying its part again, then, still missing, asked: a todo and one journal line. While the guard
// puts it back, the document has no todo for it. A changed object (`ObjectModified`) is never put back by itself.
// No repair runs on this machine: the round's `run` is a fake, `observe` is a fake answer.
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";
import { writeShape } from "./helpers/charts";

const env = sandboxEnv();
const HOME = env.ALTA_USER_HOME;
Object.assign(process.env, env);

const T = Date.parse("2026-12-08T09:00:00Z");
const TARGET = "m-test01";
const CHART = {
  schema: "alta.chart/engine", id: "tidy-up", version: "1.0.0", kind: "agent",
  title: { en: "Tidy up", fr: "Rangement" }, summary: { en: "Tidies.", fr: "Range." },
  author: "someone", license: "MIT", price: "free", origin: "community",
  support: { platforms: [{ os: "macos" }] }, capabilities: ["install"],
  agents: [{ id: "tidier", name: { en: "Tidier", fr: "Rangeur" }, summary: { en: "Tidies.", fr: "Range." }, files: [], permissions: { tools: { allow: [], deny: [] } } }],
  automations: [{ key: "tidy", title: { en: "Tidy every day", fr: "Ranger chaque jour" }, agent: "tidier", schedule: { daily: "08:00" }, message: "m.md", spends: "none" }],
  parts: [
    { id: "agent", do: "agent.create", args: { agent: "tidier" }, proof: [] },
    { id: "tidy", do: "automation.enable", args: { key: "tidy" }, proof: [] },
  ],
  proofs: { ready: [], alive: [] },
};
const READY = { state: "Ready", since: "2026-12-01T08:00:00Z" };

function install() {
  const folder = mkdtempSync(join(tmpdir(), "chart-"));
  writeShape(folder, CHART);
  const d = join(HOME, ".local/state/alta/charts/tidy-up");
  mkdirSync(d, { recursive: true });
  writeFileSync(join(d, "release.json"), JSON.stringify({ chart: "tidy-up", version: "1.0.0", revision: 2, digest: "x", values: {}, installedAt: "2026-12-01T08:00:00Z", conditions: { "part-agent": READY, "part-tidy": READY }, folder, render: {}, bindings: { mind: "claude" } }));
  mkdirSync(join(HOME, ".config/alta"), { recursive: true });
  writeFileSync(join(HOME, ".config/alta/system.toml"), `target = "${TARGET}"\n`);
}

const owner = { chart: "tidy-up", revision: 2 };
let agentOwner = owner;
// The runtime holds the agent; the automation is gone (removed by hand), whatever the guard does: the fake run fixes nothing.
const observe = async () => ({ agents: [{ agent: "tidier", owner: agentOwner, present: true }], automations: [], skills: [] });
const ran: any[] = [];
const run = async (r: any) => { ran.push(r); return { ok: true }; };
const pass = async () => ({ status: "pass" });
const doc = () => JSON.parse(readFileSync(join(HOME, ".local/state/alta/system.json"), "utf8"));
const ledger = () => { try { return readFileSync(join(HOME, ".local/share/lifecycle/guardian/actions.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l)); } catch { return []; } };
const AUTOMATION = `${TARGET}/default/tidy-up/automation/tidy`;
const fresh = (now: number) => expect(doc().at).toBe(new Date(now).toISOString());
const object = (id: string) => doc().releases.find((r: any) => r.chart === "tidy-up").objects.find((o: any) => o.id === id);

describe("the guard puts a missing object back once, then asks", () => {
  let guard: any;
  beforeAll(async () => { install(); guard = await import("../server/charts/guard.mjs" as any); });

  it("first seen missing: no todo, the guard will put it back", async () => {
    await guard.guardOnce({ caps: { repair: true }, now: T, check: pass, run, observe });
    fresh(T);
    expect(object(AUTOMATION)).toMatchObject({ sync: "out-of-sync", reason: "ObjectMissing" });
    expect(doc().todo).toEqual([]);
    expect(ran).toEqual([]);
  });

  it("next round: the part is applied again, once, through its own executor; the journal says it", async () => {
    await guard.guardOnce({ caps: { repair: true }, now: T + 300_000, check: pass, run, observe });
    fresh(T + 300_000);
    expect(ran).toEqual([{ id: "reapply-tidy", kind: "part.reapply", executor: "automation.enable", args: { key: "tidy" } }]);
    expect(ledger().filter(l => l.kind === "part.reapply" && l.result === "ran")).toEqual([
      expect.objectContaining({ marker: "DONE", chart: "tidy-up", repair: "reapply-tidy", part: "tidy", attempt: 1, class: "safe", policy: "auto", object: AUTOMATION, target: TARGET }),
    ]);
    // Still missing after its one run: reported, as a todo.
    expect(doc().todo).toEqual([expect.objectContaining({ chart: "tidy-up", step: "part-tidy", why: "ObjectMissing", needs: "person" })]);
    expect(object(AUTOMATION).lastRepair).toMatchObject({ repair: "reapply-tidy", kind: "part.reapply", result: "ran" });
  });

  it("still missing: never run again; asked once in the journal, the todo stays", async () => {
    await guard.guardOnce({ caps: { repair: true }, now: T + 600_000, check: pass, run, observe });
    await guard.guardOnce({ caps: { repair: true }, now: T + 900_000, check: pass, run, observe });
    fresh(T + 900_000);
    expect(object(AUTOMATION).lastRepair).toMatchObject({ repair: "reapply-tidy", kind: "part.reapply", result: "asked" });
    expect(ran).toHaveLength(1);
    expect(ledger().filter(l => l.kind === "part.reapply" && l.result === "asked")).toEqual([
      expect.objectContaining({ marker: "ASK", repair: "reapply-tidy", reason: "tried", class: "person", object: AUTOMATION }),
    ]);
    expect(doc().todo.map((t: any) => t.step)).toEqual(["part-tidy"]);
  });

  it("a changed object (an agent labelled for another chart) is never put back by itself: a todo only", async () => {
    agentOwner = { chart: "someone-else", revision: 2 };
    await guard.guardOnce({ caps: { repair: true }, now: T + 1_200_000, check: pass, run, observe });
    await guard.guardOnce({ caps: { repair: true }, now: T + 1_500_000, check: pass, run, observe });
    fresh(T + 1_500_000);
    expect(object(`${TARGET}/default/tidy-up/agent/tidier`)).toMatchObject({ sync: "out-of-sync", reason: "ObjectModified" });
    expect(ran).toHaveLength(1);
    expect(ledger().filter(l => l.part === "agent")).toEqual([]);
    expect(doc().todo).toContainEqual(expect.objectContaining({ step: "part-agent", why: "ObjectModified", needs: "person" }));
  });

  it("the machine switch off: a missing object is a todo at once, nothing runs", async () => {
    const before = ran.length;
    const st = JSON.parse(readFileSync(join(HOME, ".local/state/alta/guard/state.json"), "utf8"));
    st.sync.tried = {};
    writeFileSync(join(HOME, ".local/state/alta/guard/state.json"), JSON.stringify(st));
    await guard.guardOnce({ caps: {}, now: T + 1_800_000, check: pass, run, observe });
    fresh(T + 1_800_000);
    expect(ran).toHaveLength(before);
    expect(doc().todo.map((t: any) => t.step)).toContain("part-tidy");
  });
});

// A round of the guard asks each program the same question once (server/checks/run.mjs `sharingRound`), again after a
// repair and after an answer that failed; the machine's document, written at the end, reads the runtime as it is then.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { writeShape } from "./helpers/charts";
import { sandboxEnv } from "./helpers/server";

const env = sandboxEnv();
const HOME = env.ALTA_USER_HOME, LOG = join(HOME, "calls.jsonl");
Object.assign(process.env, env, { FAKE_LOG: LOG });
const { guardOnce } = await import("../server/charts/guard.mjs" as any);
const { forgetReads, inRound, outsideRound, run, sharingReads, sharingRound } = await import("../server/checks/run.mjs" as any);

const asked = (words: string) => { try { return readFileSync(LOG, "utf8").split("\n").filter(l => l && JSON.stringify(JSON.parse(l).argv ?? JSON.parse(l)).replace(/[",]+/g, " ").includes(words)).length; } catch { return 0; } };
const proof = (id: string, check: object, more = {}) => ({ id, title: { en: id, fr: id }, check, every: "5m", ...more });

describe("a round of the guard", () => {
  beforeEach(() => { rmSync(LOG, { force: true }); forgetReads(); });

  it("asks the runtime once for all its automations and agents, then once for the document", async () => {
    const folder = join(HOME, "chart"), rel = join(HOME, ".local/state/alta/charts/many");
    mkdirSync(folder, { recursive: true }); mkdirSync(rel, { recursive: true });
    const auto = (n: number) => proof(`auto-${n}`, { type: "automation", key: `job-${n}` });
    writeShape(folder, { schema: "alta.chart/engine", id: "many", version: "1.0.0", kind: "agent", title: { en: "Many", fr: "Many" }, capabilities: [], parts: [], agents: [{ id: "helper", title: { en: "Helper", fr: "Aide" } }],
      proofs: { ready: [], alive: [auto(1), auto(2), auto(3), proof("agent-1", { type: "agent", id: "main" }), proof("agent-2", { type: "agent", id: "other" })] } });
    writeFileSync(join(rel, "release.json"), JSON.stringify({ chart: "many", version: "1.0.0", revision: 1, digest: "x", values: {}, installedAt: "2026-12-05T09:00:00Z", conditions: {}, folder, render: {}, runtime: { id: "openclaw", adapter: "alta.runtime/0.1", target: "local" } }));
    const times: string[] = [];
    const rows = await guardOnce({ now: Date.now(), run: async () => ({ ok: true }), send: null, timed: (what: string) => times.push(what) });
    expect(rows.filter((r: any) => /^(auto|agent)-/.test(r.proof)).map((r: any) => r.status)).toHaveLength(5);
    expect(times).toEqual(expect.arrayContaining(["many auto-1", "many agent-2", "the machine's document"]));
    // The automations read them once, the agents' own check once, the document once: never once per proof.
    expect(asked("cron list")).toBe(2);
    expect(asked("skills list --agent main")).toBe(2);
    expect(asked("agents list")).toBe(3);
  });

  it("asks again after a repair, after an answer that failed, and out of the round", async () => {
    const count = join(HOME, "count"), once = () => run(process.execPath, ["-e", `require("fs").appendFileSync(${JSON.stringify(count)}, "x")`]);
    const fails = () => run(process.execPath, ["-e", `require("fs").appendFileSync(${JSON.stringify(count)}, "f"); process.exit(1)`]);
    const seen = () => { try { return readFileSync(count, "utf8"); } catch { return ""; } finally { rmSync(count, { force: true }); } };
    await sharingRound(async () => { await once(); await Promise.all([once(), once()]); });
    expect(seen()).toBe("x");
    forgetReads();
    await sharingRound(async () => { await once(); await outsideRound(once); forgetReads(); await once(); await once(); });
    expect(seen()).toBe("xxx");
    await sharingRound(async () => { await fails(); await fails(); });
    expect(seen()).toBe("ff");
    // The screens keep their short sharing, answers that failed included.
    await sharingReads(async () => { await fails(); await fails(); });
    expect(seen()).toBe("f");
    // What takes several programs is shared in a round only, and only when it could tell everything.
    let n = 0;
    const read = async () => ++n, even = (x: number) => x % 2 === 0;
    await sharingReads(async () => { await inRound("k", read, () => true); await inRound("k", read, () => true); });
    expect(n).toBe(2);
    expect(await sharingRound(async () => [await inRound("j", read, even), await inRound("j", read, even), await inRound("j", read, even)])).toEqual([3, 4, 4]);
    await expect(sharingRound(() => inRound("z", async () => { throw new Error("no"); }, () => true))).rejects.toThrow("no");
  });
});

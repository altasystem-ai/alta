// `alta install --yes` prints the words of a step's plan card that the owner reads before it (its hint): the setting of
// the runtime that keeps spaces apart is global to the runtime and changes the owner's other agents, and the command
// says so even when the step is already there (the setting stays and still applies). The steps are the install plan's
// own (core/charts/plan.ts), the server a stand-in that answers the routes the command reads: nothing runs.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { installPlan } from "../core/charts/plan";
import { drive } from "../tools/cli/src/release";

const ROOT = join(import.meta.dirname, "..");
const chart = JSON.parse(readFileSync(join(ROOT, "runtimes/conformance/hello/chart.json"), "utf8"));
const steps = installPlan(chart, { runtime: "openclaw", space: "atelier-nord" }).install.steps as any[];
const sep = steps.find(s => s.id === "separate-tools-sessions-visibility");
const key = (c: any) => JSON.stringify(Object.keys(c).sort().reduce((o: any, k) => ({ ...o, [k]: c[k] }), {}));

/** A stand-in for the machine's server: the quest holds only the separation step; its check passes or not. */
function server(passes: boolean) {
  const uid = "core.atelier-nord.hello.install";
  const game = { game: { branches: [{ quests: [{ uid, steps: [sep] }] }] }, checks: { [key(sep.check)]: { status: passes ? "pass" : "fail" } } };
  const s = {
    base: "http://stand-in",
    get: async (p: string) => (p.startsWith("/api/game") ? { status: 200, body: game } : { status: 200, body: { state: "ok" } }),
    post: async (p: string) => (p === "/api/runs/plan" ? { status: 200, body: { planId: "p", card: { summary: "Set tools.sessions.visibility to \"agent\" in OpenClaw" } } } : { status: 200, body: { id: "r" } }),
    put: async () => ({ status: 200, body: {} }),
  };
  return { s, uid };
}

describe("alta install --yes prints a step's notice", () => {
  it("the plan's step carries it, in English and French", () => {
    expect(sep.hint.en).toMatch(/A setting global to the runtime \(tools\.sessions\.visibility\), for every agent of the machine/);
    expect(sep.hint.en).toMatch(/when it already holds this value, it stays as it is, and still applies to every agent/);
    expect(sep.hint.fr).toMatch(/Un réglage global au runtime \(tools\.sessions\.visibility\), pour tous les agents de la machine/);
    expect(sep.hint.fr).toMatch(/quand il a déjà cette valeur, il reste tel quel, et vaut toujours pour tous les agents/);
  });
  for (const passes of [true, false]) it(passes ? "already there: the line says so, then the notice" : "run: the card's summary, then the notice", async () => {
    const { s, uid } = server(passes);
    let out = "";
    const code = await drive(s as never, uid, { out: x => { out += x + "\n"; }, err: x => { out += x + "\n"; }, cwd: ROOT }, 5000);
    expect(code).toBe(0);
    expect(out).toContain(passes ? "separate-tools-sessions-visibility: already there\n      A setting global to the runtime (tools.sessions.visibility)" : "separate-tools-sessions-visibility: Set tools.sessions.visibility to \"agent\" in OpenClaw\n      A setting global to the runtime");
    expect(out).toContain("the owner's other agents included");
  }, 20000);
});

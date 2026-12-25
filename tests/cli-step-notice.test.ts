// `alta install --yes` prints the words of a step's plan card that the owner reads before it (its hint), even when the
// step is already there. No step of a chart's own install plan carries such words for an agent today (an agent of a
// space keeps the runtime's own tools, alta-runtime §2.2a), so the step here is the plan's own agent step
// (core/charts/plan.ts) with a notice added as a fixture; the server is a stand-in that answers the routes the command
// reads: nothing runs.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { installPlan } from "../core/charts/plan";
import { drive } from "../tools/cli/src/release";

const ROOT = join(import.meta.dirname, "..");
const chart = JSON.parse(readFileSync(join(ROOT, "runtimes/conformance/hello/chart.json"), "utf8"));
const steps = installPlan(chart, { runtime: "openclaw", space: "atelier-nord" }).install.steps as any[];
const agent = steps.find(s => s.run?.do === "agent.create");
const NOTICE = { en: "A notice of this step, read before it runs.", fr: "Un avis de cette étape, lu avant qu'elle tourne." };
const sep = { ...agent, hint: NOTICE };
const key = (c: any) => JSON.stringify(Object.keys(c).sort().reduce((o: any, k) => ({ ...o, [k]: c[k] }), {}));

/** A stand-in for the machine's server: the quest holds only one step (the agent's); its check passes or not. */
function server(passes: boolean, step = sep) {
  const uid = "core.atelier-nord.hello.install";
  const game = { game: { branches: [{ quests: [{ uid, steps: [step] }] }] }, checks: { [key(step.check)]: { status: passes ? "pass" : "fail" } } };
  const s = {
    base: "http://stand-in",
    get: async (p: string) => (p.startsWith("/api/game") ? { status: 200, body: game } : { status: 200, body: { state: "ok" } }),
    post: async (p: string) => (p === "/api/runs/plan" ? { status: 200, body: { planId: "p", card: { summary: "Create the agent atelier-nord--hello" } } } : { status: 200, body: { id: "r" } }),
    put: async () => ({ status: 200, body: {} }),
  };
  return { s, uid };
}

describe("alta install --yes prints a step's notice", () => {
  it("the plan's agent step of a space carries no words about the runtime's session tools", () => {
    expect(agent.hint).toBeUndefined();
    expect(JSON.stringify(steps)).not.toMatch(/session tools|outils de session|group:sessions|sessions\.visibility/);
  });
  for (const passes of [true, false]) it(passes ? "already there: the line says so, then the notice" : "run: the card's summary, then the notice", async () => {
    const { s, uid } = server(passes);
    let out = "";
    const code = await drive(s as never, uid, { out: x => { out += x + "\n"; }, err: x => { out += x + "\n"; }, cwd: ROOT }, 5000);
    expect(code).toBe(0);
    expect(out).toContain(passes ? `${sep.id}: already there\n      ${NOTICE.en}` : `${sep.id}: Create the agent atelier-nord--hello\n      ${NOTICE.en}`);
  }, 20000);
});

describe("alta install --yes goes on without an optional sign-in", () => {
  it("the key of sales' mailbox: left out and said, nothing planned, the install ends well", async () => {
    const sales = JSON.parse(readFileSync(join(ROOT, "modules/sales/chart.json"), "utf8"));
    const signin = (installPlan(sales, { runtime: "openclaw", space: "atelier-nord" }).install.steps as any[]).find(x => x.id === "signin-mailbox");
    expect(signin).toMatchObject({ optional: true, run: { do: "flow.secret" } });
    const { s, uid } = server(false, signin);
    const posted: string[] = [];
    let out = "", err = "";
    const code = await drive({ ...s, post: async (p: string) => { posted.push(p); return s.post(p); } } as never, uid, { out: x => { out += x + "\n"; }, err: x => { err += x + "\n"; }, cwd: ROOT }, 5000);
    expect(code, err).toBe(0);
    expect(posted).toEqual([]);
    expect(out).toContain("signin-mailbox: left out, it is optional; the app offers it");
    // Its proof is said left out too, and is not something still to do.
    expect(out).toContain("  left out ");
    expect(out).not.toContain("some proofs do not hold yet");
  }, 20000);
});

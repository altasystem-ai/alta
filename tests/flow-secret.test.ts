// flow.secret and the check flow-secret (RFC 0071): a password or key a flow needs, typed in the card, kept in the flows'
// secrets file and nowhere else.
import { mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { installPlan } from "../core/charts/plan";
import { sandboxEnv } from "./helpers/server";
import { chartAt } from "./helpers/charts";

const home = mkdtempSync(join(tmpdir(), "alta-flow-secret-"));
Object.assign(process.env, sandboxEnv(home), { ALTA_FLOWS_HOME: join(home, "flows") });
const { createEngine } = await import("../server/runs/engine.mjs" as any);
const { runCheck } = await import("../server/checks/index.mjs" as any);
const { secretValue, secretsFile } = await import("../server/flows/doers.mjs" as any);
const { signinsOfRun } = await import("../server/system/signins.mjs" as any);
const engine = createEngine({ caps: { setup: true }, host: { os: "macos", mode: "local", has: ["terminal", "browser", "keychain", "gui"] } });
const args = { name: "SMTP_PASSWORD", label: "Email (SMTP)" };
const give = async (value: string, given: Record<string, string> = args) => {
  const p = await engine.plan("flow.secret", given);
  const r = await engine.run(p.planId, { agree: true, secrets: { key: value } });
  let v = engine.get(r.id);
  for (let i = 0; i < 100 && v.state === "running"; i++) { await new Promise(x => setTimeout(x, 20)); v = engine.get(r.id); }
  return { card: p.card, run: v };
};
const check = (name = "SMTP_PASSWORD") => runCheck({ type: "flow-secret", name });

describe("a secret a flow needs", () => {
  it("is asked, kept in the flows' secrets file (0600) as it was typed, and shown nowhere", async () => {
    expect((await check()).status).toBe("fail");
    const typed = `ab cd "ef'=gh#`;
    const { card, run } = await give(typed);
    expect(card.already).toBeUndefined();
    expect(run.state, JSON.stringify(run)).toBe("ok");
    expect(JSON.stringify(run)).not.toContain(typed.slice(0, 8));
    expect(secretValue("SMTP_PASSWORD")).toBe(typed);
    expect(statSync(secretsFile()).mode & 0o777).toBe(0o600);
    expect(await check()).toMatchObject({ status: "pass", detail: "SMTP_PASSWORD is set" });
  });
  it("another one takes its place; the other lines stay as they are", async () => {
    writeFileSync(secretsFile(), `# mine\nOTHER_KEY=x y\nSMTP_PASSWORD=old\n`, { mode: 0o600 });
    const { card } = await give("new-one");
    expect(card.already.en).toMatch(/takes its place/);
    expect(readFileSync(secretsFile(), "utf8")).toBe(`# mine\nOTHER_KEY=x y\nSMTP_PASSWORD="new-one"\n`);
  });
  it("a run that ended well after the machine was read is followed, never played again", async () => {
    const since = Date.now(), { run } = await give("new-one"), step = { run: { do: "flow.secret", args } };
    expect((await engine.planStep(step, {}, {}, { since })).card.following).toBe(run.id);
    expect((await engine.planStep(step, {}, {}, { since: Date.now() + 1000 })).card.following).toBeUndefined();
    expect((await engine.planStep(step)).card.following).toBeUndefined();
  });
  it("two lines are refused; a variable of the engine is never one", async () => {
    expect((await give("a\nb")).run).toMatchObject({ state: "failed" });
    expect(secretValue("SMTP_PASSWORD")).toBe("new-one");
    await expect(engine.plan("flow.secret", { ...args, name: "ALTA_TOKEN" })).rejects.toThrow();
    await expect(engine.plan("flow.secret", { ...args, key: "typed" })).rejects.toThrow(/secret-in-args/);
  });
  it("a variable of the server's environment proves nothing for the worker: still asked, and what is typed comes first", async () => {
    process.env.LOVABLE_API_KEY = "of-the-server";
    try {
      expect((await check("LOVABLE_API_KEY")).status).toBe("fail");
      const { card } = await engine.plan("flow.secret", { name: "LOVABLE_API_KEY", label: "Lovable" });
      expect([card.blocked, card.already]).toEqual([undefined, undefined]);
      writeFileSync(secretsFile(), "LOVABLE_API_KEY=typed\n", { mode: 0o600 });
      expect(secretValue("LOVABLE_API_KEY")).toBe("typed");
    } finally { delete process.env.LOVABLE_API_KEY; }
  });
  it("each space has its own: another one is asked for it, and changing it changes nothing elsewhere", async () => {
    writeFileSync(secretsFile(), "SMTP_PASSWORD=mine\n", { mode: 0o600 });
    const inShop = { type: "flow-secret", name: "SMTP_PASSWORD", space: "shop" };
    expect((await runCheck(inShop)).status).toBe("fail");
    expect(secretValue("SMTP_PASSWORD", "shop")).toBeUndefined();
    await give("of-the-shop", { ...args, space: "shop" });
    expect((await runCheck(inShop)).status).toBe("pass");
    expect([secretValue("SMTP_PASSWORD"), secretValue("SMTP_PASSWORD", "shop")]).toEqual(["mine", "of-the-shop"]);
    expect(statSync(secretsFile("shop")).mode & 0o777).toBe(0o600);
  });
  it("a word that is no space id is refused, never kept for `default`", async () => {
    for (const space of ["a--b", "a-"]) await expect(engine.plan("flow.secret", { ...args, space })).rejects.toThrow(/bad arguments/);
  });
  it("the plan: asked for its space, required when one mission requires it, said to stay at the removal", () => {
    const chart = chartAt("modules/sales/chart.json"), own = chart.signins[Object.keys(chart.signins)[0]];
    const signins = { first: { ...own, optional: true }, second: { ...own, optional: undefined } };
    const plan = installPlan({ ...chart, signins }, { space: "shop" });
    const asked = plan.install.steps.filter((s: any) => s.run?.do === "flow.secret") as any[];
    expect(asked.map(s => [s.id, !!s.optional, s.run.args.space, s.check.space])).toEqual([["signin-second", false, "shop", "shop"]]);
    expect(plan.remove.summary.en).toContain("(SMTP_PASSWORD)");
    // A mission not chosen never asked its own: the removal does not name it.
    const values = { ...chart.values, extra: { kind: "boolean", label: { en: "Extra", fr: "Extra" }, default: false } };
    const off = installPlan({ ...chart, values, signins: { extra: { ...own, when: { value: "extra", is: [true] } } } });
    expect(off.remove.summary.en).not.toContain("SMTP_PASSWORD");
  });
  it("read again as soon as it is typed, in its own space only", () => {
    const only = signinsOfRun("flow.secret", { ...args, space: "shop" }), of = (space: string, name = "SMTP_PASSWORD") => only({ space, chart: "sales", check: { type: "flow-secret", name } });
    expect([of("shop"), of("default"), of("machine"), of("shop", "OTHER_KEY")]).toEqual([true, false, false, false]);
    expect(signinsOfRun("flow.secret", args)({ space: "machine", chart: "sales", check: { type: "flow-secret", name: "SMTP_PASSWORD" } })).toBe(true);
  });
});

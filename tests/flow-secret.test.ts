// flow.secret and the check flow-secret (RFC 0071): a password or key a flow needs, typed in the card, kept in the flows'
// secrets file and nowhere else.
import { mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";

const home = mkdtempSync(join(tmpdir(), "alta-flow-secret-"));
Object.assign(process.env, sandboxEnv(home), { ALTA_FLOWS_HOME: join(home, "flows") });
const { createEngine } = await import("../server/runs/engine.mjs" as any);
const { runCheck } = await import("../server/checks/index.mjs" as any);
const { secretValue, secretsFile } = await import("../server/flows/doers.mjs" as any);
const engine = createEngine({ caps: { setup: true }, host: { os: "macos", mode: "local", has: ["terminal", "browser", "keychain", "gui"] } });
const args = { name: "SMTP_PASSWORD", label: "Email (SMTP)" };
const give = async (value: string) => {
  const p = await engine.plan("flow.secret", args);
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
  it("set in the server's environment, which comes first: the card says to change it there", async () => {
    process.env.LOVABLE_API_KEY = "x";
    try { expect((await engine.plan("flow.secret", { name: "LOVABLE_API_KEY", label: "Lovable" })).card.blocked.en).toMatch(/environment/); } finally { delete process.env.LOVABLE_API_KEY; }
  });
});

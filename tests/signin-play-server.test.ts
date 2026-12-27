// Every Connect and Renew of System's lists, through a sandboxed server (RFC 0038 §5): the document names each
// sign-in's own action (`renew: { use, args }`), and the server plans that action alone, with no chart and no step:
// a plan card the owner agrees to. Claude is signed in (the fake keeps its login), so it is connected though no chart
// uses it, and its Renew plans; every other account is available, with Connect. A temporary home and the fakes.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchServer, sandboxEnv, type Running } from "./helpers/server";
import { checkSystem } from "../core/system/document";
import { connectionRow } from "../packages/ui-core/src/flows/connections";

describe("every Connect and Renew plays its sign-in alone", () => {
  let srv: Running;
  const H = () => ({ "X-Alta-Token": "test-token", Origin: srv.base, "Content-Type": "application/json" });
  const post = async (path: string, body: unknown) => { const r = await fetch(srv.base + path, { method: "POST", headers: H(), body: JSON.stringify(body) }); return { status: r.status, body: await r.json() as any }; };
  const doc = async () => (await (await fetch(`${srv.base}/api/system`, { headers: H() })).json()) as any;
  beforeAll(async () => {
    const env = sandboxEnv();
    writeFileSync(join(env.ALTA_USER_HOME, ".fake-claude-login"), "");
    srv = await launchServer(["--allow-install", "--allow-setup"], { env });
  }, 60000);
  afterAll(() => srv?.stop());

  it("Accounts: only what asks a sign-in; Claude Code signed in but no login of the runtime is not connected; each button's action plans", async () => {
    expect((await post("/api/system/signins/check", {})).status).toBe(200);
    let d: any;
    const ok = (x: any) => x?.connections?.find((c: any) => c.id === "provider/claude")?.signins?.some((s: any) => s.state === "ok");
    for (let i = 0; i < 40; i++) { d = await doc(); if (ok(d)) break; await new Promise(r => setTimeout(r, 250)); }
    expect(checkSystem(d)).toEqual([]);
    const accounts = d.connections.filter((c: any) => c.kind === "account");
    // Claude Code is signed in, but OpenClaw holds no Claude login the agents can use: not connected, no login listed,
    // so its first one is added (account.add).
    expect(accounts.find((c: any) => c.id === "provider/claude")).toMatchObject({ status: "available", accounts: [] });
    for (const id of ["provider/ollama", "provider/postgres-own", "provider/local", "provider/agent-chrome"]) expect(accounts.map((c: any) => c.id)).not.toContain(id);

    const buttons: { label: string; use: string; args: Record<string, unknown> }[] = [];
    for (const c of d.connections) {
      const v = connectionRow(c, d);
      if (v.action?.do === "signin") buttons.push({ label: `Connect ${c.id}`, use: v.action.use, args: v.action.args });
      for (const s of v.signins ?? []) if (s.action) buttons.push({ label: `Renew ${c.id} ${s.id}`, use: s.action.use, args: s.action.args });
    }
    expect(buttons.map(b => b.label)).toEqual(expect.arrayContaining(["Connect provider/claude", "Connect provider/codex", "Connect provider/gemini", "Connect provider/openai", "Connect provider/voyage"]));
    for (const b of buttons) {
      const p = await post("/api/runs/plan", { executor: b.use, args: b.args });
      expect(p.status, `${b.label}: ${JSON.stringify(p.body)}`).toBe(200);
      expect(p.body.planId, b.label).toBeTruthy();
    }
  });
});

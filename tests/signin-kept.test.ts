// An account already connected on the machine: POST /api/system/signins/try says whose it is and whether it answers, for
// every kind of account; another one takes the place of the one there only once its sign-in ended well. The fakes, in a
// temporary home.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { launchServer, sandboxEnv, type Running } from "./helpers/server";

let s: Running;
beforeAll(async () => { const env = sandboxEnv(); s = await launchServer(["--allow-install", "--allow-setup"], { env, home: env.ALTA_USER_HOME }); }, 30_000);
afterAll(async () => { await s?.stop(); });
const conf = () => join(s.home, "Library/Application Support/rmapi/rmapi.conf");
beforeEach(() => { rmSync(dirname(conf()), { recursive: true, force: true }); rmSync(join(s.home, ".fake-rmapi-refused"), { force: true }); });
const pair = () => { mkdirSync(dirname(conf()), { recursive: true }); writeFileSync(conf(), "devicetoken: fake\nuser: old@example.invalid\n"); };
const H = () => ({ "X-Alta-Token": "test-token", Origin: s.base, "Content-Type": "application/json" });
const post = async (path: string, body: unknown) => { const r = await fetch(`${s.base}${path}`, { method: "POST", headers: H(), body: JSON.stringify(body) }); return { status: r.status, body: await r.json() }; };
const view = async (id: string) => (await fetch(`${s.base}/api/runs/${id}`, { headers: H() })).json();
const tried = (proof: unknown) => post("/api/system/signins/try", { proof });
const RMAPI = { type: "signin", tool: "rmapi" };
async function change(code: string) {
  const p = await post("/api/runs/plan", { executor: "signin.cli", args: { tool: "rmapi", flow: "page-code", hosts: "my.remarkable.com" } });
  expect(p.status, JSON.stringify(p.body)).toBe(200);
  const r = await post("/api/runs/run", { planId: p.body.planId, agree: true });
  await expect.poll(async () => (await view(r.body.id)).live?.phase, { timeout: 8000 }).toBe("code");
  expect((await post("/api/runs/input", { id: r.body.id, code })).status).toBe(200);
  await expect.poll(async () => (await view(r.body.id)).state, { timeout: 8000 }).not.toBe("running");
  return view(r.body.id);
}

it("says whose reMarkable is paired, that it answers, or why it is refused; nothing when none is", async () => {
  expect((await tried(RMAPI)).body).toEqual({ signedIn: false });
  pair();
  expect((await tried(RMAPI)).body).toEqual({ signedIn: true, account: "old@example.invalid", answers: true });
  writeFileSync(join(s.home, ".fake-rmapi-refused"), "");
  expect((await tried(RMAPI)).body).toMatchObject({ signedIn: true, answers: false, why: expect.stringContaining("401") });
});

it("another reMarkable takes the place of the one there; a wrong code leaves it as it was", async () => {
  pair();
  expect((await change("wrong-code")).state).toBe("failed");
  expect(readFileSync(conf(), "utf8")).toContain("old@example.invalid");
  expect((await change("abcdefgh")).state).toBe("ok");
  expect((await tried(RMAPI)).body.account).toBe("abcdefgh@example.invalid");
  expect(readdirSync(dirname(conf()))).toEqual(["rmapi.conf"]);
  expect(existsSync(conf())).toBe(true);
});

it("takes the accounts of the other kinds, and refuses a proof that names none", async () => {
  for (const proof of [{ type: "account", service: "google" }, { type: "channel", id: "telegram" }, { type: "browser", site: "x.com" }]) expect((await tried(proof)).status, JSON.stringify(proof)).toBe(200);
  for (const proof of [undefined, {}, { type: "signin", tool: "postgres" }, { type: "file", path: "/etc/passwd" }, { type: "script", name: "x" }]) expect((await tried(proof)).status, JSON.stringify(proof)).toBe(400);
});

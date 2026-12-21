// An account already connected on the machine: POST /api/system/signins/try says whose it is and whether it answers, for
// every kind of account; another one takes the place of the one there only once its sign-in ended well. The fakes, in a
// temporary home.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { SIGNIN_TOOLS } from "../core/runs/signin";
import { checkProblems } from "../core/steps/checks";
// @ts-expect-error a server module, with no types
import { liveOf } from "../runtimes/openclaw/lib/linked.mjs";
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

it("asks every tool's account for a real answer: it answers, it is refused, or it is not known", async () => {
  const mark = (f: string) => { const p = join(s.home, f); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, "x\n"); return () => rmSync(p, { force: true }); };
  const undo = [mark(".fake-codex-login"), mark(".fake-gh-login"), mark(".fake-agy-login")];
  mkdirSync(join(s.home, ".gbrain"), { recursive: true }); writeFileSync(join(s.home, ".gbrain/config.json"), JSON.stringify({ openai_api_key: "k".repeat(24), voyage_api_key: "k".repeat(24) }));
  mkdirSync(join(s.home, ".openclaw"), { recursive: true }); writeFileSync(join(s.home, ".openclaw/.env"), `GEMINI_API_KEY=${"k".repeat(24)}\n`);
  const body = async (tool: string) => (await tried({ type: "signin", tool })).body;
  for (const tool of ["codex", "antigravity"]) expect(await body(tool), tool).toEqual({ signedIn: true, answers: true });
  expect(await body("gh")).toEqual({ signedIn: true, account: "fake-login", answers: true });
  for (const tool of ["openai", "voyage", "gemini"]) expect(await body(tool), tool).toEqual({ signedIn: true, answers: true });
  undo.push(mark(".fake-codex-refused"), mark(".fake-agy-refused"), mark(".fake-gh-refused"));
  const refused = mark(".fake-key-refused");
  // The prompt Codex echoes holds the word asked for: it is no answer.
  for (const tool of ["codex", "antigravity"]) expect(await body(tool), tool).toMatchObject({ signedIn: true, answers: false });
  expect(await body("gh")).toEqual({ signedIn: true, answers: false, why: "gh: Bad credentials (HTTP 401)" });
  for (const tool of ["openai", "voyage", "gemini"]) expect(await body(tool), tool).toEqual({ signedIn: true, answers: false, why: `${tool} refuses this key` });
  // The provider not reached says nothing of the key.
  refused(); undo.push(mark(".fake-key-offline"));
  for (const tool of ["openai", "voyage", "gemini"]) expect(await body(tool), tool).toEqual({ signedIn: true });
  for (const u of undo) u();
});

it("a chat channel answers now, is refused, or cannot be told", () => {
  const of = (channel: string, account: object) => liveOf({ channelAccounts: { [channel]: [account] } }, channel);
  expect(of("telegram", { connected: true, probe: { ok: true } })).toBe(1);
  expect(of("telegram", { connected: true, probe: { ok: false, status: 401 } })).toBe(0);
  expect(of("slack", { running: true })).toBeNull();
  // Linked once, not connected now: `linked` alone does not say it answers.
  expect(of("whatsapp", { linked: true, connected: true })).toBe(1);
  expect(of("whatsapp", { linked: true, connected: false })).toBe(0);
});

it("a chart declares the same test: signin and channel take live: true, never for a tool with no question, never every hour", () => {
  expect(checkProblems("c", { type: "signin", tool: "gh", live: true })).toEqual([]);
  expect(checkProblems("c", { type: "signin", mind: "claude", live: true })).toEqual([]);
  expect(checkProblems("c", { type: "channel", id: "telegram", live: true })).toEqual([]);
  expect(checkProblems("c", { type: "signin", tool: "wacli", live: true })).toHaveLength(1);
  for (const c of [{ type: "signin", tool: "gh" }, { type: "channel", id: "telegram" }, { type: "account", service: "google" }]) expect(checkProblems("c", { ...c, live: "yes" })).toHaveLength(1);
  // A tool added to the table is confirmed and tested too: only the machine's own Postgres is nobody's account, and
  // only wacli has no question that changes nothing.
  for (const t of SIGNIN_TOOLS.filter(x => !x.practice)) {
    expect(!!t.kept, t.id).toBe(t.id !== "postgres");
    expect(!!t.live, t.id).toBe(!["postgres", "wacli"].includes(t.id));
  }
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

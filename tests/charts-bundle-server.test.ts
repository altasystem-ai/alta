// A bundle through the server (RFC 0037): the template answers its members and one consent for all of them; the
// consent writes the bundle's release and one release per member, each its own instance of the space; an optional
// member may be left out; the machine's document lists the members. In a temporary home with the fakes.
import { releaseFile } from "./helpers/releases";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchServer, sandboxEnv, type Running } from "./helpers/server";
import { main } from "../tools/cli/src/main";

const ROOT = join(import.meta.dirname, "..");

describe("a bundle installs its members after one consent", () => {
  const env = sandboxEnv(undefined, { ALTA_CHARTS: [join(ROOT, "examples/chart-agent"), join(ROOT, "examples/chart-bundle")].join(":") });
  let srv: Running | undefined, base = "", H: Record<string, string> = {};
  const post = async (path: string, body: unknown) => { const r = await fetch(base + path, { method: "POST", headers: H, body: JSON.stringify(body) }); return { status: r.status, body: await r.json() }; };

  beforeAll(async () => {
    srv = await launchServer(["--allow-install"], { env });
    base = srv.base;
    H = { "X-Alta-Token": "test-token", Origin: base, "Content-Type": "application/json" };
  });
  afterAll(() => srv?.stop());

  it("the template says each member, its state here, and one consent that sums theirs", async () => {
    const t = await post("/api/charts/template", { id: "space-starter" });
    expect(t.status, JSON.stringify(t.body)).toBe(200);
    expect(t.body.members.map((m: any) => [m.chart, m.state, m.optional ?? false])).toEqual([["space-lead", "install", false], ["social-posts", "install", false], ["morning-brief", "install", true]]);
    expect(t.body.members[0].roles).toEqual(["lead"]);
    const steps = t.body.plan.install.steps.map((s: any) => s.id);
    expect(steps).toEqual(["consent", "member-space-lead", "member-social-posts", "member-morning-brief", "ready-1", "ready-2"]);
    expect(t.body.plan.install.steps[0].hint.en).toContain("Space starter installs 3 charts");
  }, 20_000);

  it("a member that is not optional cannot be left out", async () => {
    expect((await post("/api/charts/consent", { id: "space-starter", without: ["space-lead"] })).status).toBe(400);
  });

  it("the consent records the bundle and each chosen member; an optional one left out is not installed", async () => {
    const c = await post("/api/charts/consent", { id: "space-starter", without: ["morning-brief"] });
    expect(c.status, JSON.stringify(c.body)).toBe(200);
    expect(c.body.members.map((m: any) => [m.chart, m.written])).toEqual([["space-lead", true], ["social-posts", true]]);
    for (const id of ["space-starter", "space-lead", "social-posts"]) expect(existsSync(releaseFile(env.ALTA_USER_HOME, id)), id).toBe(true);
    expect(existsSync(releaseFile(env.ALTA_USER_HOME, "morning-brief"))).toBe(false);
    expect(JSON.parse(readFileSync(releaseFile(env.ALTA_USER_HOME, "space-lead"), "utf8"))).toMatchObject({ chart: "space-lead", revision: 1, reason: "install" });
    const t = await post("/api/charts/template", { id: "space-starter" });
    expect(t.body.members.map((m: any) => m.state)).toEqual(["here", "here", "install"]);
  }, 20_000);

  it("the machine's document lists the bundle's members and their axes", async () => {
    await new Promise(r => setTimeout(r, 500));
    const doc = await (await fetch(`${base}/api/system`, { headers: H })).json();
    const b = doc.releases.find((r: any) => r.chart === "space-starter");
    expect(b.members.map((m: any) => [m.chart, m.installed])).toEqual([["space-lead", true], ["social-posts", true], ["morning-brief", false]]);
    expect(b.members[2]).toEqual({ chart: "morning-brief", optional: true, installed: false });
  }, 20_000);
});

describe("a bundle whose members this machine does not have is greyed, and nothing is recorded", () => {
  const env = sandboxEnv(undefined, { ALTA_CHARTS: join(ROOT, "examples/chart-bundle") });
  let srv: Running | undefined, base = "", H: Record<string, string> = {};
  const post = async (path: string, body: unknown) => { const r = await fetch(base + path, { method: "POST", headers: H, body: JSON.stringify(body) }); return { status: r.status, body: await r.json() }; };
  beforeAll(async () => {
    srv = await launchServer(["--allow-install"], { env });
    base = srv.base;
    H = { "X-Alta-Token": "test-token", Origin: base, "Content-Type": "application/json" };
  });
  afterAll(() => srv?.stop());

  it("the template greys it (RequiresMissing); the consent and the install refuse it, 409, with no release", async () => {
    const t = await post("/api/charts/template", { id: "space-starter" });
    expect(t.status, JSON.stringify(t.body)).toBe(200);
    expect(t.body.installable).toMatchObject({ ok: false, reason: "RequiresMissing" });
    expect(t.body.installable.detail).toContain("space-lead ^0.1.0 is not in the catalog here");
    expect(t.body.members.map((m: any) => m.state)).toEqual(["blocked", "blocked", "blocked"]);
    for (const path of ["/api/charts/consent", "/api/charts/install"]) {
      const r = await post(path, { id: "space-starter" });
      expect(r.status, path).toBe(409);
      expect(r.body.reason).toBe("RequiresMissing");
    }
    expect(existsSync(releaseFile(env.ALTA_USER_HOME, "space-starter"))).toBe(false);
  }, 20_000);
});

describe("alta install <bundle>", () => {
  const env = sandboxEnv(undefined, { ALTA_CHARTS: [join(ROOT, "examples/chart-agent"), join(ROOT, "examples/chart-bundle")].join(":") });
  let srv: Running | undefined;
  const was: Record<string, string | undefined> = {};
  const alta = async (...argv: string[]) => {
    let out = "", err = "";
    const code = await main([...argv, "--server", srv!.base], { out: x => { out += x + "\n"; }, err: x => { err += x + "\n"; }, cwd: ROOT });
    return { code, out, err };
  };
  beforeAll(async () => {
    for (const k of ["ALTA_TOKEN", "ALTA_USER_HOME"]) was[k] = process.env[k];
    process.env.ALTA_TOKEN = "test-token"; process.env.ALTA_USER_HOME = env.ALTA_USER_HOME;
    srv = await launchServer(["--allow-install"], { env });
  });
  afterAll(() => { srv?.stop(); for (const [k, v] of Object.entries(was)) if (v === undefined) delete process.env[k]; else process.env[k] = v; });

  it("shows each member and the one consent before anything is written", async () => {
    const r = await alta("install", "space-starter");
    expect(r.code, r.err).toBe(0);
    expect(r.out).toContain("space-starter 0.1.0 (bundle)");
    expect(r.out).toMatch(/members:\n {2}space-lead +installed by this bundle\n {2}social-posts +installed by this bundle\n {2}morning-brief +installed by this bundle, optional/);
    expect(r.out).toContain("Space starter installs 3 charts, each as its own instance of this space:");
    expect(existsSync(releaseFile(env.ALTA_USER_HOME, "space-starter"))).toBe(false);
  }, 30_000);
});

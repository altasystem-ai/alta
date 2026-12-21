// The routes /api/automations on a server (server/routes/automations.mjs; runs-routes-checks, "Automations"): a demo
// server that answers from content/demo/automations.demo.json and refuses every write, a sandboxed server with
// --allow-ask on the fake `openclaw cron` (list, the times of a week, one automation and its runs, make one in a
// project, change it, turn it off, run it, remove it, a chart's automation that is not the owner's to change), and a
// server without --allow-ask. Temporary homes, fakes only. The pure rules and the adapter are tested in
// automations.test.ts.
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { calls, launchServer, sandboxEnv, startServer, type Running } from "./helpers/server";
import { automationId } from "../core/automations/automation";
import { sessionId } from "../core/sessions/session";

const T = { "X-Alta-Token": "test-token" };
async function call(srv: Running, method: string, path: string, body?: unknown) {
  const h: Record<string, string> = { ...T };
  if (method !== "GET") { h.Origin = srv.base; h["Content-Type"] = "application/json"; }
  const r = await fetch(srv.base + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: r.status, body: await r.json().catch(() => null) };
}
const until = async (ok: () => boolean | Promise<boolean>, ms = 10000) => { const end = Date.now() + ms; while (!(await ok())) { if (Date.now() > end) throw new Error("not in time"); await new Promise(r => setTimeout(r, 30)); } };

describe("a demo server answers from the demo's file and refuses every write", () => {
  let srv: Running;
  beforeAll(async () => { srv = await startServer(["--allow-ask"]); });
  afterAll(() => srv.stop());
  const doc = JSON.parse(readFileSync(join(__dirname, "..", "content/demo/automations.demo.json"), "utf8"));
  const links = automationId("alta-links");

  it("lists the automations of the space bakery, the next to run first, by project, with the times of a week", async () => {
    const all = await call(srv, "GET", "/api/automations?space=bakery");
    expect(all.status).toBe(200);
    expect(all.body).toMatchObject({ support: "full", zone: "Europe/Paris" });
    expect(all.body.automations).toHaveLength(doc.automations.length);
    const on = all.body.automations.filter((a: any) => a.state === "on");
    expect(on.every((a: any) => typeof a.next === "string" && typeof a.lastRun?.at === "string")).toBe(true);
    expect(on.map((a: any) => a.next)).toEqual([...on.map((a: any) => a.next)].sort());
    expect(all.body.automations.find((a: any) => a.state === "off").next).toBeUndefined();
    expect(all.body.automations.find((a: any) => a.chart)).toMatchObject({ chart: "team-lead", mine: false });
    expect((await call(srv, "GET", "/api/automations?space=bakery&project=site")).body.automations.map((a: any) => a.title).sort()).toEqual(["Broken links of the site", "Site backup"]);
    expect((await call(srv, "GET", "/api/automations?space=default")).body.automations).toEqual([]);
    const week = await call(srv, "GET", "/api/automations?space=bakery&from=2026-12-21T00:00:00Z&to=2026-12-28T00:00:00Z");
    expect(week.body.times[links]).toEqual(["2026-12-21T05:00:00.000Z"]);
    expect(week.body.times[automationId("alta-morning")]).toHaveLength(7);
    expect(week.body.times[automationId("alta-week")]).toBeUndefined();
    for (const bad of ["", "?space=Bad", "?space=bakery&project=A", "?space=bakery&from=2026-12-21T00:00:00Z", "?space=bakery&from=2026-12-21T00:00:00Z&to=2027-02-21T00:00:00Z", "?space=bakery&from=x&to=y"])
      expect((await call(srv, "GET", `/api/automations${bad}`)).status, bad).toBe(400);
  });

  it("reads one automation, its instruction and its runs", async () => {
    const one = await call(srv, "GET", `/api/automations/${links}`);
    expect(one.status).toBe(200);
    expect(one.body.automation).toMatchObject({ id: links, title: "Broken links of the site", project: { id: "site", title: "Site" }, mine: true });
    expect(one.body.text).toContain("Go through every page of the site");
    expect(one.body.runs.map((r: any) => r.status)).toEqual(["ok", "ok", "ok", "failed", "ok", "skipped", "ok"]);
    expect(one.body.runs.map((r: any) => r.at)).toEqual([...one.body.runs.map((r: any) => r.at)].sort().reverse());
    expect(one.body.automation.lastRun.at).toBe(one.body.runs[0].at);
    expect((await call(srv, "GET", `/api/automations/${links}?n=2`)).body.runs).toHaveLength(2);
    expect((await call(srv, "GET", `/api/automations/${automationId("nope")}`)).status).toBe(404);
    expect((await call(srv, "GET", `/api/automations/${links}?n=0`)).status).toBe(400);
    expect((await call(srv, "GET", `/api/automations/${links}/run`)).status).toBe(404);
  });

  it("makes, changes, runs and removes nothing: 403, and no program is run", async () => {
    for (const [path, body] of [["/api/automations", { space: "bakery", agent: { chart: "team-lead", agent: "director" }, title: "T", when: { cron: "0 9 * * *" }, text: "Do." }],
      [`/api/automations/${links}/change`, { title: "T", when: { cron: "0 9 * * *" }, text: "Do." }], [`/api/automations/${links}/state`, { state: "off" }], [`/api/automations/${links}/run`, {}], [`/api/automations/${links}/remove`, {}]] as const)
      expect(await call(srv, "POST", path, body)).toEqual({ status: 403, body: { error: "turned off", demo: true } });
    expect(calls(srv.home)).toEqual([]);
  });
});

describe("a server on the fake runtime, with --allow-ask (and --allow-install, for a project's context)", () => {
  let srv: Running;
  const home = realpathSync(mkdtempSync(join(tmpdir(), "alta-automations-srv-")));
  const project = join(home, "code", "site");
  const agent = { chart: "runtime-openclaw", agent: "main" };
  const JOBS = [
    { id: "0b7e1c2a-brief", declarationKey: "briefing.morning", name: "Morning brief", agentId: "main", enabled: true, schedule: { kind: "cron", expr: "45 6 * * *", tz: "Europe/Paris" }, payload: { kind: "agentTurn", message: "Write the brief." }, delivery: { mode: "announce" } },
    { id: "5d1f9e40-hand", name: "Made by hand", agentId: "helper", enabled: true, schedule: { kind: "cron", expr: "0 9 * * 1", tz: "UTC" }, payload: { kind: "agentTurn", message: "Look." }, delivery: { mode: "none" } },
    // A job of the engine's own install: no owner label on a real machine, and no installed chart declares it here.
    { id: "9c-nightly", declarationKey: "alta:guardian:night-plan", name: "Night plan", agentId: "main", enabled: true, schedule: { kind: "cron", expr: "0 18 1 * *", tz: "UTC" }, payload: { kind: "agentTurn", message: "Plan." } },
    { id: "9c-gone", name: "Of a space that is gone", agentId: "gone--writer", enabled: true, schedule: { kind: "cron", expr: "0 9 * * *" } },
  ];
  const HAND = automationId("5d1f9e40-hand"), BRIEF = automationId("briefing.morning"), NIGHT = automationId("alta:guardian:night-plan");

  beforeAll(async () => {
    mkdirSync(join(project, "docs"), { recursive: true });
    writeFileSync(join(project, "docs", "prices.md"), "prices\n");
    mkdirSync(join(home, ".config/alta"), { recursive: true });
    writeFileSync(join(home, ".config/alta/spaces.json"), JSON.stringify({ format: "alta.spaces/0.1", spaces: [{ id: "default", title: "This machine", createdAt: "2026-12-14T10:00:00Z",
      projects: [{ id: "site", title: "Site", path: project, createdAt: "2026-12-14T11:00:00Z", context: { instructions: "Prices come from the price list.", files: ["docs/prices.md"] } }] }] }));
    mkdirSync(join(home, ".openclaw"), { recursive: true });
    writeFileSync(join(home, ".openclaw", "alta-owners.json"), JSON.stringify({ agents: {}, automations: { "briefing.morning": { chart: "brief", revision: 1 } }, skills: {} }));
    srv = await launchServer(["--allow-ask", "--allow-install"], { env: sandboxEnv(home, { FAKE_OPENCLAW_CRON: JSON.stringify(JOBS), TZ: "Europe/Paris" }), home });
  });
  afterAll(() => srv.stop());

  it("lists the runtime's automations under their agents, a chart's one marked so", async () => {
    const r = await call(srv, "GET", "/api/automations?space=default&from=2026-12-21T00:00:00Z&to=2026-12-28T00:00:00Z");
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ support: "full", zone: "Europe/Paris" });
    expect(r.body.automations.filter((a: any) => a.id !== NIGHT)).toEqual([
      { id: HAND, space: "default", agent: { chart: "runtime-openclaw", agent: "helper", title: "helper" }, title: "Made by hand", when: { cron: "0 9 * * 1", tz: "UTC" }, state: "on", deliver: false, mine: true },
      { id: BRIEF, space: "default", agent: { chart: "runtime-openclaw", agent: "main", title: { en: "Main agent", fr: "Agent principal" } }, title: "Morning brief", when: { cron: "45 6 * * *", tz: "Europe/Paris" }, state: "on", deliver: true, chart: "brief", mine: false },
    ]);
    expect(r.body.times[HAND]).toEqual(["2026-12-21T09:00:00.000Z"]);
    expect(r.body.times[BRIEF]).toHaveLength(7);
  });

  it("reads one automation with its instruction; one the runtime does not have is 404", async () => {
    expect((await call(srv, "GET", `/api/automations/${HAND}`)).body).toEqual({ automation: expect.objectContaining({ id: HAND, title: "Made by hand" }), text: "Look.", runs: [], zone: "Europe/Paris" });
    expect((await call(srv, "GET", `/api/automations/${automationId("nope")}`)).status).toBe(404);
    expect((await call(srv, "GET", "/api/automations/!!")).status).toBe(404);
  });

  let made = "";
  it("makes an automation in a project: the runtime is given the project's context and folder, the page the owner's words", async () => {
    const r = await call(srv, "POST", "/api/automations", { space: "default", agent, project: "site", title: "Broken links", when: { cron: "0 6 * * 1" }, text: "Check every link.", deliver: true });
    expect(r.status).toBe(201);
    made = r.body.automation.id;
    expect(r.body.automation).toMatchObject({ space: "default", title: "Broken links", when: { cron: "0 6 * * 1", tz: "Europe/Paris" }, state: "on", deliver: true, project: { id: "site", title: "Site" }, mine: true });
    const add = calls(home).filter(c => c.argv[1] === "add").at(-1)!.argv;
    const message = add[add.indexOf("--message") + 1];
    expect(message).toContain("<session-context>\nProject: Site");
    expect(message).toContain("Prices come from the price list.");
    expect(message).toContain("- docs/prices.md (7 B)");
    expect(message).toContain(`Folder of the project: ${project}. Work there.`);
    expect(message.endsWith("</session-context>\n\nCheck every link.")).toBe(true);
    expect((await call(srv, "GET", `/api/automations/${made}`)).body.text).toBe("Check every link.");
    expect((await call(srv, "GET", "/api/automations?space=default&project=site")).body.automations.map((a: any) => a.id)).toEqual([made]);
    // what the server keeps: the project, and no word
    const file = join(home, ".local/state/alta/automations.json");
    const kept = JSON.parse(readFileSync(file, "utf8"));
    expect(kept.format).toBe("alta.automations/0.1");
    expect(Object.values(kept.automations)).toEqual([{ space: "default", project: "site" }]);
    expect(statSync(file).mode & 0o777).toBe(0o600);
  });

  it("gives the project's automations its context again when the context changes", async () => {
    const before = calls(home).filter(c => c.argv[1] === "edit").length;
    const r = await call(srv, "POST", "/api/spaces/default/projects/site/context", { instructions: "Prices come from the 2027 price list." });
    expect(r.status).toBe(200);
    await until(() => calls(home).filter(c => c.argv[1] === "edit").length > before);
    const edit = calls(home).filter(c => c.argv[1] === "edit").at(-1)!.argv;
    const message = edit[edit.indexOf("--message") + 1];
    expect(message).toContain("Prices come from the 2027 price list.");
    expect(message.endsWith("</session-context>\n\nCheck every link.")).toBe(true);
    expect(edit).toEqual(expect.arrayContaining(["--name", "Broken links", "--cron", "0 6 * * 1", "--tz", "Europe/Paris", "--announce"]));
    // Its title too: the context names the project by it.
    const n = calls(home).filter(c => c.argv[1] === "edit").length;
    expect((await call(srv, "POST", "/api/spaces/default/projects/site/title", { title: "Shop" })).status).toBe(200);
    await until(() => calls(home).filter(c => c.argv[1] === "edit").length > n);
    const again = calls(home).filter(c => c.argv[1] === "edit").at(-1)!.argv;
    expect(again[again.indexOf("--message") + 1]).toContain("<session-context>\nProject: Shop");
  });

  it("changes it: its words, its time, its agent, out of its project", async () => {
    const r = await call(srv, "POST", `/api/automations/${made}/change`, { title: "Links", when: { every: "1d" }, text: "Check the links of the home page.", agent: { chart: "runtime-openclaw", agent: "helper" }, project: null });
    expect(r.status).toBe(200);
    expect(r.body.automation).toMatchObject({ id: made, title: "Links", when: { every: "1d" }, agent: { agent: "helper" }, deliver: false });
    expect(r.body.automation.project).toBeUndefined();
    expect((await call(srv, "GET", `/api/automations/${made}`)).body.text).toBe("Check the links of the home page.");
    expect(JSON.parse(readFileSync(join(home, ".local/state/alta/automations.json"), "utf8")).automations).toEqual({});
  });

  it("refuses what it cannot keep", async () => {
    const ok = { space: "default", agent, title: "T", when: { cron: "0 9 * * *" }, text: "Do." };
    for (const bad of [{ ...ok, space: "Bad" }, { ...ok, agent: { chart: "x", agent: "nobody" } }, { ...ok, title: " " }, { ...ok, text: "" }, { ...ok, text: "x".repeat(16001) }, { ...ok, when: { cron: "0 9 * *" } },
      { ...ok, when: { at: "2020-01-01T00:00:00Z" } }, { ...ok, project: "nope" }, { ...ok, deliver: "yes" }])
      expect((await call(srv, "POST", "/api/automations", bad)).status, JSON.stringify(bad).slice(0, 80)).toBe(400);
  });

  it("turns it off and on, runs it now without waiting, then removes it", async () => {
    expect((await call(srv, "POST", `/api/automations/${made}/state`, { state: "off" })).body.automation.state).toBe("off");
    expect((await call(srv, "POST", `/api/automations/${made}/state`, { state: "on" })).body.automation.state).toBe("on");
    expect((await call(srv, "POST", `/api/automations/${made}/state`, { state: "maybe" })).status).toBe(400);
    expect(await call(srv, "POST", `/api/automations/${made}/run`, {})).toEqual({ status: 202, body: {} });
    await until(async () => (await call(srv, "GET", `/api/automations/${made}`)).body.runs.length === 1);
    const one = await call(srv, "GET", `/api/automations/${made}`);
    expect(one.body.runs[0]).toMatchObject({ status: "ok", summary: "Done.", ms: 1200 });
    expect(one.body.runs[0].session).toBe(sessionId(`agent:helper:cron:${calls(home).filter(c => c.argv[1] === "run").at(-1)!.argv[2]}`));
    expect(one.body.automation.lastRun).toMatchObject({ status: "ok" });
    expect(await call(srv, "POST", `/api/automations/${made}/remove`, {})).toEqual({ status: 200, body: {} });
    expect((await call(srv, "GET", `/api/automations/${made}`)).status).toBe(404);
  });

  it("a chart's automation is turned off and on, and run, but neither changed nor removed", async () => {
    expect((await call(srv, "POST", `/api/automations/${BRIEF}/change`, { title: "T", when: { cron: "0 9 * * *" }, text: "Do." })).body).toEqual({ error: "an automation of a chart is changed by its chart", reason: "ChartOwned" });
    expect((await call(srv, "POST", `/api/automations/${BRIEF}/remove`, {})).status).toBe(409);
    expect((await call(srv, "POST", `/api/automations/${BRIEF}/state`, { state: "off" })).body.automation).toMatchObject({ state: "off", chart: "brief" });
    expect(calls(home).some(c => c.argv[1] === "rm" && c.argv[2] === "0b7e1c2a-brief")).toBe(false);
  });

  it("a job of the engine's install is nobody's to change: listed with no chart, turned off, neither changed nor removed", async () => {
    const row = (await call(srv, "GET", `/api/automations/${NIGHT}`)).body.automation;
    expect(row).toMatchObject({ title: "Night plan", mine: false });
    expect(row.chart).toBeUndefined();
    expect((await call(srv, "POST", `/api/automations/${NIGHT}/change`, { title: "T", when: { cron: "0 9 * * *" }, text: "Do." })).status).toBe(409);
    expect((await call(srv, "POST", `/api/automations/${NIGHT}/remove`, {})).status).toBe(409);
    expect(calls(home).some(c => (c.argv[1] === "rm" || c.argv[1] === "edit") && c.argv[2] === "9c-nightly")).toBe(false);
    expect((await call(srv, "POST", `/api/automations/${NIGHT}/state`, { state: "off" })).body.automation).toMatchObject({ state: "off", mine: false });
  });
});

describe("a server started without --allow-ask", () => {
  let srv: Running;
  const home = realpathSync(mkdtempSync(join(tmpdir(), "alta-automations-ro-")));
  beforeAll(async () => { srv = await launchServer([], { env: sandboxEnv(home), home }); });
  afterAll(() => srv.stop());

  it("reads, and refuses every word to an agent; turning one off needs no capability", async () => {
    const list = await call(srv, "GET", "/api/automations?space=default");
    expect(list.body.automations.map((a: any) => a.title).sort()).toEqual(["Morning brief", "Sunrise"]);
    const id = automationId("sunrise.daily");
    const off = { status: 403, body: { error: "turned off", cap: "ask", flag: "--allow-ask" } };
    expect(await call(srv, "POST", "/api/automations", { space: "default", agent: { chart: "runtime-openclaw", agent: "main" }, title: "T", when: { cron: "0 9 * * *" }, text: "Do." })).toEqual(off);
    expect(await call(srv, "POST", `/api/automations/${id}/change`, { title: "T", when: { cron: "0 9 * * *" }, text: "Do." })).toEqual(off);
    expect(await call(srv, "POST", `/api/automations/${id}/run`, {})).toEqual(off);
    expect((await call(srv, "POST", `/api/automations/${id}/state`, { state: "off" })).body.automation.state).toBe("off");
    expect(calls(home).some(c => c.argv[1] === "run" || c.argv[1] === "add" || c.argv[1] === "edit")).toBe(false);
    // the common checks hold for these routes too
    expect((await fetch(`${srv.base}/api/automations?space=default`)).status).toBe(403);
  });
});

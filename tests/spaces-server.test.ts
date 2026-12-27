// Spaces on the owner's server (RFC 0020, alta-spaces-0.1 §7): the spaces file written by the server, the migration of
// a machine from before spaces, the release records of an instance under its space, the refusals of a space (SpaceMissing,
// RoleTaken, RoleNeeded, RoleMissing in the catalog), the owner label matched by space, grants and events with a space,
// and the routes /api/spaces*. In a temporary home with the fakes and ALTA_SANDBOX=1.
import { existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchServer, sandboxEnv, type Running } from "./helpers/server";
import { checkGrants } from "../core/charts/repairs";
import { sameOwner, compareObject, extraObjects } from "../core/system/sync";
import { nameSet, sameNameSet } from "../core/charts/owners";
import { startRun, scriptInput } from "../core/flows/run";
import { readJson } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const env = sandboxEnv(undefined, { ALTA_CHARTS: join(ROOT, "examples/chart-agent") });
const HOME = env.ALTA_USER_HOME;
Object.assign(process.env, env);
const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "terminal", "audio", "keychain"] };
const json = (f: string) => readJson(f);
const state = (...p: string[]) => join(HOME, ".local/state/alta", ...p);

describe("the migration of a machine from before spaces", () => {
  let M: any;
  beforeAll(async () => {
    // teaser-editor (an agent chart: space scope) and alta-os (the system chart: machine scope), as written before spaces.
    for (const [id, folder] of [["teaser-editor", join(ROOT, "examples/chart-agent/teaser-editor")], ["alta-os", join(ROOT, "engine")]]) {
      mkdirSync(state("charts", id, "releases"), { recursive: true });
      writeFileSync(state("charts", id, "release.json"), JSON.stringify({ chart: id, version: "0.1.0", revision: 1, installedAt: "2026-01-01T00:00:00.000Z", conditions: {}, folder }));
      writeFileSync(state("charts", id, "releases", "1.json"), JSON.stringify({ chart: id, revision: 1, version: "0.1.0", date: "2026-01-01T00:00:00.000Z", reason: "install" }));
    }
    mkdirSync(join(HOME, ".config/alta"), { recursive: true });
    writeFileSync(join(HOME, ".config/alta/grants.json"), JSON.stringify({ schema: "alta.grants/0.1", paused: false, grants: [
      { id: "g_aaaa1111", chart: "teaser-editor", repair: "restart-x", kind: "service.restart", digest: "0".repeat(64), grantedAt: "2026-01-01T00:00:00Z", expiresAt: null },
      { id: "g_bbbb2222", chart: "alta-os", repair: "restart-ollama", kind: "service.restart", digest: "1".repeat(64), grantedAt: "2026-01-01T00:00:00Z", expiresAt: null },
    ] }));
    mkdirSync(state("guard"), { recursive: true });
    writeFileSync(state("guard", "state.json"), JSON.stringify({ proofs: {}, incidents: [], objects: {
      "mac-mini/teaser-editor/agent/editor": { sync: "synced" }, "mac-mini/alta-os/proof/alive/ollama": { health: "ok" }, "mac-mini/default/teaser-editor/agent/editor": { sync: "synced" },
    } }));
    M = await import("../server/spaces/migrate.mjs" as any);
  });

  it("writes the spaces file, moves a record of space scope to default, marks one of the machine scope; then nothing", () => {
    const r = M.migrateSpaces(HOME);
    expect(r).toMatchObject({ spaces: true, moved: ["teaser-editor"], marked: ["alta-os"], objects: 2 });
    const spaces = json(join(HOME, ".config/alta/spaces.json"));
    expect(spaces).toMatchObject({ format: "alta.spaces/0.1", spaces: [{ id: "default", title: "This machine" }] });
    expect(statSync(join(HOME, ".config/alta/spaces.json")).mode & 0o777).toBe(0o600);
    expect(existsSync(state("charts", "teaser-editor"))).toBe(false);
    expect(json(state("spaces/default/charts/teaser-editor/release.json"))).toMatchObject({ chart: "teaser-editor", space: "default" });
    expect(existsSync(state("spaces/default/charts/teaser-editor/releases/1.json"))).toBe(true);
    expect(json(state("charts/alta-os/release.json"))).toMatchObject({ chart: "alta-os", space: "machine" });
    const g = json(join(HOME, ".config/alta/grants.json"));
    expect(checkGrants(g)).toEqual([]);
    expect(g.grants.map((x: any) => x.space ?? null)).toEqual(["default", null]);
    expect(Object.keys(json(state("guard/state.json")).objects).sort()).toEqual(["mac-mini/default/teaser-editor/agent/editor", "mac-mini/machine/alta-os/proof/alive/ollama"]);
    // Idempotent: a second start changes nothing.
    expect(M.migrateSpaces(HOME)).toEqual({ spaces: false, moved: [], marked: [], grants: 0, objects: 0 });
  });

  it("an object id from before the scope segment gets it; one that has it is left", () => {
    expect(M.scopedObjectId("t/c-x/agent/a", () => "default")).toBe("t/default/c-x/agent/a");
    expect(M.scopedObjectId("t/default/c-x/agent/a", () => "default")).toBeNull();
    expect(M.scopedObjectId("t/c-x/agent/a", () => null)).toBeNull();
  });
});

describe("instances in spaces, through the server's modules", () => {
  let S: any, R: any, C: any, G: any, E: any;
  beforeAll(async () => {
    S = await import("../server/spaces/store.mjs" as any);
    R = await import("../server/lib/releases.mjs" as any);
    C = await import("../server/lib/charts.mjs" as any);
    G = await import("../server/charts/grants.mjs" as any);
    E = await import("../server/events/emit.mjs" as any);
  });

  it("the spaces file: add, rename, refusals", () => {
    expect(S.addSpace({ id: "atelier-nord", title: "Atelier Nord" }, HOME).space).toMatchObject({ id: "atelier-nord", title: "Atelier Nord" });
    expect(() => S.addSpace({ id: "atelier-nord", title: "Again" }, HOME)).toThrow(expect.objectContaining({ status: 409, body: expect.objectContaining({ reason: "SpaceExists" }) }));
    expect(() => S.addSpace({ id: "machine", title: "Reserved" }, HOME)).toThrow(expect.objectContaining({ status: 400 }));
    expect(() => S.addSpace({ id: "two--dash", title: "x" }, HOME)).toThrow(expect.objectContaining({ status: 400 }));
    expect(() => S.addSpace({ id: "ok-id", title: "two\nlines" }, HOME)).toThrow(expect.objectContaining({ status: 400 }));
    expect(S.renameSpace("atelier-nord", "Atelier du Nord", HOME).space.title).toBe("Atelier du Nord");
    expect(() => S.renameSpace("nowhere", "x", HOME)).toThrow(expect.objectContaining({ status: 404 }));
    expect(S.spacesOfDocument(HOME).map((x: any) => x.id)).toEqual(["default", "atelier-nord"]);
  });

  it("with two spaces, a consent of a chart of space scope names its space; its record is under the space", async () => {
    await expect(R.consent({ id: "space-lead" }, mac)).rejects.toMatchObject({ status: 400, body: { reason: "SpaceMissing" } });
    await expect(R.consent({ id: "space-lead", space: "nowhere" }, mac)).rejects.toMatchObject({ status: 404 });
    const r = await R.consent({ id: "space-lead", space: "atelier-nord" }, mac);
    expect(r).toMatchObject({ chart: "space-lead", space: "atelier-nord", revision: 1, written: true });
    const rec = json(state("spaces/atelier-nord/charts/space-lead/release.json"));
    expect(rec).toMatchObject({ chart: "space-lead", space: "atelier-nord", render: { space: "atelier-nord", space_title: "Atelier du Nord" } });
    expect(C.release("space-lead")).toBeNull();   // not in default, nor the machine scope
    expect(C.release("space-lead", "atelier-nord")).toMatchObject({ revision: 1 });
    expect(C.instances()).toContainEqual({ scope: "atelier-nord", id: "space-lead" });
    expect(R.installed("atelier-nord")).toMatchObject({ "space-lead": "0.1.1" });
    expect(R.installed()).not.toHaveProperty("space-lead");
    expect(R.history("space-lead", "atelier-nord").map((x: any) => x.revision)).toEqual([1]);
  });

  it("the catalog of a space: a chart that requires the lead is greyed where no instance holds it, never hidden", () => {
    // In default the machine chart's main agent holds lead (alta-os `main.roles`, RFC 0032): a member is not greyed
    // there, and a chart that would bring a second lead is, with why.
    const inDefault = R.catalog(mac).find((x: any) => x.id === "social-posts");
    expect(inDefault.scope).toBe("default");
    expect(inDefault.blocked).toMatchObject({ state: "Blocked", reason: "ConnectionMissing" });   // its shared server, not its lead
    const lead = R.catalog(mac).find((x: any) => x.id === "space-lead");
    if (!lead.installed) expect(lead.blocked).toMatchObject({ state: "Blocked", reason: "RoleTaken", roles: ["lead"] });
    if (!lead.installed) expect(lead.blocked.detail).toContain("held by the main agent of alta-os");
    expect(R.catalog(mac, "atelier-nord").length).toBeGreaterThan(0);
    const inNord = R.catalog(mac, "atelier-nord");
    expect(inNord.find((x: any) => x.id === "social-posts").blocked).toBeUndefined();
    expect(inNord.find((x: any) => x.id === "space-lead")).toMatchObject({ scope: "atelier-nord", installed: "0.1.1" });
    expect(() => R.catalog(mac, "nowhere")).toThrow(expect.objectContaining({ status: 404 }));
  });

  it("a role another instance of the space holds is refused at consent; the lead is kept while a member requires it", async () => {
    // A copy of space-lead under another id still says `lead`: refused in atelier-nord, accepted in default.
    const lead = json(join(ROOT, "examples/chart-agent/space-lead/chart.json"));
    const t = R.template({ id: "social-posts", space: "atelier-nord", values: { style: "short" } }, mac);
    expect(t.space).toBe("atelier-nord");
    expect(t.blocked).toBeUndefined();
    await R.consent({ id: "social-posts", space: "atelier-nord" }, mac);
    expect(() => R.markRemoving("space-lead", "atelier-nord")).toThrow(expect.objectContaining({ status: 409, body: expect.objectContaining({ reason: "RoleNeeded" }) }));
    expect(lead.space.roles.lead).toBe("director");
    // The member goes first, then the lead may go.
    expect(R.markRemoving("social-posts", "atelier-nord")).toMatchObject({ space: "atelier-nord" });
    expect(R.forget("social-posts", "atelier-nord")).toMatchObject({ space: "atelier-nord" });
    expect(R.markRemoving("space-lead", "atelier-nord")).toMatchObject({ space: "atelier-nord" });
  });

  it("removing a space: its plan, refused while an instance is left, then its folders to the archive", () => {
    const { plan } = S.removePlan("atelier-nord", HOME);
    expect(plan.instances).toEqual([{ chart: "space-lead", lead: true, removing: true }]);
    expect(() => S.removeSpace("atelier-nord", "0".repeat(64), HOME)).toThrow(expect.objectContaining({ body: expect.objectContaining({ reason: "Stale" }) }));
    expect(() => S.removeSpace("atelier-nord", plan.digest, HOME)).toThrow(expect.objectContaining({ body: expect.objectContaining({ reason: "InstancesLeft" }) }));
    R.forget("space-lead", "atelier-nord");
    const again = S.removePlan("atelier-nord", HOME).plan;
    expect(again.instances).toEqual([]);
    const r = S.removeSpace("atelier-nord", again.digest, HOME);
    expect(r.removed.id).toBe("atelier-nord");
    expect(existsSync(state("spaces/atelier-nord"))).toBe(false);
    expect(S.spacesOfDocument(HOME).map((x: any) => x.id)).toEqual(["default"]);
    expect(() => S.removePlan("default", HOME)).toThrow(expect.objectContaining({ body: expect.objectContaining({ reason: "DefaultSpace" }) }));
  });

  it("an event of a space: a space of the machine, a chart with an instance there; never a fact", () => {
    process.env.ALTA_EVENTS_HOME = join(HOME, "events");
    expect(E.emit("custom.done", { n: 1 }, { space: "default" })).toMatchObject({ ok: true, event: { space: "default" } });
    expect(E.emit("custom.done", { n: 1 }, { space: "gone-space" })).toMatchObject({ ok: false });
    expect(E.emit("custom.done", { n: 1, space: "default" })).toMatchObject({ ok: false });
    expect(E.recent({ space: "default" }).map((e: any) => e.space)).toEqual(["default"]);
    delete process.env.ALTA_EVENTS_HOME;
  });

  it("a grant names the space of the instance; absent for the machine scope", () => {
    expect(checkGrants({ schema: "alta.grants/0.1", paused: false, grants: [{ id: "g_cccc3333", chart: "x-y", space: "machine", repair: "r", kind: "service.restart", digest: "0".repeat(64), grantedAt: "2026-01-01T00:00:00Z", expiresAt: null }] }))
      .toEqual(["grants[0].space: a space id (absent for a chart of the machine scope)"]);
    expect(typeof G.grantRepair).toBe("function");
  });
});

describe("pure: names, owner labels and runs of a space", () => {
  it("the machine scope and default share one set of runtime names; another space is its own", () => {
    expect([nameSet("machine"), nameSet("default"), nameSet("atelier-nord")]).toEqual(["", "", "atelier-nord"]);
    expect(sameNameSet("machine", "default")).toBe(true);
    expect(sameNameSet("default", "atelier-nord")).toBe(false);
  });

  it("a label is the release's when its chart and space are; a label with no space is default's or the machine's", () => {
    expect(sameOwner({ chart: "c", revision: 1 }, { chart: "c", revision: 1 })).toBe(true);
    expect(sameOwner({ chart: "c", revision: 1 }, { chart: "c", revision: 1, space: "default" })).toBe(true);
    expect(sameOwner({ chart: "c", revision: 1 }, { chart: "c", revision: 1, space: "nord" })).toBe(false);
    expect(sameOwner({ chart: "c", revision: 1, space: "nord" }, { chart: "c", revision: 1, space: "nord" })).toBe(true);
    const seen = { agents: [{ agent: "writer", owner: { chart: "c", revision: 1 }, present: true }, { agent: "nord--writer", owner: { chart: "c", revision: 1, space: "nord" }, present: true }], automations: [], skills: [] };
    expect(compareObject({ kind: "agent", local: "writer" }, seen as any, { chart: "c", revision: 1, space: "nord" }).sync.status).toBe("synced");
    expect(compareObject({ kind: "agent", local: "writer" }, seen as any, { chart: "c", revision: 1, space: "default" }).sync.status).toBe("synced");
    expect(extraObjects({ chart: "c", revision: 1, space: "nord" }, [], seen as any)).toEqual([{ kind: "agent", local: "writer" }]);
  });

  it("a run says its space, and its script steps get it", () => {
    const flow: any = { schema: "alta.flow/0.1", id: "f-one", version: "1.0.0", title: { en: "F", fr: "F" }, inputs: {}, steps: [{ id: "s", kind: "script", run: "s.mjs" }] };
    const run = startRun(flow, "run-000001", {}, "2026-12-14T00:00:00Z", { space: "nord" });
    expect(run.space).toBe("nord");
    expect(scriptInput(flow, run, "s", "/d").space).toBe("nord");
    expect(() => startRun(flow, "run-000002", {}, "2026-12-14T00:00:00Z", { space: "Not--One" })).toThrow();
  });
});

describe("the routes /api/spaces", () => {
  let srv: Running, demo: Running;
  const H = (s: Running) => ({ "X-Alta-Token": "test-token", Origin: s.base, "Content-Type": "application/json" });
  const post = async (s: Running, path: string, body: unknown) => { const r = await fetch(s.base + path, { method: "POST", headers: H(s), body: JSON.stringify(body) }); return { status: r.status, body: await r.json() as any }; };
  beforeAll(async () => {
    const e = sandboxEnv(undefined, { ALTA_CHARTS: join(ROOT, "examples/chart-agent") });
    srv = await launchServer(["--allow-install"], { env: e, home: e.ALTA_USER_HOME });
    const d = sandboxEnv();
    demo = await launchServer(["--demo", "--allow-install"], { env: d, home: d.ALTA_USER_HOME });
  }, 60000);
  afterAll(() => { srv?.stop(); demo?.stop(); });

  it("make, rename, plan and remove a space; the first start wrote default", async () => {
    expect(json(join(srv.home, ".config/alta/spaces.json")).spaces.map((x: any) => x.id)).toEqual(["default"]);
    const a = await post(srv, "/api/spaces", { id: "atelier-nord", title: "Atelier Nord" });
    expect(a.status, JSON.stringify(a.body)).toBe(201);
    expect((await post(srv, "/api/spaces", { id: "atelier-nord", title: "Atelier Nord" })).body).toMatchObject({ reason: "SpaceExists" });
    expect((await post(srv, "/api/spaces/atelier-nord/title", { title: "Nord" })).body.space).toMatchObject({ title: "Nord" });
    const p = await post(srv, "/api/spaces/atelier-nord/remove/plan", {});
    expect(p.status).toBe(200);
    const r = await post(srv, "/api/spaces/atelier-nord/remove", { digest: p.body.plan.digest });
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect((await post(srv, "/api/charts/consent", { id: "space-lead", space: "nowhere" })).status).toBe(404);
  });

  it("a demo server refuses them", async () => {
    expect((await post(demo, "/api/spaces", { id: "atelier-nord", title: "Atelier Nord" })).status).toBe(403);
  });
});

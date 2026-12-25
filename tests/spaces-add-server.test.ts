// What the page that adds a chart to a space reads of the server: the catalog of a space says the roles a chart's
// agents would hold there (`roles`), a demo server answers the catalog of a space of the demo machine from its
// document, and the machine's document lists a space's channel groups (`talk`, alta-system-1 §3a).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchServer, sandboxEnv, type Running } from "./helpers/server";
import { chartAt, writtenAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");

describe("the catalog of a space and its groups, as a page reads them", () => {
  let srv: Running, demo: Running;
  const H = (s: Running) => ({ "X-Alta-Token": "test-token", Origin: s.base, "Content-Type": "application/json" });
  const get = async (s: Running, path: string) => { const r = await fetch(s.base + path, { headers: H(s) }); return { status: r.status, body: await r.json() as any }; };
  const post = async (s: Running, path: string, body: unknown) => { const r = await fetch(s.base + path, { method: "POST", headers: H(s), body: JSON.stringify(body) }); return { status: r.status, body: await r.json() as any }; };
  beforeAll(async () => {
    const e = sandboxEnv(undefined, { ALTA_CHARTS: join(ROOT, "examples/chart-agent") });
    srv = await launchServer(["--allow-install"], { env: e, home: e.ALTA_USER_HOME });
    const d = sandboxEnv();
    demo = await launchServer(["--demo"], { env: d, home: d.ALTA_USER_HOME });
  }, 60000);
  afterAll(() => { srv?.stop(); demo?.stop(); });

  it("a chart of space scope says the roles its agents would hold there; an author.s word as written; a chart of the machine scope says none", async () => {
    expect((await post(srv, "/api/spaces", { id: "atelier", title: "Atelier" })).status).toBe(201);
    const { body } = await get(srv, "/api/charts?space=atelier");
    const row = (id: string) => body.charts.find((c: any) => c.id === id);
    expect(row("space-lead")).toMatchObject({ scope: "atelier", roles: expect.objectContaining({ lead: expect.any(String) }) });
    expect(row("social-posts")).toMatchObject({ scope: "atelier", blocked: { reason: "RoleMissing" } });
    expect(row("social-posts").roles).toEqual(writtenAt(join(ROOT, "examples/chart-agent/social-posts")).extensions["ai.altasystem.engine"].space.roles);
    expect(row("alta-os")).toMatchObject({ scope: "machine" });
    expect(row("alta-os").roles).toBeUndefined();
  });

  it("the document lists the groups of a space as the spaces file names them", async () => {
    expect((await post(srv, "/api/spaces/atelier/talk", { id: "main", title: "Atelier", provider: "inbox", for: "all" })).status).toBe(201);
    let space: any;
    for (let i = 0; i < 40 && !space?.talk; i++) {
      const r = await get(srv, "/api/system");
      space = r.body?.spaces?.find((s: any) => s.id === "atelier");
      if (!space?.talk) await new Promise(ok => setTimeout(ok, 250));
    }
    expect(space.talk).toEqual([{ id: "main", title: "Atelier", provider: "inbox", for: "all" }]);
  });

  it("a demo server answers the catalog of the example space from the demo machine's document", async () => {
    const { status, body } = await get(demo, "/api/charts?space=bakery");
    expect(status).toBe(200);
    const row = (id: string) => body.charts.find((c: any) => c.id === id);
    expect(row("team-lead")).toMatchObject({ scope: "bakery", installed: chartAt(join(ROOT, "modules/team-lead/chart.json")).version, roles: { lead: "director" } });
    expect(row("team-lead").onMain).toBeUndefined();
    // This machine: the main agent leads it; the lead's chart is its directing (RFC 0032).
    expect((await get(demo, "/api/charts?space=default")).body.charts.find((c: any) => c.id === "team-lead")).toMatchObject({ scope: "default", onMain: ["director"] });
    expect(row("marketing-machine")).toMatchObject({ scope: "bakery", installed: expect.any(String) });
    expect(row("marketing-machine").blocked).toBeUndefined();
    expect((await get(demo, "/api/charts?space=nowhere")).status).toBe(404);
  });
});

function json(f: string) { return JSON.parse(readFileSync(f, "utf8")); }

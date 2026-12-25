// Dashboards made by agents (alta.dashboard/0.1, RFC 0043): the manifest's rules, the ids, the store over temporary
// folders (a link, a page too large, a manifest that does not pass and a folder that is a link are left out; a page is
// read only with its own key), and the server: the list behind the token, the page under its own policy
// (`sandbox`, `default-src 'none'`) at a path that holds no token, 404 for anything else. Temporary homes only.
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchServer, sandboxEnv, startServer, type Running } from "./helpers/server";
import { DASHBOARD_CSP, DASHBOARD_SANDBOX, MAX_DASHBOARD_BYTES, MAX_DASHBOARDS, MAX_MANIFEST_BYTES, checkDashboard, dashboardId, placeOf } from "../core/dashboards/dashboard";
import { DASHBOARD_SANDBOX as CLIENT_SANDBOX, dashboardFrameSrc, dashboardPlaces, dashboardsIn, type DashboardRow } from "../packages/ui-core/src/flows/dashboards";

const T = { "X-Alta-Token": "test-token" };
const manifest = (extra: object = {}) => JSON.stringify({ schema: "alta.dashboard/0.1", title: "Orders", ...extra });
const PAGE = "<!doctype html><title>Orders</title><h1>Orders</h1>";

describe("the manifest", () => {
  it("passes with a title, an agent and a date; says what is wrong with its rule", () => {
    expect(checkDashboard({ schema: "alta.dashboard/0.1", title: "Orders of the week" })).toEqual([]);
    expect(checkDashboard({ schema: "alta.dashboard/0.1", title: { en: "Orders", fr: "Commandes" }, agent: "team-lead/director", updatedAt: "2026-12-21T08:00:00Z" })).toEqual([]);
    for (const bad of [null, [], "x", { title: "Orders" }, { schema: "alta.dashboard/9", title: "Orders" }]) {
      const p = checkDashboard(bad);
      expect(p).toHaveLength(1);
      expect(p[0]).toContain("(dashboard.schema)");
    }
    for (const extra of [{ title: "" }, { title: "x".repeat(81) }, { title: "two\nlines" }, { title: { en: "Orders" } }, { title: { en: "a", fr: "b", de: "c" } }, { agent: "director" }, { agent: 3 }, { updatedAt: "yesterday" }, { updatedAt: "2026-13-45T08:00:00Z" }, { script: "x.js" }, { url: "https://example.org" }]) {
      const p = checkDashboard({ schema: "alta.dashboard/0.1", title: "Orders", ...extra });
      expect(p, JSON.stringify(extra)).toHaveLength(1);
      expect(p[0]).toContain("(dashboard.field)");
    }
  });

  it("an id names an agent's folder or a project's, and nothing else", () => {
    expect(dashboardId({ chart: "team-lead", agent: "director", name: "orders-week" })).toBe("a~team-lead~director~orders-week");
    expect(dashboardId({ project: "site", name: "visits" })).toBe("p~site~visits");
    expect(placeOf("a~team-lead~director~orders-week")).toEqual({ chart: "team-lead", agent: "director", name: "orders-week" });
    expect(placeOf("p~site~visits")).toEqual({ project: "site", name: "visits" });
    expect(dashboardId({ instance: "memory-wiki", name: "memory" })).toBe("c~memory-wiki~memory");
    expect(placeOf("c~memory-wiki~memory")).toEqual({ instance: "memory-wiki", name: "memory" });
    for (const bad of ["c~x", "c~x~y~z", "c~../x~y", "", "orders", "p~site", "p~site~../x", "p~..~x", "a~x~y", "p~site~Orders", "p~site~a/b", "p~site~a%2fb", "x~site~a", "p~site~a~b", 3, null]) expect(placeOf(bad), String(bad)).toBeNull();
  });

  it("the policy closes the page: a sandbox with scripts only, no source by default, no form, no base", () => {
    const parts = DASHBOARD_CSP.split("; ");
    expect(parts).toContain("sandbox allow-scripts");
    expect(parts).toContain("default-src 'none'");
    expect(parts).toContain("img-src data:");
    expect(parts).toContain("form-action 'none'");
    expect(parts).toContain("base-uri 'none'");
    expect(parts).toContain("frame-ancestors 'self'");
    expect(DASHBOARD_CSP).not.toMatch(/allow-same-origin|allow-top-navigation|allow-forms|allow-popups|connect-src|https?:|\*/);
    expect(DASHBOARD_SANDBOX).toBe("allow-scripts");
    expect(CLIENT_SANDBOX).toBe(DASHBOARD_SANDBOX);
  });
});

describe("the store, over temporary folders", () => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "alta-dash-")));
  const work = join(root, "agent"), site = join(root, "site"), app = join(root, "app"), linked = join(root, "linked");
  let store: any, FRAME_PATH: RegExp;
  const put = (dir: string, name: string, m: string | null = manifest(), page: string | null = PAGE) => {
    mkdirSync(join(dir, "dashboards"), { recursive: true });
    if (m !== null) writeFileSync(join(dir, "dashboards", `${name}.json`), m);
    if (page !== null) writeFileSync(join(dir, "dashboards", `${name}.html`), page);
  };

  beforeAll(async () => {
    put(work, "orders-week", manifest({ title: { en: "Orders of the week", fr: "Commandes de la semaine" }, updatedAt: "2026-12-21T08:00:00Z", agent: "other/agent" }));
    put(work, "no-manifest", null);
    put(work, "no-page", manifest(), null);
    put(work, "bad-manifest", manifest({ script: "x.js" }));
    put(work, "not-json", "{");
    put(work, "too-large", manifest(), "x".repeat(MAX_DASHBOARD_BYTES + 1));
    put(work, "big-manifest", manifest({ title: "Orders" }) + " ".repeat(MAX_MANIFEST_BYTES), PAGE);
    put(work, "Bad_Name");
    writeFileSync(join(root, "outside.html"), "<h1>not a dashboard</h1>");
    symlinkSync(join(root, "outside.html"), join(work, "dashboards", "linked.html"));
    writeFileSync(join(work, "dashboards", "linked.json"), manifest());
    put(site, "visits", manifest({ agent: "marketing/marketer", updatedAt: "2026-12-21T09:00:00Z" }));
    put(site, "by-nobody", manifest({ agent: "gone/agent", updatedAt: "2026-12-20T09:00:00Z" }));
    mkdirSync(app);
    // a project whose `dashboards` is a link to another folder: never followed
    mkdirSync(linked);
    symlinkSync(join(work, "dashboards"), join(linked, "dashboards"));
    const mod = await import("../server/dashboards/store.mjs" as string);
    FRAME_PATH = mod.FRAME_PATH;
    store = mod.createDashboards({
      secret: "a-secret-of-this-run",
      agentsOf: (s: string) => (s === "bakery" ? [{ name: "team-lead--director", chart: "team-lead", agent: "director", title: "Ada" }, { name: "marketing--marketer", chart: "marketing", agent: "marketer", title: "Iris" }] : []),
      workOf: (name: string) => (name === "team-lead--director" ? work : null),
      projectsOf: (s: string) => (s === "bakery" ? [{ id: "site", title: "Site", path: site }, { id: "app", title: "App", path: app }, { id: "linked", title: "Linked", path: linked }] : []),
    });
  });

  it("lists what the standard says is a dashboard, the newest first, each with its agent or its project", () => {
    const rows = store.list("bakery").dashboards;
    expect(rows.map((r: any) => r.id)).toEqual(["p~site~visits", "a~team-lead~director~orders-week", "p~site~by-nobody"]);
    expect(rows[0]).toEqual({ id: "p~site~visits", space: "bakery", title: "Orders", agent: { chart: "marketing", agent: "marketer", title: "Iris" }, project: { id: "site", title: "Site" }, updatedAt: "2026-12-21T09:00:00.000Z", bytes: PAGE.length, frame: expect.stringMatching(FRAME_PATH) });
    // in an agent's own folder the dashboard is that agent's, whatever its manifest says
    expect(rows[1]).toMatchObject({ title: { en: "Orders of the week", fr: "Commandes de la semaine" }, agent: { chart: "team-lead", agent: "director", title: "Ada" } });
    expect(rows[1].project).toBeUndefined();
    // an agent the space does not have is not shown
    expect(rows[2].agent).toBeUndefined();
    expect(JSON.stringify(rows)).not.toContain(root);
    expect(store.list("elsewhere")).toEqual({ dashboards: [] });
    expect(store.list("../x")).toEqual({ dashboards: [] });
  });

  it("lists the dashboards of a chart instance's own folder, for a chart that has an agent in the space; the agent named is one of that chart", async () => {
    const inst = join(root, "instances"), marketing = join(inst, "marketing"), gone = join(inst, "gone");
    put(marketing, "search", manifest({ title: "Search", agent: "marketing/marketer", updatedAt: "2026-12-22T09:00:00Z" }));
    put(marketing, "other", manifest({ title: "Other", agent: "team-lead/director", updatedAt: "2026-12-22T08:00:00Z" }));
    put(gone, "left", manifest());
    const { createDashboards } = await import("../server/dashboards/store.mjs" as string);
    const st = createDashboards({ secret: "s", agentsOf: () => [{ name: "marketing--marketer", chart: "marketing", agent: "marketer", title: "Iris" }, { name: "team-lead--director", chart: "team-lead", agent: "director", title: "Ada" }],
      workOf: () => null, projectsOf: () => [], instanceOf: (_s: string, chart: string) => join(inst, chart) });
    const rows = st.list("bakery").dashboards;
    expect(rows.map((r: any) => [r.id, r.agent?.agent])).toEqual([["c~marketing~search", "marketer"], ["c~marketing~other", undefined]]);
    expect(JSON.stringify(rows)).not.toContain(root);
    const key = rows[0].frame.split("/").pop();
    expect(String(st.page("bakery", "c~marketing~search", key))).toBe(PAGE);
    // a chart with no agent in the space: its folder is not read, whatever key is given
    expect(st.page("bakery", "c~gone~left", st.frameOf("bakery", "c~gone~left").split("/").pop())).toBeNull();
    // without the folder of instances, nothing of an instance is listed
    expect(createDashboards({ secret: "s", agentsOf: () => [{ name: "m", chart: "marketing", agent: "marketer", title: "Iris" }], workOf: () => null, projectsOf: () => [] }).list("bakery")).toEqual({ dashboards: [] });
  });

  it("lists 48 dashboards of a folder at most", async () => {
    const many = join(root, "many");
    for (let i = 0; i < MAX_DASHBOARDS + 4; i++) put(many, `d${String(i).padStart(2, "0")}`);
    const { createDashboards } = await import("../server/dashboards/store.mjs" as string);
    const st = createDashboards({ secret: "s", agentsOf: () => [], workOf: () => null, projectsOf: () => [{ id: "many", title: "Many", path: many }] });
    expect(st.list("bakery").dashboards).toHaveLength(MAX_DASHBOARDS);
  });

  it("reads a page with its own key, and nothing with another key, another id or a path that climbs", () => {
    const rows = store.list("bakery").dashboards as DashboardRow[];
    const [, space, id, key] = FRAME_PATH.exec(rows[1].frame)!;
    expect(store.page(space, id, key).toString()).toBe(PAGE);
    const other = FRAME_PATH.exec(rows[0].frame)![3];
    expect(store.page(space, id, other)).toBeNull();
    expect(store.page(space, id, key.slice(0, -1) + (key.endsWith("A") ? "B" : "A"))).toBeNull();
    expect(store.page(space, id, "")).toBeNull();
    expect(store.page(space, id, undefined)).toBeNull();
    expect(store.page("elsewhere", id, key)).toBeNull();
    // a key is made for one id: the same key opens no other dashboard, listed or not
    for (const bad of ["a~team-lead~director~linked", "a~team-lead~director~too-large", "a~team-lead~director~no-manifest", "p~linked~orders-week", "p~site~../outside", "a~team-lead~director~../../outside"])
      expect(store.page("bakery", bad, bad.includes("..") ? key : FRAME_PATH.exec(store.frameOf("bakery", bad))?.[3] ?? key), bad).toBeNull();
  });

  it("the client: the frame's address carries the language, and the places are the space and the projects that have one", () => {
    const rows = store.list("bakery").dashboards as DashboardRow[];
    expect(dashboardFrameSrc(rows[0], "fr", "http://127.0.0.1:8787")).toBe(`http://127.0.0.1:8787${rows[0].frame}#fr`);
    expect(dashboardFrameSrc(rows[0], "en", "")).toBe(`${rows[0].frame}#en`);
    expect(dashboardPlaces(rows)).toEqual({ space: true, projects: [{ id: "site", title: "Site" }] });
    expect(dashboardsIn(rows, "site").map(r => r.id)).toEqual(["p~site~visits", "p~site~by-nobody"]);
    expect(dashboardsIn(rows, "space").map(r => r.id)).toEqual(["a~team-lead~director~orders-week"]);
    expect(dashboardsIn(rows, "")).toHaveLength(3);
  });
});

describe("a server on a temporary home", () => {
  let srv: Running;
  const home = realpathSync(mkdtempSync(join(tmpdir(), "alta-dash-srv-")));
  const site = join(home, "code", "site");
  const SECRET_WORD = "never-in-a-dashboard-response";

  beforeAll(async () => {
    mkdirSync(join(site, ".git"), { recursive: true });
    mkdirSync(join(site, "dashboards"));
    writeFileSync(join(site, "dashboards/visits.html"), "<!doctype html><script>document.title = 'x'</script><h1>Visits</h1>");
    writeFileSync(join(site, "dashboards/visits.json"), manifest({ title: { en: "Visits", fr: "Visites" } }));
    writeFileSync(join(site, "private.html"), SECRET_WORD);
    mkdirSync(join(home, ".config/alta"), { recursive: true });
    writeFileSync(join(home, ".config/alta/spaces.json"), JSON.stringify({ format: "alta.spaces/0.1", spaces: [{ id: "default", title: "This machine", createdAt: "2026-12-14T10:00:00Z", projects: [{ id: "site", title: "Site", path: site, createdAt: "2026-12-14T11:00:00Z" }] }] }));
    srv = await launchServer([], { env: sandboxEnv(home), home });
  });
  afterAll(() => srv.stop());

  it("lists behind the token; the page is served under its own policy, with no token and nothing of the window's", async () => {
    expect((await fetch(`${srv.base}/api/dashboards?space=default`)).status).toBe(403);
    expect((await fetch(`${srv.base}/api/dashboards`, { headers: T })).status).toBe(400);
    expect((await fetch(`${srv.base}/api/dashboards?space=../x`, { headers: T })).status).toBe(400);
    const list = await (await fetch(`${srv.base}/api/dashboards?space=default`, { headers: T })).json();
    expect(list.dashboards).toHaveLength(1);
    const row = list.dashboards[0];
    expect(row).toMatchObject({ id: "p~site~visits", space: "default", title: { en: "Visits", fr: "Visites" }, project: { id: "site", title: "Site" } });
    expect(row.frame).toMatch(/^\/dashboards\/default\/p~site~visits\/[A-Za-z0-9_-]{43}$/);
    expect(JSON.stringify(list)).not.toContain(home);
    expect(row.frame).not.toContain("test-token");

    const page = await fetch(srv.base + row.frame);
    expect(page.status).toBe(200);
    expect(page.headers.get("content-type")).toBe("text/html; charset=utf-8");
    const csp = page.headers.get("content-security-policy")!;
    expect(csp).toBe(DASHBOARD_CSP);
    expect(csp).toContain("sandbox allow-scripts");
    expect(csp).toContain("default-src 'none'");
    expect(csp).not.toContain("allow-same-origin");
    expect(page.headers.get("x-content-type-options")).toBe("nosniff");
    expect(page.headers.get("referrer-policy")).toBe("no-referrer");
    expect(page.headers.get("cache-control")).toBe("no-store");
    expect(page.headers.get("set-cookie")).toBeNull();
    const html = await page.text();
    expect(html).toContain("<h1>Visits</h1>");
    expect(html).not.toContain("test-token");
  });

  it("answers 404 to a wrong key, another id, a path that climbs, and any method but GET changes nothing", async () => {
    const row = (await (await fetch(`${srv.base}/api/dashboards?space=default`, { headers: T })).json()).dashboards[0];
    const key = row.frame.split("/").pop();
    const wrong = key.slice(0, -1) + (key.endsWith("A") ? "B" : "A");
    for (const path of [`/dashboards/default/p~site~visits/${wrong}`, `/dashboards/default/p~site~private/${key}`, `/dashboards/default/p~site~..%2Fprivate/${key}`, `/dashboards/default/p~site~visits/${key}/..%2F..%2Fprivate.html`,
      `/dashboards/default/..%2F..%2Fprivate.html/${key}`, `/dashboards/other/p~site~visits/${key}`, "/dashboards/default/p~site~visits", "/dashboards/", `/dashboards/default/p~site~visits/${key}/`, `/dashboards/default/p~site~visits.html/${key}`]) {
      const r = await fetch(srv.base + path, { headers: T });
      expect(r.status, path).toBe(404);
      expect(await r.text()).not.toContain(SECRET_WORD);
    }
    expect((await fetch(srv.base + row.frame, { method: "POST", headers: { ...T, Origin: srv.base } })).status).not.toBe(200);
  });

  it("a page written again is the one served; taken away, it leaves the list", async () => {
    writeFileSync(join(site, "dashboards/visits.html"), "<!doctype html><h1>Visits, again</h1>");
    const row = (await (await fetch(`${srv.base}/api/dashboards?space=default`, { headers: T })).json()).dashboards[0];
    expect(await (await fetch(srv.base + row.frame)).text()).toContain("Visits, again");
    writeFileSync(join(site, "dashboards/visits.json"), "{ not json");
    expect((await (await fetch(`${srv.base}/api/dashboards?space=default`, { headers: T })).json()).dashboards).toEqual([]);
    expect((await fetch(srv.base + row.frame)).status).toBe(404);
  });
});

describe("a demo server", () => {
  it("lists the example space's three dashboards and serves each page under the policy", async () => {
    const srv = await startServer();
    try {
      const list = await (await fetch(`${srv.base}/api/dashboards?space=bakery`, { headers: T })).json();
      expect(list.dashboards.map((d: any) => d.id)).toEqual(["a~team-lead~director~orders-week", "p~site~site-visits", "a~team-lead~director~pending-invoices"]);
      expect(list.dashboards[1]).toMatchObject({ project: { id: "site", title: "Site" }, agent: { chart: "marketing-machine", agent: "marketer" } });
      for (const d of list.dashboards) {
        const page = await fetch(srv.base + d.frame);
        expect(page.status).toBe(200);
        expect(page.headers.get("content-security-policy")).toBe(DASHBOARD_CSP);
        const html = await page.text();
        expect(Buffer.byteLength(html)).toBe(d.bytes);
        // a fixture asks nothing of the network
        expect(html).not.toMatch(/(src|href)\s*=\s*["']?(https?:)?\/\//i);
        expect(html).toContain('id="fr"');
      }
      expect((await (await fetch(`${srv.base}/api/dashboards?space=default`, { headers: T })).json()).dashboards).toEqual([]);
      expect((await fetch(`${srv.base}/dashboards/bakery/p~site~orders-week/${list.dashboards[0].frame.split("/").pop()}`)).status).toBe(404);
    } finally { srv.stop(); }
  });

  it("the demo's manifests pass, and the example of the author guide too", () => {
    const root = join(__dirname, "..");
    for (const f of ["content/demo/dashboards/orders-week.json", "content/demo/dashboards/site-visits.json", "content/demo/dashboards/pending-invoices.json", "examples/dashboards/orders-week.json"])
      expect(checkDashboard(JSON.parse(readFileSync(join(root, f), "utf8"))), f).toEqual([]);
  });
});

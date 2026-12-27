// The modules a person opens by the address's hash: Setup by default, System on #system, Flows on #flows, Apps on #apps.
import { expect, it } from "vitest";
import { PAGES, chartsHash, chartsRouteOf, pageOf } from "../src/chrome/pages";

it("opens Home by default and for an address that opens no page, System on #system, Flows on #flows and Apps on #apps", () => {
  expect(PAGES).toEqual(["setup", "home", "system", "charts", "flows", "spaces", "sessions", "dashboards", "automations", "memory", "decisions", "apps", "app"]);
  expect(pageOf("#spaces/bakery/knowledge")).toBe("spaces");
  expect(pageOf("#decisions")).toBe("decisions");
  expect(pageOf("#apps")).toBe("apps");
  expect(pageOf("#app/alta.world")).toBe("app");
  expect(pageOf("")).toBe("home");
  expect(pageOf("#system")).toBe("system");
  expect(pageOf("#flows")).toBe("flows");
  expect(pageOf("#flows/course-localization/runs/rn-x")).toBe("flows");
  expect(pageOf("#nothing")).toBe("home");
});

it("#flows…: the list, a flow on its runs or graph, a run on its graph, the engine's page, or one instance", async () => {
  const { flowsRouteOf, flowsHash, chartOf } = await import("../src/chrome/pages");
  const cases: [string, ReturnType<typeof flowsRouteOf>][] = [
    ["#flows", { tab: "runs" }],
    ["#flows/", { tab: "runs" }],
    ["#flows/course-localization", { flow: "course-localization", tab: "runs" }],
    ["#flows/course-localization/graph", { flow: "course-localization", tab: "graph" }],
    ["#flows/course-localization/runs/rn-cours-incendie-0412", { flow: "course-localization", run: "rn-cours-incendie-0412", tab: "graph" }],
    ["#flows/course-localization/runs/rn-cours-incendie-0412/engine", { flow: "course-localization", run: "rn-cours-incendie-0412", tab: "engine" }],
    ["#flows/course-localization/runs/rn-cours-incendie-0412/step/avatar%40nl-be", { flow: "course-localization", run: "rn-cours-incendie-0412", tab: "graph", key: "avatar@nl-be" }],
  ];
  for (const [hash, route] of cases) {
    expect(flowsRouteOf(hash), hash).toEqual(route);
    if (hash.endsWith("/")) continue;
    expect(flowsHash(route!)).toBe(hash);
  }
  // A hash that is not a flows one, or a flows one this page does not know (the list then).
  expect(flowsRouteOf("#system")).toBeUndefined();
  expect(flowsRouteOf("#flows/a/b/c/d/e/f")).toEqual({ tab: "runs" });
  expect(chartOf("#flows/course-localization")).toBeUndefined();
});

it("a deep link keeps its #… when the server's token is taken out of the address", async () => {
  const { takeToken } = await import("../src/journey/session");
  const store = new Map<string, string>();
  const replaced: string[] = [];
  const loc = { search: "?t=abc", pathname: "/", hash: "#flows/course-localization/runs/rn-x/step/avatar%40en" };
  Object.assign(globalThis, {
    location: loc,
    sessionStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) },
    history: { replaceState: (_s: unknown, _t: string, url: string) => replaced.push(url) },
  });
  try {
    expect(takeToken()).toBe("abc");
    expect(replaced).toEqual(["/#flows/course-localization/runs/rn-x/step/avatar%40en"]);
  } finally {
    for (const k of ["location", "sessionStorage", "history"]) delete (globalThis as Record<string, unknown>)[k];
  }
});

it("#setup/<chart> is Setup over that chart's install: one beat over its install quest", async () => {
  const { chartOf } = await import("../src/chrome/pages");
  const { chartGuide } = await import("../src/journey/session");
  expect(pageOf("#setup/briefing")).toBe("setup");
  expect(chartOf("#setup/briefing")).toBe("briefing");
  for (const h of ["#setup", "#system", "#setup/Bad_Id", "#setup/a/b/c", ""]) expect(chartOf(h)).toBeUndefined();
  expect(chartGuide("briefing")).toEqual({ schema: "alta.onboarding/0.3", beats: [{ id: "briefing", kind: "quest", quest: "core.briefing.install" }] });
});

it("#setup/<chart>/<step> is Setup over that one step, in the quest the server serves it in", async () => {
  const { chartOf, stepOf } = await import("../src/chrome/pages");
  const { stepGuide } = await import("../src/journey/session");
  expect(chartOf("#setup/local-transcription/part-model")).toBe("local-transcription");
  expect(stepOf("#setup/local-transcription/part-model")).toBe("part-model");
  expect(stepOf("#setup/briefing")).toBeUndefined();
  const game = { game: { branches: [{ quests: [
    { uid: "core.wake", from: { chart: "alta-os" }, steps: [{ id: "part-base" }] },
    { uid: "core.hear", from: { chart: "local-transcription" }, steps: [{ id: "consent" }, { id: "part-model" }, { id: "part-connect" }] },
    { uid: "core.briefing.install", steps: [{ id: "part-schedule" }] },
  ] }] } };
  expect(stepGuide(game, "local-transcription", "part-model")).toEqual({ schema: "alta.onboarding/0.3", beats: [{ id: "local-transcription", kind: "quest", quest: "core.hear", only: ["part-model"], steps: { "part-model": { title: { en: "The speech model", fr: "Le modèle de parole" }, hint: expect.any(Object) } } }] });
  expect(stepGuide(game, "briefing", "part-schedule")).toMatchObject({ beats: [{ quest: "core.briefing.install", only: ["part-schedule"] }] });
  // A need of a chart's own install quest (no `from`): its steps by id, and the sign-in each provider brings once picked.
  const own = { game: { branches: [{ quests: [{ uid: "core.briefing.install", steps: [
    { id: "need-speech", selector: "need:speech", choices: [{ id: "none" }, { id: "openai-speech" }] }, { id: "value-language", selector: "value:language" },
  ] }] }] } };
  expect(stepGuide(own, "briefing", "need-speech")).toMatchObject({ beats: [{ quest: "core.briefing.install", only: ["need-speech", "signin-need-openai-speech"] }] });
  expect(stepGuide(game, "local-transcription", "part-nothing")).toBeUndefined();
  expect(stepGuide({}, "alta-os", "part-base")).toBeUndefined();
});

it("#setup/<chart>/<step>?space=<space> is that step of the instance of a space, in its own install quest", async () => {
  const { chartOf, stepOf, setupSpaceOf, setupHash } = await import("../src/chrome/pages");
  const { stepGuide, chartGuide, installKey } = await import("../src/journey/session");
  const h = "#setup/team-lead/part-report-monday?space=bakery";
  expect(pageOf(h)).toBe("setup");
  expect([chartOf(h), stepOf(h), setupSpaceOf(h)]).toEqual(["team-lead", "part-report-monday", "bakery"]);
  expect(setupSpaceOf("#setup/team-lead/part-report-monday")).toBeUndefined();
  for (const bad of ["#setup/team-lead?space=Bad", "#setup/team-lead/x?space=", "#setup/team-lead/x?space=a"]) expect(chartOf(bad), bad).toBeUndefined();
  // The machine scope and default are never named: their instance's quest is the chart's own.
  expect(setupHash("team-lead", "part-report-monday", "bakery")).toBe(h);
  expect(setupHash("briefing", "ready-1", "default")).toBe("#setup/briefing/ready-1");
  expect(setupHash("alta-os", "part-memory", "machine")).toBe("#setup/alta-os/part-memory");
  expect(setupHash("briefing")).toBe("#setup/briefing");
  expect(installKey("team-lead", "bakery")).toBe("bakery/team-lead");
  expect(installKey("team-lead", "default")).toBe("team-lead");
  expect(chartGuide("team-lead", "bakery")).toEqual({ schema: "alta.onboarding/0.3", beats: [{ id: "team-lead", kind: "quest", quest: "core.bakery.team-lead.install" }] });
  // The space's instance is played in its own quest (its automation keys are the space's), never the default one's.
  const game = { game: { branches: [{ quests: [
    { uid: "core.team-lead.install", steps: [{ id: "part-report-monday" }] },
    { uid: "core.bakery.team-lead.install", steps: [{ id: "part-report-monday" }] },
  ] }] } };
  expect(stepGuide(game, "team-lead", "part-report-monday", "bakery")).toMatchObject({ beats: [{ quest: "core.bakery.team-lead.install", only: ["part-report-monday"] }] });
  expect(stepGuide(game, "team-lead", "part-report-monday")).toMatchObject({ beats: [{ quest: "core.team-lead.install" }] });
  expect(stepGuide({ game: { branches: [{ quests: [game.game.branches[0].quests[0]] }] } }, "team-lead", "part-report-monday", "bakery")).toBeUndefined();
});

it("a chart's install plays first the charts it requires that have no release (sunrise before briefing)", async () => {
  const { missingRequires, installGuide } = await import("../src/journey/session");
  const q = (id: string, reqs: string[]) => ({ uid: `core.${id}.install`, steps: [{ id: "consent" }, ...reqs.map(r => ({ id: `requires-${r}`, check: { type: "chart", id: r } }))] });
  const game = { charts: { "alta-os": "0.8.0", briefing: "0.2.0" }, game: { branches: [{ quests: [q("briefing", ["alta-os", "sunrise"]), q("sunrise", ["geo"]), q("geo", [])] }] } };
  expect(missingRequires(game, "briefing")).toEqual(["geo", "sunrise"]);
  expect(missingRequires({ ...game, charts: { ...game.charts, sunrise: "0.1.0" } }, "briefing")).toEqual([]);
  expect(installGuide("briefing", ["sunrise"])).toEqual({ schema: "alta.onboarding/0.3", beats: [
    { id: "sunrise", kind: "quest", quest: "core.sunrise.install" }, { id: "briefing", kind: "quest", quest: "core.briefing.install" }] });
});

it("#app/<app id>[/<nav id>]: an app for Alta OS, on one of its entries", async () => {
  const { appRouteOf, appHash } = await import("../src/chrome/pages");
  expect(pageOf("#app/alta.world")).toBe("app");
  expect(appRouteOf("#app/alta.world")).toEqual({ app: "alta.world" });
  expect(appRouteOf("#app/alta.company/tasks")).toEqual({ app: "alta.company", nav: "tasks" });
  expect(appHash({ app: "alta.company", nav: "tasks" })).toBe("#app/alta.company/tasks");
  for (const bad of ["#app", "#app/", "#app/Alta", "#app/alta.world/x/y", "#system"]) expect(appRouteOf(bad), bad).toBeUndefined();
});

it("opens Charts on #charts: the catalog, a chart's page, its drawer that adds it, its removal", () => {
  expect(pageOf("#charts")).toBe("charts");
  expect(chartsRouteOf("#charts")).toEqual({});
  expect(chartsRouteOf("#charts/briefing")).toEqual({ chart: "briefing" });
  expect(chartsRouteOf("#charts/briefing/add")).toEqual({ chart: "briefing", act: "add" });
  expect(chartsRouteOf("#charts/briefing/remove")).toEqual({ chart: "briefing", act: "remove" });
  expect(chartsRouteOf("#charts/briefing/update")).toEqual({ chart: "briefing", act: "update" });
  expect(chartsRouteOf(chartsHash({ chart: "desk", act: "update", space: "bakery" }))).toEqual({ chart: "desk", act: "update", space: "bakery" });
  expect(chartsRouteOf("#charts/Bad Id")).toEqual({});
  expect(chartsRouteOf("#charts/briefing/other")).toEqual({});
  // The catalog's tabs: Discover (none), Added, Updates; and the page is Charts.
  expect(chartsRouteOf("#charts?tab=added")).toEqual({ tab: "added" });
  expect(chartsRouteOf("#charts?tab=updates")).toEqual({ tab: "updates" });
  expect(chartsRouteOf("#charts?tab=discover")).toEqual({});
  expect(chartsRouteOf("#charts?tab=other")).toEqual({});
  expect(pageOf("#charts?tab=added")).toBe("charts");
  for (const r of [{ tab: "added" as const }, { tab: "updates" as const }]) expect(chartsRouteOf(chartsHash(r))).toEqual(r);
  for (const r of [{}, { chart: "google" }, { chart: "google", act: "add" as const }]) expect(chartsRouteOf(chartsHash(r))).toEqual(r);
});

it("the route of a value change on a chart's page", () => {
  expect(chartsRouteOf("#charts/briefing/change/delivery-target")).toEqual({ chart: "briefing", act: "change", value: "delivery-target" });
  expect(chartsHash({ chart: "briefing", act: "change", value: "delivery-target" })).toBe("#charts/briefing/change/delivery-target");
  expect(chartsRouteOf("#charts/briefing/change")).toEqual({});
});

it("#spaces…: the list, a space on a tab with maybe one item open, an instance (maybe on a tab of its chart), adding a chart; and back", async () => {
  const { spacesRouteOf, spacesHash } = await import("../src/chrome/pages");
  const cases: [string, ReturnType<typeof spacesRouteOf>][] = [
    ["#spaces", { view: "list" }],
    ["#spaces/bakery", { view: "space", space: "bakery", tab: "team" }],
    ["#spaces/bakery/knowledge", { view: "space", space: "bakery", tab: "knowledge" }],
    ["#spaces/bakery/decisions", { view: "space", space: "bakery", tab: "decisions" }],
    ["#spaces/bakery/activity", { view: "space", space: "bakery", tab: "activity" }],
    ["#spaces/bakery/activity/2026-12-14", { view: "space", space: "bakery", tab: "activity", day: "2026-12-14" }],
    ["#spaces/bakery/knowledge/d-20261214-k3p9qa", { view: "space", space: "bakery", tab: "knowledge", doc: "d-20261214-k3p9qa" }],
    ["#spaces/bakery/skills", { view: "space", space: "bakery", tab: "skills" }],
    ["#spaces/bakery/skills/supplier-orders", { view: "space", space: "bakery", tab: "skills", skill: "supplier-orders" }],
    ["#spaces/bakery/decisions/step%3Awk51-bakery-seo%3Achoose", { view: "space", space: "bakery", tab: "decisions", decision: "step:wk51-bakery-seo:choose" }],
    ["#spaces/bakery/decisions/block%3Abakery%3Amarketing-machine%2Fbudget", { view: "space", space: "bakery", tab: "decisions", decision: "block:bakery:marketing-machine/budget" }],
    ["#spaces/bakery/agents/team-lead", { view: "instance", space: "bakery", chart: "team-lead" }],
    ["#spaces/bakery/agents/marketing-machine/content", { view: "instance", space: "bakery", chart: "marketing-machine", tab: "content" }],
    ["#spaces/bakery/agents/marketing-machine/ads", { view: "instance", space: "bakery", chart: "marketing-machine", tab: "ads" }],
    ["#spaces/bakery/add", { view: "add", space: "bakery" }],
    ["#spaces/bakery/add/marketing-machine", { view: "add", space: "bakery", chart: "marketing-machine" }],
    ["#spaces/bakery/projects", { view: "space", space: "bakery", tab: "projects" }],
    ["#spaces/bakery/projects/site", { view: "project", space: "bakery", project: "site" }],
    ["#spaces/bakery/projects/site/add", { view: "add", space: "bakery", project: "site" }],
    ["#spaces/bakery/projects/site/add/alta-architecture", { view: "add", space: "bakery", project: "site", chart: "alta-architecture" }],
  ];
  for (const [hash, route] of cases) {
    expect(spacesRouteOf(hash), hash).toEqual(route);
    expect(spacesHash(route!), hash).toBe(hash);
  }
  // Said another way, or not a spaces hash: the same route, the list, or nothing.
  expect(spacesRouteOf("#spaces/")).toEqual({ view: "list" });
  expect(spacesRouteOf("#spaces/bakery/team")).toEqual({ view: "space", space: "bakery", tab: "team" });
  expect(spacesRouteOf("#spaces/Bakery")).toEqual({ view: "list" });
  expect(spacesRouteOf("#spaces/bakery/other")).toEqual({ view: "list" });
  expect(spacesRouteOf("#spaces/bakery/projects/")).toEqual({ view: "space", space: "bakery", tab: "projects" });
  expect(spacesRouteOf("#spaces/bakery/projects/Site")).toEqual({ view: "list" });
  expect(spacesRouteOf("#spaces/bakery/agents/marketing-machine/Ads")).toEqual({ view: "list" });
  expect(spacesRouteOf("#spaces/bakery/agents/marketing-machine/ads/more")).toEqual({ view: "list" });
  expect(spacesRouteOf("#spaces/bakery/decisions/%E0%A4%A")).toEqual({ view: "space", space: "bakery", tab: "decisions" });
  expect(spacesRouteOf("#system")).toBeUndefined();
});

it("#decisions…: every decision, or one open; and back", async () => {
  const { decisionsRouteOf, decisionsHash } = await import("../src/chrome/pages");
  expect(decisionsRouteOf("#decisions")).toEqual({});
  expect(decisionsHash({})).toBe("#decisions");
  expect(decisionsRouteOf("#decisions/todo%3Amachine%2Fbriefing%3Aready-1")).toEqual({ decision: "todo:machine/briefing:ready-1" });
  expect(decisionsHash({ decision: "todo:machine/briefing:ready-1" })).toBe("#decisions/todo%3Amachine%2Fbriefing%3Aready-1");
  expect(decisionsRouteOf("#decisions/a/b")).toEqual({});
  expect(decisionsRouteOf("#spaces")).toBeUndefined();
});

it("#system…: the overview, its pages, every object, and a connection's own page with what follows its id", async () => {
  const { systemRouteOf, systemHash, connectionViewOf } = await import("../src/chrome/pages");
  const cases: [string, ReturnType<typeof systemRouteOf>][] = [
    ["#system", { view: "overview" }],
    ["#system/", { view: "overview" }],
    ["#system/channels", { view: "channels" }],
    ["#system/sources", { view: "sources" }],
    ["#system/accounts", { view: "accounts" }],
    ["#system/machine", { view: "machine" }],
    ["#system/objects", { view: "objects" }],
    ["#system/channels/provider/telegram", { view: "channels", connection: "provider/telegram" }],
    ["#system/channels/provider/telegram/groups/maxime", { view: "channels", connection: "provider/telegram", tail: ["groups", "maxime"] }],
    ["#system/sources/chart/google@bakery", { view: "sources", connection: "chart/google@bakery" }],
    ["#system/sources/sites/bakery", { view: "sources", connection: "sites/bakery" }],
  ];
  for (const [hash, route] of cases) {
    expect(systemRouteOf(hash), hash).toEqual(route);
    expect(systemHash(route!), hash).toBe(hash.replace(/\/$/, ""));
  }
  // What this page does not know: the overview, or the list without a connection.
  expect(systemRouteOf("#system/nothing")).toEqual({ view: "overview" });
  expect(systemRouteOf("#system/channels/nothing")).toEqual({ view: "channels" });
  expect(systemRouteOf("#system/machine/provider/telegram")).toEqual({ view: "machine" });
  expect(systemRouteOf("#charts")).toBeUndefined();
  expect([connectionViewOf("channel"), connectionViewOf("source"), connectionViewOf("account")]).toEqual(["channels", "sources", "accounts"]);
  // Setup with a chart, or one of its steps, still opens Setup.
  const { chartOf, stepOf } = await import("../src/chrome/pages");
  expect([pageOf("#setup/briefing/ready-1"), chartOf("#setup/briefing/ready-1"), stepOf("#setup/briefing/ready-1")]).toEqual(["setup", "briefing", "ready-1"]);
});

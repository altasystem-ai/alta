// Adding a chart to a space (@altasystem/ui-core spaces-add): the rows of a space's catalog (the role each chart brings,
// why it cannot be added yet, from the catalog's own fields), the client of the setup for one space (the space named in
// every request about an instance; a channel group sent once its need is bound), the requires read on the served
// quests, the demo's catalog of the example space; and the machine's document's `talk` of a space (alta-system-1 §3a).
import { join } from "node:path";
import { chartAt } from "./helpers/charts";
import { describe, expect, it } from "vitest";
import {
  AltaError, addRows, instanceKey, questSpace, requiresInSpace, spaceCatalogSourceOver, spaceClient, spaceTalk, whyNot, createAltaClient,
  type SpaceChart, type TalkPick, type Transport,
} from "../packages/ui-core/src/index";
import { spaceCatalogOf } from "../packages/ui-core/src/testing/spaces-add-demo";
import { checkSystem, emptyDocument, spaceRows } from "../core/system/document";

const chart = (o: Partial<SpaceChart> & { id: string }): SpaceChart => ({ version: "0.1.0", kind: "agent", title: { en: o.id, fr: o.id }, installable: { ok: true }, ...o });

describe("addRows", () => {
  const catalog: SpaceChart[] = [
    chart({ id: "alta-os", kind: "system", scope: "machine" }),
    chart({ id: "social", scope: "atelier", blocked: { state: "Blocked", reason: "RoleMissing", detail: "needs a lead", roles: ["lead"] } }),
    chart({ id: "lead-one", scope: "atelier", roles: { lead: "director" }, agents: [{ id: "director", name: { en: "Ada", fr: "Ada" } }],
      needs: { channel: { need: "channel", kind: "channel", candidates: ["telegram", "inbox"], optional: false, status: "choose", provider: "telegram", rule: 6 } as never } }),
    chart({ id: "writer", scope: "atelier", roles: { marketing: "writer" } }),
    chart({ id: "there", scope: "atelier", installed: "0.1.0" }),
    chart({ id: "going", scope: "atelier", installed: "0.1.0", removing: true }),
    chart({ id: "soon", scope: "atelier", status: "soon", installable: { ok: false, reason: "Soon" as never, detail: "announced, not ready yet" } }),
    chart({ id: "other-space", scope: "default" }),
  ];
  const rows = addRows(catalog, "atelier");

  it("keeps the charts of the space only, the lead first, then those that can be added", () => {
    expect(rows.map(r => r.id)).toEqual(["lead-one", "writer", "going", "social", "soon", "there"]);
  });
  it("says the role a chart brings from its roles: lead, else a member with the author's words", () => {
    expect(rows.find(r => r.id === "lead-one")).toMatchObject({ role: "lead", roles: ["lead"], agents: [{ id: "director" }] });
    expect(rows.find(r => r.id === "writer")).toMatchObject({ role: "member", roles: ["marketing"] });
    expect(rows.find(r => r.id === "social")).toMatchObject({ role: "member", roles: [] });
  });
  it("says why not from the catalog's fields", () => {
    expect(rows.find(r => r.id === "social")?.not).toEqual({ why: "blocked", reason: "RoleMissing", detail: "needs a lead", roles: ["lead"] });
    expect(rows.find(r => r.id === "there")?.not).toEqual({ why: "installed", version: "0.1.0" });
    expect(rows.find(r => r.id === "going")?.not).toEqual({ why: "removing" });
    expect(rows.find(r => r.id === "soon")?.not).toEqual({ why: "off", detail: "announced, not ready yet" });
    expect(rows.find(r => r.id === "lead-one")?.not).toBeUndefined();
    expect(whyNot(chart({ id: "x", off: { en: "Runs on macOS only.", fr: "Sur macOS seulement." } }))).toEqual({ why: "off", text: { en: "Runs on macOS only.", fr: "Sur macOS seulement." } });
  });
  it("lists its needs with the provider proposed and its words", () => {
    expect(rows.find(r => r.id === "lead-one")?.needs).toEqual([{ need: "channel", kind: "channel", provider: "telegram", label: { en: "Telegram", fr: "Telegram" }, status: "choose" }]);
  });
});

describe("the instance's key and the space of its quests", () => {
  it("names an instance as the server does: bare in default and the machine scope", () => {
    expect(instanceKey("team-lead", "atelier")).toBe("atelier/team-lead");
    expect(instanceKey("team-lead", "default")).toBe("team-lead");
    expect(instanceKey("alta-os", "machine")).toBe("alta-os");
    expect(instanceKey("x", undefined)).toBe("x");
  });
  it("a chart of the machine scope has no space in its quest's uid", () => {
    const at = questSpace([chart({ id: "alta-os", scope: "machine" }), chart({ id: "team-lead", scope: "atelier" })], "atelier");
    expect(at("alta-os")).toBeUndefined();
    expect(at("team-lead")).toBe("atelier");
  });
  it("reads the requires on the served quests, installed or not as the space's catalog says", () => {
    const game = { game: { branches: [{ quests: [
      { uid: "core.atelier.team-lead.install", steps: [{ id: "consent" }, { id: "requires-alta-os", check: { type: "chart", id: "alta-os" } }] },
      { uid: "core.alta-os.install", steps: [{ id: "requires-runtime", check: { type: "chart", id: "runtime-openclaw" } }] },
    ] }] } };
    const catalog = [chart({ id: "team-lead", scope: "atelier" }), chart({ id: "alta-os", scope: "machine" }), chart({ id: "runtime-openclaw", scope: "machine" })];
    expect(requiresInSpace(game, "team-lead", "atelier", catalog)).toEqual(["runtime-openclaw", "alta-os"]);
    expect(requiresInSpace(game, "team-lead", "atelier", catalog.map(c => (c.id === "alta-os" ? { ...c, installed: "0.9.0" } : c)))).toEqual([]);
  });
});

function recorder(answer: (path: string) => unknown = () => ({ ok: true })) {
  const calls: { path: string; method: string; body: unknown; token?: string }[] = [];
  const transport: Transport = async (path, init) => {
    calls.push({ path, method: init.method, body: init.body ? JSON.parse(init.body) : undefined, token: init.headers["X-Alta-Token"] });
    const a = answer(path);
    return a instanceof AltaError ? { status: a.status, json: { error: a.code } } : { status: 200, json: a };
  };
  return { calls, transport };
}

describe("spaceClient", () => {
  it("names the space in every request about an instance, and leaves the others as they are", async () => {
    const { calls, transport } = recorder();
    const base = createAltaClient({ token: "tok", fetch: (async () => new Response("{}")) as typeof fetch });
    const c = spaceClient(base, "atelier", { transport, token: () => "tok" });
    await c.chartConsent("team-lead");
    await c.chartAnswer({ id: "team-lead", value: "report-day", answer: "monday" });
    await c.chartChangePlan({ id: "team-lead", need: "mind", provider: "codex" });
    await c.chartChange({ id: "team-lead", need: "mind", provider: "codex", revision: 2 });
    await c.chartHistory!("team-lead");
    await c.chartRemove!("team-lead");
    await c.chartForget!("team-lead");
    await c.chartInstall!({ id: "team-lead", values: { "report-day": "friday" } });
    await c.chartUpdates!({ id: "team-lead", on: false, reason: "kept" });
    await c.chartUpdates!({ id: "team-lead", on: true, reason: "" });
    expect(calls.map(x => [x.method, x.path, x.body])).toEqual([
      ["POST", "/api/charts/consent", { id: "team-lead", space: "atelier" }],
      ["POST", "/api/charts/answer", { id: "team-lead", value: "report-day", answer: "monday", space: "atelier" }],
      ["POST", "/api/charts/change/plan", { id: "team-lead", need: "mind", provider: "codex", space: "atelier" }],
      ["POST", "/api/charts/change", { id: "team-lead", need: "mind", provider: "codex", revision: 2, space: "atelier" }],
      ["GET", "/api/charts/history?id=team-lead&space=atelier", undefined],
      ["POST", "/api/charts/remove", { id: "team-lead", space: "atelier" }],
      ["POST", "/api/charts/forget", { id: "team-lead", space: "atelier" }],
      ["POST", "/api/charts/install", { id: "team-lead", values: { "report-day": "friday" }, space: "atelier" }],
      ["POST", "/api/charts/pin", { id: "team-lead", reason: "kept", space: "atelier" }],
      ["POST", "/api/charts/unpin", { id: "team-lead", space: "atelier" }],
    ]);
    expect(calls.every(x => x.token === "tok")).toBe(true);
    expect(c.game).toBe(base.game);
  });

  it("sends a group picked once the release is written and its need bound to the group's provider, once", async () => {
    const { calls, transport } = recorder();
    const picks: TalkPick[] = [{ chart: "team-lead", need: "channel", talk: "pros", provider: "telegram" }];
    const heard: [string, unknown][] = [];
    const c = spaceClient(createAltaClient(), "atelier", { transport, talk: () => picks, said: (p, e) => heard.push([p.talk, e]) });
    await c.chartAnswer({ id: "team-lead", need: "channel", provider: "inbox" });
    expect(calls.filter(x => (x.body as { talk?: string })?.talk)).toEqual([]);
    await c.chartAnswer({ id: "team-lead", need: "channel", provider: "telegram" });
    await c.chartAnswer({ id: "team-lead", need: "channel", provider: "telegram" });
    expect(calls.filter(x => (x.body as { talk?: string })?.talk).map(x => x.body)).toEqual([{ id: "team-lead", space: "atelier", need: "channel", talk: "pros" }]);
    expect(heard).toEqual([["pros", undefined]]);
  });

  it("sends a group of a need answered with no question right after the consent, and hears a refusal", async () => {
    const { calls, transport } = recorder(p => (p === "/api/charts/answer" ? new AltaError(400, "the group pros is not in atelier") : { ok: true }));
    const heard: [string, unknown][] = [];
    const c = spaceClient(createAltaClient(), "atelier", { transport, talk: () => [{ chart: "team-lead", need: "channel", talk: "pros", provider: "telegram" }], said: (p, e) => heard.push([p.talk, e]) });
    await c.chartConsent("team-lead");
    expect(calls.map(x => x.path)).toEqual(["/api/charts/consent", "/api/charts/answer"]);
    expect((heard[0][1] as AltaError).code).toBe("the group pros is not in atelier");
  });
});

describe("the catalog of a space", () => {
  it("is GET /api/charts?space=, with the token", async () => {
    const { calls, transport } = recorder(() => ({ charts: [chart({ id: "team-lead", scope: "atelier" })] }));
    const s = spaceCatalogSourceOver(transport, { token: () => "tok" });
    expect((await s.catalog("atelier")).map(c => c.id)).toEqual(["team-lead"]);
    expect(calls[0]).toMatchObject({ method: "GET", path: "/api/charts?space=atelier", token: "tok" });
  });
  it("the demo's: the example space's instances installed, the roles, the machine's charts apart; 404 for another space", () => {
    const rows = addRows(spaceCatalogOf("bakery"), "bakery");
    expect(rows.find(r => r.id === "team-lead")).toMatchObject({ role: "lead", not: { why: "installed", version: chartAt(join(import.meta.dirname, "../modules/team-lead/chart.json")).version }, onMain: false });
    expect(addRows(spaceCatalogOf("default"), "default").find(r => r.id === "team-lead")).toMatchObject({ role: "lead", onMain: true });
    expect(rows.find(r => r.id === "marketing-machine")).toMatchObject({ role: "member", not: { why: "installed" } });
    expect(rows.some(r => r.id === "alta-os")).toBe(false);
    expect(spaceCatalogOf("bakery").find(c => c.id === "alta-os")?.scope).toBe("machine");
    expect(() => spaceCatalogOf("nowhere")).toThrow(/no space nowhere/);
  });
});

describe("a space's channel groups in the machine's document (alta-system-1 §3a)", () => {
  const talk = [{ id: "main", title: "Atelier", provider: "telegram", for: "all" as const }, { id: "pros", title: "Atelier pros", provider: "telegram", for: "members" as const }];
  it("spaceRows carries them as the spaces file names them; none, no field", () => {
    const rows = spaceRows([{ id: "default", title: "This machine" }, { id: "atelier", title: "Atelier", talk }], [], []);
    expect(rows[0].talk).toBeUndefined();
    expect(rows[1].talk).toEqual(talk);
    const doc = { ...emptyDocument("maya-mac", "2026-12-14T10:00:00Z"), spaces: rows };
    expect(checkSystem(doc)).toEqual([]);
    expect(spaceTalk(doc, "atelier", "telegram").map(g => g.id)).toEqual(["main", "pros"]);
    expect(spaceTalk(doc, "atelier", "inbox")).toEqual([]);
    expect(spaceTalk(doc, "default")).toEqual([]);
  });
  it("refuses a group that is not { id, title, provider, for }, listed twice, or more than four", () => {
    const bad = (t: unknown) => checkSystem({ ...emptyDocument("maya-mac", "2026-12-14T10:00:00Z"), spaces: [{ ...spaceRows([{ id: "default", title: "This machine" }], [], [])[0], talk: t }] });
    expect(bad([{ id: "main", title: "A", provider: "telegram", for: "everyone" }]).join()).toMatch(/system\.space/);
    expect(bad([talk[0], talk[0]]).join()).toMatch(/listed twice/);
    expect(bad([...talk, ...talk, { ...talk[0], id: "x" }]).join()).toMatch(/1 to 4/);
    expect(bad([{ ...talk[0], secret: "x" }]).join()).toMatch(/secret/);
  });
});

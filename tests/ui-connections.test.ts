// The connections of a machine as the settings list them (packages/ui-core/src/flows/connections.ts, RFC 0031): the
// document's rows of one kind, grouped connected then available, in its order; their directions (those the kind shows
// that the row can take, used or not); who set them up; who uses them by their charts' titles; and only the actions
// that exist: a todo's step, a connector's page, the drawer that adds one. Words in both languages for every value.
import { describe, expect, it } from "vitest";
import { CONNECTION_KINDS, connectionById, connectionGroups, connectionRow, loadConnections, userOf } from "../packages/ui-core/src/index";
import { DEMO_CATALOG, DEMO_SYSTEM, systemDemo } from "../packages/ui-core/src/testing/fake-client";
import { CONNECTION_STATUSES } from "../core/system/connections";
import { en } from "../packages/ui-core/src/strings/en";
import { fr } from "../packages/ui-core/src/strings/fr";

const data = { doc: DEMO_SYSTEM, catalog: DEMO_CATALOG };

describe("the connections of the demo machine", () => {
  it("grouped connected then available, in the document's order; an announced one is available", () => {
    const ids = (k: (typeof CONNECTION_KINDS)[number]) => connectionGroups(data, k).map(g => [g.group, g.rows.map(r => r.id)]);
    expect(ids("channel")).toEqual([["connected", ["provider/telegram"]], ["available", ["provider/whatsapp", "provider/slack", "provider/discord", "provider/inbox"]]]);
    expect(ids("source")[0]).toEqual(["connected", ["chart/google", "sites/bakery"]]);
    expect(connectionGroups(data, "source")[1].rows.find(r => r.id === "chart/notion")).toMatchObject({ status: "soon", group: "available" });
    expect(ids("account")[0]).toEqual(["connected", ["provider/claude", "provider/gemini"]]);
    expect(ids("machine")[0]).toEqual(["connected", ["provider/ollama"]]);
  });
  it("the sign-ins of a connection, as the document says them, each with its own action played alone", () => {
    expect(connectionById(data, "sites/bakery")!.signins!.map(s => [s.title.en, s.state, s.action])).toEqual([
      ["www.instagram.com", "expiring", { do: "signin", use: "browser.signin", args: { site: "www.instagram.com", space: "bakery" } }],
      ["www.linkedin.com", "expired", { do: "signin", use: "browser.signin", args: { site: "www.linkedin.com", space: "bakery" } }],
    ]);
    expect(connectionById(data, "chart/google")!.signins!.map(s => s.state)).toEqual(["ok", "missing"]);
    expect(connectionById(data, "provider/gemini")!.signins!.map(s => s.action)).toEqual([{ do: "signin", use: "signin.cli", args: { tool: "gemini", flow: "secret" } }]);
  });
  it("a channel is one connection: its sign-ins done are its rules, the one that repeats its name is left out; one not done keeps its line", () => {
    const tg = DEMO_SYSTEM.connections.find(c => c.id === "provider/telegram")!;
    const signins = [
      { id: "signin-need-telegram", title: tg.title, state: "ok" as const, at: "2026-12-16T00:00:00.000Z" },
      { id: "signin-need-telegram-pair", title: { en: "Only the owner's Telegram account may write to the agents.", fr: "Seul le compte Telegram du propriétaire peut écrire aux agents." }, state: "ok" as const, at: "2026-12-16T00:00:00.000Z" },
    ];
    const row = (s: typeof signins | unknown[]) => connectionRow({ ...tg, status: "connected", signins: s } as typeof tg, DEMO_SYSTEM, DEMO_CATALOG).signins;
    expect(row(signins)).toEqual([{ ...signins[1], rule: true }]);
    const missing = [signins[0], { ...signins[1], state: "missing" }];
    expect(row(missing)!.map(s => [s.id, s.rule])).toEqual([["signin-need-telegram-pair", undefined]]);
    const off = [{ ...signins[0], state: "missing" }, signins[1]];
    expect(row(off)!.map(s => [s.id, s.rule])).toEqual([["signin-need-telegram", undefined], ["signin-need-telegram-pair", true]]);
  });
  it("an available account: Connect, its sign-in played alone, and no sign-in rows", () => {
    const codex = connectionById(data, "provider/codex")!;
    expect(codex.action).toMatchObject({ do: "signin", use: "signin.cli", args: { tool: "codex" } });
    expect(codex.signins).toBeUndefined();
  });
  it("the directions its kind shows, in their order, used or only possible; an account has none", () => {
    expect(connectionById(data, "provider/telegram")!.directions).toEqual([{ dir: "talk", used: true }, { dir: "read", used: false }]);
    expect(connectionById(data, "chart/ipad")!.directions).toEqual([{ dir: "send", used: false }]);
    expect(connectionById(data, "provider/claude")!.directions).toEqual([]);
  });
  it("who set it up: the setup, the owner, a chart by its title", () => {
    expect(connectionById(data, "provider/telegram")!.from).toEqual({ by: "setup" });
    expect(connectionById(data, "chart/google")!.from).toEqual({ by: "owner" });
    expect(connectionById(data, "provider/gemini")!.from).toEqual({ by: "chart", chart: "core-agents", title: { en: "The core agents", fr: "Les agents du cœur" } });
  });
  it("who uses it: each instance with its chart's title, its space's outside the machine and the default space", () => {
    expect(connectionById(data, "provider/claude")!.usedBy.map(u => u.title)).toEqual([{ en: "Alta OS", fr: "Alta OS" }, { en: "Briefs", fr: "Points du jour" }]);
    const doc = { ...DEMO_SYSTEM, spaces: [...DEMO_SYSTEM.spaces.filter(s => s.id !== "bakery"), { ...DEMO_SYSTEM.spaces.find(s => s.id === "bakery")!, title: "The bakery" }] };
    expect(userOf("bakery/briefing@site", doc, new Map([["briefing", "Briefs"]]))).toEqual({ ref: "bakery/briefing@site", chart: "briefing", space: "bakery", project: "site", title: "Briefs", spaceTitle: "The bakery" });
    expect(userOf("default/core-agents", doc, new Map())).toEqual({ ref: "default/core-agents", chart: "core-agents", space: "default", title: "core-agents" });
  });
  it("only the actions that exist: a connector's page or its drawer; none for a provider or what is announced", () => {
    expect(connectionById(data, "chart/google")!.action).toEqual({ do: "open", chart: "google" });
    expect(connectionById(data, "chart/remarkable")!.action).toEqual({ do: "add", chart: "remarkable" });
    expect(connectionById(data, "provider/telegram")!.action).toBeUndefined();
    expect(connectionById(data, "chart/notion")!.action).toBeUndefined();
  });
  it("a todo about a connection gives its step, before any other action", () => {
    const todo = { chart: "google", space: "machine", step: "signin-google", title: { en: "Sign in to Google", fr: "Se connecter à Google" }, why: "ProofFails" as const, needs: "person" as const, connection: "chart/google" };
    const doc = { ...DEMO_SYSTEM, todo: [...DEMO_SYSTEM.todo, todo] };
    const r = connectionRow(DEMO_SYSTEM.connections.find(c => c.id === "chart/google")!, doc, DEMO_CATALOG);
    expect(r.todo).toEqual(todo);
    expect(r.action).toEqual({ do: "step", chart: "google", step: "signin-google", space: "machine", label: todo.title });
  });
  it("a connection with a page of its own: Connect until it is in place, Manage after, before a todo's step", () => {
    const of = (id: string, x: object = {}) => connectionRow({ ...DEMO_SYSTEM.connections.find(c => c.id === id)!, ...x }, DEMO_SYSTEM, DEMO_CATALOG, ["provider/telegram", "provider/slack"]).action;
    expect(of("provider/slack")).toEqual({ do: "page", there: false });
    expect(of("provider/telegram")).toEqual({ do: "page", there: true });
    expect(of("provider/telegram", { health: "missing", reason: "SigninMissing" })).toEqual({ do: "page", there: false });
    expect(of("provider/whatsapp")).toBeUndefined();
    // Chosen, never signed in: listed with the available ones.
    const tg = { ...DEMO_SYSTEM.connections.find(c => c.id === "provider/telegram")!, health: "missing" as const, reason: "SigninMissing" };
    expect(connectionRow(tg, DEMO_SYSTEM, DEMO_CATALOG).group).toBe("available");
    const todo = { chart: "alta-os", space: "machine", step: "signin-need-telegram", title: { en: "Telegram", fr: "Telegram" }, why: "SigninMissing" as const, needs: "person" as const, connection: "provider/telegram" };
    const r = connectionRow(DEMO_SYSTEM.connections.find(c => c.id === "provider/telegram")!, { ...DEMO_SYSTEM, todo: [todo] }, DEMO_CATALOG, ["provider/telegram"]);
    expect([r.todo, r.action]).toEqual([todo, { do: "page", there: true }]);
  });
  it("loadConnections reads the document and the catalog; a machine not read yet has no document", async () => {
    expect((await loadConnections(systemDemo())).doc).toEqual(DEMO_SYSTEM);
    expect((await loadConnections(systemDemo({ unread: true }))).doc).toBeNull();
    await expect(loadConnections(systemDemo({ fail: true }))).rejects.toThrow();
  });
});

describe("words", () => {
  it("every group, direction, origin and action has words in both languages", () => {
    const keys = [
      ...CONNECTION_KINDS.map(k => `connection.label.${k}`), "connection.group.connected", "connection.group.available",
      "connection.dir.talk", "connection.dir.read", "connection.dir.send", "connection.from.owner", "connection.from.setup", "connection.from.chart",
      "connection.action.step", "connection.action.open", "connection.action.add", "connection.soon", "connection.notConnected",
    ];
    for (const k of keys) { expect(en, k).toHaveProperty([k]); expect(fr, k).toHaveProperty([k]); }
    expect(CONNECTION_STATUSES).toEqual(["connected", "available", "soon"]);
  });
});

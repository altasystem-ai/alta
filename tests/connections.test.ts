// The connections of a machine (RFC 0031): a connector chart (`connects`, rule chart.connects), the section of each
// provider of the table, how a space uses a channel (`channels`, rule spaces.channels), what a catalog row says a chart
// uses (`uses`), the document's `connections` and `setup` (rules system.connection, system.setup) and the server's
// rows, built from the releases, the spaces and the catalog.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkChart } from "../core/charts/chart";
import { connectsOf, connectsProblems, isConnector } from "../core/charts/connects";
import { listingOf, usesOf } from "../core/charts/listing";
import { KIND_DIRECTIONS, NEED_CONNECTION, NEED_KINDS, PROVIDERS, providerConnection, providerDirections } from "../core/charts/needs";
import { channelsProblems, checkSpaces, defaultSpaces, spacesProblems } from "../core/spaces/spaces";
import { connectionRows, setupState, todoConnection, type ConnRelease } from "../core/system/connections";
import { checkSystem, systemProblems } from "../core/system/document";
import { ruleInfo } from "../packages/sdk/src/rules";
import { validate } from "../packages/sdk/src/index";

const ROOT = join(import.meta.dirname, "..");
const json = (p: string) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));
const rules = (c: unknown) => connectsProblems(c as never).map(p => p.rule + " " + p.field);

describe("a connector chart (connects)", () => {
  it("the module charts that connect the machine say so, and pass lint", () => {
    const want: Record<string, unknown> = {
      "modules/google": { kind: "source", directions: ["read", "send"] }, "modules/ipad": { kind: "source", directions: ["send"] },
      "modules/remarkable": { kind: "source", directions: ["read", "send"] }, "modules/external-drive-ingest": { kind: "source", directions: ["read"] },
      "modules/local-voice": { kind: "machine" }, "modules/local-transcription": { kind: "machine" },
      "announced/notion": { kind: "source", directions: ["read", "send"] },
    };
    for (const [dir, k] of Object.entries(want)) {
      const c = json(`${dir}/chart.json`);
      expect(c.connects, dir).toEqual(k);
      expect(connectsOf(c), dir).toEqual(k);
      expect(checkChart(c).filter(p => p.rule === "chart.connects"), dir).toEqual([]);
    }
    expect(isConnector(json("modules/flows-inngest/chart.json"))).toBe(false);
    expect(json("modules/flows-inngest/chart.json").categories).toBeUndefined();
  });

  it("chart.connects: each case", () => {
    const m = (connects: unknown, more = {}) => ({ kind: "module", connects, ...more });
    expect(rules(m({ kind: "channel", directions: ["talk"] }))).toEqual([]);
    expect(rules(m({ kind: "account" }))).toEqual([]);
    expect(rules(m("source"))).toEqual(["chart.connects connects"]);
    expect(rules(m({ kind: "drive", directions: ["read"] }))).toEqual(["chart.connects connects.kind"]);
    expect(rules(m({ kind: "source" }))).toEqual(["chart.connects connects.directions"]);
    expect(rules(m({ kind: "source", directions: [] }))).toEqual(["chart.connects connects.directions"]);
    expect(rules(m({ kind: "source", directions: ["talk"] }))).toEqual(["chart.connects connects.directions[0]"]);
    expect(rules(m({ kind: "channel", directions: ["send"] }))).toEqual(["chart.connects connects.directions[0]"]);
    expect(rules(m({ kind: "channel", directions: ["fly"] }))).toEqual(["chart.connects connects.directions[0]"]);
    expect(rules(m({ kind: "source", directions: ["read", "read"] }))).toEqual(["chart.connects connects.directions"]);
    expect(rules(m({ kind: "account", directions: ["read"] }))).toEqual(["chart.connects connects.directions"]);
    expect(rules(m({ kind: "account", more: 1 }))).toEqual(["chart.connects connects.more"]);
    expect(rules({ kind: "agent", connects: { kind: "account" } })).toEqual(["chart.connects connects"]);
    expect(rules(m({ kind: "account" }, { space: { scope: "project" } }))).toEqual(["chart.connects connects"]);
    expect(ruleInfo("chart.connects")?.fix).toMatch(/\.$/);
  });

  it("a connector is never listed as a card, and its row says what it connects", () => {
    const google = json("modules/google/chart.json");
    expect(google.categories?.length).toBeGreaterThan(0);
    expect(listingOf(google)).toMatchObject({ listed: false, connects: { kind: "source", directions: ["read", "send"] } });
    const notion = json("announced/notion/chart.json");
    expect(listingOf(notion)).toMatchObject({ status: "soon", listed: false, connects: { kind: "source" } });
    expect(listingOf(json("modules/briefing/chart.json")).listed).toBe(true);
    expect(listingOf(json("modules/briefing/chart.json")).connects).toBeUndefined();
  });
});

describe("the section of a provider of the table (RFC 0031 §2)", () => {
  it("a channel provider is a channel; one with a sign-in an account; one with none a part of the machine", () => {
    for (const k of NEED_KINDS) expect(NEED_CONNECTION[k]).toBe(k === "channel" ? "channel" : "account");
    expect(providerConnection("telegram")).toBe("channel");
    expect(providerConnection("claude")).toBe("account");
    expect(providerConnection("whisper")).toBe("machine");
    expect(providerConnection("ollama")).toBe("machine");
    expect(providerConnection("openai")).toBe("account");
    expect(providerConnection("nope")).toBeUndefined();
  });
  it("what a channel can be used for: Telegram talks and reads, the local inbox only talks; an account nothing", () => {
    expect(providerDirections("telegram")).toEqual(["talk", "read"]);
    expect(providerDirections("inbox")).toEqual(["talk"]);
    expect(providerDirections("claude")).toEqual([]);
    for (const p of PROVIDERS) for (const d of providerDirections(p.id)) expect(KIND_DIRECTIONS.channel).toContain(d);
    expect(PROVIDERS.find(p => p.id === "telegram")!.layouts).toEqual(["per-person", "per-agent"]);
  });
});

describe("how a space uses a channel (channels, spaces.channels)", () => {
  const T = "2026-12-15T10:00:00Z";
  const withChannels = (channels: unknown) => { const d = defaultSpaces(T) as any; d.spaces[0].channels = channels; return d; };
  const sp = (channels: unknown) => spacesProblems(withChannels(channels)).map(p => `${p.rule} ${p.field}`);
  it("Telegram to talk, one group per person; the inbox to talk", () => {
    expect(checkSpaces(withChannels([{ provider: "telegram", uses: ["talk", "read"], layout: "per-person" }, { provider: "inbox", uses: ["talk"] }]))).toEqual([]);
    expect(checkSpaces(withChannels([{ provider: "telegram", uses: ["read"] }]))).toEqual([]);
  });
  it("each case", () => {
    expect(sp([])).toEqual(["spaces.channels spaces[0].channels"]);
    expect(sp("telegram")).toEqual(["spaces.channels spaces[0].channels"]);
    expect(sp([{ provider: "claude", uses: ["talk"] }])).toEqual(["spaces.channels spaces[0].channels[0].provider"]);
    expect(sp([{ provider: "telegram", uses: ["talk"] }, { provider: "telegram", uses: ["read"] }])).toEqual(["spaces.channels spaces[0].channels[1].provider"]);
    expect(sp([{ provider: "telegram", uses: [] }])).toEqual(["spaces.channels spaces[0].channels[0].uses"]);
    expect(sp([{ provider: "telegram", uses: ["send"] }])).toEqual(["spaces.channels spaces[0].channels[0].uses[0]"]);
    expect(sp([{ provider: "inbox", uses: ["read"] }])).toEqual(["spaces.channels spaces[0].channels[0].uses[0]"]);
    expect(sp([{ provider: "telegram", uses: ["talk", "talk"] }])).toEqual(["spaces.channels spaces[0].channels[0].uses"]);
    expect(sp([{ provider: "telegram", uses: ["talk"], layout: "per-room" }])).toEqual(["spaces.channels spaces[0].channels[0].layout"]);
    expect(sp([{ provider: "inbox", uses: ["talk"], layout: "per-person" }])).toEqual(["spaces.channels spaces[0].channels[0].layout"]);
    expect(sp([{ provider: "telegram", uses: ["talk"], group: "x" }])).toEqual(["spaces.channels spaces[0].channels[0].group"]);
    expect(channelsProblems([{ provider: "telegram", uses: ["talk"] }])).toEqual([]);
    expect(ruleInfo("spaces.channels")?.standard).toBe("spaces");
  });
  it("the schema of the spaces file takes it", () => {
    expect(validate(withChannels([{ provider: "telegram", uses: ["talk"], layout: "per-agent" }])).problems).toEqual([]);
  });
});

describe("what a chart uses (uses)", () => {
  const HOST = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "audio", "keychain", "terminal", "local-device", "sudo"], machine: { cpu: 12, memory: 64 * 2 ** 30, disk: 900 * 2 ** 30, gpu: true } } as never;
  const chart = { kind: "agent", needs: { mind: {}, channel: {}, speech: { optional: true } }, requires: { charts: [{ id: "alta-os" }, { id: "remarkable", optional: true }, { id: "google" }] } };
  const charts = { remarkable: json("modules/remarkable/chart.json"), google: json("modules/google/chart.json"), "alta-os": json("engine/chart.json") };
  it("its needs with the provider each goes with here, then the connectors it requires, connected or not", () => {
    expect(usesOf(chart, { host: HOST, setup: {}, charts, installed: [] })[0]).toMatchObject({ need: "mind", connected: false });
    const u = usesOf(chart, { host: HOST, setup: { owner: { mind: "claude", channel: "telegram" }, connected: ["claude"] }, charts, installed: ["google"] });
    expect(u).toEqual([
      { need: "mind", kind: "mind", provider: "claude", connected: true },
      // The owner's own default counts as set up.
      { need: "channel", kind: "channel", provider: "telegram", connected: true },
      // A voice on this machine needs nothing to sign in to, but its chart (local-voice) is not installed.
      { need: "speech", kind: "speech", provider: "qwen3-tts", connected: false, optional: true },
      { chart: "remarkable", connects: "source", connected: false, optional: true },
      { chart: "google", connects: "source", connected: true },
    ]);
  });
  it("without a host, a need names no provider; a listing row carries it", () => {
    expect(usesOf(chart, { charts })[0]).toEqual({ need: "mind", kind: "mind", connected: false });
    expect(listingOf(chart, undefined, {}, { charts, installed: [] }).uses.map(x => ("need" in x ? x.need : x.chart))).toEqual(["mind", "channel", "speech", "remarkable", "google"]);
  });
});

describe("the document's connections (RFC 0031 §4)", () => {
  const google = json("modules/google/chart.json"), voice = json("modules/local-voice/chart.json"), notion = json("announced/notion/chart.json");
  const cat = (c: any) => ({ id: c.id, title: c.title, summary: c.summary, connects: connectsOf(c)!, ...(c.status === "soon" ? { soon: true } : {}) });
  const rel = (chart: string, space: string, bindings: Record<string, string>, more: Partial<ConnRelease> = {}): ConnRelease =>
    ({ chart, space, bindings, health: "healthy", needs: Object.fromEntries(Object.keys(bindings).map(n => [n, { health: "healthy" as const }])), ...more });
  const releases = [
    rel("alta-os", "machine", { mind: "claude", channel: "telegram" }, { system: true }),
    rel("briefing", "machine", { mind: "claude", channel: "telegram", speech: "qwen3-tts" }, { requires: ["alta-os"], needs: { mind: { health: "healthy" }, channel: { health: "degraded", reason: "SigninMissing" } } }),
    rel("core-agents", "default", { mind: "gemini", channel: "inbox" }),
    rel("people-digest", "bakery", { mind: "claude", browser: "agent-chrome" }, { requires: ["google"] }),
    rel("google", "machine", {}, { connects: connectsOf(google), title: google.title, summary: google.summary }),
  ];
  const rows = connectionRows({
    releases, catalog: [cat(google), cat(voice), cat(notion)],
    spaces: [{ id: "default", channels: [{ provider: "telegram", uses: ["talk", "read"], layout: "per-person" }], bindings: { channel: "inbox" } }, { id: "bakery", sites: 3 }],
    carries: p => !p.optIn && p.id !== "vm-chromium" && p.id !== "postgres-existing",
  });
  const row = (id: string) => rows.find(r => r.id === id)!;
  it("a provider bound by the setup: connected, from setup, used by every instance bound to it, its health the worst of theirs", () => {
    expect(row("provider/telegram")).toMatchObject({ kind: "channel", status: "connected", from: "setup", directions: { can: ["talk", "read"], uses: ["read", "talk"] },
      usedBy: ["machine/alta-os", "machine/briefing"], health: "degraded", reason: "SigninMissing" });
    expect(row("provider/claude")).toMatchObject({ kind: "account", from: "setup", usedBy: ["bakery/people-digest", "machine/alta-os", "machine/briefing"], directions: { can: [], uses: [] } });
  });
  it("set by hand when a space names it, else the chart that brought it", () => {
    expect(row("provider/inbox")).toMatchObject({ status: "connected", from: "owner", usedBy: ["default/core-agents"], directions: { uses: ["talk"] } });
    expect(row("provider/gemini")).toMatchObject({ status: "connected", from: "core-agents" });
  });
  it("what nothing binds is available when this machine can take it; never an opt-in one", () => {
    expect(row("provider/codex")).toMatchObject({ status: "available", usedBy: [], directions: { uses: [] } });
    expect(row("provider/codex").from).toBeUndefined();
    expect(row("provider/codex").health).toBeUndefined();
    expect(rows.find(r => r.id === "provider/owner-chrome")).toBeUndefined();
    expect(rows.find(r => r.id === "provider/vm-chromium")).toBeUndefined();
  });
  it("a connector installed: its release's health, used by what requires it or is bound to what it puts on the machine", () => {
    expect(row("chart/google")).toMatchObject({ kind: "source", status: "connected", from: "people-digest", usedBy: ["bakery/people-digest"], directions: { can: ["read", "send"], uses: ["read", "send"] }, detail: google.summary });
    // The voice of local-voice is the chart's row, never a provider's of its own.
    expect(rows.find(r => r.id === "provider/qwen3-tts")).toBeUndefined();
    expect(row("chart/local-voice")).toMatchObject({ kind: "machine", status: "available", usedBy: [] });
    expect(row("chart/notion")).toMatchObject({ status: "soon", kind: "source" });
    // WhatsApp, Slack and Discord are channels of the table the runtime carries: available until one is connected.
    for (const id of ["whatsapp", "slack", "discord"]) expect(row(`provider/${id}`)).toMatchObject({ kind: "channel", status: "available", directions: { can: ["talk", "read"], uses: [] } });
  });
  it("a space's sites: a source that reads", () => {
    expect(row("sites/bakery")).toMatchObject({ kind: "source", space: "bakery", status: "connected", from: "owner", usedBy: ["bakery/people-digest"], detail: { en: "3 sites.", fr: "3 sites." } });
  });
  it("channels, then sources, then accounts; the connected first", () => {
    const kinds = rows.map(r => r.kind);
    expect(kinds.indexOf("source")).toBeGreaterThan(kinds.lastIndexOf("channel"));
    expect(kinds.indexOf("account")).toBeGreaterThan(kinds.lastIndexOf("source"));
    const channels = rows.filter(r => r.kind === "channel").map(r => r.status);
    expect(channels).toEqual([...channels].sort((a, b) => ["connected", "available", "soon"].indexOf(a) - ["connected", "available", "soon"].indexOf(b)));
  });
  it("a todo names the connection it is about", () => {
    expect(todoConnection({ chart: "briefing", space: "machine", step: "signin-need-telegram" }, releases[1], rows)).toBe("provider/telegram");
    expect(todoConnection({ chart: "briefing", space: "machine", step: "need-mind" }, releases[1], rows)).toBe("provider/claude");
    expect(todoConnection({ chart: "briefing", space: "machine", step: "part-bind-need-channel" }, releases[1], rows)).toBe("provider/telegram");
    expect(todoConnection({ chart: "google", space: "machine", step: "signin-google" }, releases[4], rows)).toBe("chart/google");
    expect(todoConnection({ chart: "briefing", space: "machine", step: "ready-1" }, releases[1], rows)).toBeUndefined();
  });
});

describe("the first setup (RFC 0031 §5)", () => {
  const now = "2026-12-15T10:00:00Z";
  it("done once every part is Ready, and kept done after", () => {
    expect(setupState({ parts: [], now })).toEqual({ done: false, steps: 0, left: 0 });
    expect(setupState({ parts: [{ ready: true }, { ready: false }], now })).toEqual({ done: false, steps: 2, left: 1 });
    expect(setupState({ parts: [{ ready: true }, { ready: true }], now })).toEqual({ done: true, at: now, steps: 2, left: 0 });
    // Its parts are there, the setup screen still waits for the voice: not done yet.
    expect(setupState({ parts: [{ ready: true }, { ready: true }], going: true, now })).toEqual({ done: false, steps: 2, left: 0 });
    expect(setupState({ parts: [{ ready: true }], going: true, doneAt: now, now })).toMatchObject({ done: true });
    expect(setupState({ parts: [{ ready: true }, { ready: false }], doneAt: "2026-12-01T00:00:00Z", now })).toEqual({ done: true, at: "2026-12-01T00:00:00Z", steps: 2, left: 1 });
  });
});

describe("checkSystem: connections and setup", () => {
  const DOC = () => json("examples/system/system.json");
  const edit = (f: (d: any) => void) => { const d = DOC(); f(d); return d; };
  const r = (d: unknown) => systemProblems(d).map(p => p.rule);
  /** The rules a document breaks, each once. */
  const ru = (d: unknown) => [...new Set(r(d))];
  it("the examples and the demo document pass, against the core and the schema", () => {
    for (const f of ["examples/system/system.json", "examples/system/system-spaces.json", "content/demo/system.demo.json"]) {
      expect(checkSystem(json(f)), f).toEqual([]);
      expect(validate(json(f)).problems, f).toEqual([]);
    }
  });
  it("system.connection: each case", () => {
    // With no list, the todo's connection names nothing either.
    expect(ru(edit(d => { delete d.connections; }))).toEqual(["system.connection"]);
    expect(ru(edit(d => { d.connections[0].id = "telegram"; }))).toContain("system.connection");
    expect(ru(edit(d => { d.connections.push(d.connections[0]); }))).toEqual(["system.connection"]);
    expect(ru(edit(d => { d.connections[0].kind = "account"; }))).toEqual(["system.connection"]);
    expect(ru(edit(d => { d.connections[0].provider = "inbox"; }))).toEqual(["system.connection"]);
    expect(ru(edit(d => { d.connections[0].directions.uses = ["send"]; }))).toEqual(["system.connection"]);
    expect(ru(edit(d => { d.connections[0].directions.can = ["talk"]; }))).toEqual(["system.connection"]);
    expect(ru(edit(d => { d.connections[1].directions.uses = ["talk"]; }))).toEqual(["system.connection"]);
    expect(ru(edit(d => { d.connections[1].health = "healthy"; }))).toEqual(["system.connection"]);
    expect(ru(edit(d => { d.connections[1].from = "owner"; }))).toEqual(["system.connection"]);
    expect(ru(edit(d => { delete d.connections[0].from; }))).toEqual(["system.connection"]);
    expect(ru(edit(d => { d.connections[0].from = "Someone"; }))).toEqual(["system.connection"]);
    expect(ru(edit(d => { d.connections[0].usedBy = ["machine/nowhere"]; }))).toEqual(["system.connection"]);
    expect(ru(edit(d => { d.connections[1].usedBy = ["machine/morning-brief"]; }))).toEqual(["system.connection"]);
    expect(ru(edit(d => { d.connections[1].status = "soon"; }))).toEqual(["system.connection"]);
    expect(ru(edit(d => { d.connections[0].reason = "SigninMissing"; d.connections[0].health = "healthy"; }))).toEqual(["system.connection"]);
    expect(ru(edit(d => { d.connections[0].space = "nowhere"; }))).toEqual(["system.connection"]);
    expect(ru(edit(d => { d.connections[0].detail = { en: "Sends to me@example.com.", fr: "Envoie à me@example.com." }; }))).toEqual(["system.connection"]);
    expect(ru(edit(d => { d.connections[0].detail = { en: "Token 123456789abcdefghijklmnop.", fr: "Jeton 123456789abcdefghijklmnop." }; }))).toEqual(["system.connection"]);
    expect(ru(edit(d => { d.todo[0].connection = "provider/nowhere"; }))).toEqual(["system.connection"]);
    expect(ru(edit(d => { d.connections[0].more = 1; }))).toEqual(["system.key"]);
    expect(ru(edit(d => { d.connections[0].status = "on"; }))).toContain("system.status");
    expect(ruleInfo("system.connection")?.fix).toMatch(/\.$/);
  });
  it("system.setup: each case", () => {
    expect(r(edit(d => { delete d.setup; }))).toEqual(["system.setup"]);
    expect(r(edit(d => { d.setup.done = "yes"; }))).toEqual(["system.setup"]);
    expect(r(edit(d => { d.setup.left = 9; }))).toEqual(["system.setup"]);
    expect(r(edit(d => { d.setup.steps = -1; }))).toEqual(["system.setup", "system.setup"]);
    expect(r(edit(d => { delete d.setup.at; }))).toEqual(["system.setup"]);
    expect(r(edit(d => { d.setup = { done: false, at: d.setup.at, steps: 8, left: 2 }; }))).toEqual(["system.setup"]);
    expect(r(edit(d => { d.setup.more = 1; }))).toEqual(["system.key"]);
    expect(ruleInfo("system.setup")?.fix).toMatch(/\.$/);
  });
  it("a space's channels in the document, as the spaces file says them", () => {
    expect(r(edit(d => { d.spaces[0].channels = [{ provider: "telegram", uses: ["talk"], layout: "per-person" }]; }))).toEqual([]);
    expect(r(edit(d => { d.spaces[0].channels = [{ provider: "inbox", uses: ["read"] }]; }))).toEqual(["system.space"]);
  });
});

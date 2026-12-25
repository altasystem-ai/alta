// The Charts view (packages/ui-core/src/flows/charts.ts): the catalog as the page shows it (RFC 0019), the guide that
// adds a chart from its served install quest, the page of a chart added. Pure: the demo machine's document and catalog.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chartToQuests } from "../core/quests/from-chart";
import type { Chart } from "../core/charts/chart";
import { listingOf } from "../core/charts/listing";
import { checkKey } from "../core/steps/checks";
import { addable, cardLine, catalogView, setupUses, useChips, chartDetailOf, chartGuideOf, installQuestOf, sizeWords, valueEditOf, valuesWith, type ListedChart } from "../packages/ui-core/src/index";
import { DEMO_CATALOG, DEMO_SYSTEM } from "../packages/ui-core/src/testing/system-demo";

const ROOT = join(__dirname, "..");
const chart = (id: string) => JSON.parse(readFileSync(join(ROOT, "modules", id, "chart.json"), "utf8")) as Chart;
const HOST = { os: "macos", arch: "arm64", mode: "local", has: ["audio"], machine: { cpu: 8, memory: 64 * 2 ** 30, disk: 500 * 2 ** 30, gpu: true } } as const;
/** GET /api/game with the install quests of these charts, as the server renders them. */
const served = (ids: string[]) => ({ game: { branches: [{ id: "core", quests: ids.flatMap(id => chartToQuests(chart(id), { host: HOST as never, change: "control", installed: { "alta-os": "0.5.0" } }).quests) }] } });

describe("catalogView", () => {
  const v = catalogView(DEMO_CATALOG, DEMO_SYSTEM);
  it("lists on this Mac every chart added, listed by the store or not, with the document's state", () => {
    // A connector (google) is set up with the machine's connections: never a card, not on this Mac's list either.
    expect(v.onMac.map(m => m.id)).toEqual(["alta-os", "briefing", "core-agents", "rhythms", "team-lead", "marketing-machine", "alta-architecture"]);
    expect(v.onMac.find(m => m.id === "briefing")?.health).toBe(DEMO_SYSTEM.releases.find(r => r.chart === "briefing")!.health);
  });
  it("puts forward one addable chart with a sentence on why, and lists the others not added", () => {
    expect(v.suggested && addable(v.suggested) && !!v.suggested.why).toBe(true);
    expect(v.cards.every(c => c.listed && !c.installed)).toBe(true);
    expect(v.cards.map(c => c.id)).not.toContain("google-tools");
    expect(v.total).toBe(v.cards.length);
  });
  it("shows in Added every chart installed here, listed by the store or not, but no connector", () => {
    const rows: ListedChart[] = [
      { id: "alta-os", version: "0.5.0", kind: "system", listed: false, categories: [], installed: "0.5.0" },
      { id: "local-voice", version: "0.1.0", kind: "module", listed: false, categories: [], installed: "0.1.0" },
      { id: "google", version: "0.1.0", kind: "connector", listed: false, categories: [], installed: "0.1.0", connects: { kind: "account" } as never },
      { id: "local-transcription", version: "0.1.0", kind: "module", listed: false, categories: [], installed: "0.1.0", connects: { kind: "machine" } as never },
      { id: "briefing", version: "0.3.4", kind: "module", listed: true, categories: ["assistant"] },
      { id: "rhythms", version: "0.1.0", kind: "module", listed: true, categories: ["assistant"] },
    ];
    const doc = { releases: [
      { chart: "alta-os", health: "ok", sync: "in_sync", objects: [] },
      { chart: "local-voice", health: "ok", sync: "in_sync", objects: [] },
      { chart: "local-transcription", health: "ok", sync: "in_sync", objects: [] },
      { chart: "briefing", health: "ok", sync: "in_sync", objects: [] },
    ] } as never;
    const added = catalogView(rows, doc, { tab: "added" });
    expect(added.cards.map(c => c.id)).toEqual(["alta-os", "local-voice", "briefing"]);
    expect(added.counts.added).toBe(3);
    // Each card says its state from the document, listed by the store or not; a connector has none here.
    expect(added.onMac.map(m => [m.id, m.health])).toEqual([["alta-os", "ok"], ["local-voice", "ok"], ["briefing", "ok"]]);
    expect(catalogView(rows, doc).cards.map(c => c.id)).toEqual(["rhythms"]);
    // Its newer version is listed in Updates like any other: "every chart added is up to date" is then true when said.
    expect(catalogView(rows, doc, { tab: "updates" }).cards).toEqual([]);
    const newer = catalogView(rows.map(r => (r.id === "local-transcription" ? { ...r, version: "0.1.1", update: "due" } : r)) as never, doc, { tab: "updates" });
    expect([newer.cards.map(c => c.id), newer.counts.updates]).toEqual([["local-transcription"], 1]);
  });
  it("filters by category and searches the words, accents ignored", () => {
    // The tablets are connectors (RFC 0031 §1): no card; writing keeps only what adds a capability.
    expect(catalogView(DEMO_CATALOG, DEMO_SYSTEM, { category: "home" }).cards.map(c => c.id).sort()).toEqual(["people-digest"]);
    expect(catalogView(DEMO_CATALOG, DEMO_SYSTEM).cards.map(c => c.id)).not.toContain("ipad");
    expect(catalogView(DEMO_CATALOG, DEMO_SYSTEM, { query: "proches", lang: "fr" }).cards.map(c => c.id)).toEqual(["people-digest"]);
    expect(v.categories.every(c => c.n > 0)).toBe(true);
  });
  it("puts what this machine cannot take after the rest, and what is announced last", () => {
    const rows: ListedChart[] = [
      { id: "soon", version: "0.1.0", kind: "module", status: "soon", listed: true, categories: [] },
      { id: "off", version: "0.1.0", kind: "module", listed: true, categories: ["media"], off: { en: "Runs on macOS only.", fr: "Tourne sur macOS seulement." } },
      { id: "ok", version: "0.1.0", kind: "module", listed: true, categories: ["media"] },
    ];
    expect(catalogView(rows, null).cards.map(c => c.id)).toEqual(["ok", "off", "soon"]);
    expect(cardLine(rows[1])).toMatchObject({ key: "off" });
  });
});

describe("cardLine and sizeWords", () => {
  it("says a size as the chart wrote it", () => {
    expect(sizeWords(4 * 2 ** 30, "en")).toBe("4 GB");
    expect(sizeWords(600 * 2 ** 20, "fr")).toBe("600 Mo");
    expect(sizeWords(2.5 * 2 ** 30, "fr")).toBe("2,5 Go");
  });
  it("says what a card connects, else its size, else its service", () => {
    expect(cardLine({ id: "a", version: "1", kind: "module", signins: [{ id: "s", use: "signin.cli", tool: "remarkable" }] })).toMatchObject({ key: "signins", n: 1 });
    expect(cardLine({ id: "a", version: "1", kind: "module", resources: { disk: "4Gi" } })).toMatchObject({ key: "size", bytes: 4 * 2 ** 30 });
    expect(cardLine({ id: "a", version: "1", kind: "module", services: [{ id: "x", name: "X" }] })).toMatchObject({ key: "service", name: "X" });
  });
});

describe("chartGuideOf", () => {
  const row = DEMO_CATALOG.find(c => c.id === "briefing")!;
  it("asks the choices, answers the other values with their default, one install line per chart", () => {
    const g = chartGuideOf(served(["briefing"]), ["briefing"], [{ ...row, installed: undefined }]) as { beats: unknown[]; screens: { questions: { asks: { step: string }[] }[]; install: { id: string; steps: string[] }[]; answers?: { step: string; is?: string }[] } };
    expect(g.beats).toEqual([{ id: "briefing", kind: "quest", quest: "core.briefing.install" }]);
    const asked = g.screens.questions.flatMap(q => q.asks.map(a => a.step));
    expect(asked).toContain("briefing/value-delivery-target");
    // Where each brief goes, the folder and the hours: nothing else is asked. The voice is asked once an audio brief is wanted.
    expect(asked.filter(s => s.startsWith("briefing/value-")).sort()).toEqual(["audio-channel", "delivery-target", "evening", "evening-time", "journal-folder", "morning-time"].map(v => `briefing/value-${v}`));
    expect(g.screens.answers).toContainEqual({ step: "briefing/value-weather-lang", is: "en" });
    expect(g.screens.install[0]).toMatchObject({ id: "briefing" });
    expect(g.screens.install[0].steps).toContain("briefing/part-install");
  });
  it("the sign-ins of an answer not given yet have their line, shown only once it is picked", () => {
    const g = chartGuideOf(served(["briefing"]), ["briefing"], [{ ...row, installed: undefined }]) as { screens: { install: { id: string; title: unknown; when?: unknown }[] } };
    const line = (id: string) => g.screens.install.find(r => r.id === `briefing-signin-need-${id}`);
    expect(line("telegram")).toMatchObject({ title: { en: "Connect Telegram" }, when: { step: "briefing/value-audio-channel", is: ["telegram"] } });
    for (const id of ["telegram-pair", "whatsapp", "slack", "discord", "discord-pair"]) expect(line(id)?.when, id).toBeTruthy();
    // The key of a voice waits for the question of the voice.
    expect(line("openai-speech")).toBeUndefined();
  });
  it("a key typed at a step of the install is said before, by its label; one already there is not", () => {
    const label = { en: "SEARCH_API_KEY", fr: "SEARCH_API_KEY" }, check = { type: "mcp", server: "search" };
    const game = (checks = {}) => ({ checks, game: { branches: [{ quests: [{ uid: "core.search.install", steps: [{ id: "part-mcp-search", kind: "action", check, inputs: [{ id: "secret1", kind: "secret", label }] }] }] }] } });
    const asks = (g: unknown) => (chartGuideOf(g, ["search"], [{ id: "search", version: "1.0.0", kind: "skill" }]) as { screens: { install: { asks?: unknown }[] } }).screens.install.map(r => r.asks);
    expect(asks(game())).toEqual([label]);
    expect(asks(game({ [checkKey(check as never)]: { status: "pass" } }))).toEqual([undefined]);
  });
  it("answers a need this machine already binds, and is undefined while a quest is not served", () => {
    const lead = DEMO_CATALOG.find(c => c.id === "team-lead")!;
    const g = chartGuideOf(served(["team-lead"]), ["team-lead"], [lead]) as { screens: { questions: { asks: { step: string }[] }[]; answers?: { step: string }[] } };
    expect(g.screens.answers?.map(a => a.step)).toContain("team-lead/need-channel");
    expect(chartGuideOf(served([]), ["briefing"], [row])).toBeUndefined();
    expect(installQuestOf(served(["google"]), "google")?.map(s => s.id)).toContain("signin-google");
  });
  it("finds the quest of an instance of a space by the uid that names its space", () => {
    const quest = (uid: string) => ({ game: { branches: [{ quests: [{ uid, steps: [{ id: "consent", kind: "choice" }] }] }] } });
    const spaced = quest("core.atelier-nord.briefing.install");
    expect(installQuestOf(spaced, "briefing")).toBeUndefined();
    expect(installQuestOf(spaced, "briefing", "atelier-nord")?.map(s => s.id)).toEqual(["consent"]);
    expect(installQuestOf(quest("core.briefing.install"), "briefing", "default")?.map(s => s.id)).toEqual(["consent"]);
    expect((chartGuideOf(spaced, ["briefing"], [row], "atelier-nord") as { beats: unknown[] }).beats).toEqual([{ id: "briefing", kind: "quest", quest: "core.atelier-nord.briefing.install" }]);
  });
});

describe("chartGuideOf: the sign-in of a provider picked", () => {
  it("says the sign-in a need's provider brings only once that provider is picked", () => {
    const quest = { game: { branches: [{ quests: [{ uid: "core.briefs.install", steps: [
      { id: "need-speech", kind: "choice", title: { en: "Voice", fr: "Voix" }, choices: [{ id: "none" }, { id: "openai-speech" }, { id: "qwen3-tts" }] },
      { id: "part-install", kind: "action", run: { do: "workflow.install" } },
    ] }] }] } };
    const listed = { id: "briefs", version: "1", kind: "module", needs: { speech: { need: "speech", kind: "speech", status: "skip", optional: true, candidates: ["openai-speech"], rule: 2 } } } as unknown as ListedChart;
    const g = chartGuideOf(quest, ["briefs"], [listed]) as { screens: { questions: { asks: { step: string }[] }[]; install: { id: string; when?: unknown }[] } };
    expect(g.screens.questions.flatMap(q => q.asks.map(a => a.step))).toEqual(["briefs/need-speech"]);
    expect(g.screens.install.find(r => r.id === "briefs-signin-need-openai-speech")).toMatchObject({ when: { step: "briefs/need-speech", is: ["openai-speech"] } });
  });
  it("a served sign-in of a need asked follows its provider too", () => {
    const quest = { game: { branches: [{ quests: [{ uid: "core.scout.install", steps: [
      { id: "need-mind", kind: "choice", selector: "need:mind", choices: [{ id: "claude" }, { id: "codex" }] },
      { id: "signin-need-claude", kind: "action", selector: "need:mind", title: { en: "Claude", fr: "Claude" } },
    ] }] }] } };
    const listed = { id: "scout", version: "1", kind: "module", needs: { mind: { need: "mind", kind: "mind", status: "choose", provider: "claude", candidates: ["claude", "codex"], rule: 6 } } } as unknown as ListedChart;
    const g = chartGuideOf(quest, ["scout"], [listed]) as { screens: { install: { id: string; when?: unknown }[] } };
    expect(g.screens.install.find(r => r.id === "scout-signin-need-claude")).toMatchObject({ when: { step: "scout/need-mind", is: ["claude"] } });
    expect(g.screens.install.find(r => r.id === "scout-signin-need-codex")).toMatchObject({ when: { step: "scout/need-mind", is: ["codex"] } });
  });
  it("an optional sign-in of the chart is an option of the install, unticked: the install ends without it", () => {
    const quest = { game: { branches: [{ quests: [{ uid: "core.mm.install", steps: [
      { id: "part-agent", kind: "action", run: { do: "agent.create" } },
      { id: "signin-search-console", kind: "action", optional: true, run: { do: "connector.connect" }, title: { en: "Allow Search Console", fr: "Autoriser la Search Console" } },
    ] }] }] } };
    const g = chartGuideOf(quest, ["mm"], [{ id: "mm", version: "1", kind: "module" } as unknown as ListedChart]) as { screens: { install: { id: string; optional?: unknown }[] } };
    expect(g.screens.install.find(r => r.id === "mm-signin-search-console")).toMatchObject({ optional: { on: false } });
  });
});

describe("chartDetailOf", () => {
  const row = DEMO_CATALOG.find(c => c.id === "briefing")!;
  it("shows the document's state, the release's values by their labels, its needs, what came with it, its history", () => {
    const history = [
      { chart: "briefing", revision: 1, version: "0.1.0", digest: "", valuesDigest: "", date: "2026-12-01T08:00:00Z", reason: "install" as const, values: { "delivery-target": "ipad" } },
      { chart: "briefing", revision: 2, version: "0.2.0", digest: "", valuesDigest: "", date: "2026-12-10T08:00:00Z", reason: "upgrade" as const, values: { "delivery-target": "ipad" } },
    ];
    const d = chartDetailOf(row, DEMO_SYSTEM, history, DEMO_CATALOG);
    expect(d.health).toBe(DEMO_SYSTEM.releases.find(r => r.chart === "briefing")!.health);
    expect(d.settings.find(s => s.id === "delivery-target")?.value).toEqual({ en: "iPad", fr: "iPad" });
    expect(chartDetailOf(DEMO_CATALOG.find(c => c.id === "team-lead")!, DEMO_SYSTEM, [], DEMO_CATALOG).settings.find(s => s.need === "mind")).toBeTruthy();
    expect(d.comesWith.map(c => c.id)).toEqual(["ipad"]);
    expect(d.lately.slice(0, 2).map(l => l.kind)).toEqual(["upgrade", "install"]);
  });
});

describe("the settings of a chart in their groups (RFC 0055)", () => {
  const row = DEMO_CATALOG.find(c => c.id === "briefing")!;
  const of = (values: object) => chartDetailOf(row, DEMO_SYSTEM, [{ chart: "briefing", revision: 1, version: "0.6.0", date: "2026-12-01T00:00:00Z", values }] as never[], DEMO_CATALOG).settings;
  it("each under the title of its group, the advanced ones said so", () => {
    const s = of({});
    expect(s.find(x => x.id === "morning-time")?.group).toMatchObject({ id: "when", title: { en: "When should the briefs arrive?" } });
    expect(s.find(x => x.id === "timezone")?.group).toMatchObject({ id: "advanced", advanced: true });
  });
  it("one another answer leaves out has no line; one never asked shows what the chart runs with", () => {
    expect(of({}).some(x => x.id === "audio")).toBe(false);
    expect(of({ "audio-channel": "telegram" }).find(x => x.id === "audio")?.value).toMatchObject({ en: "A voice on this Mac" });
    expect(of({ evening: false }).some(x => x.id === "evening-time")).toBe(false);
  });
});

describe("valueEditOf and valuesWith", () => {
  const row = DEMO_CATALOG.find(c => c.id === "briefing")!;
  const history = [{ chart: "briefing", revision: 1, version: "0.2.0", date: "2026-12-01T00:00:00Z", values: { "delivery-target": "ipad", "journal-folder": "/Alta" } }] as never[];
  it("asks a choice with its choices, and keeps the other values of the release", () => {
    const e = valueEditOf(row, "delivery-target", history)!;
    expect(e.kind).toBe("choice");
    expect(e.now).toBe("ipad");
    expect(e.choices!.map(c => c.id)).toContain("remarkable");
    expect(valuesWith(e, "remarkable")).toEqual({ "delivery-target": "remarkable", "journal-folder": "/Alta" });
  });
  it("a value never answered starts at what the chart runs with; a folder proposes the machine's", () => {
    expect(valueEditOf(row, "audio", history)!.now).toBe("local");
    expect(valueEditOf(row, "evening-time", history)).toMatchObject({ kind: "time", now: "21:30" });
    expect(valueEditOf(row, "journal-folder", history)).toMatchObject({ now: "/Alta", machineIdeas: true });
  });
  it("a value filled from the owner's own settings is shown on the page, never changed there", () => {
    expect(valueEditOf(row, "timezone", history)).toBeUndefined();
    const d = chartDetailOf(row, DEMO_SYSTEM, history, DEMO_CATALOG);
    expect(d.settings.find(s => s.id === "timezone")?.valueId).toBeUndefined();
    expect(d.settings.find(s => s.id === "delivery-target")?.valueId).toBe("delivery-target");
  });
});

it("a new revision with the same version is listed as a settings change", () => {
  const row = DEMO_CATALOG.find(c => c.id === "briefing")!;
  const h = [{ chart: "briefing", revision: 1, version: "0.2.0", reason: "install", date: "2026-12-01T00:00:00Z", values: {} },
    { chart: "briefing", revision: 2, version: "0.2.0", reason: "upgrade", date: "2026-12-02T00:00:00Z", values: {} },
    { chart: "briefing", revision: 3, version: "0.3.0", reason: "upgrade", date: "2026-12-03T00:00:00Z", values: {} }] as never[];
  expect(chartDetailOf(row, null, h, DEMO_CATALOG).lately.map(l => l.kind)).toEqual(["upgrade", "change", "install"]);
});

describe("the catalog's tabs and its Uses line (RFC 0031 §7)", () => {
  it("Discover lists what is not added; Added what is; Updates what has a newer version, with the counts", () => {
    const d = catalogView(DEMO_CATALOG, DEMO_SYSTEM);
    const a = catalogView(DEMO_CATALOG, DEMO_SYSTEM, { tab: "added" });
    const u = catalogView(DEMO_CATALOG, DEMO_SYSTEM, { tab: "updates" });
    expect(d.tab).toBe("discover");
    expect(d.cards.some(c => c.installed)).toBe(false);
    expect(a.cards.every(c => c.installed)).toBe(true);
    expect(a.suggested).toBeUndefined();
    expect(u.cards.map(c => [c.id, c.update])).toEqual([["rhythms", "pinned"]]);
    expect(d.counts).toEqual({ added: a.total, updates: 1 });
    // The search and the categories work in every tab.
    expect(catalogView(DEMO_CATALOG, DEMO_SYSTEM, { tab: "added", query: "zzz" }).cards).toEqual([]);
    expect(catalogView(DEMO_CATALOG, DEMO_SYSTEM, { tab: "updates", query: "rhythm" }).cards.map(c => c.id)).toEqual(["rhythms"]);
    expect(catalogView(DEMO_CATALOG, DEMO_SYSTEM, { tab: "nope" as never }).tab).toBe("discover");
  });
  it("a chip per thing a chart uses, connected as the server says, a need without a provider by its kind", () => {
    const pd = DEMO_CATALOG.find(c => c.id === "people-digest")!;
    const chips = useChips(pd, DEMO_CATALOG);
    expect(chips.length).toBeGreaterThan(0);
    expect(chips.every(c => typeof c.connected === "boolean")).toBe(true);
    expect(useChips({ id: "x", uses: [{ need: "mind", kind: "mind", connected: false }, { need: "other", kind: "mind", connected: false }] } as never)).toEqual([
      { key: "kind:mind", name: { en: "A mind", fr: "Un esprit" }, connected: false },
    ]);
    expect(useChips({ id: "x", uses: [{ chart: "google", connects: "source", connected: true }] } as never, DEMO_CATALOG)[0]).toMatchObject({ key: "chart:google", connected: true });
  });
  it("what the drawer that adds a chart says it uses: each need under its step's title, the one it asks changeable", () => {
    const pd = DEMO_CATALOG.find(c => c.id === "people-digest")!;
    const uses = setupUses(pd, DEMO_CATALOG, DEMO_SYSTEM);
    const mind = uses.find(u => u.key.startsWith("need:") && u.provider === "claude");
    expect(mind).toMatchObject({ connected: true, ask: expect.stringMatching(/^people-digest\/need-/) });
    expect(mind?.connectedWith).toContain("claude");
  });
});

describe("chartGuideOf: an account already connected here", () => {
  it("lists it too, ticked when it is an option: it is shown and confirmed, never taken silently", () => {
    const check = { type: "account", service: "google", scope: "search_console" };
    const quest = (status?: string) => ({ checks: status ? { [JSON.stringify({ scope: "search_console", service: "google", type: "account" })]: { status } } : {},
      game: { branches: [{ quests: [{ uid: "core.mm.install", steps: [
        { id: "part-agent", kind: "action", run: { do: "agent.create" } },
        { id: "signin-search-console", kind: "action", optional: true, title: { en: "Search Console", fr: "Search Console" }, run: { do: "connector.connect" }, check },
      ] }] }] } });
    const rows = (g: unknown) => (g as { screens: { install: { id: string }[] } }).screens.install.map(r => r.id);
    const listed = { id: "mm", version: "1", kind: "module" } as unknown as ListedChart;
    expect(rows(chartGuideOf(quest(), ["mm"], [listed]))).toContain("mm-signin-search-console");
    expect(rows(chartGuideOf(quest("fail"), ["mm"], [listed]))).toContain("mm-signin-search-console");
    const held = chartGuideOf(quest("pass"), ["mm"], [listed]) as { screens: { install: { id: string; optional?: unknown }[] } };
    expect(held.screens.install.find(r => r.id === "mm-signin-search-console")).toMatchObject({ optional: { on: true } });
  });
  it("one account asked twice, once with a right more (sending from it): one line, the one with the right", () => {
    const signin = (id: string, scope?: string) => ({ id, kind: "action", title: { en: id, fr: id }, run: { do: "connector.connect" }, check: { type: "account", service: "google", ...(scope ? { scope } : {}) } });
    const rows = (steps: object[]) => (chartGuideOf({ game: { branches: [{ quests: [{ uid: "core.mm.install", steps }] }] } }, ["mm"], [{ id: "mm", version: "1", kind: "module" } as unknown as ListedChart]) as { screens: { install: { id: string }[] } }).screens.install.map(r => r.id);
    expect(rows([signin("signin-google"), signin("signin-send", "gmail_send")])).toEqual(["mm-signin-send"]);
    expect(rows([signin("signin-google")])).toEqual(["mm-signin-google"]);
  });
  it("a sign-in an answer brings comes right after its question: the reMarkable, once the briefs go there", () => {
    const row = { ...DEMO_CATALOG.find(c => c.id === "briefing")!, signins: listingOf(chart("briefing")).signins } as ListedChart;
    const g = chartGuideOf(served(["briefing"]), ["briefing"], [row]) as { screens: { install: { id: string; when?: unknown }[] } };
    expect(g.screens.install.find(r => r.id === "briefing-signin-remarkable")).toMatchObject({ when: { step: "briefing/value-delivery-target", is: ["remarkable"] } });
  });
  it("leaves out a proven sign-in that is nobody's account: the machine's own Postgres", () => {
    const check = { type: "signin", tool: "postgres" };
    const quest = { checks: { [JSON.stringify({ tool: "postgres", type: "signin" })]: { status: "pass" } }, game: { branches: [{ quests: [{ uid: "core.mm.install", steps: [
      { id: "part-agent", kind: "action", run: { do: "agent.create" } },
      { id: "signin-need-postgres", kind: "action", run: { do: "signin.cli", args: { tool: "postgres" } }, check },
    ] }] }] } };
    const g = chartGuideOf(quest, ["mm"], [{ id: "mm", version: "1", kind: "module" } as unknown as ListedChart]) as { screens: { install: { id: string }[] } };
    expect(g.screens.install.map(r => r.id)).toEqual(["mm"]);
  });
});

describe("setupUses: a connection whose proof fails", () => {
  it("is not said connected, so that its sign-in asked again does not contradict it", () => {
    const c = { id: "mm", version: "1", kind: "module", uses: [{ need: "channel", kind: "channel", provider: "telegram", connected: true }] } as unknown as ListedChart;
    const doc = (health: string) => ({ connections: [{ id: "provider/telegram", kind: "channel", provider: "telegram", status: "connected", health }] }) as never;
    expect(setupUses(c, [], doc("healthy"))[0]).toMatchObject({ connected: true, connectedWith: ["telegram"] });
    expect(setupUses(c, [], doc("degraded"))[0]).toMatchObject({ connected: false, connectedWith: [] });
  });
});

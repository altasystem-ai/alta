// Needs of alta.chart/0.1 (docs/standards/alta-chart-0.1.md, section 4a): the closed provider table, `bind` and each of
// its rules, the lint rules chart.need-*, the locality and risk a chart with needs gets, and one chart taken from lint
// to the quests the game plays (bind, expand, consent line, generated sign-ins).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chartProblems, type Chart } from "../core/charts/chart";
import { bind, bindingLines, candidates, inferredKind, needsOf, ownerFromAnswers, PROVIDERS, NEED_KINDS } from "../core/charts/needs";
import { bindingIds, expandChart } from "../core/charts/bindings";
import { localityOf, localityRange } from "../core/charts/external";
import { riskOf } from "../core/charts/risk";
import { chartToQuests, installability } from "../core/charts/quests";
import { REF_HOSTS, type Host } from "../core/platform/platform";
import { checkFragment } from "../core/quests/standard";
import { needsListOf } from "../core/charts/index-format";

const ROOT = join(import.meta.dirname, "..");
const load = (p: string): any => JSON.parse(readFileSync(join(ROOT, p, "chart.json"), "utf8"));
const brief = () => load("examples/chart-agent/morning-brief");
const game0 = JSON.parse(readFileSync(join(ROOT, "content/branches.json"), "utf8"));
const problems = (c: unknown) => chartProblems(c as never);
const errors = (c: unknown) => problems(c).filter(p => p.level !== "warning").map(p => p.rule);
const warnings = (c: unknown) => problems(c).filter(p => p.level === "warning").map(p => p.rule);
const small: Host = { ...REF_HOSTS.local, machine: { memory: 8 * 2 ** 30 } } as Host;
const big: Host = { ...REF_HOSTS.local, machine: { memory: 32 * 2 ** 30, disk: 500 * 2 ** 30 } } as Host;

describe("the provider table", () => {
  it("is closed, and every provider is of a known kind; remote ones bring their service, local ones none", () => {
    expect(PROVIDERS.map(p => p.id)).toEqual(["claude", "codex", "local", "telegram", "world", "agent-chrome", "vm-chromium", "owner-chrome"]);
    for (const p of PROVIDERS) {
      expect(NEED_KINDS).toContain(p.kind);
      expect(!!p.service, p.id).toBe(!p.local);
    }
  });
  it("reads the kind from the id: mind, channel, <kind>-<name>; nothing else", () => {
    expect(inferredKind("mind")).toBe("mind");
    expect(inferredKind("channel-alerts")).toBe("channel");
    expect(inferredKind("notify")).toBeUndefined();
    expect(inferredKind("mindful")).toBeUndefined();
    expect(Object.values(needsOf({ needs: { "mind-deep": true, notify: { kind: "channel" } } })).map(n => [n.id, n.kind, n.reuse, n.optional])).toEqual([
      ["mind-deep", "mind", "owner", false], ["notify", "channel", "owner", false],
    ]);
  });
  it("candidates follow accept, features and a pinned model", () => {
    const ids = (n: object) => candidates({ kind: "mind", ...n } as never).map(p => p.id);
    expect(ids({})).toEqual(["claude", "codex", "local"]);
    expect(ids({ accept: ["local", "codex"] })).toEqual(["codex", "local"]);
    expect(ids({ features: ["vision"] })).toEqual(["claude", "codex"]);
    expect(ids({ model: "anthropic/claude-sonnet-4-6" })).toEqual(["claude"]);
    expect(candidates({ kind: "channel", features: ["push"] } as never).map(p => p.id)).toEqual(["telegram"]);
  });
  it("the engine's answers become the owner's default per kind", () => {
    expect(ownerFromAnswers({ default_model: "anthropic/claude-opus-4-1", channel: "telegram" })).toEqual({ mind: "claude", channel: "telegram" });
    expect(ownerFromAnswers({ default_model: "local", channel: "none" })).toEqual({ mind: "local", channel: "world" });
    expect(ownerFromAnswers(null)).toEqual({});
  });
});

describe("bind: the first rule that applies", () => {
  const chart = (needs: object) => ({ needs });
  it("rule 2: no candidate, the chart is greyed with its reason; an optional need is left out", () => {
    const b = bind(chart({ mind: { features: ["vision"] } }), { localOnly: true });
    expect(b.mind).toMatchObject({ status: "unmet", rule: 2, candidates: [] });
    expect(b.mind.reason).toEqual({ en: "Asks for a mind that is not on this machine; the owner chose 100% local.", fr: "Demande un esprit qui n'est pas sur cette machine ; le propriétaire a choisi 100 % local." });
    expect(bind(chart({ mind: { accept: ["local"] } }), {}, small).mind.reason!.en).toMatch(/too small for this machine|too small/);
    expect(bind(chart({ mind: { accept: ["local"], optional: true } }), {}, small).mind).toMatchObject({ status: "skip", rule: 2 });
  });
  it("rule 3: one candidate is used; bound when connected, else a connection", () => {
    expect(bind(chart({ mind: { model: "anthropic/claude-sonnet-4-6" } })).mind).toMatchObject({ status: "connect", provider: "claude", rule: 3 });
    expect(bind(chart({ mind: { model: "anthropic/claude-sonnet-4-6" } }), { connected: ["claude"] }).mind).toMatchObject({ status: "bound", provider: "claude", rule: 3 });
    // A provider with nothing to connect is bound at once.
    expect(bind(chart({ mind: { accept: ["local"] } }), {}, big).mind).toMatchObject({ status: "bound", provider: "local", rule: 3 });
  });
  it("rule 4: the owner's own choice, with no question; reuse ask skips it", () => {
    expect(bind(chart({ mind: {} }), { owner: { mind: "codex" } }).mind).toMatchObject({ status: "bound", provider: "codex", rule: 4 });
    expect(bind(chart({ mind: { reuse: "ask" } }), { owner: { mind: "codex" } }).mind).toMatchObject({ status: "choose", provider: "codex", rule: 5 });
  });
  it("rule 5: another provider already connected is proposed, one question", () => {
    expect(bind(chart({ mind: { accept: ["claude", "codex"] } }), { owner: { mind: "local" }, connected: ["codex"] }).mind).toMatchObject({ status: "choose", provider: "codex", rule: 5 });
  });
  it("rule 6: nothing connected, the owner chooses, prefer first, then the table's order", () => {
    expect(bind(chart({ mind: {} })).mind).toMatchObject({ status: "choose", provider: "claude", rule: 6, candidates: ["claude", "codex", "local"] });
    expect(bind(chart({ mind: { prefer: ["local"] } }), {}, big).mind).toMatchObject({ provider: "local", rule: 6, candidates: ["local", "claude", "codex"] });
  });
  it("rule 1 and the player's own pick: the machine, the hosted world and 100% local narrow the candidates; a pick comes first", () => {
    expect(bind(chart({ mind: {} }), {}, small).mind.candidates).toEqual(["claude", "codex"]);
    expect(bind(chart({ mind: {}, channel: {} }), { localOnly: true }, big)).toMatchObject({ mind: { provider: "local", rule: 3 }, channel: { provider: "world", rule: 3 } });
    expect(bind(chart({ mind: {} }), { owner: { mind: "claude" }, picked: { mind: "local" } }, big).mind).toMatchObject({ status: "bound", provider: "local", rule: 0 });
    // A pick that is not a candidate is ignored.
    expect(bind(chart({ mind: { accept: ["claude"] } }), { picked: { mind: "local" } }).mind).toMatchObject({ provider: "claude", rule: 3 });
  });
  it("the consent words say each binding, with change when there is a choice", () => {
    const b = bind(chart({ mind: {}, channel: { features: ["push"] } }));
    expect(bindingLines({ en: "Brief", fr: "Brief" }, b)).toEqual({
      en: ["- Brief will think with the Claude subscription · change", "- Brief will send its messages on Telegram"],
      fr: ["- Brief pensera avec l'abonnement Claude · changer", "- Brief enverra ses messages sur Telegram"],
    });
  });
});

describe("lint: chart.need-*", () => {
  const withNeeds = (needs: unknown, edit: (c: any) => void = () => {}) => { const c = brief(); c.needs = needs; edit(c); return c; };
  it("the example passes, with no warning about its needs", () => {
    expect(errors(brief())).toEqual([]);
    expect(warnings(brief()).filter(r => r.startsWith("chart.need"))).toEqual([]);
  });
  it("chart.need-kind: an unknown kind, a contradiction, a repeat (warning), a reference of the wrong kind", () => {
    expect(errors(withNeeds({ mind: {}, channel: {}, notify: {} }))).toContain("chart.need-kind");
    expect(errors(withNeeds({ mind: { kind: "voice" }, channel: {} }))).toContain("chart.need-kind");
    expect(errors(withNeeds({ mind: { kind: "channel" }, channel: {} }))).toContain("chart.need-kind");
    const repeat = withNeeds({ mind: { kind: "mind" }, channel: {} });
    expect(errors(repeat)).toEqual([]);
    expect(warnings(repeat)).toContain("chart.need-kind");
    expect(errors(withNeeds({ mind: {}, channel: {} }, c => { c.agents[0].model = "need:channel"; }))).toContain("chart.need-kind");
    expect(errors(withNeeds({ mind: true, channel: true }))).toEqual([]);
    expect(errors(withNeeds({ mind: {}, notify: { kind: "channel" } }, c => { c.agents[0].channel = "need:notify"; c.agents[0].permissions.channels = ["need:notify"]; c.parts[0].requires = ["need:mind", "need:notify"]; c.proofs.ready[0].id = "notify"; }))).toEqual([]);
  });
  it("chart.need-accept, chart.need-feature, chart.need-pin, chart.need-unreachable", () => {
    expect(errors(withNeeds({ mind: { accept: ["telegram"] }, channel: {} }))).toContain("chart.need-accept");
    expect(errors(withNeeds({ mind: { prefer: ["nobody"] }, channel: {} }))).toContain("chart.need-accept");
    expect(errors(withNeeds({ mind: { features: ["push"] }, channel: {} }))).toContain("chart.need-feature");
    expect(errors(withNeeds({ mind: { model: "nobody/x" }, channel: {} }))).toContain("chart.need-pin");
    expect(errors(withNeeds({ mind: { model: "anthropic/claude-sonnet-4-6", accept: ["claude"] }, channel: {} }))).toContain("chart.need-pin");
    expect(errors(withNeeds({ mind: {}, channel: { model: "anthropic/x" } }))).toContain("chart.need-pin");
    expect(errors(withNeeds({ mind: { accept: ["local"], features: ["vision"] }, channel: {} }))).toContain("chart.need-unreachable");
  });
  it("chart.need-instead (warning): a value that picks a provider", () => {
    const c = brief();
    c.values.mind = { kind: "choice", label: { en: "Mind", fr: "Esprit" }, choices: [{ id: "claude", label: { en: "C", fr: "C" } }, { id: "local", label: { en: "L", fr: "L" } }] };
    expect(errors(c)).toEqual([]);
    expect(warnings(c)).toContain("chart.need-instead");
    const d = brief();
    d.values.ch = { kind: "text", label: { en: "C", fr: "C" }, from: "answers.channel", required: false };
    expect(warnings(d)).toContain("chart.need-instead");
  });
  it("chart.need-default (warning): the defaults written out", () => {
    expect(warnings(withNeeds({ mind: { reuse: "owner" }, channel: { optional: false } })).filter(r => r === "chart.need-default")).toHaveLength(2);
  });
  it("need:<id> of no need: chart.part-requires in a part, chart.ref-unknown in an agent", () => {
    expect(errors(withNeeds({ mind: {}, channel: {} }, c => { c.parts[0].requires = ["need:voice"]; }))).toContain("chart.part-requires");
    expect(errors(withNeeds({ mind: {} }))).toContain("chart.ref-unknown");
  });
});

describe("locality and risk from needs", () => {
  it("the range: best with local providers, worst with remote ones; a binding gives one level", () => {
    const c = brief();
    // A channel that writes first is Telegram only today: the worst and the best are both cloud.
    expect(localityRange(c)).toEqual({ best: "cloud", worst: "cloud" });
    const editor = load("examples/chart-agent/video-editor");
    expect(localityRange(editor)).toEqual({ best: "local-first", worst: "cloud" });
    expect(localityOf(editor, { "need:mind": "local" })).toBe("local-first");
    expect(localityOf(editor, { "need:mind": "codex" })).toBe("cloud");
  });
  it("an optional remote need is local-first, not cloud", () => {
    const c = { ...load("examples/chart-agent/video-editor"), needs: { mind: { optional: true } } };
    expect(localityOf(c, { "need:mind": "claude" })).toBe("local-first");
  });
  it("risk: the catalogue reads the worst case, the consent step the providers bound", () => {
    const editor = load("examples/chart-agent/video-editor");
    const worst = riskOf(editor);
    expect(worst.reasons.find(r => r.rule === "risk.signin")!.en).toBe("It needs a sign-in (Claude, ChatGPT).");
    const local = riskOf(editor, {}, { mind: "local" });
    expect(local.reasons.map(r => r.rule)).not.toContain("risk.signin");
    expect(local.reasons.map(r => r.rule)).not.toContain("risk.run-service");
    expect(riskOf(editor, {}, { mind: "claude" }).reasons.find(r => r.rule === "risk.run-service")!.en).toContain("Claude");
  });
});

describe("a chart from lint to quests", () => {
  it("lint, bind, expand, then the install quest: the consent line, the generated sign-ins, a valid fragment", () => {
    const c = brief() as Chart;
    expect(errors(c)).toEqual([]);
    const b = bind(c, {});
    expect(bindingIds(b)).toEqual({ mind: "claude", channel: "telegram", browser: "agent-chrome" });
    const x = expandChart(c, b);
    expect(Object.keys(x.signins ?? {})).toEqual(["need-claude", "need-telegram", "need-telegram-pair"]);
    // "need:mind" becomes the generated bind (itself after the sign-in), "need:channel" the last sign-in.
    expect(x.parts!.find(p => p.id === "agent")!.requires).toEqual(["bind-need-mind", "signin:need-telegram-pair"]);
    expect(x.parts!.find(p => p.id === "bind-need-mind")!.requires).toEqual(["signin:need-claude"]);
    expect(x.proofs!.ready![0]).toEqual({ type: "channel", id: "telegram", state: "paired" });
    expect(x.agents![0].channel).toMatchObject({ kind: "telegram" });

    const f = chartToQuests(c);
    expect(checkFragment(f, game0, { generated: true })).toEqual([]);
    const steps = f.quests[0].steps as any[];
    // RFC 0003 §3: each part preceded by what it waits for (its agent's mind and channel, its automation's hour); the
    // browser, which no part names, after the parts.
    expect(steps.map(s => s.id)).toEqual(["consent", "requires-alta-os", "need-mind", "signin-need-claude", "part-bind-need-mind", "need-channel", "signin-need-telegram", "signin-need-telegram-pair",
      "value-hour", "part-agent", "part-schedule", "need-browser", "signin-need-browser-site-1", "ready-1", "ready-2"]);
    expect(steps[0].hint.en).toContain("- Morning brief will think with the Claude subscription · change");
    expect(steps[0].hint.fr).toContain("- Point du matin pensera avec l'abonnement Claude · changer");
    expect(steps.find(s => s.id === "signin-need-telegram-pair")).toMatchObject({ inputs: [{ id: "code", kind: "text" }] });
  });
  it("a world that already has what it needs: no sign-in step at all", () => {
    const f = chartToQuests(load("examples/chart-agent/video-editor"), { world: { owner: { mind: "local" } }, host: big });
    const ids = (f.quests[0].steps as any[]).map(s => s.id);
    expect(ids.filter(i => i.startsWith("signin-"))).toEqual([]);
    expect((f.quests[0].steps[0] as any).hint.en).toContain("will think with a model on this machine");
  });
  it("a need no provider can meet: Blocked, reason NeedUnmet, with the sentence", () => {
    const r = installability(brief(), REF_HOSTS.local, { localOnly: true });
    expect(r).toMatchObject({ ok: false, reason: "NeedUnmet" });
    expect((r as { detail: string }).detail).toMatch(/channel/);
  });
});

describe("the browser: a third kind of need, its sites, and the owner's own Chrome only when turned on", () => {
  const mac: Host = REF_HOSTS.local;
  const hosted: Host = REF_HOSTS["hosted-free"];
  const linux: Host = { ...REF_HOSTS.local, os: "linux" } as Host;
  const inbox = (need: object = {}) => ({ needs: { browser: { sites: ["mail.google.com", "my.remarkable.com"], ...need } } });

  it("the host picks the browser: the agent's own Chrome on a Mac, the server's Chromium hosted, none on a Linux machine", () => {
    expect(bind(inbox(), {}, mac).browser).toMatchObject({ status: "bound", provider: "agent-chrome", rule: 3, candidates: ["agent-chrome"], sites: ["mail.google.com", "my.remarkable.com"] });
    expect(bind(inbox(), {}, hosted).browser).toMatchObject({ status: "bound", provider: "vm-chromium", rule: 3 });
    expect(bind(inbox(), {}, linux).browser).toMatchObject({ status: "unmet", rule: 2 });
    expect(bind(inbox(), {}, linux).browser.reason!.en).toBe("Asks for a browser this machine cannot run.");
    expect(bind(inbox({ optional: true }), {}, linux).browser.status).toBe("skip");
    // A Mac with no screen (a server) has no window for a browser of its own.
    expect(bind(inbox(), {}, { ...mac, has: [] } as Host).browser.status).toBe("unmet");
    // "100% local": the browser runs here, but its sites are online.
    expect(bind(inbox(), { localOnly: true }, mac).browser.reason!.en).toBe("Asks for a browser signed in to online sites; the owner chose 100% local.");
    expect(bind(inbox({ optional: true }), { localOnly: true }, mac).browser.status).toBe("skip");
    expect(bind({ needs: { browser: {} } }, { localOnly: true }, mac).browser).toMatchObject({ status: "bound", provider: "agent-chrome" });
  });
  it("owner-chrome is never a candidate until the owner turns it on, and is never bound without a question unless it is their default", () => {
    expect(bind(inbox(), {}, mac).browser.candidates).not.toContain("owner-chrome");
    const named = bind(inbox({ accept: ["owner-chrome"] }), {}, mac).browser;
    expect(named).toMatchObject({ status: "unmet", rule: 2 });
    expect(named.reason).toEqual({ en: "Asks for a browser that drives the owner's own Chrome; it is not turned on.", fr: "Demande un navigateur qui pilote le Chrome du propriétaire ; il n'est pas activé." });
    // Turned on, not their default: a candidate, asked (the agent's own Chrome first); alone, still asked.
    expect(bind(inbox(), { enabled: ["owner-chrome"] }, mac).browser).toMatchObject({ status: "choose", provider: "agent-chrome", rule: 6, candidates: ["agent-chrome", "owner-chrome"] });
    expect(bind(inbox({ accept: ["owner-chrome"] }), { enabled: ["owner-chrome"] }, mac).browser).toMatchObject({ status: "choose", provider: "owner-chrome", rule: 3 });
    // Their own default: bound by rule 4, and the consent step says what it reaches.
    const own = bind(inbox(), { owner: { browser: "owner-chrome" } }, mac);
    expect(own.browser).toMatchObject({ status: "bound", provider: "owner-chrome", rule: 4 });
    expect(bindingLines({ en: "Inbox", fr: "Courrier" }, own).en).toEqual([
      "- Inbox will use the owner's own Chrome, signed in to mail.google.com and my.remarkable.com · change",
      "  It drives the owner's own Chrome: it can see and use every site signed in there, and the history.",
    ]);
    // Never hosted.
    expect(bind(inbox(), { owner: { browser: "owner-chrome" } }, hosted).browser.provider).toBe("vm-chromium");
    expect(ownerFromAnswers({ browser: "owner-chrome" })).toEqual({ browser: "owner-chrome" });
    expect(ownerFromAnswers({ browser: "telegram" })).toEqual({});
  });
  it("the consent words, in English and French", () => {
    expect(bindingLines({ en: "Inbox", fr: "Courrier" }, bind(inbox({ sites: ["mail.google.com"] }), {}, mac))).toEqual({
      en: ["- Inbox will use its own browser, signed in to mail.google.com"],
      fr: ["- Courrier utilisera son propre navigateur, connecté à mail.google.com"],
    });
    expect(bindingLines({ en: "Inbox", fr: "Courrier" }, bind(inbox(), {}, hosted)).fr).toEqual(["- Courrier utilisera son propre navigateur sur le serveur, connecté à mail.google.com et my.remarkable.com"]);
  });
  it("lint: chart.need-sites, the features of a browser, sites only on a browser", () => {
    const withBrowser = (b: unknown) => { const c = brief(); c.needs.browser = b; return c; };
    const noSites = withBrowser({ optional: true });
    expect(errors(noSites)).toEqual([]);
    expect(warnings(noSites)).toContain("chart.need-sites");
    for (const bad of [["https://mail.google.com"], ["*.google.com"], ["Mail.Google.com"], ["10.0.0.1"], ["mail.google.com/inbox"], ["mail.google.com", "mail.google.com"], [], Array.from({ length: 9 }, (_, i) => `s${i}.example.com`)])
      expect(errors(withBrowser({ sites: bad, optional: true })), JSON.stringify(bad)).toContain("chart.need-sites");
    expect(errors(withBrowser({ sites: ["mail.google.com"], features: ["downloads", "headful"], optional: true }))).toEqual([]);
    expect(errors(withBrowser({ sites: ["mail.google.com"], features: ["push"], optional: true }))).toContain("chart.need-feature");
    const onMind = brief(); onMind.needs.mind = { sites: ["mail.google.com"] };
    expect(errors(onMind)).toContain("chart.need-sites");
    expect(errors(withBrowser({ sites: ["mail.google.com"], accept: ["telegram"], optional: true }))).toContain("chart.need-accept");
  });
  it("expand and quests: one manual sign-in step per site, after the chart's own sign-ins, in a valid fragment", () => {
    const c = { ...brief(), needs: { ...brief().needs, browser: { sites: ["mail.google.com", "my.remarkable.com"] } } } as Chart;
    expect(errors(c)).toEqual([]);
    const f = chartToQuests(c, { host: mac, world: { owner: { mind: "claude", channel: "telegram" } } });
    expect(checkFragment(f, game0, { generated: true })).toEqual([]);
    const steps = f.quests[0].steps as any[];
    const sites = steps.filter(s => s.id.startsWith("signin-need-browser-site-"));
    expect(sites.map(s => s.id)).toEqual(["signin-need-browser-site-1", "signin-need-browser-site-2"]);
    expect(sites[0]).toMatchObject({ kind: "manual", human: "external", title: { en: "Sign in to mail.google.com in the agent's browser (a Chrome profile of its own, apart from the owner's)" } });
    expect(sites[0].run).toBeUndefined();
    expect(sites[0].hint.en).toContain("no check can see the session");
    expect(sites[0].hint.fr).toContain("aucune vérification ne voit la session");
    expect(steps[0].hint.en).toContain("- Morning brief will use its own browser, signed in to mail.google.com and my.remarkable.com");
    expect(steps[0].hint.en).toContain("2 sign-in(s)");
    // The part's "need:browser" is met by the order of the steps: nothing is left in its requires.
    const x = expandChart({ ...c, parts: [{ ...c.parts![0], requires: ["need:browser"] }] } as Chart, bind(c, {}, mac));
    expect(x.parts!.find(p => p.id === c.parts![0].id)!.requires).toEqual([]);
    // Hosted: the same sites, in the live view of the server's browser.
    const h = chartToQuests(c, { host: hosted }).quests[0].steps as any[];
    expect(h.find(s => s.id === "signin-need-browser-site-1").title.en).toMatch(/shown live in a game window/);
  });
  it("the sites are online services with data browsing, whichever browser: never local", () => {
    const c = { ...load("examples/chart-agent/video-editor"), needs: { mind: {}, browser: { sites: ["mail.google.com"] } } };
    expect(localityOf(c, { "need:mind": "local", "need:browser": "agent-chrome" })).toBe("cloud");
    expect(localityRange(c).best).toBe("cloud");
    const opt = { ...c, needs: { mind: {}, browser: { sites: ["mail.google.com"], optional: true } } };
    expect(localityOf(opt, { "need:mind": "local", "need:browser": "agent-chrome" })).toBe("local-first");
    const r = riskOf(c, {}, { mind: "local", browser: "agent-chrome" });
    expect(r.reasons.find(x => x.rule === "risk.signin")!.en).toBe("It needs a sign-in (mail.google.com).");
    expect(r.reasons.find(x => x.rule === "risk.run-service")!.en).toContain("mail.google.com");
    expect(r.reasons.map(x => x.rule)).not.toContain("risk.owner-browser");
    expect(riskOf(c, {}, { mind: "local", browser: "owner-chrome" }).reasons.find(x => x.rule === "risk.owner-browser")!.fr).toBe("Un agent peut piloter le Chrome du propriétaire, avec chaque site où il est connecté (browser).");
    // The catalogue's worst case counts the owner's Chrome only when the chart names it.
    expect(riskOf(c).reasons.map(x => x.rule)).not.toContain("risk.owner-browser");
    expect(needsListOf(c).find(n => n.id === "browser")).toEqual({ id: "browser", kind: "browser", providers: ["agent-chrome", "vm-chromium"], local: false, sites: ["mail.google.com"] });
  });
});

describe("a mind signed in to is bound into the runtime: one generated step", () => {
  const chart = (needs: Record<string, unknown> = { mind: {} }) => ({
    schema: "alta.chart/0.1", id: "thinker", version: "0.1.0", kind: "agent", title: { en: "Thinker", fr: "Penseur" }, needs,
    agents: [{ id: "t", name: { en: "T", fr: "T" }, model: "need:mind" }],
    parts: [{ id: "agent", do: "agent.create", args: { agent: "t" }, requires: ["need:mind"], proof: [{ type: "agent", id: "t" }] }],
    proofs: { ready: [{ type: "agent", id: "t" }] },
  }) as unknown as Chart;
  for (const [mind, signin] of [["claude", "need-claude"], ["codex", "need-codex"]] as const) {
    it(`${mind}: runtime.bind { kind: mind, provider } after the sign-in, proven by model { mind: ${mind} }, named by the runtime's manifest`, () => {
      const b = bind(chart(), { picked: { mind } });
      const x = expandChart(chart(), b, { runtime: "openclaw" });
      const bp = x.parts!.find(p => p.id === "bind-need-mind")!;
      expect(bp).toMatchObject({ do: "runtime.bind", args: { kind: "mind", provider: "need:mind" }, requires: [`signin:${signin}`], proof: [{ type: "model", mind }], undo: "command" });
      expect(x.parts!.find(p => p.id === "agent")!.requires).toEqual(["bind-need-mind"]);
      const f = chartToQuests(chart(), { bindings: b, runtime: "openclaw" });
      expect(checkFragment(f, game0, { generated: true })).toEqual([]);
      const step = (f.quests[0].steps as any[]).find(s => s.id === "part-bind-need-mind");
      expect(step.run).toEqual({ do: "runtime.bind", args: { kind: "mind", provider: mind } });
      expect(step.check).toEqual({ type: "model", mind });
      const label = mind === "claude" ? ["the Claude subscription", "l'abonnement Claude"] : ["the ChatGPT subscription", "l'abonnement ChatGPT"];
      expect(step.title).toEqual({ en: `Connect OpenClaw to ${label[0]}`, fr: `Brancher OpenClaw sur ${label[1]}` });
      // The sign-in comes first.
      const ids = (f.quests[0].steps as any[]).map(s => s.id);
      expect(ids.indexOf(`signin-${signin}`)).toBeLessThan(ids.indexOf("part-bind-need-mind"));
      expect(ids.indexOf("part-bind-need-mind")).toBeLessThan(ids.indexOf("part-agent"));
    });
  }
  it("already connected: the bind is still there, its proof says when it is done; the sign-in is not", () => {
    const b = bind(chart(), { owner: { mind: "claude" } });
    const ids = (chartToQuests(chart(), { bindings: b }).quests[0].steps as any[]).map(s => s.id);
    expect(ids).toContain("part-bind-need-mind");
    expect(ids).not.toContain("signin-need-claude");
  });
  it("local: no bind (the runtime is set with the model it pulls); an unmet or left-out need: none", () => {
    const local = expandChart(chart(), bind(chart(), { owner: { mind: "local" } }, big));
    expect(local.parts!.map(p => p.id)).toEqual(["agent"]);
    expect(local.parts![0].requires).toEqual([]);
    const none = expandChart(chart({ mind: { optional: true } }), bind(chart({ mind: { optional: true } }), { localOnly: true }, REF_HOSTS.local));
    expect(none.parts!.map(p => p.id)).toEqual(["agent"]);
  });
  it("one value each: the local mind's disk, Claude's sign-in hosts; the wake quest says the same", () => {
    const local = PROVIDERS.find(p => p.id === "local")!;
    expect(local.resources).toEqual({ memory: "16Gi", disk: "10Gi" });
    const claude = PROVIDERS.find(p => p.id === "claude")!.signins[0];
    expect(claude.args.hosts).toBe("claude.ai,claude.com,platform.claude.com");
    // core.wake renders alta-os (RFC 0003 §4): its steps are the chart's, built from the same provider rows.
    const os = JSON.parse(readFileSync(join(ROOT, "engine/chart.json"), "utf8")) as Chart;
    for (const p of PROVIDERS.filter(p => p.kind === "mind" && p.signins.length)) {
      const steps = chartToQuests(os, { host: REF_HOSTS.local, world: { picked: { mind: p.id } } }).quests[0].steps;
      const step = (id: string) => steps.find(s => s.id === id)!;
      expect(step("need-mind").choices!.find(c => c.id === "local")!.resources).toEqual(local.resources);
      expect(step(`signin-need-${p.id}`).run).toEqual({ do: p.signins[0].use, args: p.signins[0].args });
      expect(step("part-bind-need-mind").run).toEqual({ do: "runtime.bind", args: { kind: "mind", provider: p.id } });
      expect(step("part-bind-need-mind").check).toEqual({ type: "model", mind: p.id });
    }
    // The agents part takes the bound channel: never "none" written in a quest.
    const game = JSON.parse(readFileSync(join(ROOT, "content/branches.json"), "utf8"));
    const settle = game.branches.flatMap((b: any) => b.quests).find((q: any) => q.uid === "core.settle");
    expect(settle.steps.every((s: any) => s.run === undefined)).toBe(true);
  });
});

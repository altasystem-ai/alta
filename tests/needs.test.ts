// Needs of alta.chart/0.2 (docs/standards/alta-chart-extensions-0.2.md, section 4a): the closed provider table, `bind` and each of
// its rules, the lint rules chart.need-*, the locality and risk a chart with needs gets, and one chart taken from lint
// to the quests the game plays (bind, expand, consent line, generated sign-ins).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chartProblems, type Chart } from "../core/charts/chart";
import { bind, bindingLines, candidates, checkNeedRefs, inferredKind, needsOf, ownerFromAnswers, PROVIDERS, NEED_KINDS, resolveCheckNeeds } from "../core/charts/needs";
import { checkProblems } from "../core/steps/checks";
import { bindingIds, expandChart } from "../core/charts/bindings";
import { localityOf, localityRange } from "../core/charts/external";
import { riskOf } from "../core/charts/risk";
import { installability, needStep } from "../core/charts/plan";
import { chartToQuests } from "../core/quests/from-chart";
import { REF_HOSTS, type Host } from "../core/platform/platform";
import { checkFragment } from "../core/quests/standard";
import { needsListOf } from "../core/charts/index-format";
import { chartAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const load = (p: string): any => chartAt(join(ROOT, p, "chart.json"));
const brief = () => load("examples/chart-agent/morning-brief");
const game0 = JSON.parse(readFileSync(join(ROOT, "content/branches.json"), "utf8"));
const problems = (c: unknown) => chartProblems(c as never);
const errors = (c: unknown) => problems(c).filter(p => p.level !== "warning").map(p => p.rule);
const warnings = (c: unknown) => problems(c).filter(p => p.level === "warning").map(p => p.rule);
const small: Host = { ...REF_HOSTS.local, machine: { memory: 8 * 2 ** 30 } } as Host;
const big: Host = { ...REF_HOSTS.local, machine: { memory: 32 * 2 ** 30, disk: 500 * 2 ** 30 } } as Host;

describe("the provider table", () => {
  it("is closed, and every provider is of a known kind; remote ones bring their service, local ones none", () => {
    expect(PROVIDERS.map(p => p.id)).toEqual(["claude", "codex", "gemini", "antigravity", "local", "telegram", "whatsapp", "slack", "discord", "inbox", "agent-chrome", "vm-chromium", "owner-chrome", "ollama", "openai", "voyage", "memory-order", "voyage-rerank", "postgres-own", "postgres-existing", "qwen3-tts", "openai-speech", "elevenlabs-speech", "whisper", "openai-transcription"]);
    for (const p of PROVIDERS) {
      expect(NEED_KINDS).toContain(p.kind);
      expect(!!p.service, p.id).toBe(!p.local);
    }
  });
  it("names each provider on its own: a list of every provider never shows the same name twice", () => {
    for (const lang of ["en", "fr"] as const) {
      const names = PROVIDERS.map(p => p.label[lang]);
      expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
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
    expect(ids({})).toEqual(["claude", "codex", "gemini", "antigravity", "local"]);
    expect(ids({ accept: ["local", "codex"] })).toEqual(["codex", "local"]);
    expect(ids({ features: ["vision"] })).toEqual(["claude", "codex", "gemini", "antigravity"]);
    expect(ids({ model: "anthropic/claude-sonnet-4-6" })).toEqual(["claude"]);
    expect(candidates({ kind: "channel", features: ["push"] } as never).map(p => p.id)).toEqual(["telegram", "whatsapp", "slack", "discord"]);
  });
  it("the engine's answers become the owner's default per kind", () => {
    expect(ownerFromAnswers({ default_model: "anthropic/claude-opus-4-1", channel: "telegram" })).toEqual({ mind: "claude", channel: "telegram" });
    expect(ownerFromAnswers({ default_model: "local", channel: "none" })).toEqual({ mind: "local", channel: "inbox" });
    expect(ownerFromAnswers(null)).toEqual({});
  });
});

describe("bind: the first rule that applies", () => {
  const chart = (needs: object) => ({ needs });
  it("rule 1: only what the machine's runtime provides; a mind it does not is greyed, the rest is not named", () => {
    const carried = JSON.parse(readFileSync(join(ROOT, "runtimes/hermes/runtime.json"), "utf8")).provides;
    const b = bind(chart({ mind: {}, talk: { kind: "channel" }, search: { kind: "embeddings" } }), { carried }, big);
    expect(b.mind.candidates).toEqual(["claude", "codex"]);
    expect(b.mind.notCarried).toContain("local");
    expect(b.talk.candidates.sort()).toEqual(["inbox", "telegram"]);
    expect(b.search).toEqual(bind(chart({ search: { kind: "embeddings" } }), {}, big).search);
    expect(needStep("x", b.mind)!.choices!.find(c => c.id === "local")!.off!.why.fr).toBe("Pas avec cet agent.");
    expect(needStep("x", b.talk)!.choices!.map(c => c.id)).not.toContain("slack");
    expect(bind(chart({ mind: {} }), { carried, picked: { mind: "local" } }, big).mind.provider).not.toBe("local");
    expect(bind(chart({ talk: { kind: "channel", accept: ["slack"] } }), { carried }, big).talk).toMatchObject({ status: "unmet", reason: { en: "Asks for a channel the agent of this machine does not have." } });
  });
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
    expect(bind(chart({ mind: {} })).mind).toMatchObject({ status: "choose", provider: "claude", rule: 6, candidates: ["claude", "codex", "gemini", "antigravity", "local"] });
    expect(bind(chart({ mind: { prefer: ["local"] } }), {}, big).mind).toMatchObject({ provider: "local", rule: 6, candidates: ["local", "claude", "codex", "gemini", "antigravity"] });
  });
  it("rule 1 and the player's own pick: the machine, the hosted machine and 100% local narrow the candidates; a pick comes first", () => {
    expect(bind(chart({ mind: {} }), {}, small).mind.candidates).toEqual(["claude", "codex", "gemini", "antigravity"]);
    expect(bind(chart({ mind: {}, channel: {} }), { localOnly: true }, big)).toMatchObject({ mind: { provider: "local", rule: 3 }, channel: { provider: "inbox", rule: 3 } });
    expect(bind(chart({ mind: {} }), { owner: { mind: "claude" }, picked: { mind: "local" } }, big).mind).toMatchObject({ status: "bound", provider: "local", rule: 0 });
    // A pick that is not a candidate is ignored.
    expect(bind(chart({ mind: { accept: ["claude"] } }), { picked: { mind: "local" } }).mind).toMatchObject({ provider: "claude", rule: 3 });
  });
  it("the consent words say each binding, with change when there is a choice", () => {
    const b = bind(chart({ mind: {}, channel: { features: ["push"] } }));
    expect(bindingLines(b)).toEqual({
      en: ["- Thinking with the Claude subscription, a strong model · change", "- Messages sent on Telegram · change"],
      fr: ["- Réflexion avec l'abonnement Claude, un modèle fort · changer", "- Messages envoyés sur Telegram · changer"],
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
    expect(errors(withNeeds({ mind: {}, notify: { kind: "channel" } }, c => { c.agents[0].channel = "need:notify"; c.agents[0].permissions.channels = ["need:notify"]; c.parts[0].requires = ["need:mind", "need:notify"]; for (const p of c.proofs.ready) if (p.type === "need") p.id = "notify"; }))).toEqual([]);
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
    const editor = load("examples/chart-agent/teaser-editor");
    expect(localityRange(editor)).toEqual({ best: "local", worst: "cloud" });
    expect(localityOf(editor, { "need:mind": "local" })).toBe("local");
    expect(localityOf(editor, { "need:mind": "codex" })).toBe("cloud");
  });
  it("an optional remote need is local-first, not cloud", () => {
    const c = { ...load("examples/chart-agent/teaser-editor"), needs: { mind: { optional: true } } };
    expect(localityOf(c, { "need:mind": "claude" })).toBe("local-first");
  });
  it("risk: the catalogue reads the worst case, the consent step the providers bound", () => {
    const editor = load("examples/chart-agent/teaser-editor");
    const worst = riskOf(editor);
    expect(worst.reasons.find(r => r.rule === "risk.signin")!.en).toBe("It needs a sign-in (Claude, ChatGPT, Gemini API, Google Antigravity).");
    const local = riskOf(editor, {}, { mind: "local" });
    expect(local.reasons.map(r => r.rule)).not.toContain("risk.signin");
    expect(local.reasons.map(r => r.rule)).not.toContain("risk.run-service");
    expect(riskOf(editor, {}, { mind: "claude" }).reasons.find(r => r.rule === "risk.run-service")!.en).toContain("Claude");
    // A provider already connected on the machine asks no sign-in: the consent does not say it needs one.
    expect(riskOf(editor, {}, { mind: "claude" }, ["claude"]).reasons.map(r => r.rule)).not.toContain("risk.signin");
  });
  it("the consent of a chart on a machine where Claude is connected: no Claude sign-in asked, an optional sign-in said optional", () => {
    const mm = load("modules/marketing-machine");
    const consent = (setup: object) => (chartToQuests(mm, { setup, host: big, values: { "seo-audit": true } } as never).quests[0].steps as any[])[0].hint.en as string;
    const connected = consent({ owner: { mind: "claude", channel: "inbox" }, connected: ["claude"] });
    expect(connected).not.toContain("It needs a sign-in (Claude)");
    expect(connected).toContain("4 optional sign-ins");
    expect(connected).not.toMatch(/; 1 sign-in/);
    expect(consent({})).toMatch(/It needs a sign-in \(.*Claude/);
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
    expect(x.parts!.find(p => p.id === "agent-brief")!.requires).toEqual(["bind-need-mind", "signin:need-telegram-pair"]);
    expect(x.parts!.find(p => p.id === "bind-need-mind")!.requires).toEqual(["signin:need-claude"]);
    expect(x.proofs!.ready).toContainEqual({ type: "channel", id: "telegram", state: "paired" });
    expect(x.agents![0].channel).toMatchObject({ kind: "telegram" });

    const f = chartToQuests(c);
    expect(checkFragment(f, game0, { generated: true })).toEqual([]);
    const steps = f.quests[0].steps as any[];
    // RFC 0003 §3: each part preceded by what it waits for (its agent's mind and channel, its automation's hour); the
    // browser, which no part names, after the parts.
    expect(steps.map(s => s.id)).toEqual(["consent", "requires-alta-os", "need-mind", "signin-need-claude", "part-bind-need-mind", "need-channel", "signin-need-telegram", "signin-need-telegram-pair",
      "value-hour", "part-agent-brief", "part-auto-morning-brief", "need-browser", "signin-need-browser-site-1", "ready-1", "ready-2"]);
    expect(steps[0].hint.en).toContain("- Thinking with the Claude subscription, a strong model · change");
    expect(steps[0].hint.fr).toContain("- Réflexion avec l'abonnement Claude, un modèle fort · changer");
    expect(steps.find(s => s.id === "signin-need-telegram-pair")).toMatchObject({ inputs: [{ id: "code", kind: "text" }] });
  });
  it("a world that already has what it needs: no sign-in step at all", () => {
    const f = chartToQuests(load("examples/chart-agent/teaser-editor"), { setup: { owner: { mind: "local" } }, host: big });
    const ids = (f.quests[0].steps as any[]).map(s => s.id);
    expect(ids.filter(i => i.startsWith("signin-"))).toEqual([]);
    expect((f.quests[0].steps[0] as any).hint.en).toContain("Thinking with a model on this machine");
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
    expect(bindingLines(own).en).toEqual([
      "- Browsing with the owner's own Chrome, signed in to mail.google.com and my.remarkable.com · change",
      "  It drives the owner's own Chrome: it can see and use every site signed in there, and the history.",
    ]);
    // Never hosted.
    expect(bind(inbox(), { owner: { browser: "owner-chrome" } }, hosted).browser.provider).toBe("vm-chromium");
    expect(ownerFromAnswers({ browser: "owner-chrome" })).toEqual({ browser: "owner-chrome" });
    expect(ownerFromAnswers({ browser: "telegram" })).toEqual({});
  });
  it("the consent words, in English and French", () => {
    expect(bindingLines(bind(inbox({ sites: ["mail.google.com"] }), {}, mac))).toEqual({
      en: ["- Browsing with a dedicated browser, signed in to mail.google.com"],
      fr: ["- Navigation avec un navigateur dédié, connecté à mail.google.com"],
    });
    expect(bindingLines(bind(inbox(), {}, hosted)).fr).toEqual(["- Navigation avec un navigateur dédié sur le serveur, connecté à mail.google.com et my.remarkable.com"]);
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
  it("expand and quests: one sign-in step per site, after the chart's own sign-ins, in a valid fragment", () => {
    const c = { ...brief(), needs: { ...brief().needs, browser: { sites: ["mail.google.com", "my.remarkable.com"] } } } as Chart;
    expect(errors(c)).toEqual([]);
    const f = chartToQuests(c, { host: mac, setup: { owner: { mind: "claude", channel: "telegram" } } });
    expect(checkFragment(f, game0, { generated: true })).toEqual([]);
    const steps = f.quests[0].steps as any[];
    const sites = steps.filter(s => s.id.startsWith("signin-need-browser-site-"));
    expect(sites.map(s => s.id)).toEqual(["signin-need-browser-site-1", "signin-need-browser-site-2"]);
    // The agent's own browser (RFC 0038 §2): a window of it opens on the site, its check reads the session it keeps.
    expect(sites[0]).toMatchObject({ kind: "action", title: { en: "Sign in to mail.google.com in the agent's browser (a Chrome profile of its own, apart from the owner's)" },
      run: { do: "browser.signin", args: { site: "mail.google.com" } }, check: { type: "browser", site: "mail.google.com" } });
    expect(sites[0].hint.en).toContain("quit the window");
    expect(sites[0].hint.fr).toContain("quitter la fenêtre");
    // Another browser (the owner's own Chrome, turned on): by hand, the owner's word proving it.
    const own = chartToQuests({ ...c, needs: { ...c.needs, browser: { sites: ["mail.google.com"], accept: ["owner-chrome"] } } } as Chart,
      { host: mac, setup: { owner: { mind: "claude", channel: "telegram", browser: "owner-chrome" } } }).quests[0].steps as any[];
    const mine = own.find(s => s.id === "signin-need-browser-site-1");
    expect(mine).toMatchObject({ kind: "manual", human: "external" });
    expect(mine.run).toBeUndefined();
    expect(mine.hint.en).toContain("no check can see the session");
    expect(steps[0].hint.en).toContain("- Browsing with a dedicated browser, signed in to mail.google.com and my.remarkable.com");
    expect(steps[0].hint.en).toContain("2 sign-ins");
    // The part's "need:browser" is met by the order of the steps: nothing is left in its requires.
    const x = expandChart({ ...c, parts: [{ ...c.parts![0], requires: ["need:browser"] }] } as Chart, bind(c, {}, mac));
    expect(x.parts!.find(p => p.id === c.parts![0].id)!.requires).toEqual([]);
    // Hosted: the same sites, in the live view of the server's browser.
    const h = chartToQuests(c, { host: hosted }).quests[0].steps as any[];
    expect(h.find(s => s.id === "signin-need-browser-site-1").title.en).toMatch(/shown live in a window of the app/);
  });
  it("the sites are online services with data browsing, whichever browser: never local", () => {
    const c = { ...load("examples/chart-agent/teaser-editor"), needs: { mind: {}, browser: { sites: ["mail.google.com"] } } };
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
    schema: "alta.chart/engine", id: "thinker", version: "0.1.0", kind: "agent", title: { en: "Thinker", fr: "Penseur" }, needs,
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
  it("already connected: the bind is still there, its proof says when it is done; the sign-in only where its proof is carried", () => {
    const b = bind(chart(), { owner: { mind: "claude" } });
    const ids = (carries: (p: string) => boolean) => (chartToQuests(chart(), { bindings: b, carries }).quests[0].steps as any[]).map(s => s.id);
    expect(ids(() => false)).toContain("part-bind-need-mind");
    expect(ids(() => false)).not.toContain("signin-need-claude");
    // The chart that carries the provider's alive proof keeps its sign-in as a step (done while it holds): a todo of
    // that proof names it (alta.system/1 §6).
    expect(ids(() => true)).toContain("signin-need-claude");
  });
  it("local: the same bind with no sign-in, proven by model { mind: local }; an unmet or left-out need: none", () => {
    const local = expandChart(chart(), bind(chart(), { owner: { mind: "local" } }, big), { runtime: "openclaw" });
    expect(local.parts!.map(p => p.id)).toEqual(["bind-need-mind", "agent"]);
    expect(local.parts![0]).toMatchObject({ do: "runtime.bind", args: { kind: "mind", provider: "need:mind" }, proof: [{ type: "model", mind: "local" }], title: { en: "Connect OpenClaw to a model on this machine" } });
    expect(local.parts![0].requires).toBeUndefined();
    expect(local.parts![1].requires).toEqual(["bind-need-mind"]);
    const online = { mind: { optional: true, accept: ["claude"] } };
    const none = expandChart(chart(online), bind(chart(online), { localOnly: true }, REF_HOSTS.local));
    expect(none.parts!.map(p => p.id)).toEqual(["agent"]);
  });
  it("a new provider changes the bind's proof: the step is to do again, whatever was proven before", () => {
    const steps = (mind: string) => chartToQuests(chart(), { bindings: bind(chart(), { picked: { mind } }, big), runtime: "openclaw" }).quests[0].steps as any[];
    const check = (mind: string) => steps(mind).find(s => s.id === "part-bind-need-mind").check;
    expect(check("claude")).toEqual({ type: "model", mind: "claude" });
    expect(check("local")).toEqual({ type: "model", mind: "local" });
    expect(check("codex")).toEqual({ type: "model", mind: "codex" });
    // One step id on every provider: the game finds the same step, with another proof.
    expect(steps("local").map(s => s.id)).toEqual(steps("claude").map(s => s.id).filter(id => id !== "signin-need-claude"));
  });
  it("one value each: the local mind's disk, Claude's sign-in hosts; the wake quest says the same", () => {
    const local = PROVIDERS.find(p => p.id === "local")!;
    expect(local.resources).toEqual({ memory: "16Gi", disk: "10Gi" });
    const claude = PROVIDERS.find(p => p.id === "claude")!.signins[0];
    expect(claude.args.hosts).toBe("claude.ai,claude.com,platform.claude.com");
    // core.wake renders alta-os (RFC 0003 §4): its steps are the chart's, built from the same provider rows.
    const os = chartAt(join(ROOT, "engine/chart.json")) as Chart;
    // alta-os is the system chart: its mind is the runtime's default (primary), among the minds the engine's install takes.
    const osMinds = (os.needs as { mind: { accept: string[] } }).mind.accept;
    expect(osMinds).toEqual(["claude", "codex", "local"]);
    for (const p of PROVIDERS.filter(p => p.kind === "mind" && p.signins.length && osMinds.includes(p.id))) {
      const steps = chartToQuests(os, { host: REF_HOSTS.local, setup: { picked: { mind: p.id } } }).quests[0].steps;
      const step = (id: string) => steps.find(s => s.id === id)!;
      expect(step("need-mind").choices!.find(c => c.id === "local")!.resources).toEqual(local.resources);
      expect(step(`signin-need-${p.id}`).run).toEqual({ do: p.signins[0].use, args: p.signins[0].args });
      expect(step("part-bind-need-mind").run).toEqual({ do: "runtime.bind", args: { kind: "mind", provider: p.id, primary: true } });
      expect(step("part-bind-need-mind").check).toEqual({ type: "model", mind: p.id, primary: true });
    }
    // The agents part takes the bound channel: never "none" written in a quest.
    const game = JSON.parse(readFileSync(join(ROOT, "content/branches.json"), "utf8"));
    const settle = game.branches.flatMap((b: any) => b.quests).find((q: any) => q.uid === "core.settle");
    expect(settle.steps.every((s: any) => s.run === undefined)).toBe(true);
  });
});

describe("a check argument \"need:<id>\" names the provider that need is bound to", () => {
  const chart = (proof: unknown[], needs: Record<string, unknown> = { mind: {}, channel: {} }) => ({
    schema: "alta.chart/engine", id: "thinker", version: "0.1.0", kind: "module", title: { en: "Thinker", fr: "Penseur" },
    summary: { en: "Thinks.", fr: "Pense." }, needs,
    parts: [{ id: "mind", do: "setup.alta-apply", args: { part: "mind", model: "need:mind" }, requires: ["need:mind"], proof }],
    proofs: { ready: [{ type: "model", mind: "need:mind" }] },
  }) as unknown as Chart;

  it("checkNeedRefs and resolveCheckNeeds: each whole \"need:<id>\" argument, never a need check's own id", () => {
    expect(checkNeedRefs({ type: "model", mind: "need:mind" })).toEqual([{ field: "mind", need: "mind" }]);
    expect(checkNeedRefs({ type: "need", id: "mind" })).toEqual([]);
    expect(checkNeedRefs({ type: "model", mind: "local" })).toEqual([]);
    expect(checkNeedRefs({ type: "config", path: "x", equals: "need:mind is it" })).toEqual([]);
    expect(resolveCheckNeeds({ type: "model", mind: "need:mind" }, () => "local")).toEqual({ type: "model", mind: "local" });
    expect(resolveCheckNeeds({ type: "bin", name: "git" }, () => undefined)).toEqual({ type: "bin", name: "git" });
    // A need with no provider: the check does not apply.
    expect(resolveCheckNeeds({ type: "model", mind: "need:mind" }, () => undefined)).toBeUndefined();
  });

  it("expandChart resolves the parts' and the ready proofs from the bindings", () => {
    const c = chart([{ type: "part", id: "mind" }, { type: "model", mind: "need:mind" }]);
    for (const mind of ["claude", "codex", "local"]) {
      const x = expandChart(c, bind(c, { picked: { mind } }, big));
      expect(x.parts!.find(p => p.id === "mind")!.proof).toEqual([{ type: "part", id: "mind" }, { type: "model", mind }]);
      expect(x.proofs!.ready).toEqual([{ type: "model", mind }]);
    }
  });

  it("a part's step: its first proof and each proof that names a need (all { of }), so a new provider reopens it", () => {
    const c = chart([{ type: "part", id: "mind" }, { type: "model", mind: "need:mind" }]);
    const part = (mind: string) => (chartToQuests(c, { bindings: bind(c, { picked: { mind } }, big) }).quests[0].steps as any[]).find(s => s.id === "part-mind");
    expect(part("claude").check).toEqual({ type: "all", of: [{ type: "part", id: "mind" }, { type: "model", mind: "claude" }] });
    expect(part("local").check).toEqual({ type: "all", of: [{ type: "part", id: "mind" }, { type: "model", mind: "local" }] });
    // Other proofs that name no need stay out of the step (its first proof says the part ran).
    const more = chart([{ type: "part", id: "mind" }, { type: "bin", name: "git" }, { type: "model", mind: "need:mind" }]);
    expect((chartToQuests(more, { bindings: bind(more, { picked: { mind: "codex" } }, big) }).quests[0].steps as any[]).find(s => s.id === "part-mind").check)
      .toEqual({ type: "all", of: [{ type: "part", id: "mind" }, { type: "model", mind: "codex" }] });
    // One proof: the step's check is that proof.
    const one = chart([{ type: "model", mind: "need:mind" }]);
    expect((chartToQuests(one, { bindings: bind(one, { picked: { mind: "local" } }, big) }).quests[0].steps as any[]).find(s => s.id === "part-mind").check).toEqual({ type: "model", mind: "local" });
  });

  it("a declared all: its checks bound one by one, and the step's list never nested", () => {
    // The first proof is an all: its checks join the step's one list, with the proof that names the need.
    const c = chart([{ type: "all", of: [{ type: "part", id: "mind" }, { type: "bin", name: "git" }] }, { type: "model", mind: "need:mind" }]);
    expect((chartToQuests(c, { bindings: bind(c, { picked: { mind: "local" } }, big) }).quests[0].steps as any[]).find(s => s.id === "part-mind").check)
      .toEqual({ type: "all", of: [{ type: "part", id: "mind" }, { type: "bin", name: "git" }, { type: "model", mind: "local" }] });
    // An all whose check names a need: bound like any proof; it counts as a proof that names a need.
    const inner = chart([{ type: "part", id: "mind" }, { type: "bin", name: "git" }, { type: "all", of: [{ type: "bin", name: "ollama" }, { type: "model", mind: "need:mind" }] }]);
    expect((chartToQuests(inner, { bindings: bind(inner, { picked: { mind: "codex" } }, big) }).quests[0].steps as any[]).find(s => s.id === "part-mind").check)
      .toEqual({ type: "all", of: [{ type: "part", id: "mind" }, { type: "bin", name: "ollama" }, { type: "model", mind: "codex" }] });
    expect(checkNeedRefs({ type: "all", of: [{ type: "bin", name: "x" }, { type: "model", mind: "need:mind" }] })).toEqual([{ field: "of[1].mind", need: "mind" }]);
    expect(resolveCheckNeeds({ type: "all", of: [{ type: "model", mind: "need:mind" }] }, () => "local")).toEqual({ type: "all", of: [{ type: "model", mind: "local" }] });
    expect(resolveCheckNeeds({ type: "all", of: [{ type: "model", mind: "need:mind" }] }, () => undefined)).toBeUndefined();
  });

  it("the standard all: 1 to 16 checks the server reads, never nested", () => {
    expect(checkProblems("c", { type: "all", of: [{ type: "part", id: "mind" }, { type: "model", mind: "local" }] })).toEqual([]);
    expect(checkProblems("c", { type: "all", of: [{ type: "part", id: "mind" }] })).toEqual([]);
    expect(checkProblems("c", { type: "all", of: [] }).join()).toMatch(/1 to 16 checks/);
    expect(checkProblems("c", { type: "all", of: Array.from({ length: 17 }, () => ({ type: "bin", name: "git" })) }).join()).toMatch(/1 to 16 checks/);
    expect(checkProblems("c", { type: "all", of: [{ type: "all", of: [{ type: "bin", name: "git" }] }] }).join()).toMatch(/no all in of/);
    expect(checkProblems("c", { type: "all", of: [{ type: "answer", key: "answers.x" }, { type: "bin", name: "git" }] }).join()).toMatch(/server reads/);
    expect(checkProblems("c", { type: "all", of: [{ type: "bin" }] }).join()).toMatch(/c\.of\[0\]: bin check/);
  });

  it("lint: a need of the chart whose every provider the argument takes; an all a chart writes", () => {
    const ours = ["chart.ref-unknown", "chart.need-kind", "chart.proof-check", "check.type", "check.all", "check.bin"];
    const rules = (proof: unknown[]) => chartProblems(chart(proof)).filter(p => p.level !== "warning" && ours.includes(p.rule)).map(p => p.rule);
    expect(rules([{ type: "part", id: "mind" }, { type: "model", mind: "need:mind" }])).toEqual([]);
    expect(rules([{ type: "model", mind: "need:brain" }])).toContain("chart.ref-unknown");
    expect(rules([{ type: "model", mind: "need:channel" }])).toContain("chart.need-kind");
    expect(rules([{ type: "all", of: [{ type: "part", id: "mind" }, { type: "model", mind: "need:mind" }] }])).toEqual([]);
    expect(rules([{ type: "all", of: [] }])).toEqual(["check.all"]);
    expect(rules([{ type: "all", of: [{ type: "all", of: [{ type: "bin", name: "git" }] }] }])).toEqual(["check.all"]);
    expect(rules([{ type: "all", of: [{ type: "model", mind: "need:channel" }] }])).toContain("chart.need-kind");
    expect(rules([{ type: "all", of: [{ type: "model", mind: "need:brain" }] }])).toContain("chart.ref-unknown");
    expect(rules([{ type: "all", of: [{ type: "answer", key: "answers.x" }] }])).toContain("chart.proof-check");
  });

  it("alta-os: the part mind is proven by its marker and by the runtime thinking with the bound mind", () => {
    const os = chartAt(join(ROOT, "engine/chart.json")) as Chart;
    expect(chartProblems(os).filter(p => p.level !== "warning")).toEqual([]);
    const check = (mind: string) => (chartToQuests(os, { host: REF_HOSTS.local, setup: { picked: { mind } } }).quests[0].steps as any[]).find(s => s.id === "part-mind").check;
    expect(check("claude")).toEqual({ type: "all", of: [{ type: "part", id: "mind", inputs: { model: "claude" } }, { type: "model", mind: "claude", primary: true }] });
    expect(check("local")).toEqual({ type: "all", of: [{ type: "part", id: "mind", inputs: { model: "local" } }, { type: "model", mind: "local", primary: true }] });
  });
});

describe("part { id, inputs }: a part applied with the needs its arguments name", () => {
  const chart = (args: Record<string, unknown>, proof: unknown[], needs: Record<string, unknown> = { mind: {}, channel: {} }) => ({
    schema: "alta.chart/engine", id: "teamer", version: "0.1.0", kind: "module", title: { en: "Teamer", fr: "Equipe" },
    summary: { en: "Builds a team.", fr: "Monte une equipe." }, needs,
    parts: [{ id: "agents", do: "setup.alta-apply", args: { part: "agents", ...args }, proof }],
    proofs: { ready: [{ type: "part", id: "agents" }] },
  }) as unknown as Chart;
  const ours = ["chart.part-inputs", "chart.part-inputs-missing", "chart.part-inputs-unused", "chart.ref-unknown", "check.part"];
  const rules = (c: Chart) => chartProblems(c).filter(p => p.level !== "warning" && ours.includes(p.rule)).map(p => p.rule);

  it("refs and binding: the inputs name their needs, bound to the provider like any \"need:<id>\" argument", () => {
    expect(checkNeedRefs({ type: "part", id: "agents", inputs: { channel: "need:channel" } })).toEqual([{ field: "inputs.channel", need: "channel" }]);
    expect(resolveCheckNeeds({ type: "part", id: "agents", inputs: { channel: "need:channel" } }, () => "inbox")).toEqual({ type: "part", id: "agents", inputs: { channel: "inbox" } });
    const c = chart({ channel: "need:channel" }, [{ type: "part", id: "agents", inputs: { channel: "need:channel" } }]);
    const step = (channel: string) => (chartToQuests(c, { bindings: bind(c, { picked: { channel } }, big) }).quests[0].steps as any[]).find(s => s.id === "part-agents").check;
    expect(step("inbox")).toEqual({ type: "part", id: "agents", inputs: { channel: "inbox" } });
    expect(step("telegram")).toEqual({ type: "part", id: "agents", inputs: { channel: "telegram" } });
  });

  it("the standard: inputs are model or channel, a word or need:<id>", () => {
    expect(checkProblems("c", { type: "part", id: "agents", inputs: { channel: "none" } })).toEqual([]);
    expect(checkProblems("c", { type: "part", id: "agents", inputs: { channel: "need:channel" } })).toEqual([]);
    expect(checkProblems("c", { type: "part", id: "agents", inputs: { slug: "x" } }).join()).toMatch(/part check takes inputs/);
    expect(checkProblems("c", { type: "part", id: "agents", inputs: {} }).join()).toMatch(/part check takes inputs/);
    expect(checkProblems("c", { type: "part", id: "agents", inputs: { channel: 3 } }).join()).toMatch(/part check takes inputs/);
  });

  it("lint, both ways: every need the part is applied with is an input, every input a need it is applied with", () => {
    expect(rules(chart({ channel: "need:channel" }, [{ type: "part", id: "agents", inputs: { channel: "need:channel" } }]))).toEqual([]);
    // A need the part is applied with, missing from inputs (the old form included).
    expect(rules(chart({ channel: "need:channel" }, [{ type: "part", id: "agents" }]))).toEqual(["chart.part-inputs-missing"]);
    expect(rules(chart({ channel: "need:channel", model: "need:mind" }, [{ type: "part", id: "agents", inputs: { channel: "need:channel" } }]))).toEqual(["chart.part-inputs-missing"]);
    // An input whose need no argument passes.
    expect(rules(chart({}, [{ type: "part", id: "agents", inputs: { channel: "need:channel" } }]))).toEqual(["chart.part-inputs-unused"]);
    // Under another name than the argument that passes it; a literal word in a chart's inputs.
    expect(rules(chart({ channel: "need:channel" }, [{ type: "part", id: "agents", inputs: { model: "need:channel" } }]))).toContain("chart.part-inputs");
    expect(rules(chart({ channel: "need:channel" }, [{ type: "part", id: "agents", inputs: { channel: "none" } }]))).toContain("chart.part-inputs");
    // An unknown need; an input that is not one of the part's (check.part).
    expect(rules(chart({ channel: "need:brain" }, [{ type: "part", id: "agents", inputs: { channel: "need:brain" } }]))).toContain("chart.ref-unknown");
    expect(rules(chart({ slug: "need:channel" }, [{ type: "part", id: "agents", inputs: { slug: "need:channel" } }]))).toContain("check.part");
    // Inside an all, the same; outside a part's own proof, never.
    expect(rules(chart({ channel: "need:channel" }, [{ type: "all", of: [{ type: "part", id: "agents", inputs: { channel: "need:channel" } }, { type: "bin", name: "git" }] }]))).toEqual([]);
    const ready = { ...chart({}, [{ type: "part", id: "agents" }]), proofs: { ready: [{ type: "part", id: "agents", inputs: { channel: "need:channel" } }] } } as unknown as Chart;
    expect(rules(ready)).toContain("chart.part-inputs");
  });

  it("alta-os: the agents and mind parts name what they are applied with", () => {
    const os = chartAt(join(ROOT, "engine/chart.json")) as Chart;
    const agents = (channel: string) => (chartToQuests(os, { host: REF_HOSTS.local, setup: { picked: { mind: "claude", channel } } }).quests[0].steps as any[]).find(s => s.id === "part-agents")?.check.of[0];
    expect(agents("inbox")).toEqual({ type: "part", id: "agents", inputs: { channel: "inbox" } });
    expect(agents("telegram")).toEqual({ type: "part", id: "agents", inputs: { channel: "telegram" } });
  });
});

describe("a need kept apart from another one (RFC 0079)", () => {
  const two = (second: object = {}) => ({ needs: { mind: {}, "mind-second": { optional: true, apart: "mind", ...second } } });
  const setup = (picked?: Record<string, string>) => ({ connected: ["claude", "codex"], owner: { mind: "claude" }, ...(picked ? { picked } : {}) });
  it("optional: left out with no pick, whatever is connected; its candidates never hold the other's provider", () => {
    const b = bind(two() as never, setup(), big);
    expect(b.mind).toMatchObject({ provider: "claude", status: "bound" });
    expect(b["mind-second"]).toMatchObject({ status: "skip", rule: 2 });
    expect(b["mind-second"].candidates).toContain("codex");
    expect(b["mind-second"].candidates).not.toContain("claude");
    expect(bindingIds(b)).toEqual({ mind: "claude" });
    // Without `apart`, the same need is bound by itself: the defect.
    expect(bind({ needs: { mind: {}, "mind-second": { optional: true } } } as never, setup(), big)["mind-second"].status).not.toBe("skip");
  });
  it("picked: bound to the pick; the other's provider cannot be picked; the candidates follow the first need", () => {
    expect(bind(two() as never, setup({ "mind-second": "codex" }), big)["mind-second"]).toMatchObject({ provider: "codex", status: "bound", rule: 0 });
    expect(bind(two() as never, setup({ "mind-second": "claude" }), big)["mind-second"]).toMatchObject({ status: "skip" });
    const swapped = bind(two() as never, setup({ mind: "codex" }), big);
    expect(swapped.mind.provider).toBe("codex");
    expect(swapped["mind-second"].candidates).toContain("claude");
    expect(swapped["mind-second"].candidates).not.toContain("codex");
    expect(bind(two() as never, setup({ "mind-second": "none" }), big)["mind-second"]).toMatchObject({ status: "skip", rule: 0 });
  });
  it("not optional: decided by the rules among the others", () => {
    const b = bind({ needs: { mind: {}, "mind-second": { apart: "mind" } } } as never, setup(), big);
    expect(b["mind-second"].provider).toBeDefined();
    expect(b["mind-second"].provider).not.toBe(b.mind.provider);
  });
  it("lint: another need of the chart, of the same kind, kept apart from none", () => {
    const c = (needs: unknown) => { const x = brief(); x.needs = { ...x.needs, ...(needs as object) }; return x; };
    expect(errors(c({ "mind-second": { optional: true, apart: "mind" } }))).not.toContain("chart.need-apart");
    expect(errors(c({ "mind-second": { optional: true, apart: "mind-second" } }))).toContain("chart.need-apart");
    expect(errors(c({ "mind-second": { optional: true, apart: "nope" } }))).toContain("chart.need-apart");
    expect(errors(c({ "mind-second": { optional: true, apart: "channel" } }))).toContain("chart.need-apart");
    expect(errors(c({ "mind-second": { optional: true, apart: "mind" }, "mind-third": { optional: true, apart: "mind-second" } }))).toContain("chart.need-apart");
    expect(errors(c({ "mind-second": { optional: true }, "mind-third": { apart: "mind-second" } }))).toContain("chart.need-apart");
  });
});

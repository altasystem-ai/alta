// The generated steps of a chart's install (RFC 0003 §2, §3, §10a; docs/standards/alta-chart-extensions-0.2.md §15): the need
// and value steps, the install order (each part preceded by what it waits for), a part's `host`, and alta-os on a Mac
// and on the hosted reference hosts. Pure: no disk but the charts of this repository.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chartProblems, partOrder, type Chart } from "../core/charts/chart";
import { needStep, valueStep } from "../core/charts/plan";
import { chartToQuests } from "../core/quests/from-chart";
import { bind, needsOf, ownerAnswer, ownerFromAnswers } from "../core/charts/needs";
import { expandChart } from "../core/charts/bindings";
import { answerProblems, prefilled } from "../core/charts/values";
import { checkFragment, checkProblems } from "../core/quests/standard";
import { REF_HOSTS, type Host } from "../core/platform/platform";
import { readJson } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const json = (p: string) => readJson(join(ROOT, p));
const os = (): Chart => json("engine/chart.json");
const game0 = json("content/branches.json");
const BIG: Host = { ...REF_HOSTS.local, machine: { cores: 12, memory: 64 * 2 ** 30, disk: 500 * 2 ** 30 } as never };
const ids = (c: Chart, o: Parameters<typeof chartToQuests>[1] = {}) => (chartToQuests(c, o).quests[0].steps as any[]).map(s => s.id);
const step = (c: Chart, id: string, o: Parameters<typeof chartToQuests>[1] = {}) => (chartToQuests(c, o).quests[0].steps as any[]).find(s => s.id === id);
const HAVE_RUNTIME = { "runtime-openclaw": "0.1.0" };

// The order of RFC 0003 §3 for alta-os, as the RFC writes it: the main agent's name right after the part mind
// (`value-name`, `part-main`); the owner's name before `part-agents`, then the short name made from it (RFC 0018).
const RFC_ORDER = ["consent", "value-agent", "part-base", "part-machine", "need-mind", "signin-need-claude", "part-bind-need-mind", "part-mind", "value-name", "part-main",
  "value-apps", "value-remote", "part-tools", "need-embeddings", "need-rerank", "need-database", "value-memory", "part-memory", "need-channel", "value-display-name", "value-slug", "part-agents", "part-map", "part-modules", "need-alert", "value-language", "value-timezone", "ready-1", "ready-2", "ready-3"];
const expected = (c: Chart, drop: string[] = []) => {
  return RFC_ORDER.filter(id => !drop.includes(id) && (id.startsWith("value-") ? Object.hasOwn(c.values ?? {}, id.slice(6)) : id === "part-main" ? !!(c as any).main : true));
};

describe("alta-os: the generated install of RFC 0003", () => {
  it("the chart: Linux and hosted ok, base local only, mind waits for its need, ready proves the mind, the channel prefers the local inbox", () => {
    const c = os();
    expect(chartProblems(c).filter(p => p.level !== "warning")).toEqual([]);
    expect(chartProblems(c).filter(p => p.level === "warning").map(p => `${p.field} ${p.rule}`)).toEqual(["parts[0].do chart.part-os"]);
    expect(c.support.platforms.map(p => p.os)).toEqual(["macos", "linux"]);
    expect(c.support.hosted).toBe("ok");
    expect(c.parts.find(p => p.id === "base")!.host).toBe("local");
    expect(c.parts.find(p => p.id === "mind")!.requires).toEqual(["machine", "hermes", "need:mind"]);
    expect(c.proofs.ready).toContainEqual({ type: "part", id: "mind" });
    expect((c.needs as any).channel).toEqual({ accept: ["inbox", "telegram", "whatsapp", "slack", "discord"], prefer: ["inbox"] });
  });

  it("a Mac with nothing connected: the exact ordered ids", () => {
    expect(ids(os(), { host: REF_HOSTS.local, installed: HAVE_RUNTIME })).toEqual(expected(os()));
  });

  it("the main agent's name: value-name right before part-main, right after part-mind, on the Mac and on the hosted host", () => {
    const tail = ["value-language", "value-timezone", "ready-1", "ready-2", "ready-3"];
    const mid = ["part-machine", "need-mind", "signin-need-claude", "part-bind-need-mind", "part-mind", "value-name", "part-main", "value-apps", "value-remote", "part-tools", "need-embeddings", "need-rerank", "need-database", "value-memory", "part-memory",
      "need-channel", "value-display-name", "value-slug", "part-agents", "part-map", "part-modules", "need-alert", ...tail];
    expect(ids(os(), { host: REF_HOSTS.local, installed: HAVE_RUNTIME })).toEqual(["consent", "value-agent", "part-base", ...mid]);
    for (const h of ["hosted-free", "hosted-paid"] as const) expect(ids(os(), { host: REF_HOSTS[h], installed: HAVE_RUNTIME }), h).toEqual(["consent", "value-agent", ...mid]);
  });

  it("a fresh Mac: the runtime chart of the agent chosen is required first (known limit: the part machine writes its release)", () => {
    const got = ids(os(), { host: REF_HOSTS.local });
    expect(got.slice(0, 4)).toEqual(["consent", "value-agent", "requires-runtime-openclaw", "part-base"]);
    expect(got.filter(id => id !== "requires-runtime-openclaw")).toEqual(expected(os()));
  });

  it("Hermes chosen: its own chart is required, its install comes before the mind, no team and no OpenClaw step", () => {
    const o = { host: REF_HOSTS.local, installed: { "runtime-hermes": "0.1.0" }, values: { agent: "hermes" } };
    const got = ids(os(), o);
    expect(ids(os(), { host: REF_HOSTS.local, values: { agent: "hermes" } })).toContain("requires-runtime-hermes");
    expect(got).toEqual(RFC_ORDER.flatMap(id => id === "part-machine" ? [id, "part-hermes"] : id === "part-agents" ? ["part-rules"] : ["part-modules", "need-channel"].includes(id) ? [] : id === "part-map" ? [id, "need-channel"] : [id]));
    expect(step(os(), "part-hermes", o).run).toEqual({ do: "runtime.install", args: { runtime: "hermes" } });
    const x = expandChart(os(), bind(os(), {}, REF_HOSTS.local));
    expect(x.proofs.alive!.filter(a => (a.when as any)?.is?.includes("hermes")).map(a => [a.id, a.repair])).toEqual([
      ["hermes-up", ["restart-hermes"]], ["hermes-instructions", ["restore-instructions"]], ["hermes-link", ["link-hermes"]]]);
  });

  for (const h of ["hosted-free", "hosted-paid"] as const) it(`${h}: everything but base (its image has the base programs)`, () => {
    const got = ids(os(), { host: REF_HOSTS[h], installed: HAVE_RUNTIME });
    expect(got).toEqual(expected(os(), ["part-base"]));
    for (const id of ["consent", "need-mind", "signin-need-claude", "part-bind-need-mind", "part-mind"]) expect(got, id).toContain(id);
  });

  it("the consent's risk names only the parts this host applies: base on a Mac, never on a hosted machine", () => {
    const setupLine = (o: Parameters<typeof chartToQuests>[1]) => {
      const hint = step(os(), "consent", o).hint as { en: string; fr: string };
      return { en: hint.en.split("\n").find(l => l.includes("settings of this machine")), fr: hint.fr.split("\n").find(l => l.includes("réglages de cette machine")) };
    };
    const partsOf = (o: Parameters<typeof chartToQuests>[1]) => ids(os(), o).filter(id => id.startsWith("part-") && !id.startsWith("part-bind-") && id !== "part-main").map(id => id.slice(5));
    for (const host of [REF_HOSTS.local, REF_HOSTS["hosted-free"], REF_HOSTS["hosted-paid"]]) {
      const o = { host, installed: HAVE_RUNTIME };
      const line = setupLine(o), parts = partsOf(o);
      // The same list as the part steps, in their order.
      expect(line.en, host.mode).toBe(`- It changes the settings of this machine (${parts.join(", ")}).`);
      expect(line.fr, host.mode).toBe(`- Il change les réglages de cette machine (${parts.join(", ")}).`);
    }
    expect(setupLine({ host: REF_HOSTS.local, installed: HAVE_RUNTIME }).en).toContain("(base, machine,");
    for (const h of ["hosted-free", "hosted-paid"] as const) expect(setupLine({ host: REF_HOSTS[h], installed: HAVE_RUNTIME }).en, h).not.toMatch(/\bbase\b/);
  });

  it("the player's default mind: answered with no question, the bind still there, its sign-in a step done while it holds", () => {
    const o = { host: REF_HOSTS.local, installed: HAVE_RUNTIME, setup: { owner: { mind: "claude" } } };
    // The system chart carries the provider's alive proof: its sign-in stays in the plan, the step a todo of it names.
    expect(ids(os(), o)).toEqual(expected(os()));
    expect(step(os(), "need-mind", o).hint).toEqual({ en: "Thinks with the Claude subscription · change", fr: "Pense avec l'abonnement Claude · changer" });
  });

  it("a local mind on a big Mac: no sign-in, the same bind into the runtime (proven by model { mind: local }), then the part mind", () => {
    const o = { host: BIG, installed: HAVE_RUNTIME, setup: { picked: { mind: "local" } } };
    expect(ids(os(), o)).toEqual(expected(os(), ["signin-need-claude"]));
    expect(step(os(), "part-bind-need-mind", o).run).toEqual({ do: "runtime.bind", args: { kind: "mind", provider: "local", primary: true } });
    expect(step(os(), "part-bind-need-mind", o).check).toEqual({ type: "model", mind: "local", primary: true });
    expect(step(os(), "part-mind", o).run.args).toEqual({ part: "mind", model: "local" });
    expect(step(os(), "part-mind", o).check).toEqual({ type: "all", of: [{ type: "part", id: "mind", inputs: { model: "local" } }, { type: "model", mind: "local", primary: true }] });
  });

  it("the channel: the local inbox recommended and first, every channel the other choices (RFC 0041); proven by chart { need }", () => {
    const s = step(os(), "need-channel", { host: REF_HOSTS.local });
    expect(s.choices.map((x: any) => x.id)).toEqual(["inbox", "telegram", "whatsapp", "slack", "discord"]);
    expect(s.choices[0].recommended).toBe(true);
    expect(s.check).toEqual({ type: "chart", id: "alta-os", need: "channel" });
  });

  it("the bind into the runtime waits for the part that installs the runtime, then its sign-in", () => {
    const c = os();
    const x = expandChart(c, bind(c, {}, REF_HOSTS.local));
    expect(x.parts.find(p => p.id === "bind-need-mind")!.requires).toEqual(["signin:need-claude", "machine", "hermes"]);
    expect(x.parts.find(p => p.id === "mind")!.requires).toEqual(["machine", "hermes", "bind-need-mind"]);
  });

  it("with the values the engine detects (from) and the slug the part agents reads: value steps in their place, answered ones say change", () => {
    const c = os() as any;
    const { agent, memory, apps, remote } = c.values;
    c.values = {
      agent, memory, apps, remote,
      name: { kind: "text", label: { en: "Its name", fr: "Son nom" }, max: 40 },
      slug: { kind: "text", label: { en: "A short name for the owner", fr: "Un nom court pour le propriétaire" }, pattern: "^[a-z][a-z0-9]{0,31}$", from: ["answers.slug", "values.display-name"] },
      "display-name": { kind: "text", label: { en: "The owner's name", fr: "Le nom du propriétaire" }, max: 80, from: "answers.display_name" },
      language: { kind: "text", label: { en: "Language", fr: "Langue" }, max: 40, from: "answers.language" },
      timezone: { kind: "text", label: { en: "Timezone", fr: "Fuseau horaire" }, pattern: "^(UTC|[A-Za-z_]+(/[A-Za-z0-9_+-]+)+)$", from: "answers.timezone" },
    };
    c.parts.find((p: any) => p.id === "agents").args.slug = "$slug";
    const sources = { answers: { slug: "ana", display_name: "Ana Lima", language: "French", timezone: "Europe/Paris" } };
    const o = { host: REF_HOSTS.local, installed: HAVE_RUNTIME, sources };
    const got = ids(c, o);
    // The whole order of RFC 0003 §3: `value-name` right before `part-main`, `value-slug` right before `part-agents`,
    // the value it can be made from before it.
    expect(got).toEqual(RFC_ORDER.filter(id => id !== "requires-runtime-openclaw"));
    expect(step(c, "value-timezone", o)).toMatchObject({ kind: "action", saves: "values.timezone", check: { type: "chart", id: "alta-os", value: "timezone" },
      hint: { en: "Timezone: Europe/Paris · change", fr: "Fuseau horaire : Europe/Paris · changer" }, inputs: [{ id: "timezone", default: "Europe/Paris", saves: "values.timezone" }] });
    expect(step(c, "part-agents", o).run.args).toMatchObject({ slug: "ana" });
    expect(step(c, "value-name", o).hint).toBeUndefined();
    // The fragment is generated again from the release once the value steps are answered (server/lib/releases.mjs):
    // here with the main agent's name, which no answer prefills.
    expect(checkFragment(chartToQuests(c, { ...o, values: { name: "Nova" } }), game0, { generated: true })).toEqual([]);
    // A detected answer that breaks the value's rules is not used: the step asks.
    expect(prefilled(c.values, { answers: { slug: "Ana Lima" } })).toEqual({ agent: "openclaw", memory: "gbrain", apps: true, remote: false });
  });
  it("a value with a default is answered at the consent, an optional empty one too; only one with neither is asked", () => {
    const values: any = {
      hour: { kind: "text", label: { en: "Hour", fr: "Heure" }, pattern: "^[0-2][0-9]:[0-5][0-9]$", default: "07:30" },
      bad: { kind: "text", label: { en: "Bad", fr: "Mauvais" }, pattern: "^[a-z]+$", default: "NO" },
      note: { kind: "text", label: { en: "Note", fr: "Note" }, required: false, default: "" },
      must: { kind: "text", label: { en: "Must", fr: "Requis" }, default: "" },
      name: { kind: "text", label: { en: "Name", fr: "Nom" } },
      lang: { kind: "text", label: { en: "Language", fr: "Langue" }, from: "answers.language", default: "English" },
    };
    expect(prefilled(values, {})).toEqual({ hour: "07:30", note: "", lang: "English" });
    // What the machine says wins over the default.
    expect(prefilled(values, { answers: { language: "French" } })).toMatchObject({ lang: "French" });
  });
});

describe("the need step says why in the chart's own words", () => {
  // Asked, with nothing connected: an optional need is left out until ticked (rule 2).
  const step = (need: { why?: object; optional?: boolean }) => needStep("x", { need: "mind", kind: "mind", candidates: ["claude", "codex"], optional: !!need.optional, ...(need.optional ? { status: "skip", rule: 2 } : { status: "ask", rule: 6, provider: "claude" }) } as never, true, needsOf({ needs: { mind: need } } as never))!;
  it("its why when it has one; an optional need with none is said optional, never needed", () => {
    const why = { en: "A second AI reads again.", fr: "Une seconde IA relit." };
    expect(step({ why }).hint).toEqual(why);
    expect(step({ why, optional: true }).hint).toEqual(why);
    expect(step({ optional: true }).hint).toEqual({ en: "Optional: the chart works without it.", fr: "Facultatif : le chart fonctionne sans." });
    expect(step({}).hint).toEqual({ en: "It needs a mind to think with.", fr: "Il a besoin d'un esprit pour penser." });
  });
});

describe("the need step, one rule of bind at a time", () => {
  const chart = (need: Record<string, unknown> = {}): Chart => ({ ...json("examples/chart-agent/teaser-editor/chart.json"), needs: { mind: need } });
  const needOf = (c: Chart, setup: object, host: Host = REF_HOSTS.local) => needStep(c.id, bind(c, setup, host).mind)!;
  it("rule 6, nothing connected: asked, the recommended provider first and preselected", () => {
    const s = needOf(chart({ prefer: ["codex"] }), {});
    expect(s.choices!.map(c => c.id)).toEqual(["codex", "claude", "gemini", "antigravity", "local"]);
    expect(s.choices!.filter(c => c.recommended).map(c => c.id)).toEqual(["codex"]);
    expect(s.hint).toEqual({ en: "It needs a mind to think with.", fr: "Il a besoin d'un esprit pour penser." });
    expect(s.choices!.find(c => c.id === "local")!.resources).toEqual({ memory: "16Gi", disk: "10Gi" });
  });
  it("rule 5, another candidate connected: asked, that one preselected", () => {
    const s = needOf(chart(), { connected: ["codex"] });
    expect(s.choices!.map(c => c.id)).toEqual(["codex", "claude", "gemini", "antigravity", "local"]);
    expect(s.choices!.filter(c => c.recommended).map(c => c.id)).toEqual(["codex"]);
  });
  it("rule 4, the player's default: answered, with change", () => {
    const s = needOf(chart(), { owner: { mind: "codex" } });
    expect(s.choices!.some(c => c.recommended)).toBe(false);
    expect(s.hint).toEqual({ en: "Thinks with the ChatGPT subscription · change", fr: "Pense avec l'abonnement ChatGPT · changer" });
  });
  it("rule 3, one candidate: answered, no change", () => {
    const s = needOf(chart({ accept: ["claude"] }), {});
    expect(s.choices!.map(c => c.id)).toEqual(["claude"]);
    expect(s.hint).toEqual({ en: "Thinks with the Claude subscription", fr: "Pense avec l'abonnement Claude" });
  });
  it("rule 0, the player's own pick: answered, with change", () => {
    const s = needOf(chart(), { picked: { mind: "local" } }, BIG);
    expect(s.hint!.en).toBe("Thinks with a model on this machine · change");
    expect(s.check).toEqual({ type: "chart", id: "teaser-editor", need: "mind" });
  });
  it("rule 2, no provider: no step (the chart is greyed); an optional need left out: no step", () => {
    const small: Host = { ...REF_HOSTS.local, machine: { cores: 1, memory: 2 ** 30, disk: 2 ** 30 } as never };
    expect(bind(chart({ accept: ["local"] }), {}, small).mind.status).toBe("unmet");
    expect(needStep("x", bind(chart({ accept: ["local"] }), {}, small).mind)).toBeUndefined();
    expect(needStep("x", bind(chart({ accept: ["local"], optional: true }), {}, small).mind)).toBeUndefined();
  });
  it("the owner profile: a mind is the engine's key model, a channel its key channel, read back the same", () => {
    expect(ownerAnswer("mind", "claude")).toEqual({ model: "claude" });
    expect(ownerAnswer("channel", "inbox")).toEqual({ channel: "none" });
    expect(ownerAnswer("mind", "telegram")).toBeUndefined();
    expect(ownerFromAnswers({ ...ownerAnswer("mind", "local"), ...ownerAnswer("channel", "telegram") })).toEqual({ mind: "local", channel: "telegram" });
    expect(ownerFromAnswers({ model: "codex", default_model: "anthropic/claude-sonnet-4" })).toEqual({ mind: "codex" });
  });
});

describe("the value step", () => {
  const L = (en: string) => ({ en, fr: en });
  it("a choice value is a choice step; a boolean one says yes or no; any other kind is one field with no run", () => {
    expect(valueStep("c", "size", { kind: "choice", label: L("Size"), choices: [{ id: "s", label: L("S") }, { id: "l", label: L("L"), recommended: true }] }))
      .toMatchObject({ id: "value-size", kind: "choice", saves: "values.size", choices: [{ id: "s" }, { id: "l", recommended: true }], check: { type: "chart", id: "c", value: "size" } });
    expect(valueStep("c", "on", { kind: "boolean", label: L("On") }).choices!.map(c => [c.id, c.label])).toEqual([["true", { en: "Yes", fr: "Oui" }], ["false", { en: "No", fr: "Non" }]]);
    // Answered, or with a default: that answer first; answered, none is recommended.
    const ids = (s: any) => s.choices.map((c: any) => [c.id, !!c.recommended]);
    const size = { kind: "choice", label: L("Size"), choices: [{ id: "s", label: L("S"), recommended: true }, { id: "l", label: L("L") }] } as any;
    expect(ids(valueStep("c", "size", size, "l"))).toEqual([["l", false], ["s", false]]);
    expect(ids(valueStep("c", "size", { ...size, default: "s" }))).toEqual([["s", true], ["l", false]]);
    expect(ids(valueStep("c", "on", { kind: "boolean", label: L("On"), default: false } as any))).toEqual([["false", false], ["true", false]]);
    expect(ids(valueStep("c", "on", { kind: "boolean", label: L("On"), default: false } as any, true))).toEqual([["true", false], ["false", false]]);
    const t = valueStep("c", "hour", { kind: "text", label: L("At what time?"), hint: L("HH:MM"), default: "07:30", pattern: "^[0-9:]{5}$" }) as any;
    expect(t).toMatchObject({ kind: "action", title: L("At what time?"), hint: L("HH:MM"), inputs: [{ id: "hour", kind: "text", pattern: "^[0-9:]{5}$", default: "07:30", saves: "values.hour" }] });
    expect(t.run).toBeUndefined();
    expect(valueStep("c", "size", { kind: "choice", label: L("Size"), choices: [{ id: "l", label: { en: "Large", fr: "Grand" } }] }, "l").hint).toEqual({ en: "Size: Large · change", fr: "Size : Grand · changer" });
  });
  it("an answer is checked by the value's rules; a boolean arrives as true or false", () => {
    const values = { hour: { kind: "text", label: L("h"), pattern: "^[0-9]{2}:[0-9]{2}$" }, on: { kind: "boolean", label: L("o") } } as any;
    expect(answerProblems(values, "hour", "7h")).toHaveLength(1);
    expect(answerProblems(values, "hour", "07:00")).toEqual([]);
    expect(answerProblems(values, "on", "true")).toEqual([]);
    expect(answerProblems(values, "nope", "x")).toEqual(["nope: not a value of this chart"]);
  });
  it("saves values.<id>: only in a fragment the game generates, never in a file", () => {
    const f = chartToQuests(json("examples/chart-agent/teaser-editor/chart.json"));
    expect(checkFragment(f, game0, { generated: true })).toEqual([]);
    expect(checkFragment(f, game0).some(x => /saves values\.<id> is only on a step generated/.test(x))).toBe(true);
  });
});

describe("a part's host", () => {
  const base = (): Chart => {
    const c = json("examples/chart-agent/teaser-editor/chart.json");
    c.parts = [{ id: "watch-only-here", do: "automation.enable", args: { key: "teaser-editor-watch" }, host: "local", undo: "auto", proof: [{ type: "automation", key: "teaser-editor-watch" }] },
      ...c.parts.map((p: any) => p.id === "auto-watch" ? { ...p, requires: ["agent-editor", "watch-only-here"] } : p)];
    return c;
  };
  it("a part not on this host is left out and counts as done for requires; with no host known, its step says where it exists", () => {
    const c = base();
    expect(partOrder(c, {}, REF_HOSTS["hosted-free"]).map(p => p.id)).toEqual(["agent-editor", "auto-watch"]);
    expect(partOrder(c, {}, REF_HOSTS.local).map(p => p.id)).toEqual(["watch-only-here", "agent-editor", "auto-watch"]);
    expect(step(c, "part-watch-only-here")).toMatchObject({ host: "local" });
    expect(step(c, "part-watch-only-here", { host: REF_HOSTS.local }).host).toBeUndefined();
  });
  it("lint: chart.part-host for a host that is not one, or that the chart does not run on", () => {
    const rules = (c: Chart) => chartProblems(c).filter(p => p.rule === "chart.part-host").map(p => p.field);
    expect(rules(base())).toEqual([]);
    const bad = base(); (bad.parts[0] as any).host = "cloud";
    expect(rules(bad)).toEqual(["parts[0].host"]);
    const nowhere = base(); (nowhere.parts[0] as any).host = "hosted"; (nowhere as any).support = { platforms: [{ os: "macos" }] };
    expect(rules(nowhere)).toEqual(["parts[0].host"]);
  });
  it("lint: an executor that runs on some of the chart's systems is a warning (left out there), on none an error; a local part need not run hosted", () => {
    const c = base();
    c.parts[0] = { id: "base", do: "setup.base", host: "local", undo: "none", proof: [{ type: "bin", name: "git" }] } as any;
    (c as any).capabilities = [...new Set([...(c as any).capabilities, "setup"])];
    const p = chartProblems(c).filter(x => x.rule === "chart.part-os");
    expect(p.map(x => [x.level ?? "error", x.msg])).toEqual([["warning", "setup.base does not run on linux: the part is left out there"]]);
    delete (c.parts[0] as any).host;
    (c as any).support = { ...(c as any).support, hosted: "ok" };
    expect(chartProblems(c).filter(x => x.rule === "chart.part-os" && !x.level).map(x => x.msg)).toEqual([expect.stringMatching(/cannot run hosted/)]);
    (c as any).support = { platforms: [{ os: "linux" }] };
    expect(chartProblems(c).filter(x => x.rule === "chart.part-os" && !x.level).map(x => x.msg)).toContain("setup.base does not run on linux");
  });
  it("lint: a sign-in that runs on some of the chart's systems is a warning, none when it is optional; on none, an error either way", () => {
    const c = base() as any;
    c.support = { platforms: [{ os: "macos" }, { os: "linux" }] };
    const signin = { use: "connector.connect", args: { id: "google" }, proof: { type: "account", service: "google" }, why: { en: "Reads the calendar.", fr: "Lit l'agenda." } };
    const of = (optional: boolean) => { c.signins = { google: { ...signin, ...(optional ? { optional } : {}) } }; return chartProblems(c).filter(x => x.rule === "chart.part-os" && x.field === "signins.google.use").map(x => x.level ?? "error"); };
    expect(of(false)).toEqual(["warning"]);
    expect(of(true)).toEqual([]);
    c.support = { platforms: [{ os: "linux" }] };
    expect(of(true)).toEqual(["error"]);
  });
});

describe("the check chart { id, value | need }", () => {
  it("one of value and need, an id of the chart, never with version", () => {
    expect(checkProblems("s", { type: "chart", id: "alta-os", value: "name" } as any)).toEqual([]);
    expect(checkProblems("s", { type: "chart", id: "alta-os", need: "mind" } as any)).toEqual([]);
    for (const k of [{ value: "name", need: "mind" }, { value: "name", version: ">=0.1.0" }, { need: "Mind" }]) expect(checkProblems("s", { type: "chart", id: "alta-os", ...k } as any), JSON.stringify(k)).toHaveLength(1);
  });
  it("a proof of the chart itself names one of its values or needs (check.chart)", () => {
    const c = json("examples/chart-agent/teaser-editor/chart.json");
    c.proofs.ready.push({ type: "chart", id: "teaser-editor", value: "nope" }, { type: "chart", id: "teaser-editor", need: "channel" }, { type: "chart", id: "teaser-editor", value: "rushes" });
    expect(chartProblems(c).filter(p => p.rule === "check.chart").map(p => p.msg)).toEqual(["nope is not a value of this chart", "channel is not a need of this chart"]);
  });
});

describe("a chart's own sign-ins: what they connect, asked at their step", () => {
  it("Google asks its address at the sign-in, not as a value; reMarkable is paired before it installs", () => {
    const o = { host: REF_HOSTS.local, installed: { "runtime-openclaw": "0.1.0", "alta-os": "0.5.0" } };
    const g = json("modules/google/chart.json") as Chart;
    expect(chartProblems(g).filter(x => /error/.test(String(x)))).toEqual([]);
    expect(ids(g, o)).toEqual(["consent", "part-install", "signin-google", "ready-1"]);
    expect(step(g, "signin-google", o)).toMatchObject({ title: { en: "Connect the Google account", fr: "Brancher le compte Google" },
      inputs: [{ id: "email", kind: "email" }], run: { do: "connector.connect", args: { id: "google", email: { input: "email" } } }, check: { type: "account", service: "google" } });
    const r = json("modules/remarkable/chart.json") as Chart;
    expect(ids(r, o)).toEqual(["consent", "signin-remarkable", "part-install", "ready-1"]);
    // The sign-in's own flow (page-code): the page shows reMarkable's page and asks the code there, nothing before.
    const rs = step(r, "signin-remarkable", o);
    expect(rs).toMatchObject({ title: { en: "Connect reMarkable", fr: "Brancher reMarkable" },
      run: { do: "signin.cli", args: { tool: "rmapi", flow: "page-code", hosts: "my.remarkable.com" } }, check: { type: "signin", tool: "rmapi" } });
    expect(rs.inputs ?? []).toEqual([]);
  });
  it("a service added to the Google connection (Search Console) asks the address as optional: the account already there is used", () => {
    const o = { host: REF_HOSTS.local, installed: { "runtime-openclaw": "0.1.0", "alta-os": "0.5.0", "google": "0.2.0" } };
    const m = json("modules/marketing-machine/chart.json") as Chart;
    expect(chartProblems(m).filter(x => /error/.test(String(x)))).toEqual([]);
    expect(step(m, "signin-search-console", o)).toMatchObject({
      title: { en: "Allow Search Console and Analytics on the Google account", fr: "Autoriser la Search Console et Analytics sur le compte Google" }, optional: true,
      inputs: [{ id: "email", kind: "email", required: false }],
      run: { do: "connector.connect", args: { id: "google", services: "search-console-analytics", email: { input: "email" } } },
      check: { type: "account", service: "google", scope: "search_console" } });
  });
});

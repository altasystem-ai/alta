// The computed risk level of a chart (core/charts/risk.ts): one test per rule, the levels of Alta's example charts,
// and the consent step that shows the level and its reasons in English and French.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { riskOf, RISK_RULES, RISK_WORDS, type RiskRuleId } from "../core/charts/risk";
import { chartToQuests } from "../core/quests/from-chart";
import type { Chart } from "../core/charts/chart";
import { readJson } from "./helpers/charts";

const ROOT = join(__dirname, "..");
const read = (p: string) => readJson(join(ROOT, p)) as Chart;
/** A bare agent chart that asks for nothing. */
const base = (more: Record<string, unknown> = {}) => ({
  schema: "alta.chart/engine", id: "probe", version: "0.1.0", kind: "agent", capabilities: [], parts: [], proofs: { ready: [] },
  agents: [{ id: "a", name: { en: "A", fr: "A" }, files: [], model: { id: "ollama/x" }, permissions: { tools: { allow: [], deny: [] } } }],
  ...more,
}) as never;
const agentWith = (perm: Record<string, unknown>, extra: Record<string, unknown> = {}, chart: Record<string, unknown> = {}) => base({ agents: [{ id: "a", name: { en: "A", fr: "A" }, files: [], model: { id: "ollama/x" }, permissions: { tools: { allow: [], deny: [] }, ...perm }, ...extra }], ...chart });
const rules = (c: never) => riskOf(c).reasons.map(r => r.rule);

describe("riskOf: one rule at a time", () => {
  it("risk.repair-grant says what is repaired without asking and what stays asked, in words, en and fr", () => {
    const r = riskOf(base({ capabilities: ["setup"], repairs: [
      { id: "restart", kind: "service.restart", args: { id: "ollama" } },
      { id: "rerun", kind: "automation.rerun", args: { key: "daily" } },
    ] })).reasons.find(x => x.rule === "risk.repair-grant")!;
    expect(r.en).toBe("Some repairs run without asking, then are reported (Restart Ollama). The others are always asked (Run daily again).");
    expect(r.fr).toBe("Certaines réparations tournent sans demander, puis sont signalées (Relancer Ollama). Les autres sont toujours demandées (Refaire tourner daily).");
    expect(r.en).not.toMatch(/if you allow|you/i);
    const only = riskOf(base({ capabilities: ["setup"], repairs: [{ id: "restart", kind: "service.restart", args: { id: "ollama" } }] })).reasons.find(x => x.rule === "risk.repair-grant")!;
    expect(only.en).toBe("Some repairs run without asking, then are reported (Restart Ollama).");
  });
  it("nothing asked: low, no reason", () => {
    expect(riskOf(base())).toEqual({ level: "low", reasons: [] });
  });
  const cases: [RiskRuleId, never, "critical" | "high" | "medium"][] = [
    // A server of a verified plugin that starts the plugin's own file (alta-chart §10b).
    ["risk.plugin-program", base({ mcp: { tools: { from: { program: "./server.sh" }, plugin: "team" } } }), "critical"],
    // Of the machine scope, so that a space's other risk (risk.space-shell) does not come with it.
    ["risk.exec", agentWith({ exec: { mode: "allowlist", allow: [{ bin: "run.sh" }] } }, {}, { space: { scope: "machine" } }), "high"],
    // An agent of a chart of space scope that runs programs reads the files of every space.
    ["risk.space-shell", agentWith({ exec: { mode: "allowlist", allow: [{ bin: "run.sh" }] } }), "high"],
    ["risk.tools-floor", agentWith({ tools: { allow: ["shell.session"], deny: [] } }), "high"],
    ["risk.setup", base({ capabilities: ["setup"], parts: [{ id: "cfg", do: "runtime.config-set", proof: [] }] }), "high"],
    ["risk.repair-grant", base({ capabilities: ["setup"], repairs: [{ id: "restart", kind: "service.restart", args: { id: "x" } }] }), "high"],
    ["risk.cloud-model", base({
      locality: "cloud", automations: [{ key: "daily", title: { en: "D", fr: "D" }, agent: "a", schedule: { daily: "08:00" }, message: "go", spends: "model" }],
      external: { services: [{ id: "llm", name: "LLM", purpose: { en: "p", fr: "p" }, hosts: ["api.example.com"], phase: ["run"], data: ["prompts", "files"] }] },
    }), "high"],
    // A browser need that may take the extension driving the owner's own Chrome (no site: no other reason).
    ["risk.owner-browser", base({ needs: { browser: { accept: ["owner-chrome"] } } }), "high"],
    // A project's team started on a request (RFC 0029 §6): a coding tool that runs as the owner in the project's folder.
    ["risk.project-run", base({ capabilities: ["projects"] }), "high"],
    ["risk.install", base({ capabilities: ["install"] }), "medium"],
    ["risk.signin", base({ capabilities: ["setup"], signins: { gh: { use: "signin.cli", args: { tool: "gh" }, proof: { type: "signin", tool: "gh" }, why: { en: "w", fr: "w" } } } }), "medium"],
    ["risk.channel", agentWith({}, { channel: { kind: "telegram" } }), "medium"],
    ["risk.net-tool", agentWith({ tools: { allow: ["web.fetch"], deny: [] } }), "medium"],
    // An MCP server from a package registry runs code on the machine; an online one receives the agents' calls.
    ["risk.mcp-code", base({ mcp: { notes: { from: { npm: "@example/notes-mcp", version: "1.0.0" } } } }), "high"],
    ["risk.mcp-online", base({ mcp: { docs: { from: { url: "https://mcp.example.com/mcp" } } } }), "medium"],
    // An agent that answers threads of the space (RFC 0023) and allows an MCP tool: another chart's words reach it.
    ["risk.threads-outward", agentWith({ tools: { allow: ["mcp.docs.search"], deny: [] } }, { threads: { answer: [{ role: "lead" }] } }), "medium"],
    ["risk.run-service", base({ external: { services: [{ id: "api", name: "API", purpose: { en: "p", fr: "p" }, hosts: ["api.example.com"], phase: ["run"], data: ["none"] }] } }), "medium"],
  ];
  for (const [rule, chart, level] of cases) {
    it(`${rule} → ${level}`, () => {
      const r = riskOf(chart);
      expect(r.level).toBe(level);
      // A model spending data online implies a run-time service: that second reason comes with it. Programs an agent
      // of a space runs are programs first (risk.exec).
      const also: Partial<Record<RiskRuleId, RiskRuleId[]>> = { "risk.cloud-model": [rule, "risk.run-service"], "risk.space-shell": ["risk.exec", rule] };
      expect(r.reasons.map(x => x.rule)).toEqual(also[rule] ?? [rule]);
      const own = r.reasons.find(x => x.rule === rule)!;
      expect(own.en).toMatch(/\.$/);
      expect(own.fr).toMatch(/\.$/);
      expect(own.fr).not.toBe(own.en);
    });
  }
  it("every rule of the table has its case, and its level", () => {
    expect(cases.map(c => c[0]).sort()).toEqual(RISK_RULES.map(r => r.id).sort());
    for (const [rule, , level] of cases) expect(RISK_RULES.find(r => r.id === rule)!.level).toBe(level);
  });

  it("the limits of each rule", () => {
    // cloud-model needs all three: a model spend, a cloud locality, data beyond prompts.
    const auto = [{ key: "daily", title: { en: "D", fr: "D" }, agent: "a", schedule: { daily: "08:00" }, message: "go", spends: "model" }];
    const svc = (data: string[]) => ({ services: [{ id: "llm", name: "LLM", purpose: { en: "p", fr: "p" }, hosts: ["api.example.com"], phase: ["run"], data }] });
    expect(rules(base({ locality: "cloud", automations: auto, external: svc(["prompts"]) }))).toEqual(["risk.run-service"]);
    expect(rules(base({ locality: "local-first", automations: auto, external: { services: [{ ...svc(["files"]).services[0], required: false }] } }))).toEqual(["risk.run-service"]);
    expect(rules(base({ locality: "cloud", automations: [{ ...auto[0], spends: "none" }], external: svc(["files"]) }))).toEqual(["risk.run-service"]);
    // An optional sign-in is not a required one; a sign-in alone needs setup and stays medium.
    const si = { use: "signin.cli", args: { tool: "gh" }, proof: { type: "signin", tool: "gh" }, why: { en: "w", fr: "w" } };
    expect(rules(base({ capabilities: ["setup"], signins: { gh: { ...si, optional: true } } }))).toEqual([]);
    // A repair that is always asked does not make a chart high.
    expect(rules(base({ repairs: [{ id: "again", kind: "automation.rerun", args: { key: "daily" } }] }))).toEqual([]);
    // A service used only to install is not a run-time service; a channel "none" is no channel.
    expect(rules(base({ external: { services: [{ id: "dl", name: "DL", purpose: { en: "p", fr: "p" }, hosts: ["x.example.com"], phase: ["install"] }] } }))).toEqual([]);
    expect(rules(agentWith({}, { channel: { kind: "none" } }))).toEqual([]);
    // Channels the agent may write to, and a channel sign-in.
    expect(rules(agentWith({ channels: ["telegram"] }))).toEqual(["risk.channel"]);
  });

  it("several reasons: the highest level wins, every reason is kept in order", () => {
    const r = riskOf(agentWith({ tools: { allow: ["web.search", "computer.use"], deny: [] } }));
    expect(r.level).toBe("high");
    expect(r.reasons.map(x => x.rule)).toEqual(["risk.tools-floor", "risk.net-tool"]);
    expect(r.reasons[0].en).toContain("computer");
  });

  it("a content chart is always low, whatever it says", () => {
    expect(riskOf({ ...(base({ capabilities: ["install", "setup"] }) as object), kind: "content" } as never)).toEqual({ level: "low", reasons: [] });
  });

  it("tables can be given (a test or a future build)", () => {
    expect(rules(agentWith({ tools: { allow: ["web.fetch"], deny: [] } }) as never)).toEqual(["risk.net-tool"]);
    expect(riskOf(agentWith({ tools: { allow: ["web.fetch"], deny: [] } }), { netTools: [] }).level).toBe("low");
  });
});

describe("riskOf on Alta's example charts", () => {
  const expected: [string, "low" | "medium" | "high"][] = [
    ["engine/chart.json", "high"],                                   // service restarts may run under a grant
    ["examples/chart-agent/morning-brief/chart.json", "high"],       // a model called on schedule, files leave the machine
    ["examples/chart-agent/teaser-editor/chart.json", "medium"],
    ["examples/chart-community/reading-log/chart.json", "low"],
    ["examples/chart-data/evening-pack/chart.json", "low"],
    ["examples/charts-repo/charts/night-reading/chart.json", "low"],
    ["examples/charts-repo/checkouts/sky-notes/chart.json", "medium"],
  ];
  for (const [file, level] of expected) it(`${file}: ${level}`, () => expect(riskOf(read(file)).level).toBe(level));

  it("the committed fixture index carries the computed level of each chart", () => {
    const index = JSON.parse(readFileSync(join(ROOT, "examples/charts-repo/index.json"), "utf8"));
    expect(index.charts["night-reading"].versions[0].risk).toBe("low");
    expect(index.charts["sky-notes"].versions[0].risk).toBe("medium");
    expect(index.charts["tea-timer"].versions[0].risk).toBe(riskOf(read("examples/charts-repo/checkouts/tea-timer/chart.json")).level);
  });
});

describe("the consent step shows the level and its reasons", () => {
  it("in English and French", () => {
    const c = read("examples/chart-agent/morning-brief/chart.json");
    const consent = chartToQuests(c).quests[0].steps[0] as unknown as { id: string; hint: { en: string; fr: string } };
    expect(consent.id).toBe("consent");
    // The consent step shows the risk of the providers bound (with no choice of the owner: Claude, Telegram).
    const r = riskOf(c, {}, { mind: "claude", channel: "telegram", browser: "agent-chrome" });
    expect(riskOf(c).reasons.find(x => x.rule === "risk.signin")!.en).toBe("It needs a sign-in (Claude, ChatGPT, Gemini API, Google Antigravity, Telegram, WhatsApp, Slack, Discord).");
    expect(consent.hint.en).toContain(RISK_WORDS.high.en);
    expect(consent.hint.fr).toContain(RISK_WORDS.high.fr);
    for (const x of r.reasons) { expect(consent.hint.en).toContain(`- ${x.en}`); expect(consent.hint.fr).toContain(`- ${x.fr}`); }
    expect(consent.hint.fr).toContain("Risque : élevé");
  });
  it("a low chart says low, with no reason line", () => {
    const consent = chartToQuests(read("examples/chart-community/reading-log/chart.json")).quests[0].steps[0] as unknown as { hint: { en: string; fr: string } };
    expect(consent.hint.en).toContain(RISK_WORDS.low.en);
    expect(consent.hint.fr).toContain(RISK_WORDS.low.fr);
  });
});

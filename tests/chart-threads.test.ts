// The chart's field `agents[].threads` (alta-chart-extensions-0.2 §9, RFC 0023): the rules chart.threads, chart.threads-tool,
// chart.threads-outward and chart.tool's MCP names, the risk reason, the widening, the JSON Schema, the two Alta tools
// and the three events. Pure: no server, no disk beyond the examples.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkChart, chartWarnings, widenings, type Chart } from "../core/charts/chart";
import { riskOf } from "../core/charts/risk";
import { threadsWidenings } from "../core/charts/threads";
import { chartScope } from "../core/spaces/spaces";
import { isAltaTool, multiTools, netTools, peerTools, TOOLS } from "../core/runtimes/tools";
import { checkEventData, EVENTS, isSayable, saidByEngine } from "../core/events/events";
import { readChartFolder } from "../packages/sdk/src/node";
import * as sdk from "../packages/sdk/src/index";
import { chartAt, writtenAt } from "./helpers/charts";

const ROOT = join(__dirname, "..");
const LEAD = join(ROOT, "examples/threads/lead"), WRITER = join(ROOT, "examples/threads/writer");
const load = (d: string) => chartAt(join(d, "chart.json"));
const lead = () => load(LEAD), writer = () => load(WRITER);
const lint = (c: any, dir = WRITER) => checkChart(c, { files: readChartFolder(dir), folder: c.id });
const warns = (c: any, dir = WRITER) => chartWarnings(c, { files: readChartFolder(dir), folder: c.id });
const rules = (lines: string[]) => lines.map(p => /\(([a-z.-]+)\)$/.exec(p)?.[1]);
const withThreads = (t: unknown, base = writer()) => { base.agents[0].threads = t; return base; };

describe("the examples", () => {
  it("both sides pass alta lint, with no warning, and their JSON Schema", () => {
    for (const [c, d] of [[lead(), LEAD], [writer(), WRITER]] as const) {
      expect(lint(c, d)).toEqual([]);
      expect(warns(c, d)).toEqual([]);
      expect(sdk.validateSchema(sdk.schemaFor("alta.chart/0.2")!, writtenAt(d))).toEqual([]);
    }
  });
});

describe("chart.threads", () => {
  const bad = (t: unknown) => rules(lint(withThreads(t)));
  it("each malformed block is said", () => {
    expect(bad({})).toContain("chart.threads");
    expect(bad("lead")).toContain("chart.threads");
    expect(bad({ answer: [] })).toContain("chart.threads");
    expect(bad({ answer: Array.from({ length: 9 }, (_, i) => ({ chart: `c${i}x` })) })).toContain("chart.threads");
    expect(bad({ answer: [{}] })).toContain("chart.threads");
    expect(bad({ answer: [{ role: "lead", chart: "lead" }] })).toContain("chart.threads");
    expect(bad({ answer: [{ agent: "director" }] })).toContain("chart.threads");
    expect(bad({ answer: [{ role: "Lead" }] })).toContain("chart.threads");
    expect(bad({ answer: [{ role: "lead" }, { role: "lead" }] })).toContain("chart.threads");
    expect(bad({ answer: [{ chart: "writer" }] })).toContain("chart.threads");
    expect(bad({ answer: [{ role: "lead" }], tasks: [{ name: "Post", title: { en: "A", fr: "B" }, result: "files" }] })).toContain("chart.threads");
    expect(bad({ answer: [{ role: "lead" }], tasks: [{ name: "post", title: { en: "A", fr: "B" }, result: "pdf" }] })).toContain("chart.threads");
    expect(bad({ answer: [{ role: "lead" }], tasks: [{ name: "post", title: { en: "A", fr: "B" }, result: "note", timeout: "30s" }] })).toContain("chart.threads");
    expect(bad({ answer: [{ role: "lead" }], tasks: [{ name: "post", title: { en: "A" }, result: "note" }] })).toContain("chart.texts");
    expect(bad({ open: [{ role: "lead" }], tasks: [{ name: "post", title: { en: "A", fr: "B" }, result: "note" }] })).toContain("chart.threads");
    expect(bad({ answer: [{ role: "lead" }], limits: { turns: 6 } })).toContain("chart.threads");
    for (const limits of [{ turns: 1 }, { turns: 13 }, { perDay: 0 }, { perDay: 51 }, { timeout: "60s" }, { timeout: "49h" }, { turns: 2.5 }])
      expect(bad({ open: [{ role: "lead" }], limits }), JSON.stringify(limits)).toContain("chart.threads");
    expect(bad({ open: [{ role: "lead" }], limits: { turns: 2, perDay: 50, timeout: "48h" } })).not.toContain("chart.threads");
    expect(bad({ answer: [{ role: "lead", extra: 1 }] })).toContain("chart.unknown-key");
  });
  it("a task name is unique in the chart, across its agents", () => {
    const c = writer();
    c.agents.push({ ...structuredClone(c.agents[0]), id: "second" });
    c.parts.push({ ...structuredClone(c.parts[0]), id: "second", args: { agent: "second" }, proof: [{ type: "agent", id: "second" }] });
    expect(lint(c).filter(l => l.includes("chart.threads")).join()).toMatch(/post\.draft is used twice in the chart/);
  });
  it("only a chart installed in a space declares threads", () => {
    // Installed in a space is RFC 0020's scope (core/spaces/spaces.ts `chartScope`).
    expect(chartScope({ kind: "agent" })).toBe("space");
    expect(chartScope({ kind: "team" })).toBe("space");
    expect(chartScope({ kind: "module" })).toBe("machine");
    expect(chartScope({ kind: "module", space: { scope: "space" } })).toBe("space");
    expect(chartScope({ kind: "agent", space: { scope: "machine" } })).toBe("machine");
    expect(chartScope({ kind: "system", space: { scope: "space" } })).toBe("machine");
    expect(chartScope({ kind: "agent", services: [{ id: "x" }] })).toBe("machine");
    const threadsLines = (c: ReturnType<typeof writer>) => lint(c).filter(l => l.endsWith("(chart.threads)")).join();
    const c = writer(); c.kind = "module";
    expect(threadsLines(c)).toMatch(/only a chart installed in a space/);
    const machine = writer(); (machine as any).space = { scope: "machine" };
    expect(threadsLines(machine)).toMatch(/only a chart installed in a space/);
    const module = writer(); module.kind = "module"; (module as any).space = { scope: "space" };
    expect(threadsLines(module)).not.toMatch(/only a chart installed in a space/);
  });
});

describe("chart.threads-tool and chart.tool", () => {
  it("thread.open goes with threads.open, and only with it; thread.read with open or answer", () => {
    const noOpen = writer(); noOpen.agents[0].permissions.tools.allow = ["fs.read", "thread.read"];
    expect(rules(lint(noOpen))).toEqual(["chart.threads-tool"]);
    const stray = lead(); delete stray.agents[0].threads.open; delete stray.agents[0].threads.limits;
    expect(rules(lint(stray, LEAD))).toEqual(["chart.threads-tool"]);
    const reader = lead(); delete reader.agents[0].threads; reader.agents[0].permissions.tools.allow = ["fs.read", "thread.read"];
    expect(rules(lint(reader, LEAD))).toEqual(["chart.threads-tool"]);
    const denied = writer(); denied.agents[0].permissions.tools.deny.push("thread.open");
    expect(rules(lint(denied))).toContain("chart.threads-tool");
  });
  it("the MCP names of the two tools are refused, and the message names the Alta tool", () => {
    const c = writer(); c.agents[0].permissions.tools.allow.push("mcp.alta.thread_open", "mcp.alta.thread_read");
    const errs = lint(c).filter(l => l.endsWith("(chart.tool)"));
    expect(errs).toHaveLength(2);
    expect(errs[0]).toMatch(/write thread\.open/);
    expect(errs[1]).toMatch(/write thread\.read/);
  });
});

describe("chart.threads-outward and risk.threads-outward", () => {
  it("an agent that answers threads and acts outside is warned, and the risk says it", () => {
    for (const tool of ["web.browse", "channel.send", "mcp.github.create_issue"]) {
      const c = writer(); c.agents[0].permissions.tools.allow.push(tool); c.agents[0].permissions.tools.deny = c.agents[0].permissions.tools.deny.filter((t: string) => t !== tool);
      expect(rules(warns(c)), tool).toContain("chart.threads-outward");
      const r = riskOf(c);
      expect(r.reasons.map(x => x.rule), tool).toContain("risk.threads-outward");
      const reason = r.reasons.find(x => x.rule === "risk.threads-outward")!;
      expect(reason.level).toBe("medium");
      expect(reason.en).toBe("Another agent of the space can ask it for work, and it can reach the internet (writer).");
      expect(reason.fr).toBe("Un autre agent de l'espace peut lui demander du travail, et il peut joindre Internet (writer).");
    }
  });
  it("Alta's own server and an agent that only opens are not outward", () => {
    const c = writer(); c.agents[0].permissions.tools.allow.push("mcp.alta.event_emit");
    expect(rules(warns(c))).not.toContain("chart.threads-outward");
    const l = lead(); delete l.agents[0].threads.answer; l.agents[0].permissions.tools.allow.push("web.browse"); l.agents[0].permissions.tools.deny = ["shell.run"];
    expect(riskOf(l).reasons.map(x => x.rule)).not.toContain("risk.threads-outward");
  });
});

describe("widening", () => {
  it("a new peer, a new task or a higher limit is a widening; the same block is not", () => {
    expect(threadsWidenings(writer(), writer())).toEqual([]);
    const more = writer(); more.agents[0].threads.answer.push({ chart: "lead" });
    expect(threadsWidenings(writer(), more)).toEqual(["thread answer writer:chart:lead"]);
    const task = writer(); task.agents[0].threads.tasks.push({ name: "week.plan", title: { en: "Plan the week", fr: "Planifier la semaine" }, result: "note" });
    expect(threadsWidenings(writer(), task)).toEqual(["thread task writer:week.plan"]);
    const higher = lead(); higher.agents[0].threads.limits = { turns: 8, perDay: 20, timeout: "3h" };
    expect(threadsWidenings(lead(), higher)).toEqual(["thread limit director:turns 8", "thread limit director:timeout 3h"]);
    const lower = lead(); lower.agents[0].threads.limits = { turns: 4 };
    expect(threadsWidenings(lead(), lower)).toEqual([]);
    const none = writer(); delete none.agents[0].threads;
    expect(threadsWidenings(none, writer())).toEqual(["thread open writer:role:lead", "thread answer writer:role:lead", "thread task writer:post.draft"]);
    expect(widenings(writer() as Chart, more as Chart)).toContain("thread answer writer:chart:lead");
  });
});

describe("the JSON Schema of the field", () => {
  const schema = () => sdk.schemaFor("alta.chart/0.2")!;
  const withThreads = (t: unknown) => { const c = writtenAt(WRITER); c.extensions["ai.altasystem.engine"].agents.writer.threads = t; return c; };
  it("refuses the shapes the validator refuses", () => {
    expect(sdk.validateSchema(schema(), withThreads({})).length).toBeGreaterThan(0);
    expect(sdk.validateSchema(schema(), withThreads({ answer: [{ role: "lead", chart: "lead" }] })).length).toBeGreaterThan(0);
    expect(sdk.validateSchema(schema(), withThreads({ answer: [{ agent: "x" }] })).length).toBeGreaterThan(0);
    expect(sdk.validateSchema(schema(), withThreads({ open: [{ role: "lead" }], limits: { turns: 20 } })).length).toBeGreaterThan(0);
    expect(sdk.validateSchema(schema(), withThreads({ answer: [{ chart: "lead", agent: "director" }] }))).toEqual([]);
  });
});

describe("the closed lists", () => {
  it("two Alta tools in the column Peer, outside Multi and Net", () => {
    expect(peerTools()).toEqual(["thread.open", "thread.read"]);
    for (const t of peerTools()) {
      expect(isAltaTool(t)).toBe(true);
      expect(multiTools()).not.toContain(t);
      expect(netTools()).not.toContain(t);
    }
    expect(TOOLS.findIndex(t => t.id === "thread.open")).toBe(TOOLS.findIndex(t => t.id === "agent.wait") + 1);
  });
  it("three events of the engine, with facts only", () => {
    expect(Object.keys(EVENTS).filter(n => n.startsWith("thread."))).toEqual(["thread.opened", "thread.answered", "thread.closed"]);
    for (const n of ["thread.opened", "thread.answered", "thread.closed"]) { expect(saidByEngine(n)).toBe(true); expect(isSayable(n)).toBe(false); }
    expect(checkEventData("thread.opened", { thread: "th-k3v9q2m7x1pa", from: "lead/director", to: "writer/writer", kind: "task", task: "post.draft", depth: 0 })).toEqual([]);
    expect(checkEventData("thread.answered", { thread: "th-k3v9q2m7x1pa", by: "writer/writer", turn: 2, ms: 190000, files: 0 })).toEqual([]);
    expect(checkEventData("thread.closed", { thread: "th-k3v9q2m7x1pa", result: "done", turns: 4, document: "d1" })).toEqual([]);
    expect(checkEventData("thread.closed", { thread: "th-k3v9q2m7x1pa", result: "done", turns: 4, subject: "a post" }).join()).toMatch(/data\.subject: not a fact/);
    expect(checkEventData("thread.opened", { thread: "th-k3v9q2m7x1pa" }).join()).toMatch(/data\.from: thread\.opened says it/);
  });
});

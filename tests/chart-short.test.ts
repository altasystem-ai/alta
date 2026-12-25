// The chart an author writes (core/charts/short.ts, `alta.chart/0.2`): read by the server, the SDK and `alta lint` alike,
// turned into the chart the engine works with, its texts filled with the answers.
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chartProblems } from "../core/charts/chart";
import { cronGap, lateAfter } from "../core/charts/short";
import { readChart, readChartFolder } from "../packages/sdk/src/node";
import { agentTexts, withAnswers } from "../server/lib/agent-texts.mjs";
import { readChart as serverChart } from "../server/lib/chart-file.mjs";
import { check } from "../tools/cli/src/check";

const EXAMPLES = join(import.meta.dirname, "../examples/chart-agent"), work = mkdtempSync(join(tmpdir(), "chart-short-"));
function changed(change: (c: any) => void, name = "meeting-hours"): string {
  const dir = join(mkdtempSync(join(work, "x-")), name), f = join(dir, "chart.json");
  cpSync(join(EXAMPLES, name), dir, { recursive: true });
  const c = JSON.parse(readFileSync(f, "utf8"));
  change(c);
  writeFileSync(f, JSON.stringify(c));
  return dir;
}

describe("a chart of the short format", () => {
  it.each(["hello-agent", "meeting-hours"])("%s passes alta lint", async name => {
    const r = await check([join(EXAMPLES, name)], { cwd: work });
    expect(r.files.flatMap(f => f.problems)).toEqual([]);
  });

  it("is the same chart for the server and the SDK, checked again without a problem", () => {
    const dir = join(EXAMPLES, "meeting-hours"), c = serverChart(dir);
    expect(JSON.parse(JSON.stringify(c))).toEqual(JSON.parse(JSON.stringify(readChart(dir))));
    expect(chartProblems(c, { files: readChartFolder(dir), folder: "meeting-hours" }).filter(p => p.level !== "warning")).toEqual([]);
    expect(c.parts.map((p: any) => p.id)).toEqual(["agent-meeting-hours", "auto-note"]);
    expect(c.agents[0].permissions.tools.allow).toEqual(["fs.read", "fs.write", "mcp.time.*"]);
    expect(c.agents[0].permissions.tools.deny).toEqual(expect.arrayContaining(["shell.run", "mcp.time.convert_time"]));
  });

  it("says nothing of the network: an agent that reads the web is local-first, one that does not is local", async () => {
    const web = changed(c => { c.agent.tools = ["web.search", "web.fetch"]; }, "hello-agent");
    expect((await check([web], { cwd: work })).files.flatMap(f => f.problems)).toEqual([]);
    expect([serverChart(web).locality, serverChart(join(EXAMPLES, "hello-agent")).locality]).toEqual(["local-first", "local"]);
  });

  it("fills the texts with the answers, and with the defaults", () => {
    const dir = join(EXAMPLES, "meeting-hours"), c = serverChart(dir), render = { owner_display: "Ada", language: "English" };
    expect(agentTexts(dir, c.agents[0], withAnswers(render, c, { colleague: "Asia/Seoul" }))).toEqual({ files: {
      "AGENTS.md": "You tell Ada what time it is for a colleague whose time zone is Asia/Seoul. You answer in English, in one sentence.\n",
      "SOUL.md": "# Meeting hours\n\nNotes each morning what time it is for a colleague far away.\n\nHow you work is in AGENTS.md.\n",
      "IDENTITY.md": "# Identity\n\n- **Name:** Meeting hours\n",
    }, left: [] });
    expect(withAnswers(render, c, {})).toMatchObject({ "answers.colleague": "Asia/Tokyo", "answers.daily": "yes", "answers.hour": "08:00" });
  });

  it("gives its plugins to the main agent when it has none", async () => {
    const dir = changed(c => { delete c.agent; }, "hello-agent");
    expect((await check([dir], { cwd: work })).files.flatMap(f => f.problems)).toEqual([]);
    expect(serverChart(dir).automations[0].agent).toBe("main");
  });

  it.each<[string, (c: any) => void, string]>([
    ["a field that does not exist", c => { c.partz = []; }, "partz"],
    ["agent and agents", c => { c.agents = { a: c.agent, b: c.agent }; }, "agents"],
    ["a tool that does not exist", c => { c.agent.tools = ["shell"]; }, "agent.tools"],
    ["a mark of no question", c => { c.automations.note.prompt = "In {{answers.nobody}}."; }, "automations.note.prompt"],
    ["an hour that may have no answer", c => { delete c.questions.hour.default; }, "automations.note.schedule.daily"],
    ["a path that leaves the chart", c => { c.agent.instructions = "../AGENTS.md"; }, "agent.instructions"],
    ["an extension it needs and nobody knows", c => { c.requires = ["com.example.board"]; }, "requires"],
  ])("refuses %s, and says where", (_, change, at) => {
    const dir = changed(change), said = chartProblems(serverChart(dir), { files: readChartFolder(dir) });
    expect(said.map(p => [p.rule, p.field])).toContainEqual(["chart.core", at]);
  });

  it("keeps a second model apart from the first, by the names the author writes", async () => {
    const two = (apart: string) => changed(c => { c.extensions = { ...c.extensions, "ai.altasystem.engine": { needs: { "model-second": { optional: true, apart } } } }; }, "hello-agent");
    const dir = two("model");
    expect(serverChart(dir).needs["mind-second"]).toEqual({ optional: true, apart: "mind" });
    expect((await check([dir], { cwd: work })).files.flatMap(f => f.problems)).toEqual([]);
    expect(JSON.parse(execFileSync("python3", ["-c", "import sys, json; sys.path.insert(0, 'engine/lib'); import alta_chart; print(json.dumps(alta_chart.expand(json.load(open(sys.argv[1])))['needs']['mind-second']))", join(dir, "chart.json")], { cwd: join(import.meta.dirname, ".."), encoding: "utf8" }))).toEqual({ optional: true, apart: "mind" });
    const wrong = chartProblems(serverChart(two("nope")), { files: readChartFolder(dir) });
    expect(wrong.map(p => p.rule)).toContain("chart.need-apart");
  });

  it("refuses a package without a version", () => {
    const dir = changed(c => { delete c.plugins.clock.versions; });
    expect(chartProblems(serverChart(dir), { files: readChartFolder(dir) }).map(p => p.rule)).toContain("chart.plugin-version");
  });

  it("knows the longest wait of a schedule", () => {
    expect(cronGap("*/30 8-17 * * 1-5")).toBe(62.5 * 60);
    expect(lateAfter({ daily: "09:00" })).toBe(26);
    expect(lateAfter({ every: "30m" }, "2h")).toBe(3);
  });
});

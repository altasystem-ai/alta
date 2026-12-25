// The draft of the short format (rfcs/0000-agent-chart-core): its examples and the charts written again are read
// without a problem, agree with its JSON Schema, and become charts that today's rules accept; a wrong one is refused with its place.
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Ajv from "ajv/dist/2020.js";
import { describe, expect, it } from "vitest";
import { check } from "../tools/cli/src/check";
// @ts-expect-error a prototype in plain JavaScript
import { beyond, expand, takeAnswers, windowOf, write } from "../rfcs/0000-agent-chart-core/prototype/expand.mjs";
// @ts-expect-error a prototype in plain JavaScript
import { cronGap, readChart } from "../rfcs/0000-agent-chart-core/prototype/reader.mjs";
// @ts-expect-error a prototype in plain JavaScript
import { assemble, CHARTS } from "../rfcs/0000-agent-chart-core/prototype/translated.mjs";

const RFC = join(import.meta.dirname, "../rfcs/0000-agent-chart-core"), work = mkdtempSync(join(tmpdir(), "agent-chart-core-"));
const fits = new Ajv({ strict: false }).compile(JSON.parse(readFileSync(join(RFC, "schemas/agent-chart-0.2.schema.json"), "utf8")));
const example = (name: string) => join(RFC, "examples", name);
/** A copy of an example with its chart.json changed. */
function changed(name: string, change: (c: any) => void): string {
  const dir = join(mkdtempSync(join(work, "x-")), name);
  cpSync(example(name), dir, { recursive: true });
  const f = join(dir, "chart.json"), c = JSON.parse(readFileSync(f, "utf8"));
  change(c);
  writeFileSync(f, JSON.stringify(c));
  return dir;
}

describe("the short core of Agent Chart", () => {
  const folders: [string, string][] = [["hello-agent", example("hello-agent")], ["meeting-hours", example("meeting-hours")], ...Object.keys(CHARTS).map((n): [string, string] => [n, assemble(n, work)])];
  it.each(folders)("%s is read, fits the schema, and today's rules accept what it becomes", async (name, dir) => {
    const r = readChart(dir);
    expect(r.problems).toEqual([]);
    expect(fits(r.chart), JSON.stringify(fits.errors)).toBe(true);
    const out = join(work, "built", name);
    write(r, out, { answers: takeAnswers(r.questions).answers });
    const said = await check([out], { cwd: work });
    expect(said.files.flatMap(f => f.errors ?? [])).toEqual([]);
    expect(said.ok).toBe(true);
  });

  it("the page shows the first example as it is", () => {
    const page = readFileSync(join(RFC, "core.md"), "utf8");
    for (const f of ["chart.json", "AGENTS.md", "plugins/greet/plugin.json", "plugins/greet/skills/greet/SKILL.md"]) expect(page).toContain(readFileSync(join(example("hello-agent"), f), "utf8").trim());
    expect(page.split(/\s+/).length).toBeLessThan(5000);
  });

  it.each<[string, (c: any) => void, string]>([
    ["a field the page does not name", c => { c.partz = []; }, "partz"],
    ["agent and agents", c => { c.agents = { a: c.agent, b: c.agent }; }, "agents"],
    ["a tool that does not exist", c => { c.agent.tools = ["shell"]; }, "agent.tools"],
    ["a mark of no question", c => { c.automations.note.prompt = "In {{answers.nobody}}."; }, "automations.note.prompt"],
    ["an hour that may have no answer", c => { delete c.questions.hour.default; }, "automations.note.schedule.daily"],
    ["a package with no version", c => { delete c.plugins.clock.versions; }, "plugins.clock.versions"],
    ["a path that leaves the chart", c => { c.agent.instructions = "../AGENTS.md"; }, "agent.instructions"],
  ])("refuses %s, and says where", (_, change, at) => {
    const r = readChart(changed("meeting-hours", change));
    expect(r.ok).toBe(false);
    expect(r.problems.map((p: { at: string }) => p.at)).toContain(at);
  });

  it("an agent has what tools lists and nothing else, and deny wins", () => {
    const { chart } = expand(readChart(example("meeting-hours")));
    expect(chart.agents[0].permissions.tools.allow).toEqual(["fs.read", "fs.write"]);
    expect(chart.agents[0].permissions.tools.deny).toEqual(expect.arrayContaining(["shell.run", "web.browse", "mcp.time.convert_time"]));
  });

  it("naming one tool of a server is refused as long as the engine cannot keep to it", () => {
    expect(beyond(readChart(changed("meeting-hours", c => { c.agent.tools = ["mcp.time.get_current_time"]; })))).toHaveLength(1);
    expect(beyond(readChart(example("meeting-hours")))).toEqual([]);
  });

  it("puts the answers in the texts, a yes for true", () => {
    const r = readChart(changed("meeting-hours", c => { c.automations.note.prompt = "{{answers.daily}} {{answers.colleague}} {{owner}}"; }));
    expect(expand(r, { answers: takeAnswers(r.questions, { colleague: "Asia/Seoul" }).answers }).files["automations/meeting-hours-note.message.md"]).toBe("yes Asia/Seoul {{owner_display}}");
    expect(takeAnswers(r.questions, { hour: "25:00" }).missing).toHaveLength(1);
  });

  it("keeps the sentence under each choice, and everything Briefs asks today", () => {
    const { chart } = expand(readChart(join(work, "briefing")));
    const today = JSON.parse(readFileSync(join(RFC, "../../modules/briefing/chart.json"), "utf8"));
    for (const k of ["delivery-target", "audio-channel", "audio"]) {
      const said = (c: any) => c.values[k].choices.map((x: any) => ({ id: x.id, label: x.label, hint: x.hint, soon: x.soon }));
      expect(said(chart)).toEqual(said(today));
    }
    expect(readChart(changed("meeting-hours", c => { c.questions.style = { ask: "Which?", type: "choice", choices: { a: { label: "A", help: "x" }, b: "B" } }; })).problems.map((p: { at: string }) => p.at)).toEqual(["questions.style.choices.a.help"]);
  });

  it("knows the longest wait of a cron line: a weekend, a month", () => {
    expect(cronGap("*/30 8-17 * * 1-5")).toBe(((24 - 17.5) + 48 + 8) * 60);
    expect(cronGap("0 9 1 * *")).toBe(31 * 1440);
    expect(windowOf({ daily: "09:00" })).toBe(26);
  });
});

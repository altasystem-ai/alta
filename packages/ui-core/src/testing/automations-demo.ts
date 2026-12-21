// The automations without a server (the static demo, the tests): the example space's eight, from the same file a
// server started with --demo answers from (content/demo/automations.demo.json). Each row gets its next time and its
// last run from its `when` and the day it is read, as the server's demo does. What an owner does here (a new one, a
// change, on and off, a run, a removal) is played in memory: nothing talks to a server, nothing is run anywhere.
import file from "../../../../content/demo/automations.demo.json";
import { AltaError } from "../client";
import { automationId, times, timesBefore, whenProblems, type AutomationRow, type RunRow, type RunStatus, type When } from "../../../../core/automations/automation";
import type { AutomationGiven, AutomationsSource } from "../flows/automations";
import type { Text } from "../model";

type DemoRun = { status: RunStatus; ms?: number; summary?: string; at?: string };
type Entry = { automation: AutomationRow; text?: string; runs: DemoRun[] };
/** The demo's file: the space, the zone its times are said in, and each automation with its instruction and its runs. */
export const DEMO_AUTOMATIONS = file as unknown as { space: string; zone: string; automations: Entry[] };
/** The projects of the example space an automation can be made in. */
const PROJECTS: Record<string, string> = { site: "Site", app: "App" };
const MONTH = 32 * 24 * 3600 * 1000;

export function automationsDemo(o: { now?: () => number } = {}): AutomationsSource {
  const now = () => new Date(o.now ? o.now() : Date.now());
  const zone = DEMO_AUTOMATIONS.zone;
  const entries: Entry[] = DEMO_AUTOMATIONS.automations.map(e => ({ automation: { ...e.automation }, ...(e.text ? { text: e.text } : {}), runs: e.runs.map(r => ({ ...r })) }));
  const agents = new Map<string, Text>();
  for (const e of entries) agents.set(`${e.automation.agent.chart}/${e.automation.agent.agent}`, e.automation.agent.title as Text);
  let made = 0;

  const runsOf = (e: Entry): RunRow[] => {
    const dated = e.runs.filter(r => r.at) as RunRow[];
    const rest = e.runs.filter(r => !r.at);
    const past = timesBefore(e.automation.when, now(), rest.length, zone);
    return [...dated, ...rest.slice(0, past.length).map((r, i) => ({ ...r, at: past[i]! }))].sort((a, b) => b.at.localeCompare(a.at));
  };
  const rowOf = (e: Entry): AutomationRow => {
    const runs = runsOf(e), last = runs[0];
    const next = e.automation.state === "on" ? times(e.automation.when, now(), new Date(+now() + MONTH), { zone, max: 1 })[0] : undefined;
    return { ...e.automation, ...(next ? { next } : {}), ...(last ? { lastRun: { at: last.at, status: last.status, ...(last.ms !== undefined ? { ms: last.ms } : {}) } } : {}) };
  };
  const find = (id: string): Entry => {
    const e = entries.find(x => x.automation.id === id);
    if (!e) throw new AltaError(404, "no such automation");
    return e;
  };
  const mine = (e: Entry) => { if (!e.automation.mine) throw new AltaError(409, "an automation of a chart: change the chart"); };
  function checked(g: AutomationGiven) {
    const problems = [...whenProblems(g.when), ...(g.title.trim() ? [] : ["title: a line"]), ...(g.text.trim() ? [] : ["text: what to do"])];
    if (problems.length) throw new AltaError(400, "bad automation", problems);
  }
  function agentOf(ref: { chart: string; agent: string }): AutomationRow["agent"] {
    const title = agents.get(`${ref.chart}/${ref.agent}`);
    if (!title) throw new AltaError(400, "agent: { chart, agent } of an agent of the space");
    return { ...ref, title } as AutomationRow["agent"];
  }
  function projectOf(id: string | null | undefined): AutomationRow["project"] | undefined {
    if (id === undefined || id === null) return undefined;
    if (!PROJECTS[id]) throw new AltaError(400, "project: a project of the space");
    return { id, title: PROJECTS[id]! };
  }
  const withProject = (row: AutomationRow, project: AutomationRow["project"] | undefined): AutomationRow => {
    const { project: _, ...rest } = row;
    return project ? { ...rest, project } : rest;
  };

  return {
    async list(space, q = {}) {
      if (space !== DEMO_AUTOMATIONS.space) return { automations: [], support: "full", zone };
      const shown = entries.filter(e => !q.project || e.automation.project?.id === q.project);
      const t: Record<string, string[]> = {};
      if (q.from && q.to) for (const e of shown) if (e.automation.state === "on") t[e.automation.id] = times(e.automation.when, new Date(q.from), new Date(q.to), { zone });
      const automations = shown.map(rowOf).sort((x, y) => String(x.next ?? "9").localeCompare(String(y.next ?? "9")) || x.title.localeCompare(y.title));
      return { automations, support: "full", zone, ...(q.from && q.to ? { times: t } : {}) };
    },
    async get(id, n = 20) {
      const e = find(id);
      return { automation: rowOf(e), ...(e.text ? { text: e.text } : {}), runs: runsOf(e).slice(0, n), zone };
    },
    async create(d) {
      checked(d);
      const e: Entry = {
        automation: withProject({
          id: automationId(`alta-demo-${++made}`), space: d.space, agent: agentOf(d.agent), title: d.title.trim(), when: d.when as When,
          state: "on", deliver: d.deliver !== false, mine: true,
        }, projectOf(d.project)),
        text: d.text, runs: [],
      };
      entries.push(e);
      return rowOf(e);
    },
    async change(id, g) {
      const e = find(id);
      mine(e); checked(g);
      e.automation = withProject({
        ...e.automation, title: g.title.trim(), when: g.when, ...(g.deliver !== undefined ? { deliver: g.deliver } : {}),
        ...(g.agent ? { agent: agentOf(g.agent) } : {}),
      }, g.project === undefined ? e.automation.project : projectOf(g.project));
      e.text = g.text;
      return rowOf(e);
    },
    async turn(id, state) {
      const e = find(id);
      if (state !== "on" && state !== "off") throw new AltaError(400, "state: on or off");
      e.automation = { ...e.automation, state };
      return rowOf(e);
    },
    async run(id) {
      const e = find(id);
      e.runs.unshift({ at: now().toISOString(), status: "ok", ms: 62000 });
    },
    async remove(id) {
      const e = find(id);
      mine(e);
      entries.splice(entries.indexOf(e), 1);
    },
    mode: () => "demo",
  };
}

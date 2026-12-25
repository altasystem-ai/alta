// The core agents' chart (agents/chart.json, id core-agents) against the files the engine really reads: the
// automation templates of agents/<id>/automation/ and the exec approvals of agents/<id>/exec-approvals.json. The chart
// declares what the standard has fields for; the engine still installs from its own files, so the two must agree.
// What is not declared yet, and why: docs/oss/CORE-AGENTS-CHART-GAP.md.
import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chartProblems, type Chart } from "../core/charts/chart";
import { localityFloor, localityOf, localityRange } from "../core/charts/external";
import { readChartFolder } from "../packages/sdk/src/node";

const ROOT = join(import.meta.dirname, "..");
const AGENTS = join(ROOT, "agents");
const chart = JSON.parse(readFileSync(join(AGENTS, "chart.json"), "utf8")) as Chart & Record<string, any>;
const ids: string[] = chart.agents!.map(a => a.id);
const json = (p: string) => JSON.parse(readFileSync(p, "utf8"));

/** The engine's automation templates: [agent id, file name without .json]. */
const templates = ids.flatMap(aid => {
  const d = join(AGENTS, aid, "automation");
  return existsSync(d) ? readdirSync(d).filter(f => f.endsWith(".json")).sort().map(f => [aid, f.slice(0, -5)] as const) : [];
});
/** The Architect wakes on the improve loop's automations, which the chart alta-os owns (engine/templates/automations/improve/). */
const OWNED_ELSEWHERE: Record<string, string[]> = { architect: ["alta:improve:daily", "alta:improve:weekly", "alta:improve:monthly"] };

describe("core-agents passes alta lint", () => {
  it("no error and no warning, with its files", () => {
    expect(chartProblems(chart, { files: readChartFolder(AGENTS), folder: "agents" } as never)).toEqual([]);
  });
  it("needs a mind and a channel, and is as local as their providers: local-first with a local mind and no channel, cloud with Telegram", () => {
    expect(Object.keys(chart.needs ?? {})).toEqual(["mind", "channel"]);
    expect(chart.locality).toBe("local-first");
    expect(localityFloor(chart as never).level).toBe("local-first");
    expect(localityOf(chart as never, { "need:mind": "local", "need:channel": "inbox" })).toBe("local-first");
    expect(localityOf(chart as never, { "need:mind": "local", "need:channel": "telegram" })).toBe("cloud");
    expect(localityRange(chart as never)).toEqual({ best: "local-first", worst: "cloud" });
    expect(chart.external?.services ?? []).toEqual([]);
  });
  it("ready proves each agent; the engine's part marker is the installed proof", () => {
    expect(chart.proofs!.ready).toEqual(ids.map(id => ({ type: "agent", id })));
    expect(chart.proofs!.installed).toEqual([{ type: "part", id: "agents" }]);
  });
});

describe("automations: the chart declares every engine template, and only those", () => {
  const declared = (chart.automations ?? []) as any[];
  it("one declaration per template file, key <agent>-<file>", () => {
    expect(declared.map(a => a.key).sort()).toEqual(templates.map(([aid, slug]) => `${aid}-${slug}`).sort());
  });
  for (const [aid, slug] of templates) it(`${aid}/automation/${slug}.json`, () => {
    const t = json(join(AGENTS, aid, "automation", `${slug}.json`));
    const a = declared.find(x => x.key === `${aid}-${slug}`);
    expect(a, "declared").toBeTruthy();
    expect(a.agent).toBe(aid);
    expect(t.agentId).toBe(aid);
    expect(a.title.en).toBe(t.displayName);
    expect(t.enabled).toBe(false);
    if (t.trigger) {
      // A trigger automation exists only on the runtime that runs the file (alta-runtime §7): optional, no schedule.
      expect(a["x-openclaw"]).toEqual({ trigger: `automations/${a.key}.trigger.js` });
      expect(a.optional).toBe(true);
      expect(a.schedule).toBeUndefined();
      expect(t.trigger.script).toBe(`@${slug}.trigger.js`);
    } else {
      expect(t.schedule.kind).toBe("cron");
      expect(a.schedule).toEqual({ cron: t.schedule.expr, tz: "owner" });
    }
    expect(t.payload.message).toBe(`@${slug}.message.md`);
    expect(t.payload.kind).toBe("agentTurn");
    expect(a.spends).toBe("model");
    // the declared files are the engine's files (links inside the chart folder), not copies that could drift
    for (const ext of [".message.md", ...(t.trigger ? [".trigger.js"] : [])]) {
      expect(realpathSync(join(AGENTS, "automations", `${a.key}${ext}`))).toBe(realpathSync(join(AGENTS, aid, "automation", `${slug}${ext}`)));
    }
  });
  it("each agent's wake names exactly its own declared automations", () => {
    for (const a of chart.agents!) expect([...(a.wake ?? [])].sort(), a.id).toEqual(declared.filter(x => x.agent === a.id).map(x => x.key).sort());
  });
  it("the engine block's wake list names the same automations (by title), plus only what alta-os owns", () => {
    for (const a of chart.agents! as any[]) {
      const old: string[] = a.engine?.wake?.automations ?? [];
      const mine = declared.filter(x => x.agent === a.id).map(x => x.title.en);
      expect([...old].sort(), a.id).toEqual([...mine, ...(OWNED_ELSEWHERE[a.id] ?? [])].sort());
    }
    for (const k of Object.values(OWNED_ELSEWHERE).flat()) {
      const [, mod, slug] = k.split(":");
      expect(existsSync(join(ROOT, "engine", "templates", "automations", mod, `${slug}.json`)), k).toBe(true);
    }
  });
});

describe("exec: permissions.exec.allow and agents/<id>/exec-approvals.json agree", () => {
  for (const a of chart.agents! as any[]) it(a.id, () => {
    const ex = json(join(AGENTS, a.id, "exec-approvals.json"));
    expect(a.permissions.exec.mode).toBe("allowlist");
    expect([ex.mode, ex.ask, ex.askFallback]).toEqual(["allowlist", "off", "deny"]);
    const entries = (ex.allow as any[]).map(e => (typeof e === "string" ? { pattern: e } : e));
    // the approvals entries that are a literal file of the agent's own folder: what the chart's bin list can say
    const own = entries.filter(e => !e.argPattern && e.pattern.startsWith(`{{agents}}/${a.id}/`) && !e.pattern.includes("*"))
      .map(e => e.pattern.slice(`{{agents}}/${a.id}/`.length));
    const bins = (a.permissions.exec.allow ?? []).map((b: any) => b.bin);
    expect([...bins].sort()).toEqual([...own].sort());
    for (const b of bins) {
      expect(existsSync(join(AGENTS, a.id, b)), b).toBe(true);
      expect(entries.some(e => e.pattern === `~/.local/bin/${b}` && !e.argPattern), `~/.local/bin/${b}`).toBe(true);
    }
    // nothing of the agent's own folder is allowed by a path the chart does not name (a wildcard only with argPattern)
    for (const e of entries) if (e.pattern.startsWith("{{agents}}/") && e.pattern.includes("*")) expect(e.argPattern, e.pattern).toBeTruthy();
  });
});

// A trigger runs under its agent's own exec approvals: a command (or an option) they do not list is refused, and the
// automation fails at every pass with "exec denied: allowlist miss", with nothing asked to anyone.
describe("exec: what an agent is told to run is on its own allowlist", () => {
  const allows = (aid: string, command: string) => {
    const [bin, ...args] = command.split(" ");
    const entries = (json(join(AGENTS, aid, "exec-approvals.json")).allow as any[]).map(e => (typeof e === "string" ? { pattern: e } : e));
    const name = bin.replace("{{home}}/", "~/");
    // OpenClaw matches the resolved file: a link counts only through the entry of the link itself, which the engine resolves.
    return entries.some(e => e.pattern === name && (!e.argPattern || new RegExp(e.argPattern).test(args.join(" "))));
  };
  const improve = join(ROOT, "engine", "templates", "automations", "improve");
  const triggers = [
    ...templates.map(([aid, slug]) => [aid, join(AGENTS, aid, "automation", `${slug}.trigger.js`)] as const),
    ...["daily", "weekly", "monthly"].map(slug => [json(join(improve, `${slug}.json`)).agentId as string, join(improve, `${slug}.trigger.js`)] as const),
  ].filter(([, f]) => existsSync(f));

  for (const [aid, file] of triggers) it(file.slice(ROOT.length + 1), () => {
    const commands = [...readFileSync(file, "utf8").matchAll(/exec\(\{\s*command: "([^"]+)"/g)].map(m => m[1]!);
    expect(commands.length).toBeGreaterThan(0);
    for (const c of commands) expect(allows(aid, c), `${aid}: ${c}`).toBe(true);
  });
  for (const aid of ["architect", "reviewer"]) it(`${aid} reads the system mode, and cannot change it`, () => {
    expect(allows(aid, "~/.local/bin/alta-mode get")).toBe(true);
    expect(allows(aid, "~/.local/bin/alta-mode set build")).toBe(false);
  });
  it("the improve loop's collect takes no other option", () => {
    for (const c of ["collect --background", "collect --background --json --date 2026-12-25", "collect --background --json x"])
      expect(allows("architect", `~/.local/bin/alta-improve ${c}`), c).toBe(false);
  });
});

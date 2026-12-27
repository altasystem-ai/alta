// An upgrade takes away what a removed part made (alta-chart §15, RFC 0020 Compatibility): a machine that installed
// flows-inngest 0.4.x has the stdio MCP server `alta` it registered (the command `alta-event mcp`, gone); the upgrade to
// the version that no longer declares it plans the step `retire-mcp-events` (mcp.remove of that server, its own plan
// card, run after the owner's yes), and the fake OpenClaw forgets the server. A server another chart registered under
// that name is left as it is. In a temporary home with the fake OpenClaw and ALTA_SANDBOX=1.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";
import { installPlan } from "../core/charts/plan";
import { isGeneratedStepId } from "../core/charts/plan-ids";
import { pluginSchema } from "../core/plugins/plugin";
import { chartAt, writeShape } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const env = sandboxEnv();
const HOME = env.ALTA_USER_HOME;
Object.assign(process.env, env);
const json = (f: string) => JSON.parse(readFileSync(f, "utf8"));
const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "terminal", "audio", "keychain"] };
// flows-inngest 0.4.1 with a plugin the chart no longer has: its MCP server `events`.
const OLD = (() => {
  const c = chartAt(join(ROOT, "modules/flows-inngest/chart.json"));
  return { ...c, version: "0.4.1", plugins: { events: {} } };
})();
const servers = () => { const f = join(HOME, ".fake-openclaw-config.json"); return existsSync(f) ? json(f)["mcp.servers"] ?? {} : {}; };
const record = () => { const f = join(HOME, ".openclaw/alta-mcp.json"); return existsSync(f) ? json(f) : {}; };

describe("the plan: a removed part's inverse, with the old revision's arguments", () => {
  it("retire-<id> is a generated step; it comes with the consent, after the parts, and never for a part still there", () => {
    expect(isGeneratedStepId("retire-mcp-events")).toBe(true);
    const c = chartAt(join(ROOT, "modules/flows-inngest/chart.json"));
    const p = installPlan(c, { retired: [{ id: "mcp-events", do: "mcp.add", args: { server: "events" }, undo: "auto" } as never, { id: "x", do: "pkg.install", args: { pkg: "y" } } as never, { id: "z", do: "agent.create", args: { agent: "a" }, undo: "none" } as never] });
    const st = p.install.steps.find(s => s.id === "retire-mcp-events")!;
    expect(st).toMatchObject({ kind: "action", selector: "consent", run: { do: "mcp.remove", args: { server: "events", chart: "flows-inngest" } }, title: { en: "Take the MCP server events away" } });
    expect(p.install.steps.findIndex(s => s.id === "retire-mcp-events")).toBeGreaterThan(Math.max(...p.install.steps.map((s, i) => (String(s.id).startsWith("part-") ? i : -1))));
    // no inverse (pkg.install), or an undo `none`: what it made stays
    expect(p.install.steps.some(s => s.id === "retire-x" || s.id === "retire-z")).toBe(false);
    expect(installPlan(c, { space: "atelier", retired: [{ id: "mcp-events", do: "mcp.add", args: { server: "events" } } as never] }).install.steps.find(s => s.id === "retire-mcp-events")!.run).toMatchObject({ args: { space: "atelier" } });
  });
});

describe("flows-inngest 0.4.1 → 0.5.0 on a machine with its old `events` server", () => {
  let R: any, G: any, engine: any;
  beforeAll(async () => {
    // The release of 0.4.1, with its kept copy, as `alta install` left it.
    const kept = join(HOME, ".local/share/alta/charts/.versions/flows-inngest/0.4.1");
    mkdirSync(kept, { recursive: true });
    mkdirSync(join(kept, "plugins/events"), { recursive: true });
    writeFileSync(join(kept, "plugins/events/plugin.json"), JSON.stringify({ $schema: pluginSchema("1.0.0", "plugin"), name: "events" }));
    writeFileSync(join(kept, "plugins/events/mcp.json"), JSON.stringify({ $schema: pluginSchema("1.0.0", "mcp"), mcpServers: { events: { type: "streamable-http", url: "https://events.example/mcp" } } }));
    writeShape(kept, OLD);
    R = await import("../server/lib/releases.mjs" as any);
    const d = R.digest(kept);
    const dir = join(HOME, ".local/state/alta/charts/flows-inngest");
    mkdirSync(join(dir, "releases"), { recursive: true });
    const rec = { chart: "flows-inngest", space: "machine", version: "0.4.1", revision: 1, digest: d, values: {}, installedAt: "2026-11-01T00:00:00.000Z", conditions: {}, folder: kept, kept, reason: "install" };
    writeFileSync(join(dir, "release.json"), JSON.stringify(rec));
    writeFileSync(join(dir, "releases/1.json"), JSON.stringify({ chart: "flows-inngest", revision: 1, version: "0.4.1", digest: d, values: {}, date: rec.installedAt, reason: "install", kept }));
    // What its install registered: the server `events`, recorded as flows-inngest's.
    writeFileSync(join(HOME, ".fake-openclaw-config.json"), JSON.stringify({ "mcp.servers": { events: { url: "https://events.example/mcp", transport: "streamable-http" } } }));
    mkdirSync(join(HOME, ".openclaw"), { recursive: true });
    writeFileSync(join(HOME, ".openclaw/alta-mcp.json"), JSON.stringify({ events: { chart: "flows-inngest", revision: 1, vars: [] } }));
    G = await import("../server/game.mjs" as any);
    const { createEngine } = await import("../server/runs/engine.mjs" as any);
    engine = createEngine({ caps: { install: true, setup: true }, host: mac });
  }, 60000);

  it("the upgrade's plan says it takes the server away", () => {
    const t = R.template({ id: "flows-inngest" }, mac);
    expect(t.release.version).toBe("0.4.1");
    const st = t.plan.install.steps.find((s: any) => s.id === "retire-mcp-events");
    expect(st?.run).toEqual({ do: "mcp.remove", args: { server: "events", chart: "flows-inngest" } });
  });

  it("after the upgrade, its quest holds the step; its card names the old server; the yes takes it away", async () => {
    const a = await R.admit({ id: "flows-inngest" }, mac);
    expect(a).toMatchObject({ version: chartAt(join(ROOT, "modules/flows-inngest/chart.json")).version, revision: 2, quest: "core.flows-inngest.install" });
    const { g } = await G.quests({ install: ["flows-inngest"] });
    const q = g.branches.flatMap((b: any) => b.quests).find((x: any) => x.uid === "core.flows-inngest.install");
    const st = q.steps.find((s: any) => s.id === "retire-mcp-events");
    expect(st).toBeDefined();
    const p = await engine.planStep(st, {}, {});
    expect(p.card.title).toEqual({ en: "Take the MCP server events away", fr: "Retirer le serveur MCP events" });
    expect(p.card.already).not.toBe(true);
    expect(servers().events).toBeDefined();   // nothing changed before the yes
    const r = await engine.run(p.planId, { agree: true, wait: true });
    expect(r).toMatchObject({ state: "ok" });
    expect(servers().events).toBeUndefined();
    expect(record().events).toBeUndefined();
    // once gone, the same step plans as already done
    expect((await engine.planStep(st, {}, {})).card.already).toBe(true);
  });

  it("a server named events that the chart did not register is left as it is", async () => {
    writeFileSync(join(HOME, ".fake-openclaw-config.json"), JSON.stringify({ "mcp.servers": { events: { command: "/usr/local/bin/someone-else", args: [], transport: "stdio" } } }));
    writeFileSync(join(HOME, ".openclaw/alta-mcp.json"), JSON.stringify({}));
    const { g } = await G.quests({ install: ["flows-inngest"] });
    const st = g.branches.flatMap((b: any) => b.quests).find((x: any) => x.uid === "core.flows-inngest.install").steps.find((s: any) => s.id === "retire-mcp-events");
    const p = await engine.planStep(st, {}, {});
    expect(p.card.already).toBe(true);
    expect(p.card.body.en).toMatch(/was not registered by this chart/);
    expect(await engine.run(p.planId, { agree: true, wait: true })).toMatchObject({ state: "ok" });
    expect(servers().events).toBeDefined();
  });
});


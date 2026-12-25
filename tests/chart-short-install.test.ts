// A chart of the short format (`alta.chart/0.2`) on a machine: `alta install <folder>` writes its instructions and its
// automation with the owner's answers; a changed answer that only an automation reads writes that automation again;
// `alta uninstall` takes them away. In a temporary home with the fakes.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchServer, sandboxEnv, type Running } from "./helpers/server";
import { main } from "../tools/cli/src/main";

const ROOT = join(import.meta.dirname, "..");

describe("a chart of the short format, through the server", () => {
  const work = mkdtempSync(join(tmpdir(), "alta-short-")), charts = join(work, "charts"), dir = join(work, "meeting-hours");
  const env = sandboxEnv(undefined, { ALTA_CHARTS: charts }), home = env.ALTA_USER_HOME;
  writeFileSync(join(home, ".fake-claude-login"), "");
  const was: Record<string, string | undefined> = {};
  let srv: Running | undefined;
  const alta = async (...argv: string[]) => {
    let out = "";
    const code = await main([...argv, "--yes", "--server", srv!.base], { out: s => { out += s + "\n"; }, err: s => { out += s + "\n"; }, cwd: work });
    return { code, out };
  };
  const answers = (v: Record<string, unknown>) => { const f = join(work, "answers.json"); writeFileSync(f, JSON.stringify(v)); return f; };
  const instructions = join(home, ".openclaw/workspace-meeting-hours/AGENTS.md");
  const jobs = (): any[] => JSON.parse(readFileSync(join(home, ".fake-openclaw-cron.json"), "utf8")).filter((j: any) => j.agentId === "meeting-hours");

  beforeAll(async () => {
    mkdirSync(charts, { recursive: true });
    cpSync(join(ROOT, "rfcs/0000-agent-chart-core/examples/meeting-hours"), dir, { recursive: true });
    const os = join(home, ".local/state/alta/charts/alta-os");
    mkdirSync(os, { recursive: true });
    writeFileSync(join(os, "release.json"), JSON.stringify({ chart: "alta-os", version: "0.1.0", revision: 1, installedAt: new Date().toISOString(), conditions: {}, folder: join(ROOT, "engine") }));
    for (const k of ["ALTA_TOKEN", "ALTA_USER_HOME", "ALTA_CHARTS", "ALTA_HOME"]) was[k] = process.env[k];
    process.env.ALTA_TOKEN = "test-token"; process.env.ALTA_USER_HOME = home; process.env.ALTA_CHARTS = charts; delete process.env.ALTA_HOME;
    srv = await launchServer(["--allow-install", "--allow-setup"], { env });
  }, 30000);
  afterAll(() => {
    srv?.stop();
    for (const [k, v] of Object.entries(was)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  });

  it("installs with the answers in its instructions, its prompt and its schedule", async () => {
    const r = await alta("install", "./meeting-hours", "--values", answers({ colleague: "Asia/Seoul" }));
    expect(r.code, r.out).toBe(0);
    expect(readFileSync(instructions, "utf8")).toContain("whose time zone is Asia/Seoul");
    expect(JSON.stringify(jobs())).toContain("0 8 * * *");
    expect(JSON.stringify(jobs())).toContain("the timezone Asia/Seoul");
  }, 120000);

  it("a changed hour alone writes the automation again, and says so", async () => {
    const r = await alta("upgrade", "./meeting-hours", "--values", answers({ colleague: "Asia/Seoul", hour: "10:15" }));
    expect(r.code, r.out).toBe(0);
    expect(r.out).toMatch(/changed +agent-meeting-hours, auto-note/);
    expect(JSON.stringify(jobs())).toContain("15 10 * * *");
    expect(jobs()).toHaveLength(1);
  }, 120000);

  it("nothing changed: nothing is written again", async () => {
    const r = await alta("upgrade", "./meeting-hours");
    expect(r.code, r.out).toBe(0);
    expect(r.out).not.toMatch(/written again/);
  }, 120000);

  it("uninstalls all of it", async () => {
    const r = await alta("uninstall", "meeting-hours");
    expect(r.code, r.out).toBe(0);
    expect(existsSync(instructions)).toBe(false);
    expect(jobs().filter(j => j.enabled)).toEqual([]);
  }, 120000);
});

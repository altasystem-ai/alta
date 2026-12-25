// What OpenClaw receives for every agent of every chart of this repository stays byte-identical (alta-runtime §3, §6):
// the plan card of agent.create, the argv of every `openclaw` call its run makes (agents add, set-identity, the tools
// written in OpenClaw's config, each automation's cron add) and the text files written into the workspace. The
// reference is tests/fixtures/openclaw-golden.json, written once from the adapter as it was before charts named Alta
// tools (GOLDEN_WRITE=1 writes it again: only on purpose, after reading the difference). Runs on the fake openclaw,
// in a temporary home (ALTA_SANDBOX=1).
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { withDefaults } from "../core/charts/values";
import { calls, sandboxEnv } from "./helpers/server";
import { chartAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const GOLDEN = join(ROOT, "tests/fixtures/openclaw-golden.json");
const home = mkdtempSync(join(tmpdir(), "world-openclaw-golden-"));
Object.assign(process.env, sandboxEnv(home));
const create = (await import("../server/exec/agent-chart.mjs" as any)).default.byId["agent.create"];

/** The charts with agents, wherever they are in the repository (the generated docs aside). */
const CHARTS = ["agents", "engine", "registry/charts/note-keeper", "examples/chart-team/studio", "examples/chart-agent/morning-brief",
  "examples/chart-agent/teaser-editor", "examples/charts-repo/checkouts/tea-timer", "examples/charts-repo/checkouts/sky-notes",
  "tests/fixtures/charts/pinned-brief", "runtimes/conformance/hello", "runtimes/conformance/clock", "runtimes/conformance/drill"];
const RENDER = { timezone: "Europe/Paris", owner_display: "Sam", owner_name: "Sam" };
const state = join(home, ".local/state/alta");

const scrub = (s: string) => s.split(home).join("~");
function tree(dir: string, base = dir): Record<string, string> {
  if (!existsSync(dir)) return {};
  return Object.fromEntries(readdirSync(dir).sort().flatMap(f => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? Object.entries(tree(p, base)) : [[relative(base, p), scrub(readFileSync(p, "utf8"))]];
  }));
}

async function observe() {
  const out: Record<string, unknown> = {};
  for (const rel of CHARTS) {
    const folder = join(ROOT, rel);
    const c = chartAt(join(folder, "chart.json"));
    for (const a of c.agents ?? []) {
      if (a.id === "main") continue;
      mkdirSync(join(state, "charts", c.id), { recursive: true });
      writeFileSync(join(state, "charts", c.id, "release.json"), JSON.stringify({ chart: c.id, version: c.version, digest: "0".repeat(64),
        values: withDefaults(c.values, {}), render: RENDER, installedAt: "2026-12-01T00:00:00Z", conditions: {}, folder }));
      for (const f of readdirSync(home).filter(f => f.startsWith(".fake-openclaw-"))) rmSync(join(home, f), { force: true });
      rmSync(join(home, ".openclaw"), { recursive: true, force: true });
      const args = { chart: c.id, agent: a.id };
      const card = await create.plan(args, await create.probe(args, {}), {});
      delete card.planIntegrity;
      const n = calls(home).length;
      const result = await create.run(args, { log() {} });
      const argv = calls(home).slice(n).filter(x => x.bin === "openclaw").map(x => x.argv.map(scrub));
      out[`${rel}#${a.id}`] = { card, result, argv, files: tree(join(home, ".openclaw", `workspace-${a.id}`)) };
    }
  }
  return out;
}

describe("OpenClaw receives the same for every chart", () => {
  it("agent.create: card, argv and files as the reference", async () => {
    const seen = await observe();
    if (process.env.GOLDEN_WRITE === "1") writeFileSync(GOLDEN, `${JSON.stringify(seen, null, 2)}\n`);
    const want = JSON.parse(readFileSync(GOLDEN, "utf8"));
    expect(Object.keys(seen).sort()).toEqual(Object.keys(want).sort());
    for (const k of Object.keys(want)) expect(seen[k], k).toEqual(want[k]);
  }, 120000);
});

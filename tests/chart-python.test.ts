// The engine's scripts read a chart with their own reader (engine/lib/alta_chart.py), which must say of every chart of
// this repository what the server's says (core/charts/short.ts).
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { shortOf } from "../core/charts/short";
import { readChart } from "../server/lib/chart-file.mjs";

const ROOT = join(import.meta.dirname, "..");
const READ = "import json,sys;sys.path.insert(0,sys.argv[1]);import alta_chart;print(json.dumps([alta_chart.load(d) for d in sys.argv[2:]]))";
/** What the scripts do not read: the steps, their proofs, and what the plugins bring. */
const LEFT = ["schema", "parts", "proofs", "repairs", "capabilities", "locality", "skills", "mcp", "license", "homepage", "keywords", "price", "icon", "extensions", "external", "plugins"];

describe("a chart, read by the engine's scripts", () => {
  const dirs = execFileSync("git", ["ls-files", "-co", "--exclude-standard", "*chart.json"], { cwd: ROOT, encoding: "utf8" }).split("\n")
    .filter(f => /(^|\/)chart\.json$/.test(f)).map(f => join(ROOT, dirname(f))).filter(d => { const s = shortOf(readChart(d)); return s && !s.problems.length; });
  const read = JSON.parse(execFileSync("python3", ["-I", "-c", READ, join(ROOT, "engine/lib"), ...dirs], { encoding: "utf8", maxBuffer: 1 << 26 }));
  it("there are charts to read", () => expect(dirs.length).toBeGreaterThan(1));
  it.each(dirs.map((d, i) => [d.slice(ROOT.length + 1), i] as const))("%s", (_, i) => {
    // The skills and the servers of an agent come with its plugins, which the scripts list by their folders.
    const bare = (c: Record<string, any>) => ({ ...c, ...(c.agents ? { agents: c.agents.map(({ skills: _, plugins: __, permissions: p, ...a }: any) =>
      ({ ...a, permissions: { ...p, tools: { ...p.tools, allow: p.tools.allow.filter((t: string) => !/^mcp\..+\.\*$/.test(t)) } } })) } : {}) });
    const mine = Object.fromEntries(Object.entries(bare(readChart(dirs[i]))).filter(([k]) => !LEFT.includes(k)));
    const theirs = Object.fromEntries(Object.entries(bare(read[i])).filter(([k]) => !LEFT.includes(k)));
    for (const k of Object.keys(mine)) expect({ [k]: theirs[k] }, k).toEqual(JSON.parse(JSON.stringify({ [k]: mine[k] })));
  });
});

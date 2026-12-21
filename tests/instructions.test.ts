// The engine's rules in the main agent's instructions file, checked and put back by themselves (RFC 0046): the check
// `instructions`, the repair `instructions.restore` and the guard round that joins them, in a temporary home. The
// program is tests/fakes/bin/alta-instructions: the real engine command (engine/scripts/run/alta-instructions), run
// in that home only. The case of a Mac seen on 2026-12-20: OpenClaw seeded AGENTS.md, none of the engine's blocks was
// in it, and nothing said so.
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";
import { chartProblems } from "../core/charts/chart";
import { REPAIR_KINDS, grantable, repairClass, repairWords } from "../core/charts/repairs";
import { CHECK_TYPE_IDS, checkFix, checkProblems } from "../core/steps/checks";
import { EXECUTORS } from "../core/runs/executors";

const ROOT = join(import.meta.dirname, "..");
const home = mkdtempSync(join(tmpdir(), "world-instructions-"));
const templates = mkdtempSync(join(tmpdir(), "world-oc-templates-"));
writeFileSync(join(templates, "AGENTS.md"), "---\nsummary: starter\n---\n# AGENTS.md - Your Workspace\n\n## Red Lines\n- stock\n");
Object.assign(process.env, sandboxEnv(home, { ALTA_OPENCLAW_TEMPLATES: templates }));
const { runCheck } = await import("../server/checks/index.mjs" as any);
const restore = (await import("../server/exec/instructions-restore.mjs" as any)).default;

const AGENTS = join(home, ".openclaw", "workspace", "AGENTS.md");
const MODULES = readdirSync(join(ROOT, "engine/templates/main-workspace")).filter(f => f.endsWith(".md")).map(f => f.replace(/\.md$/, "")).sort();
const write = (p: string, s: string) => { mkdirSync(dirname(join(home, p)), { recursive: true }); writeFileSync(join(home, p), s); };
const check = () => runCheck({ type: "instructions" }, { home });
const block = (m: string) => new RegExp(`<!-- alta-engine:${m} BEGIN ref=[0-9a-f]{12} -->\\n[\\s\\S]*?<!-- alta-engine:${m} END -->`);
const archived = () => { const d = join(home, ".local/share/archive"); return existsSync(d) ? readdirSync(d, { recursive: true }).map(String).filter(f => f.endsWith(".md")) : []; };

describe("the check instructions and the repair instructions.restore", () => {
  beforeAll(() => { write(".config/alta/system.toml", 'owner = "kuro"\ndisplay_name = "Kuro Test"\n'); });

  it("is in the closed lists: a check type with no field, a safe repair a grant may run, its executor", () => {
    expect(CHECK_TYPE_IDS).toContain("instructions");
    expect(checkProblems("c", { type: "instructions" })).toEqual([]);
    expect(REPAIR_KINDS.find(k => k.kind === "instructions.restore")).toMatchObject({ class: "safe", executor: "instructions.restore", args: [] });
    expect(repairClass("instructions.restore")).toBe("safe");
    expect(grantable("instructions.restore")).toBe(true);
    expect(EXECUTORS.find(e => e.id === "instructions.restore")).toMatchObject({ repair: "auto", writes: true, undo: "none" });
    expect(repairWords({ id: "x", kind: "instructions.restore" }).fr).toMatch(/consignes/);
  });

  it("alta-os declares the proof and its repair; another kind of chart cannot", () => {
    const c = JSON.parse(readFileSync(join(ROOT, "engine/chart.json"), "utf8"));
    expect(c.proofs.alive.find((p: any) => p.id === "agent-instructions")).toMatchObject({ check: { type: "instructions" }, repair: ["restore-instructions"], part: "agents" });
    expect(chartProblems(c).filter((p: any) => p.level !== "warning")).toEqual([]);
    const other = { ...c, kind: "module", main: undefined };
    expect(chartProblems(other).some((p: any) => p.rule === "repair.target" && /system chart only/.test(p.msg))).toBe(true);
  });

  it("before the agents part is applied, nothing is owed: unverifiable", async () => {
    expect(await check()).toMatchObject({ status: "unverifiable" });
  });

  it("the Mac's case: AGENTS.md without any block fails, naming each one, never a path", async () => {
    write(".local/state/alta/steps/agents.json", JSON.stringify({ part: "agents", status: "ok", at: "2026-12-20T18:10:00+01:00" }));
    write(".openclaw/workspace/AGENTS.md", "# AGENTS.md - Your Workspace\n\n## Owner notes\n- keep me\n");
    const r = await check();
    expect(r.status).toBe("fail");
    for (const m of MODULES) expect(r.detail).toContain(`${m} missing`);
    expect(r.detail).not.toContain(home);
    expect(checkFix({ type: "instructions" }, r)?.fr).toMatch(/consignes/);
  });

  it("the repair puts every block back after the owner's text, copies the previous text first, then the check passes", async () => {
    const before = readFileSync(AGENTS, "utf8");
    const logs: string[] = [];
    expect(restore.validate({})).toEqual([]);
    expect(restore.validate({ path: "/etc" })).toEqual(["unknown argument path"]);
    expect(await restore.run({}, { log: (l: string) => logs.push(l) })).toEqual({ ok: true });
    const after = readFileSync(AGENTS, "utf8");
    expect(after.startsWith(before)).toBe(true);
    for (const m of MODULES) expect(after).toMatch(block(m));
    expect(after).toContain("Kuro Test");
    expect(logs.at(-1)).toMatch(/rules put back: .*added.*previous text copied/);
    expect(archived()).toHaveLength(1);
    expect(await check()).toMatchObject({ status: "pass" });
    expect(await restore.run({}, {})).toEqual({ ok: true });
    expect(archived()).toHaveLength(1);
  });

  it("a block cut inside its markers is written again; text after it stays", async () => {
    const good = readFileSync(AGENTS, "utf8");
    const m = MODULES[0];
    writeFileSync(AGENTS, good.replace(block(m), s => s.split("\n").slice(0, 2).join("\n") + `\n<!-- alta-engine:${m} END -->`) + "\n## After\n- kept\n");
    expect((await check()).detail).toContain(`${m} drift`);
    expect(await restore.run({}, {})).toEqual({ ok: true });
    expect(readFileSync(AGENTS, "utf8")).toBe(good + "\n## After\n- kept\n");
  });

  it("broken markers are left to a person: the repair fails and writes nothing", async () => {
    const broken = "# AGENTS.md\n<!-- alta-engine:os-core BEGIN ref=abcdefabcdef -->\n- no end\n";
    writeFileSync(AGENTS, broken);
    const r = await restore.run({}, {});
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/left for a person: .*malformed/);
    expect(readFileSync(AGENTS, "utf8")).toBe(broken);
  });

  it("an absent file is made from the runtime's own template, mode 600", async () => {
    rmSync(AGENTS);
    expect((await check()).detail).toMatch(/file is absent/);
    expect(await restore.run({}, {})).toEqual({ ok: true });
    const t = readFileSync(AGENTS, "utf8");
    expect(t.startsWith("# AGENTS.md - Your Workspace\n")).toBe(true);
    expect(statSync(AGENTS).mode & 0o777).toBe(0o600);
    expect(await check()).toMatchObject({ status: "pass" });
  });
});

describe("the guard puts the rules back by itself (policy auto)", () => {
  const T = Date.parse("2026-12-21T03:00:00Z");
  let guard: any;
  beforeAll(async () => {
    const d = join(home, ".local/state/alta/charts/alta-os");
    mkdirSync(d, { recursive: true });
    const c = JSON.parse(readFileSync(join(ROOT, "engine/chart.json"), "utf8"));
    writeFileSync(join(d, "release.json"), JSON.stringify({ chart: "alta-os", version: c.version, revision: 1, digest: "x", values: {}, installedAt: "2026-12-05T09:00:00Z", conditions: {}, folder: join(ROOT, "engine"), render: {} }));
    write(".config/alta/system.toml", 'owner = "kuro"\ndisplay_name = "Kuro Test"\ntarget = "m-test01"\n');
    guard = await import("../server/charts/guard.mjs" as any);
  });
  // Only this proof is read for real: the others of alta-os pass, so no other repair runs.
  const only = async (c: any) => (c?.type === "instructions" ? runCheck(c, { home }) : { status: "pass", detail: "" });

  it("blocks removed: after the grace, the repair runs, the next round passes and the incident closes as fixed", async () => {
    writeFileSync(AGENTS, "# AGENTS.md - Your Workspace\n\n## Owner notes\n- keep me\n");
    const row = async (now: number) => (await guard.guardOnce({ caps: { repair: true }, now, check: only })).find((r: any) => r.proof === "agent-instructions");
    expect(await row(T)).toMatchObject({ status: "fail", decision: "wait" });
    expect(await row(T + 16 * 60_000)).toMatchObject({ status: "fail", decision: "run", result: "ran" });
    for (const m of MODULES) expect(readFileSync(AGENTS, "utf8")).toMatch(block(m));
    expect(await row(T + 32 * 60_000)).toMatchObject({ status: "pass" });
    const ledger = readFileSync(join(home, ".local/share/lifecycle/guardian/actions.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l));
    expect(ledger.find(l => l.proof === "agent-instructions" && l.result === "ran")).toMatchObject({ repair: "restore-instructions", kind: "instructions.restore", class: "safe" });
    expect(ledger.find(l => l.proof === "agent-instructions" && l.result === "fixed")).toBeTruthy();
  });
});

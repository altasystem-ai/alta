// The machine's document alta.system/1 built by the server (RFC 0004 §4, lot 1d), in a temporary home with the fakes:
// the guard round writes ~/.local/state/alta/system.json (mode 600) from the release records and its own readings;
// agents, automations and skills are `sync: unknown` while the runtime cannot tell (`observe` answers "unknown"); a connection is synced when
// its need has a binding; `since` moves only when a status changes; a machine with no name is named by the round, nothing is
// written under a name that is not one.
// No repair runs: the round's `run` is a fake that is never allowed (the machine switch stays off).
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";
import { checkSystem } from "../core/system/document";
import { chartAt } from "./helpers/charts";

const env = sandboxEnv();
const HOME = env.ALTA_USER_HOME;
Object.assign(process.env, env);

const T = Date.parse("2026-12-07T13:00:00Z");
const TARGET = "m-test01";
const docPath = join(HOME, ".local/state/alta/system.json");
const readDoc = () => JSON.parse(readFileSync(docPath, "utf8"));
const setTarget = (line: string | null) => {
  const f = join(HOME, ".config/alta/system.toml");
  if (line === null) { rmSync(f, { force: true }); return; }
  mkdirSync(join(HOME, ".config/alta"), { recursive: true });
  writeFileSync(f, `${line}\n`);
};

const CHART = {
  schema: "alta.chart/engine", id: "morning-brief", version: "1.2.0", kind: "agent",
  title: { en: "Morning brief", fr: "Point du matin" }, summary: { en: "A brief.", fr: "Un point." },
  author: "someone", license: "MIT", price: "free", origin: "community",
  support: { platforms: [{ os: "macos" }] }, capabilities: ["install"],
  needs: { mind: {}, channel: {} },
  values: { weekly: { kind: "choice", label: { en: "Weekly?", fr: "Chaque semaine ?" }, choices: [{ id: "no", label: { en: "No", fr: "Non" }, recommended: true }, { id: "yes", label: { en: "Yes", fr: "Oui" } }] } },
  agents: [{ id: "brief", name: { en: "Brief", fr: "Brief" }, summary: { en: "Writes the morning brief.", fr: "Écrit le point du matin." }, files: [], model: "need:mind", permissions: { tools: { allow: [], deny: [] } } }],
  skills: [{ slug: "summarize", path: "skills/summarize" }],
  automations: [
    { key: "daily", title: { en: "Every morning", fr: "Chaque matin" }, agent: "brief", schedule: { daily: "08:00" }, message: "m.md", spends: "model" },
    { key: "weekly", title: { en: "Every week", fr: "Chaque semaine" }, agent: "brief", schedule: { daily: "08:00" }, message: "m.md", spends: "model", when: { value: "weekly", is: ["yes"] } },
  ],
  parts: [],
  proofs: { ready: [], alive: [{ id: "ran", check: { type: "automation", key: "daily", ranWithinHours: 26 }, every: "1h", repair: ["rerun"] }] },
  repairs: [{ id: "rerun", kind: "automation.rerun", args: { key: "daily" } }],
};

function install() {
  const folder = mkdtempSync(join(tmpdir(), "chart-"));
  writeFileSync(join(folder, "chart.json"), JSON.stringify(CHART));
  mkdirSync(join(folder, "skills/summarize"), { recursive: true });
  writeFileSync(join(folder, "skills/summarize/SKILL.md"), "---\nname: Summarize notes\ndescription: Summarizes.\n---\n# Summarize\n");
  const d = join(HOME, ".local/state/alta/charts/morning-brief");
  mkdirSync(d, { recursive: true });
  writeFileSync(join(d, "release.json"), JSON.stringify({ chart: "morning-brief", version: "1.2.0", revision: 3, digest: "x", values: {}, installedAt: "2026-12-01T08:00:00Z", conditions: {}, folder, render: {}, bindings: { mind: "claude" }, pinned: true, pinReason: "keep" }));
}

// The fake readings: the automation ran, the Claude sign-in fails.
const check = async (k: { type: string }) => ({ status: k.type === "signin" ? "fail" : "pass" });
const run = async () => { throw new Error("no repair runs in this test"); };
// The runtime cannot tell here (the comparison with what it holds: tests/system-sync.test.ts).
const observe = async () => ({ agents: "unknown", automations: "unknown", skills: "unknown" });

describe("the server's alta.system/1 document", () => {
  let guard: any, D: any;
  beforeAll(async () => {
    install();
    guard = await import("../server/charts/guard.mjs" as any);
    D = await import("../server/system/document.mjs" as any);
  });

  it("a machine with no name: the round names it first (RFC 0004 §8), then writes the document under that name", async () => {
    setTarget(null);
    await guard.guardOnce({ caps: {}, now: T - 600_000, check, run, observe });
    const name = /^target = "(m-[a-z0-9]{6})"$/m.exec(readFileSync(join(HOME, ".config/alta/system.toml"), "utf8"))?.[1];
    expect(name).toBeTruthy();
    expect(readDoc().target).toBe(name);
    rmSync(docPath);
    rmSync(join(HOME, ".local/state/alta/guard"), { recursive: true, force: true });
  });

  it("a name that is not one: kept as the owner wrote it, the round runs and writes no document", async () => {
    setTarget('target = "Mac Mini"');
    await guard.guardOnce({ caps: {}, now: T - 600_000, check, run, observe });
    expect(existsSync(docPath)).toBe(false);
    expect(readFileSync(join(HOME, ".config/alta/system.toml"), "utf8")).toBe('target = "Mac Mini"\n');
    setTarget('target = "local"');
    expect((await D.writeSystem({ guard: { proofs: {} }, now: T, observe })).written).toBe(false);
    expect(existsSync(docPath)).toBe(false);
  });

  it("the guard round writes it, mode 600, valid, with the machine's name in every id", async () => {
    rmSync(join(HOME, ".local/state/alta/guard"), { recursive: true, force: true });
    setTarget(`target = "${TARGET}"`);
    await guard.guardOnce({ caps: {}, now: T, check, run, observe });
    expect(statSync(docPath).mode & 0o777).toBe(0o600);
    const doc = readDoc();
    expect(checkSystem(doc)).toEqual([]);
    expect(doc).toMatchObject({ format: "alta.system/1", at: "2026-12-07T13:00:00.000Z", target: TARGET, repair: "auto" });
    // The channel need has no provider: its need step is left to do (RFC 0004 §6).
    expect(doc.todo).toEqual([{ chart: "morning-brief", space: "default", step: "need-channel", title: { en: "How it sends its messages", fr: "Comment il envoie ses messages" }, why: "NeedUnmet", needs: "person",
      objects: [`${TARGET}/default/morning-brief/connection/channel`] }]);
    expect(doc.outside).toBeUndefined();
    expect(doc.releases).toHaveLength(1);
    const r = doc.releases[0];
    expect(r).toMatchObject({ chart: "morning-brief", version: "1.2.0", revision: 3, pinned: true, target: TARGET });
    expect(r.observedRevision).toBeUndefined();
    expect(r.space).toBe("default");
    for (const o of r.objects) expect(o.id.startsWith(`${TARGET}/default/morning-brief/${o.kind}/`)).toBe(true);
  });

  it("agents, automations and skills: not observed yet; health from the proofs that name them, else unknown", () => {
    const by = Object.fromEntries(readDoc().releases[0].objects.map((o: any) => [o.id.split("/").slice(3).join("/"), o]));
    // No alive proof names them: never healthy without a proof (until `observe` says they are there).
    expect(by["agent/brief"]).toMatchObject({ title: { en: "Brief", fr: "Brief" }, summary: { en: "Writes the morning brief.", fr: "Écrit le point du matin." }, sync: "unknown", health: "unknown", reason: "NotObserved", since: "2026-12-07T13:00:00.000Z" });
    // A skill with no title: the name its SKILL.md writes.
    expect(by["skill/summarize"]).toMatchObject({ title: { en: "Summarize notes", fr: "Summarize notes" }, sync: "unknown", health: "unknown", reason: "NotObserved" });
    // A summary is an agent's, from its chart; the other objects have none.
    expect(by["skill/summarize"].summary).toBeUndefined();
    expect(by["automation/daily"].summary).toBeUndefined();
    expect(by["automation/daily"]).toMatchObject({ title: { en: "Every morning", fr: "Chaque matin" }, sync: "unknown", health: "healthy", readAt: "2026-12-07T13:00:00.000Z" });
    // An automation whose `when` does not hold is not wanted.
    expect(by["automation/weekly"]).toBeUndefined();
    // A proof with no title: the standard sentence of its check type, its fields filled in.
    expect(by["proof/alive/ran"]).toMatchObject({ title: { en: "The automation daily ran in the last 26 h", fr: "L'automatisation daily a tourné dans les dernières 26 h" }, health: "healthy", repairs: ["rerun"] });
    expect(by["proof/alive/ran"].sync).toBeUndefined();
  });

  it("connections: a bound need is synced, an unbound one is missing; the provider's proof gives health after its grace", () => {
    const r = readDoc().releases[0];
    const by = Object.fromEntries(r.objects.map((o: any) => [o.id.split("/").slice(3).join("/"), o]));
    // One failure of the Claude sign-in: still within the grace of 2.
    expect(by["connection/mind"]).toMatchObject({ title: { en: "Claude", fr: "Claude" }, sync: "synced", health: "healthy" });
    expect(by["proof/alive/need-claude"]).toMatchObject({ health: "healthy", repairs: ["need-claude-again"] });
    expect(by["connection/channel"]).toMatchObject({ sync: "out-of-sync", health: "missing", reason: "ObjectMissing", wanted: true, seen: false });
    expect(r).toMatchObject({ sync: "out-of-sync", health: "missing" });
  });

  it("the next round: the failing proof is degraded; `since` moves only for what changed", async () => {
    await guard.guardOnce({ caps: {}, now: T + 300_000, check, run, observe });
    const doc = readDoc();
    expect(checkSystem(doc)).toEqual([]);
    const by = Object.fromEntries(doc.releases[0].objects.map((o: any) => [o.id.split("/").slice(3).join("/"), o]));
    const later = "2026-12-07T13:05:00.000Z";
    expect(doc.at).toBe(later);
    expect(by["proof/alive/need-claude"]).toMatchObject({ health: "degraded", reason: "ProofFails", since: later, readAt: later });
    expect(by["connection/mind"]).toMatchObject({ sync: "synced", health: "degraded", reason: "ProofFails", since: later });
    expect(by["agent/brief"].since).toBe("2026-12-07T13:00:00.000Z");
    expect(by["proof/alive/ran"].since).toBe("2026-12-07T13:00:00.000Z");
    expect(doc.releases[0]).toMatchObject({ sync: "out-of-sync", health: "degraded" });
    // The guard asks for the sign-in again (the machine switch is off): a todo, the provider's sign-in step, first.
    expect(doc.todo.map((x: any) => [x.step, x.why, x.needs])).toEqual([["signin-need-claude", "SigninMissing", "person"], ["need-channel", "NeedUnmet", "person"]]);
    expect(doc.todo[0].title.en).toMatch(/Claude/);
  });

  it("the proof passes again: its todo closes by itself", async () => {
    await guard.guardOnce({ caps: {}, now: T + 600_000, check: async () => ({ status: "pass" }), run, observe });
    expect(readDoc().todo.map((x: any) => x.step)).toEqual(["need-channel"]);
  });

  it("an alive proof's health from the guard's readings", () => {
    const p = { id: "x", check: { type: "bin" } };
    expect(D.proofHealth(p, undefined, undefined)).toEqual({ status: "unknown" });
    expect(D.proofHealth(p, { failures: 0, incident: null, lastAt: T }, { status: "unverifiable" })).toMatchObject({ status: "unknown" });
    expect(D.proofHealth(p, { failures: 0, incident: null, lastAt: T }, { status: "not-due" })).toMatchObject({ status: "healthy" });
    expect(D.proofHealth(p, { failures: 1, incident: { failures: 1 }, lastAt: T }, { status: "fail" })).toMatchObject({ status: "healthy" });
    expect(D.proofHealth({ ...p, grace: 1 }, { failures: 1, incident: { failures: 1 }, lastAt: T }, { status: "fail" })).toMatchObject({ status: "degraded", reason: "ProofFails" });
    expect(D.proofHealth(p, { failures: 3, incident: { failures: 3 }, lastAt: T }, { status: "fail", result: "ran" })).toMatchObject({ status: "progressing" });
  });

  // An install under way (alta-chart §14 conditions, by step of the install quest; the table of RFC 0004 §2).
  const INSTALL = {
    id: "night-desk", kind: "agent", title: { en: "Night desk", fr: "Bureau de nuit" },
    agents: [{ id: "keeper", name: { en: "Keeper", fr: "Gardien" } }],
    automations: [{ key: "nightly", title: { en: "Every night", fr: "Chaque nuit" } }],
    parts: [
      { id: "agent", title: { en: "Add the keeper", fr: "Ajouter le gardien" }, do: "agent.create", args: { agent: "keeper" } },
      { id: "schedule", title: { en: "Turn on the night round", fr: "Allumer la ronde de nuit" }, do: "automation.enable", args: { key: "nightly" } },
    ],
    proofs: { alive: [
      { id: "kept", check: { type: "agent", id: "keeper" } },
      { id: "ran", part: "schedule", check: { type: "automation", key: "nightly", ranWithinHours: 26 } },
    ] },
  };
  const at = new Date(T).toISOString();
  const passed = { proofs: { "night-desk/kept": { failures: 0, incident: null, lastAt: T }, "night-desk/ran": { failures: 0, incident: null, lastAt: T } } };
  const withConditions = (conditions: Record<string, unknown>) => {
    const doc = D.buildDocument({ target: TARGET, at, guard: passed,
      releases: [{ record: { chart: "night-desk", version: "1.0.0", revision: 1, conditions }, chart: INSTALL, raw: INSTALL, chosen: {} }] });
    expect(checkSystem(doc)).toEqual([]);
    const r = doc.releases[0];
    return { r, by: Object.fromEntries(r.objects.map((o: any) => [o.id.split("/").slice(3).join("/"), o])) };
  };

  it("an install under way: at the consent, nothing applied, its parts and what they create are progressing", () => {
    const { r, by } = withConditions({ "part-agent": { state: "Planned", since: at }, "part-schedule": { state: "NeedsInput", reason: "ValueMissing", since: at } });
    expect(r.health).toBe("progressing");
    expect(by["proof/part/agent"]).toMatchObject({ title: { en: "Add the keeper", fr: "Ajouter le gardien" }, sync: "unknown", health: "progressing" });
    expect(by["proof/part/schedule"]).toMatchObject({ health: "progressing", reason: "ValueMissing" });
    // Its alive proof passed, but the part that creates it is not done: progressing, not healthy.
    expect(by["agent/keeper"]).toMatchObject({ sync: "unknown", health: "progressing" });
    expect(by["automation/nightly"]).toMatchObject({ health: "progressing", reason: "ValueMissing" });
    // An alive proof that names the part waits for it too.
    expect(by["proof/alive/ran"]).toMatchObject({ health: "progressing" });
    expect(by["proof/alive/kept"]).toMatchObject({ health: "healthy" });
  });

  it("an install under way: a part that failed is degraded, and so is what it creates", () => {
    const { r, by } = withConditions({ "part-agent": { state: "Ready", since: at }, "part-schedule": { state: "Failed", reason: "ApplyFailed", since: at, detail: "a line of the program" } });
    expect(r.health).toBe("degraded");
    expect(by["proof/part/schedule"]).toMatchObject({ health: "degraded", reason: "ApplyFailed" });
    // Why its run failed goes with it (alta-chart §14, `detail`), on one line.
    expect(by["proof/part/schedule"].message).toBe("a line of the program");
    expect(by["automation/nightly"]).toMatchObject({ health: "degraded", reason: "ApplyFailed" });
    // A Ready part is not listed, and what it created keeps the health of its proofs.
    expect(by["proof/part/agent"]).toBeUndefined();
    expect(by["agent/keeper"]).toMatchObject({ health: "healthy" });
  });

  it("an install done: every part Ready changes nothing; what is not a condition is left out", () => {
    const none = withConditions({});
    const ready = withConditions({ "part-agent": { state: "Ready", since: at }, "part-schedule": { state: "Ready", since: at } });
    expect(ready.r).toEqual(none.r);
    expect(withConditions({ "part-agent": { state: "Done" }, "../x": { state: "Failed" } }).r).toEqual(none.r);
    expect(none.r.health).toBe("healthy");
    expect(none.by["agent/keeper"]).toMatchObject({ health: "healthy" });
  });

  it("a connection reads its provider's proof from the installed system chart, whatever its id", () => {
    const sys = { id: "base-os", kind: "system", title: { en: "Base", fr: "Base" }, proofs: { alive: [{ id: "need-claude", grace: 1, check: { type: "signin", id: "claude" } }] } };
    const app = { id: "night-desk", kind: "agent", title: { en: "Night desk", fr: "Bureau de nuit" }, needs: { mind: {} } };
    const doc = D.buildDocument({ target: TARGET, at, guard: { proofs: { "base-os/need-claude": { failures: 1, incident: { failures: 1 }, lastAt: T } } }, round: [],
      releases: [
        { record: { chart: "base-os", version: "1.0.0", revision: 1, conditions: {} }, chart: sys, raw: sys, chosen: {} },
        { record: { chart: "night-desk", version: "1.0.0", revision: 1, conditions: {}, bindings: { mind: "claude" } }, chart: app, raw: app, chosen: {} },
      ] });
    expect(checkSystem(doc)).toEqual([]);
    const conn = doc.releases.find((r: any) => r.chart === "night-desk").objects.find((o: any) => o.kind === "connection");
    expect(conn).toMatchObject({ sync: "synced", health: "degraded", reason: "ProofFails" });
  });

  it("the main agent's object carries the name chosen at the install", () => {
    const sys = { id: "base-os", kind: "system", title: { en: "Base", fr: "Base" }, main: { name: "$name" }, values: { name: { kind: "text", label: { en: "Its name", fr: "Son nom" } } } };
    const doc = D.buildDocument({ target: TARGET, at, guard: { proofs: {} }, round: [],
      releases: [{ record: { chart: "base-os", version: "1.0.0", revision: 1, conditions: {}, values: { name: "Nova" } }, chart: sys, raw: sys, chosen: { name: "Nova" } }] });
    expect(checkSystem(doc)).toEqual([]);
    expect(doc.releases[0].objects.find((o: any) => o.kind === "agent")).toMatchObject({ title: { en: "Nova", fr: "Nova" } });
  });

  it("nothing installed: an empty document that passes its check", () => {
    const doc = D.buildDocument({ target: TARGET, at: new Date(T).toISOString(), releases: [], guard: { proofs: {} } });
    // Nothing bound, no catalog given: every provider of the table available, nothing used; the setup not started.
    expect(doc).toEqual({ format: "alta.system/1", at: "2026-12-07T13:00:00.000Z", target: TARGET, repair: "auto", alert: { status: "none" },
      spaces: [{ id: "default", title: "This machine", sync: "unknown", health: "unknown", roles: {} }], releases: [], todo: [],
      connections: expect.any(Array), setup: { done: false, steps: 0, left: 0 }, defaults: [] });
    expect(doc.connections.every((c: any) => c.status === "available" && !c.usedBy.length)).toBe(true);
    expect(checkSystem(doc)).toEqual([]);
  });
});

describe("the catalog's agents (GET /api/charts)", () => {
  const chartAt = (p: string) => chartAt(join(import.meta.dirname, "..", p, "chart.json"));
  let R: any;
  beforeAll(async () => { R = await import("../server/lib/releases.mjs" as any); });

  it("each agent's id, name and summary, never its files, prompt or model", () => {
    expect(R.catalogAgents(CHART)).toEqual([{ id: "brief", name: { en: "Brief", fr: "Brief" }, summary: { en: "Writes the morning brief.", fr: "Écrit le point du matin." } }]);
    const bare = { ...CHART, agents: [{ ...CHART.agents[0], summary: undefined }] };
    expect(R.catalogAgents(bare)).toEqual([{ id: "brief", name: { en: "Brief", fr: "Brief" } }]);
    expect(R.catalogAgents({ ...CHART, agents: undefined })).toEqual([]);
  });

  it("a system chart's main agent: the name chosen at the install, a fixed word before it is chosen", () => {
    expect(R.catalogAgents(chartAt("engine"))).toEqual([{ id: "main", name: { en: "Main agent", fr: "Agent principal" } }]);
    expect(R.catalogAgents(chartAt("engine"), { name: " Nova " })).toEqual([{ id: "main", name: { en: "Nova", fr: "Nova" } }]);
    expect(R.catalogAgents(chartAt("engine"), { name: "" })).toEqual([{ id: "main", name: { en: "Main agent", fr: "Agent principal" } }]);
    expect(R.catalogAgents({ kind: "system", main: { name: { en: "Ada", fr: "Ada" } } })).toEqual([{ id: "main", name: { en: "Ada", fr: "Ada" } }]);
  });

  it("served for every chart of the catalog", async () => {
    const { describeHost } = await import("../server/lib/mode.mjs" as any);
    const list = R.catalog(describeHost());
    const os = list.find((c: any) => c.id === "alta-os");
    expect(os.agents).toEqual([{ id: "main", name: { en: "Main agent", fr: "Agent principal" } }]);
    for (const c of list) {
      expect(Array.isArray(c.agents)).toBe(true);
      for (const a of c.agents) expect(Object.keys(a).every(k => ["id", "name", "summary"].includes(k))).toBe(true);
    }
  });
});

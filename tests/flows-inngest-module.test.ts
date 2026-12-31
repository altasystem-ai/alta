// The worker's choice of flows to serve (runners/inngest/serving.mjs) and the settings the module flows-inngest writes
// (server/flows/inngest.mjs): which flows are served, when the worker must register again, where Inngest's address and
// keys come from, and which engine a run starts on when none is asked.
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
// @ts-expect-error plain .mjs modules
import { registry, servable } from "../runners/inngest/serving.mjs";
// @ts-expect-error plain .mjs modules
import { defaultEngine, inngestBase, inngestEnvFile, inngestInstalled } from "../server/flows/inngest.mjs";

const entry = (id: string, title = id) => ({ id, dir: `/flows/${id}`, flow: { id, title: { en: title }, steps: [] }, files: [] });

describe("the worker: which flows of the machine it serves", () => {
  it("serves the valid and approved flows; says why the others are not", () => {
    const r = servable([entry("a"), entry("b"), { id: "c", dir: "/flows/c", files: [], error: "flow.json: not JSON" }],
      (dir: string) => (dir.endsWith("/b") ? ["scripts/x.mjs: not approved as it is now"] : []));
    expect(r.flows.map((f: { id: string }) => f.id)).toEqual(["a"]);
    expect(r.skipped).toEqual([{ id: "b", why: "scripts/x.mjs: not approved as it is now" }, { id: "c", why: "flow.json: not JSON" }]);
  });
  it("its mark changes when a flow is added, approved, renamed or removed, and only then", () => {
    const none = () => [];
    const m = (entries: unknown[], p: (d: string) => string[] = none) => servable(entries, p).mark;
    expect(m([entry("a"), entry("b")])).toBe(m([entry("b"), entry("a")]));
    expect(m([entry("a")])).not.toBe(m([entry("a"), entry("b")]));
    expect(m([entry("a")], () => ["not approved"])).not.toBe(m([entry("a")]));
    expect(m([entry("a", "One")])).not.toBe(m([entry("a", "Two")]));
  });
  it("a check that throws is a flow not served, never a worker that stops", () => {
    const r = servable([entry("a")], () => { throw new Error("unreadable"); });
    expect(r.flows).toEqual([]);
    expect(r.skipped).toEqual([{ id: "a", why: "unreadable" }]);
  });
});

describe("Inngest's settings: the environment, then the module's file, then inngest dev", () => {
  let home = "";
  const saved: Record<string, string | undefined> = {};
  const KEYS = ["ALTA_FLOWS_HOME", "INNGEST_BASE_URL", "INNGEST_EVENT_KEY", "INNGEST_SIGNING_KEY"];
  beforeEach(() => {
    home = mkdtempSync(join(tmpdir(), "alta-inngest-env-"));
    for (const k of KEYS) { saved[k] = process.env[k]; delete process.env[k]; }
    process.env.ALTA_FLOWS_HOME = home;
  });
  afterEach(() => {
    for (const k of KEYS) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; }
    rmSync(home, { recursive: true, force: true });
  });
  const write = (text: string) => { mkdirSync(home, { recursive: true }); writeFileSync(join(home, "inngest.env"), text, { mode: 0o600 }); };

  it("no file: the address of inngest dev, not installed, runs start on the local engine", async () => {
    expect(inngestEnvFile()).toEqual({});
    expect(inngestBase()).toBe("http://127.0.0.1:8288");
    expect(inngestInstalled()).toBe(false);
    expect(await defaultEngine()).toBe("local");
  });
  it("reads the three names it knows and nothing else of the file", () => {
    write("INNGEST_BASE_URL=http://127.0.0.1:9/\nINNGEST_EVENT_KEY=abc\nINNGEST_SIGNING_KEY=def\nALTA_FLOWS_QUEUE_PASSWORD=zz\nPATH=/evil\n# a comment\n");
    expect(inngestEnvFile()).toEqual({ INNGEST_BASE_URL: "http://127.0.0.1:9/", INNGEST_EVENT_KEY: "abc", INNGEST_SIGNING_KEY: "def" });
    expect(inngestBase()).toBe("http://127.0.0.1:9");
    expect(inngestInstalled()).toBe(true);
  });
  it("the environment wins over the file", () => {
    write("INNGEST_BASE_URL=http://127.0.0.1:9\nINNGEST_EVENT_KEY=abc\n");
    process.env.INNGEST_BASE_URL = "http://127.0.0.1:10";
    expect(inngestBase()).toBe("http://127.0.0.1:10");
  });
  it("installed but not answering: runs start on the local engine", async () => {
    write("INNGEST_BASE_URL=http://127.0.0.1:9\nINNGEST_EVENT_KEY=abc\n");
    expect(await defaultEngine()).toBe("local");
  });
});

describe("the quest that installs the flows engine", () => {
  it("core.flows is the install of the chart flows-inngest (from), after the memory, and a Mac is served its steps", async () => {
    const { readFileSync } = await import("node:fs");
    const { allQuests } = await import("../core/quests/standard");
    const { servedGame } = await import("../packages/ui/harness/wake");
    const content = JSON.parse(readFileSync(join(__dirname, "../content/branches.json"), "utf8"));
    const q = content.branches.flatMap((b: any) => b.quests).find((x: any) => x.uid === "core.flows");
    expect(q.from).toEqual({ chart: "flows-inngest", parts: ["install"], needs: ["database"], ready: true });
    expect(q.requires).toEqual(["core.settle"]);
    const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "audio", "keychain", "terminal", "local-device", "sudo"] };
    const served = allQuests(servedGame(mac as never)).find(x => x.q.uid === "core.flows")!.q;
    const steps = served.steps as { id: string; selector?: string; run?: { do?: string; args?: Record<string, unknown> } }[];
    expect(steps.map(s => [s.id, s.selector])).toEqual([["consent", "consent"], ["requires-alta-os", "consent"], ["need-database", "need:database"], ["part-install", "part:install"], ["ready-1", "ready"]]);
    expect(steps.find(s => s.selector === "part:install")?.run).toMatchObject({ do: "workflow.install", args: { id: "flows-inngest" } });
  });
});

describe("what Inngest was told of", () => {
  it("a flow that changed and kept its id is told again until a sync goes through; one that left is gone at once", () => {
    const r = registry();
    expect(r.pending()).toBe(false);
    r.serve(["a", "b"]);
    expect([r.pending(), r.ids()]).toEqual([true, []]);
    r.told(r.ticket());
    expect([r.pending(), r.ids()]).toEqual([false, ["a", "b"]]);
    r.serve(["a", "b"]);   // the schedule of `a` changed: the sync that says it has not gone through yet
    expect([r.pending(), r.ids()]).toEqual([true, ["a", "b"]]);
    const late = r.ticket();
    r.serve(["b"]);        // changed again while that sync was going
    r.told(late);
    expect([r.pending(), r.ids()]).toEqual([true, ["b"]]);
    r.told(r.ticket());
    expect(r.pending()).toBe(false);
  });
});

describe("its state when the machine's Postgres does not answer", () => {
  it("the first reading that fails says it does not work: never \"Works\" for a grace period", async () => {
    const { proofHealth } = await import("../server/system/document.mjs" as any);
    const chart = JSON.parse(readFileSync(join(import.meta.dirname, "..", "modules", "flows-inngest", "chart.json"), "utf8"));
    const alive = chart.extensions["ai.altasystem.engine"].proofs.alive, store = alive.find((x: { id: string }) => x.id === "store-up");
    const first = { lastAt: Date.now(), failures: 1, incident: { failures: 1 } };
    expect(proofHealth(store, first, { status: "fail" })).toMatchObject({ status: "degraded", reason: "ProofFails" });
    // Installing it again does not start a Postgres: no part is offered for it, and a Postgres that is stopped is no
    // difference of the part. The machine's own chart starts it again.
    expect(store.part).toBeUndefined();
    const parts = chart.extensions["ai.altasystem.engine"].parts;
    expect(parts.flatMap((x: { proof?: { type: string }[] }) => x.proof ?? []).some((x: { type: string }) => x.type === "database")).toBe(false);
    expect(proofHealth(store, { lastAt: Date.now(), failures: 0, incident: null }, { status: "pass" })).toMatchObject({ status: "healthy" });
  });
});

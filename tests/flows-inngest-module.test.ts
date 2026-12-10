// The worker's choice of flows to serve (runners/inngest/serving.mjs) and the settings the module flows-inngest writes
// (server/flows/inngest.mjs): which flows are served, when the worker must register again, where Inngest's address and
// keys come from, and which engine a run starts on when none is asked.
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
// @ts-expect-error plain .mjs modules
import { servable } from "../runners/inngest/serving.mjs";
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
    write("INNGEST_BASE_URL=http://127.0.0.1:9/\nINNGEST_EVENT_KEY=abc\nINNGEST_SIGNING_KEY=def\nALTA_INNGEST_POSTGRES_URI=postgres://me@127.0.0.1:5432/inngest\nPATH=/evil\n# a comment\n");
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

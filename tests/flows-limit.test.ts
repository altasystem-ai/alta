// An account at its limit (alta-flow-0.1 §4): the step waits for the limit to end and begins again; it is no failed try.
import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Flow } from "../core/flows/flow";
import { begin, ready, retryAfter, settle, sooner, startRun } from "../core/flows/run";
import { doAgent } from "../server/flows/doers.mjs";
import { accountLimit, limitEnd } from "../server/lib/limit.mjs";
import { unreachedUntil } from "../server/lib/unreached.mjs";

const NOW = Date.parse("2026-12-24T10:01:04Z");   // 17:01 in Bangkok
const flow = { schema: "alta.flow/0.1", id: "one", version: "0.1.0", title: { en: "One", fr: "Un" }, inputs: {}, outputs: [],
  steps: [{ id: "read", title: { en: "Read", fr: "Lire" }, by: "agent", agent: "main", brief: "briefs/read.md", writes: ["notes"] }] } as unknown as Flow;

describe("an account at its limit", () => {
  it("the time the limit ends is read from what Claude Code says", () => {
    const end = (s: string) => limitEnd(s, NOW);
    expect(end("You've hit your 5-hour limit · resets 5:10pm (Asia/Bangkok)")).toBe("2026-12-24T10:11:04.000Z");
    expect(end("You've hit your 5-hour limit · resets 2am (Asia/Bangkok)")).toBe("2026-12-24T19:01:04.000Z");
    expect(end("You've hit your weekly limit · resets Dec 26, 9am (Asia/Bangkok)")).toBe("2026-12-26T02:01:04.000Z");
    expect(end("You've hit your weekly limit · resets Jan 1, 9am (UTC)")).toBe("2027-01-01T09:01:04.000Z");
    expect(end("You've hit your session limit")).toBe("2026-12-24T10:31:04.000Z");
    expect(end("the book speaks of a limit")).toBeNull();
    expect(end("")).toBeNull();
  });

  it("an end nobody said is never given as one: only a time to try again", () => {
    const said = (s: string) => accountLimit(s, NOW);
    for (const s of ["You've hit your usage limit", "You've hit your weekly limit · resets Monday 9am", "Claude usage limit reached"]) expect(said(s), s).toEqual({ retryAt: "2026-12-24T10:31:04.000Z" });
    expect(said("You've hit your usage limit. Upgrade to Pro or try again in 3 days 4 hours 5 minutes.")).toEqual({ until: "2026-12-27T14:07:04.000Z" });
    expect(said("You've hit your 5-hour limit · resets 5:10pm (Asia/Bangkok)")).toEqual({ until: "2026-12-24T10:11:04.000Z" });
    expect(said("something else")).toBeNull();
  });

  it("the step waits, even with no retry; no try is counted, and the run goes on", () => {
    const at = "2026-12-24T10:01:04.000Z", until = "2026-12-24T10:11:04.000Z";
    let r = begin(flow, startRun(flow, "20261224-limit1", {}, at), "read", at);
    r = settle(flow, r, "read", { ok: false, error: "You've hit your 5-hour limit", until }, at);
    expect(r.steps.read).toMatchObject({ state: "waiting", tries: 0, until, error: "You've hit your 5-hour limit" });
    expect(r.state).toBe("running");
    expect(r.error).toBeUndefined();
    expect(ready(flow, r)).toEqual(["read"]);
    expect(retryAfter(flow, r, "read")).toBe(600_000);
    r = begin(flow, r, "read", until);
    expect(r.steps.read.until).toBeUndefined();
    expect(settle(flow, r, "read", { ok: true }, until).state).toBe("done");
  });

  it("a limit lifted early: one step asks before the end announced, and the others begin once an agent has worked", () => {
    const two = { ...flow, steps: ["one", "two", "three"].map(id => ({ ...flow.steps[0], id, writes: [id] })) } as unknown as Flow;
    const t = (min: number) => new Date(NOW + min * 60_000).toISOString();
    const limit = { ok: false as const, error: "You've hit your 5-hour limit", until: t(240) };
    let r = startRun(two, "20261224-limit3", {}, t(0));
    for (const k of ["one", "two", "three"]) r = begin(two, r, k, t(0));
    for (const k of ["one", "two", "three"]) r = settle(two, r, k, limit, t(0));
    const wait = (k: string) => retryAfter(two, r, k)! / 60_000;
    expect([wait("one"), wait("two"), wait("three")]).toEqual([30, 240, 240]);   // an eighth of four hours, for one of them
    r = begin(two, r, "one", t(30));
    expect([wait("two"), wait("three")]).toEqual([240, 240]);                     // it asks: the others wait for what it learns
    r = settle(two, r, "one", limit, t(30));
    expect([wait("one"), wait("two")]).toEqual([210 / 8, 240]);                   // still at its limit
    r = settle(two, begin(two, r, "one", t(57)), "one", { ok: true }, t(60));
    expect([wait("two"), wait("three")]).toEqual([0, 0]);                         // lifted, three hours early
    expect([sooner(5 * 60_000), sooner(20 * 60_000), sooner(7 * 86_400_000)]).toEqual([5 * 60_000, 10 * 60_000, 2 * 3_600_000]);
  });

  it("Claude Code at its limit gives that outcome, and keeps no session", async () => {
    const dir = mkdtempSync(join(tmpdir(), "alta-limit-")), claude = join(dir, "claude");
    writeFileSync(claude, "#!/bin/sh\necho \"$@\" > args\ncat > /dev/null\necho \"You've hit your 5-hour limit · resets 5:10pm (Asia/Bangkok)\"\nexit 1\n");
    chmodSync(claude, 0o755);
    process.env.ALTA_FLOW_CLAUDE = claude;
    try {
      const o: any = await doAgent({ via: "claude", step: flow.steps[0], input: { dir, run: "20261224-limit2", flow: { id: "one" }, step: "read", round: 1, writes: {} }, text: "Read.", timeoutMs: 10_000, parse: (s: string) => ({ ok: true, note: s }) });
      expect(o.ok).toBe(false);
      expect(o.error).toContain("5-hour limit");
      expect(Date.parse(o.until)).toBeGreaterThan(Date.now());
      expect(readFileSync(join(dir, "args"), "utf8")).toContain("--no-session-persistence");
    } finally { delete process.env.ALTA_FLOW_CLAUDE; }
  });
});

describe("a service out of reach", () => {
  it("is read from what the program says, and from nothing else", () => {
    for (const s of ["API Error: Can't reach the API server — check your internet or DNS (ENOTFOUND)", "Can\u2019t reach the API server", "API Error: Unable to connect to API (ConnectionRefused)", "getaddrinfo ENOTFOUND api.anthropic.com", "API Error: Connection error."])
      expect(unreachedUntil(s, NOW), s).toBe("2026-12-24T10:06:04.000Z");
    for (const s of ["", "Invalid API key", "the author could not reach the server", "You've hit your 5-hour limit"]) expect(unreachedUntil(s, NOW), s).toBeNull();
  });

  it("the step of a cut Internet waits instead of failing", async () => {
    const dir = mkdtempSync(join(tmpdir(), "alta-cut-")), claude = join(dir, "claude");
    writeFileSync(claude, "#!/bin/sh\ncat > /dev/null\necho \"API Error: Can't reach the API server\"\nexit 1\n");
    chmodSync(claude, 0o755);
    process.env.ALTA_FLOW_CLAUDE = claude;
    try {
      const o: any = await doAgent({ via: "claude", step: flow.steps[0], input: { dir, run: "20261224-cut", flow: { id: "one" }, step: "read", round: 1, writes: {} }, text: "Read.", timeoutMs: 10_000, parse: (s: string) => ({ ok: true, note: s }) });
      const at = new Date().toISOString();
      const r = settle(flow, begin(flow, startRun(flow, "20261224-cut", {}, at), "read", at), "read", o, at);
      expect(r.steps.read).toMatchObject({ state: "waiting", tries: 0 });
      expect(r.state).toBe("running");
    } finally { delete process.env.ALTA_FLOW_CLAUDE; }
  });
});

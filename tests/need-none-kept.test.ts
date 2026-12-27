// An optional need the owner left unticked stays left out (alta-chart-extensions-0.2 §4, rule 0): the release record keeps
// `bindings.<need>: "none"`, the steps of the install leave the need's parts out, and an upgrade reads the answer back
// instead of deciding the need again. In a temporary home, with the fakes.
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { bind, type Setup } from "../core/charts/needs";
import { bindingIds, recordedIds } from "../core/charts/bindings";
import { chartAt, writtenAt } from "./helpers/charts";
import { launchServer, sandboxEnv, type Running } from "./helpers/server";

const ROOT = join(import.meta.dirname, "..");
const chart = chartAt(join(ROOT, "examples/chart-agent/morning-brief/chart.json"));

describe("what a release keeps of its needs", () => {
  const setup = (picked?: Record<string, string>): Setup => ({ connected: ["claude", "telegram", "openclaw-browser"], defaults: { mind: "claude", channel: "telegram" }, picked } as unknown as Setup);
  it("none for an optional need left unticked, nothing for one left out because nothing is connected", () => {
    const none = bind(chart, setup({ browser: "none" }), { os: "macos", arch: "arm64" } as never);
    expect(none.browser).toMatchObject({ status: "skip", rule: 0 });
    expect(bindingIds(none).browser).toBeUndefined();
    expect(recordedIds(none).browser).toBe("none");
    const alone = bind(chart, { connected: [], defaults: {} } as unknown as Setup, { os: "macos", arch: "arm64" } as never);
    if (alone.browser.status === "skip") expect(recordedIds(alone).browser).toBeUndefined();
  });
});

describe("the server keeps the answer none", () => {
  const env = sandboxEnv(undefined, { ALTA_CHARTS: join(ROOT, "examples/chart-agent") });
  let srv: Running | undefined, base = "", H: Record<string, string> = {};
  const post = async (path: string, body: unknown) => { const r = await fetch(base + path, { method: "POST", headers: H, body: JSON.stringify(body) }); return { status: r.status, body: await r.json() }; };
  beforeAll(async () => {
    srv = await launchServer(["--allow-install", "--allow-setup"], { env });
    base = srv.base;
    H = { "X-Alta-Token": "test-token", Origin: base, "Content-Type": "application/json" };
  });
  afterAll(() => srv?.stop());

  it("in the record, and at the next plan with no pick", async () => {
    const first = await post("/api/charts/template", { id: "morning-brief", values: {} });
    expect(first.status, JSON.stringify(first.body).slice(0, 400)).toBe(200);
    const a = await post("/api/charts/install", { id: "morning-brief", values: {}, bindings: { browser: "none" } });
    expect(a.status, JSON.stringify(a.body).slice(0, 400)).toBe(200);
    const rel = JSON.parse(readFileSync(join(env.ALTA_USER_HOME, ".local/state/alta/charts/morning-brief/release.json"), "utf8"));
    expect(rel.bindings.browser).toBe("none");
    // The plan of an upgrade, asked with no pick: the answer of the record is read back.
    const again = await post("/api/charts/template", { id: "morning-brief", values: {} });
    expect(again.status).toBe(200);
    expect(again.body.bindings.browser).toMatchObject({ status: "skip", rule: 0 });
    // A new pick comes over the answer kept.
    const other = first.body.bindings.browser.candidates[0];
    if (other) expect((await post("/api/charts/template", { id: "morning-brief", values: {}, bindings: { browser: other } })).body.bindings.browser.provider).toBe(other);
  });
});

describe("the lists of an upgrade follow the parts' conditions", () => {
  // The example chart, with a step of its own made for the optional need only.
  const charts = mkdtempSync(join(tmpdir(), "alta-charts-"));
  cpSync(join(ROOT, "examples/chart-agent/morning-brief"), join(charts, "morning-brief"), { recursive: true });
  const c = writtenAt(join(charts, "morning-brief"));
  c.extensions["ai.altasystem.engine"].parts = [{ id: "inbox", title: { en: "The map", fr: "La carte" }, do: "setup.alta-apply", args: { part: "map" }, undo: "command", proof: [{ type: "part", id: "map" }], last: true, when: { need: "browser" } }];
  writeFileSync(join(charts, "morning-brief/chart.json"), JSON.stringify(c, null, 2));
  const env = sandboxEnv(undefined, { ALTA_CHARTS: charts });
  let srv: Running | undefined, base = "", H: Record<string, string> = {};
  const post = async (path: string, body: unknown) => { const r = await fetch(base + path, { method: "POST", headers: H, body: JSON.stringify(body) }); return { status: r.status, body: await r.json() }; };
  beforeAll(async () => {
    srv = await launchServer(["--allow-install", "--allow-setup"], { env });
    base = srv.base;
    H = { "X-Alta-Token": "test-token", Origin: base, "Content-Type": "application/json" };
  });
  afterAll(() => srv?.stop());

  it("a part of a need left unticked is neither kept nor changed nor new", async () => {
    const a = await post("/api/charts/install", { id: "morning-brief", values: {}, bindings: { browser: "none" } });
    expect(a.status, JSON.stringify(a.body).slice(0, 600)).toBe(200);
    const t = await post("/api/charts/template", { id: "morning-brief", values: {} });
    expect(t.status).toBe(200);
    const ch = t.body.changes;
    expect([...ch.kept, ...ch.changed, ...ch.added]).toContain("agent-brief");
    expect([...ch.kept, ...ch.changed, ...ch.added]).not.toContain("inbox");
  });
});

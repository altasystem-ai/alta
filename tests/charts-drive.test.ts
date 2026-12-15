// An install goes on without its page (docs/standards/alta-chart-0.1.md, "An install goes on without its page"): on a
// server of its own (a temporary home, the fakes, the sandbox, the capability install), the Doctor chart is agreed to
// and its mind bound, as when the owner leaves the install screen while the mind is being connected; the page's
// POST /api/charts/drive then has the server run the steps left (the agent, the morning note). A chart with no
// release is refused (nothing was agreed).
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { calls, launchServer, sandboxEnv, type Running } from "./helpers/server";

let s: Running;
const home = mkdtempSync(join(tmpdir(), "alta-charts-drive-"));
const post = async (path: string, body: unknown) => {
  const r = await fetch(s.base + path, { method: "POST", headers: { "X-Alta-Token": "test-token", Origin: s.base, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { status: r.status, body: await r.json() as Record<string, unknown> };
};
const conditions = () => JSON.parse(readFileSync(join(home, ".local/state/alta/spaces/default/charts/doctor/release.json"), "utf8")).conditions ?? {};

beforeAll(async () => {
  s = await launchServer(["--allow-install", "--allow-setup"], { env: sandboxEnv(home, { ALTA_HOST_MACHINE: "cpu:8,memory:24Gi,disk:200Gi,gpu:1" }), home, timeoutMs: 20_000 });
  expect((await post("/api/charts/install", { id: "alta-os", values: { name: "Nova", slug: "nova", "display-name": "Maya", language: "en", timezone: "Europe/Paris" } })).status).toBe(200);
}, 30_000);
afterAll(async () => {
  if (s && s.proc.exitCode === null) { const gone = new Promise(ok => s.proc.once("exit", ok)); s.stop(); await gone; }
  rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

describe("POST /api/charts/drive", () => {
  it("refuses a chart with no release: nothing was agreed", async () => {
    expect(await post("/api/charts/drive", { id: "doctor" })).toEqual({ status: 404, body: { error: "doctor is not installed here", reason: "NotInstalled" } });
  });

  it("runs the steps left of an install agreed to, once its page went away", async () => {
    expect((await post("/api/charts/consent", { id: "doctor" })).status).toBe(200);
    expect((await post("/api/charts/answer", { id: "doctor", need: "mind", provider: "claude" })).status).toBe(200);
    expect((await post("/api/charts/answer", { id: "doctor", value: "morning-note", answer: true })).status).toBe(200);
    expect(conditions()["part-agent"]).toBeUndefined();
    expect(await post("/api/charts/drive", { id: "doctor" })).toEqual({ status: 202, body: { ok: true, chart: "doctor", space: "default", driving: true } });
    await expect.poll(() => conditions()["part-morning"]?.state, { timeout: 30_000, interval: 250 }).toBe("Ready");
    expect(conditions()["part-agent"]?.state).toBe("Ready");
    expect(calls(home).some(c => c.argv.includes("agents") && c.argv.includes("add") && c.argv.includes("doctor"))).toBe(true);
  }, 40_000);
});

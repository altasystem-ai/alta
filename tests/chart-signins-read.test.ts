// The sign-ins a chart declares, read in the machine's document (RFC 0070): with no account connected, a chart is never
// said to work, and the document gives the step that connects it.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { signinKey, type SigninReading } from "../core/system/signins";
import { checkSystem } from "../core/system/document";
import { sandboxEnv } from "./helpers/server";

Object.assign(process.env, sandboxEnv());
const { buildDocument } = await import("../server/system/document.mjs" as any);
const { signinReleases } = await import("../server/system/signins.mjs" as any);
const NOW = "2026-12-25T04:00:00.000Z";
const chartOf = (id: string) => JSON.parse(readFileSync(join(import.meta.dirname, "..", "modules", id, "chart.json"), "utf8"));

const read = (id: string, step: string, status?: SigninReading["status"], chosen: Record<string, unknown> = {}) => {
  const c = chartOf(id);
  const conditions = Object.fromEntries(c.parts.map((p: any) => [`part-${p.id}`, { state: "Ready", since: NOW }]));
  const rel = { record: { chart: id, version: c.version, revision: 1, installedAt: NOW, conditions, bindings: {} }, chart: c, raw: c, chosen, runtime: "openclaw" };
  const d = buildDocument({
    target: "m-test01", at: NOW, guard: null, releases: [rel],
    signinReadings: status ? { [signinKey(signinReleases([rel])[0], step)]: { status, readAt: NOW } } : {},
  });
  expect(checkSystem(d)).toEqual([]);
  const r = d.releases[0];
  return { r, d, o: r.objects.find((x: any) => x.id.endsWith(`/connection/${step}`)) };
};

describe("a chart's own sign-in", () => {
  it("not done: missing, with the step that connects it, whatever its parts say", () => {
    const { r, d, o } = read("google", "signin-google", "fail");
    expect(o).toMatchObject({ kind: "connection", sync: "out-of-sync", health: "missing", reason: "SigninMissing", readAt: NOW });
    expect(r.health).toBe("missing");
    expect(d.todo).toEqual([expect.objectContaining({ chart: "google", step: "signin-google", why: "SigninMissing", needs: "person", objects: [o.id] })]);
  });
  it("done: healthy, nothing left to do", () => {
    const { d, o } = read("google", "signin-google", "pass");
    expect(o).toMatchObject({ sync: "synced", health: "healthy" });
    expect(d.todo).toEqual([]);
  });
  it("not read yet: unknown, never said to work", () => {
    const { r, o } = read("google", "signin-google");
    expect(o).toMatchObject({ health: "unknown", reason: "NotObserved" });
    expect(r.health).not.toBe("healthy");
  });
  it("an optional one is listed once done only; one whose `when` does not hold, never", () => {
    const id = "marketing-machine", step = "signin-search-console";
    expect(read(id, step, "fail", { "seo-audit": true }).o).toBeUndefined();
    expect(read(id, step, "pass", { "seo-audit": true }).o).toMatchObject({ health: "healthy" });
    expect(read(id, step, "pass", { "seo-audit": false }).o).toBeUndefined();
  });
});

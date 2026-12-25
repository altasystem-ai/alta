// The engine's own automations follow its templates after an update (RFC 0078): the check `automations`, the repair
// `automations.follow` and the guard's rounds that join them, in a temporary home with the fake alta-bootstrap. What the
// real command does to the runtime's jobs is tested by the engine's own selftest (alta-bootstrap selftest, section 4c).
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { chartAt } from "./helpers/charts";
import { sandboxEnv } from "./helpers/server";
import { decideRepair, nextIncident, repairClass, repairWords } from "../core/charts/repairs";
import { checkFix, checkProblems } from "../core/steps/checks";
import { releaseTodos } from "../core/system/todo";

const home = mkdtempSync(join(tmpdir(), "alta-follow-"));
Object.assign(process.env, sandboxEnv(home));
const { runCheck } = await import("../server/checks/index.mjs" as any);
const { forget } = await import("../server/lib/automations-follow.mjs" as any);
const { proofHealth } = await import("../server/system/document.mjs" as any);
const { lineText, lineKind } = await import("../server/charts/tell.mjs" as any);
const repair = (await import("../server/exec/automations-follow.mjs" as any)).default;

const chart = chartAt(join(import.meta.dirname, "..", "engine", "chart.json"));
const says = (x: object) => { writeFileSync(join(home, ".fake-automations.json"), JSON.stringify(x)); forget(); };
const check = (state: string) => runCheck({ type: "automations", state }, { home });
const applied = () => { mkdirSync(join(home, ".local/state/alta/steps"), { recursive: true }); writeFileSync(join(home, ".local/state/alta/steps/agents.json"), JSON.stringify({ status: "ok", at: "2026-12-25T00:00:00Z" })); };
const DUE = { due: ["alta:improve:daily"] }, WAITS = { waits: [{ agent: "architect", commands: 1, automations: ["alta:improve:daily"] }] };

describe("the check automations", () => {
  it("is unverifiable until the agents part is applied", async () => {
    expect((await check("current")).status).toBe("unverifiable");
  });
  describe("once applied", () => {
    beforeAll(applied);
    beforeEach(() => says({}));
    it("passes when every text is this version's, and one changed by hand never fails it", async () => {
      expect((await check("current")).status).toBe("pass");
      says({ kept: ["alta:improve:daily"] });
      expect((await check("current")).status).toBe("pass");
      expect((await check("allowed")).status).toBe("pass");
    });
    it("an older text is an update due, and the repair brings it", async () => {
      says(DUE);
      expect(await check("current")).toMatchObject({ status: "fail", reason: "outdated", detail: "an older text: alta:improve:daily" });
      expect((await check("allowed")).status).toBe("pass");
      expect(await repair.run({}, {})).toEqual({ ok: true });
      expect((await check("current")).status).toBe("pass");
    });
    it("a command to allow is the other state's: the repair does nothing for it", async () => {
      says(WAITS);
      expect((await check("current")).status).toBe("pass");
      expect(await check("allowed")).toMatchObject({ status: "fail", reason: "outdated", detail: "commands to allow: architect 1" });
      expect(await repair.run({}, {})).toEqual({ ok: true });
      expect((await check("allowed")).status).toBe("fail");
    });
    it("a runtime that does not answer is not a failure", async () => {
      says({ error: "cannot list automations" });
      expect((await check("current")).status).toBe("unverifiable");
      expect(await repair.run({}, {})).toMatchObject({ ok: false });
    });
  });
  it("needs its state", () => {
    expect(checkProblems("x", { type: "automations" } as any)).toHaveLength(1);
    expect(checkProblems("x", { type: "automations", state: "allowed" } as any)).toEqual([]);
    expect(checkFix({ type: "automations", state: "allowed" } as any, { status: "fail", detail: "" } as any)?.fr).toContain("accord");
  });
});

describe("the system chart", () => {
  const NOW = Date.parse("2026-12-25T10:00:00Z");
  const state = { capOn: true, paused: false, busy: null, digests: {}, policy: "auto" as const };
  const decide = (proof: string) => decideRepair(nextIncident(null, "alta-os", proof, false, NOW, true)!, chart, { grants: [] }, { runs: [], incidents: [] }, state, NOW);

  it("an older text is replaced at the first reading, with nothing asked", () => {
    expect(repairClass("automations.follow")).toBe("safe");
    expect(decide("automations-current")).toMatchObject({ do: "run", repair: { id: "follow-automations" } });
    expect(repairWords({ id: "x", kind: "automations.follow" } as any).fr).toContain("jamais");
  });
  it("a command to allow is asked: the document says an update waits, with the agents step as its todo", () => {
    expect(decide("automations-allowed")).toEqual({ do: "ask", repairs: [], reason: "nothing-declared" });
    const incident = { ...nextIncident(null, "alta-os", "automations-allowed", false, NOW, true)!, asked: "nothing-declared" };
    const h = proofHealth({ id: "automations-allowed" }, { lastAt: NOW, incident }, undefined, NOW);
    expect(h).toMatchObject({ status: "degraded", reason: "UpdateAsks" });
    const todo = releaseTodos({ chart, raw: chart, record: { chart: "alta-os", version: chart.version, values: {}, bindings: {} }, incidents: { "automations-allowed": incident },
      objects: [{ kind: "proof", id: "mac/machine/alta-os/proof/alive/automations-allowed", health: h.status, reason: h.reason }] } as any);
    expect(todo).toContainEqual(expect.objectContaining({ step: "part-agents", why: "UpdateAsks", needs: "person" }));
  });
  it("the owner is told of an agreement to give, never of a breakdown", () => {
    const l = { verb: "repair", chart: "alta-os", proof: "automations-allowed", result: "asked", reason: "nothing-declared", outdated: true, at: "2026-12-25T10:00:00Z" };
    expect(lineKind(l)).toBe("todo");
    expect(lineText(l).fr).toContain("attend un accord");
    expect(lineText(l).en).not.toContain("fails");
  });
  it("through a round of the guard: the message that leaves says so too, once", async () => {
    const d = join(home, ".local/state/alta/charts/alta-os");
    mkdirSync(d, { recursive: true });
    mkdirSync(join(home, ".config/alta"), { recursive: true });
    writeFileSync(join(d, "release.json"), JSON.stringify({ chart: "alta-os", version: chart.version, revision: 1, digest: "x", values: {}, installedAt: "2026-12-05T09:00:00Z", conditions: {}, folder: join(import.meta.dirname, "..", "engine"), render: {} }));
    writeFileSync(join(home, ".config/alta/onboarding.json"), JSON.stringify({ language: "French", timezone: "UTC" }));
    applied(); says(WAITS);
    const { guardOnce } = await import("../server/charts/guard.mjs" as any);
    const sent: string[] = [], ran: string[] = [];
    for (const m of [0, 5, 10]) await guardOnce({ caps: { repair: true }, now: NOW + m * 60_000, check: (k: any) => (k.type === "automations" ? runCheck(k, { home }) : { status: "pass" }),
      run: async (r: any) => { ran.push(r.id); return { ok: true }; }, send: async (t: string) => { sent.push(t); return { ok: true, where: "telegram-bot" }; } });
    expect(ran).toEqual([]);
    expect(sent).toEqual(["Alta OS · Les commandes des agents d'Alta : une mise à jour demande une autorisation de plus et attend un accord dans Alta."]);
  });
});

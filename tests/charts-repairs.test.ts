// Repairs and standing grants (docs/standards/alta-chart-0.1.md §13): decideRepair, one test per row of its table,
// the grants file, and what a grant's digest covers.
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  checkGrants, decideRepair, emptyGrants, grantFor, grantSubject, nextIncident, REPAIR_RULES,
  type GrantsFile, type Incident, type RepairHistory, type RepairState,
} from "../core/charts/repairs";
import alta from "../engine/chart.json";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const chart = alta as never as Parameters<typeof grantSubject>[0];
const T0 = Date.parse("2026-12-06T03:00:00Z");
const digests = Object.fromEntries((chart.repairs ?? []).map(r => [r.id, sha(grantSubject(chart, r.id)!)]));
const grant = (repair: string, kind = "service.restart", digest = digests[repair]) =>
  ({ id: `g_${repair.replace(/-/g, "").slice(0, 10)}`, chart: "alta-os", repair, kind, digest, grantedAt: "2026-12-05T09:00:00Z", expiresAt: null }) as GrantsFile["grants"][number];
const granted = (...g: GrantsFile["grants"]): GrantsFile => ({ ...emptyGrants(), grants: g });
const incident = (o: Partial<Incident> = {}): Incident => ({ chart: "alta-os", proof: "ollama-up", openedAt: T0, failures: 2, attempts: {}, ...o });
const none: RepairHistory = { runs: [], incidents: [{ at: T0, chart: "alta-os", proof: "ollama-up" }] };
const state = (o: Partial<RepairState> = {}): RepairState => ({ capOn: true, paused: false, busy: null, digests, ...o });
const G = granted(grant("restart-ollama"));

describe("decideRepair: every row of the table", () => {
  it("grace: before `grace` failures in a row, nothing happens", () => {
    expect(decideRepair(incident({ failures: 1 }), chart, G, none, state(), T0)).toMatchObject({ do: "wait", reason: "grace" });
  });
  it("a granted repair runs at once (first attempt)", () => {
    expect(decideRepair(incident(), chart, G, none, state(), T0)).toMatchObject({ do: "run", repair: { id: "restart-ollama" }, attempt: 1 });
  });
  it("nothing granted: every repair is asked, none runs (all boxes start unticked)", () => {
    expect(decideRepair(incident(), chart, emptyGrants(), none, state(), T0)).toEqual({ do: "ask", repairs: ["restart-ollama"], reason: "not-granted" });
  });
  it("a proof with no repair: the repair quest (ask, nothing to try)", () => {
    const c = { ...chart, proofs: { alive: [{ id: "ollama-up" }] } };
    expect(decideRepair(incident(), c, G, none, state(), T0)).toMatchObject({ do: "ask", repairs: [], reason: "nothing-declared" });
  });
  it("order: the proof's list in order; a repair not granted is skipped for the next granted one", () => {
    const c = { ...chart, proofs: { alive: [{ id: "ollama-up", repair: ["pull-embeddings", "restart-ollama"] }] } };
    expect(decideRepair(incident(), c, G, none, state(), T0)).toMatchObject({ do: "run", repair: { id: "restart-ollama" } });
    const both = granted(grant("restart-ollama"), grant("pull-embeddings", "model.pull"));
    expect(decideRepair(incident(), c, both, none, state(), T0)).toMatchObject({ do: "run", repair: { id: "pull-embeddings" } });
  });
  it("settle: after a run, wait the kind's settle time before reading on", () => {
    const i = incident({ attempts: { "restart-ollama": { count: 1, last: T0 } }, lastRun: { repair: "restart-ollama", kind: "service.restart", at: T0 } });
    expect(decideRepair(i, chart, G, none, state(), T0 + 10_000)).toEqual({ do: "wait", until: T0 + 30_000, reason: "settle" });
  });
  it("backoff: the second attempt 1 minute after the first, the third 5 minutes after the second", () => {
    const one = incident({ attempts: { "restart-ollama": { count: 1, last: T0 } }, lastRun: { repair: "restart-ollama", kind: "service.restart", at: T0 } });
    expect(decideRepair(one, chart, G, none, state(), T0 + 40_000)).toEqual({ do: "wait", until: T0 + 60_000, reason: "backoff" });
    expect(decideRepair(one, chart, G, none, state(), T0 + 60_000)).toMatchObject({ do: "run", attempt: 2 });
    const two = incident({ attempts: { "restart-ollama": { count: 2, last: T0 } } });
    expect(decideRepair(two, chart, G, none, state(), T0 + 299_000)).toMatchObject({ do: "wait", reason: "backoff" });
    expect(decideRepair(two, chart, G, none, state(), T0 + 300_000)).toMatchObject({ do: "run", attempt: 3 });
  });
  it("attempts: 3 per repair and incident, then the next repair, then give up (Drifted, RepairGaveUp)", () => {
    const c = { ...chart, proofs: { alive: [{ id: "ollama-up", repair: ["restart-ollama", "pull-embeddings"] }] } };
    const both = granted(grant("restart-ollama"), grant("pull-embeddings", "model.pull"));
    const used = incident({ attempts: { "restart-ollama": { count: 3, last: T0 } } });
    expect(decideRepair(used, c, both, none, state(), T0 + 600_000)).toMatchObject({ do: "run", repair: { id: "pull-embeddings" }, attempt: 1 });
    const all = incident({ attempts: { "restart-ollama": { count: 3, last: T0 }, "pull-embeddings": { count: 3, last: T0 } } });
    expect(decideRepair(all, c, both, none, state(), T0 + 600_000)).toEqual({ do: "give-up", reason: "RepairGaveUp", condition: "Drifted" });
  });
  it("daily cap: 6 runs of one repair in 24 h, then it is asked", () => {
    const runs = Array.from({ length: 6 }, (_, k) => ({ at: T0 - k * 3_600_000, chart: "alta-os", repair: "restart-ollama", kind: "service.restart" as const }));
    expect(decideRepair(incident(), chart, G, { ...none, runs }, state(), T0 + 1)).toMatchObject({ do: "ask", reason: "daily-cap" });
    const older = runs.map(r => ({ ...r, at: r.at - REPAIR_RULES.dayMs }));
    expect(decideRepair(incident(), chart, G, { ...none, runs: older }, state(), T0 + 1)).toMatchObject({ do: "run" });
  });
  it("daily cap of automation.rerun is 1 (and it is never granted anyway)", async () => {
    const { repairKind } = await import("../core/charts/repairs");
    expect(repairKind("automation.rerun")).toMatchObject({ dailyCap: 1, grant: "never" });
  });
  it("flapping: 3 incidents of the same proof in 24 h stop automatic repair of that proof", () => {
    const incidents = [0, 1, 2].map(k => ({ at: T0 - k * 3_600_000, chart: "alta-os", proof: "ollama-up" }));
    expect(decideRepair(incident(), chart, G, { runs: [], incidents }, state(), T0)).toMatchObject({ do: "ask", reason: "flapping" });
  });
  it("circuit breaker: 10 automatic runs on the machine in 24 h pause everything and tell the owner", () => {
    const runs = Array.from({ length: 10 }, (_, k) => ({ at: T0 - k * 60_000, chart: `c${k}`, repair: "r", kind: "service.restart" as const }));
    expect(decideRepair(incident(), chart, G, { ...none, runs }, state(), T0)).toMatchObject({ do: "ask", reason: "circuit-breaker", pause: true });
  });
  it("never while: the machine switch is off (every repair is asked)", () => {
    expect(decideRepair(incident(), chart, G, none, state({ capOn: false }), T0)).toMatchObject({ do: "ask", reason: "switch-off" });
  });
  it("never while: paused by the owner", () => {
    expect(decideRepair(incident(), chart, G, none, state({ paused: true }), T0)).toMatchObject({ do: "ask", reason: "paused" });
  });
  it("never while: an apply holds the lock, a job of the chart runs, or the owner has a run open", () => {
    for (const busy of ["apply", "job", "owner-run"] as const)
      expect(decideRepair(incident(), chart, G, none, state({ busy }), T0)).toMatchObject({ do: "wait", reason: "busy" });
  });
  it("success: only the proof passing closes the incident; a failing reading keeps it open whatever the run said", () => {
    const i = incident();
    expect(nextIncident(i, "alta-os", "ollama-up", true, T0)).toBeNull();
    expect(nextIncident(i, "alta-os", "ollama-up", false, T0)).toMatchObject({ failures: 3 });
    expect(nextIncident(null, "alta-os", "ollama-up", false, T0)).toMatchObject({ failures: 1, openedAt: T0 });
  });
});

describe("grants", () => {
  it("a grant holds for its chart, repair, kind and digest only", () => {
    const r = chart.repairs!.find(x => x.id === "restart-ollama")!;
    expect(grantFor(G, "alta-os", r, digests["restart-ollama"])).toBeTruthy();
    expect(grantFor(G, "other", r, digests["restart-ollama"])).toBeUndefined();
    expect(grantFor(G, "alta-os", r, "0".repeat(64))).toBeUndefined();
  });
  it("a new version that changes the repair or its target voids the grant (digest)", () => {
    const changed = { ...chart, services: [{ id: "ollama", label: { macos: "other.label" }, port: 11434 }] };
    expect(sha(grantSubject(changed, "restart-ollama")!)).not.toBe(digests["restart-ollama"]);
    const retitled = { ...chart, repairs: chart.repairs!.map(r => ({ ...r, title: { en: "New words" } })) };
    expect(sha(grantSubject(retitled, "restart-ollama")!)).toBe(digests["restart-ollama"]);
    expect(decideRepair(incident(), changed, G, none, state({ digests: { "restart-ollama": sha(grantSubject(changed, "restart-ollama")!) } }), T0))
      .toMatchObject({ do: "ask", reason: "not-granted" });
  });
  it("only service.restart, model.pull and gateway.recover can be granted; a grant never expires", () => {
    expect(checkGrants(G)).toEqual([]);
    expect(checkGrants(granted(grant("rerun-x", "automation.rerun")))[0]).toMatch(/cannot be granted/);
    expect(checkGrants(granted(grant("refresh-x", "signin.refresh")))[0]).toMatch(/cannot be granted/);
    expect(checkGrants({ ...G, grants: [{ ...grant("restart-ollama"), expiresAt: "2027-01-01T00:00:00Z" }] })[0]).toMatch(/until it is revoked/);
    expect(checkGrants({ ...G, grants: [grant("restart-ollama"), grant("restart-ollama")] }).join()).toMatch(/twice/);
    expect(checkGrants({ schema: "x" })).toContain("schema: alta.grants/0.1");
  });
  it("a grant cannot come from the chart: suggest is only words, the empty file has nothing ticked", () => {
    expect(emptyGrants()).toEqual({ schema: "alta.grants/0.1", paused: false, grants: [] });
    expect(chart.repairs!.every(r => r.suggest === true)).toBe(true);
    expect(decideRepair(incident(), chart, emptyGrants(), none, state(), T0)).toMatchObject({ do: "ask" });
  });
});

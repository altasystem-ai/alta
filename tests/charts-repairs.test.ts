// Repairs and standing grants (docs/standards/alta-chart-extensions-0.2.md §13): decideRepair, one test per row of its table,
// the classes and the policy (auto | ask, RFC 0004 section 5), the grants file, and what a grant's digest covers.
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  checkGrants, decideReapply, decideRepair, emptyGrants, reapplyClass, grantFor, grantSubject, nextIncident, proofPolicy, repairClass, repairLines, repairPlan, stopReason, REPAIR_CLASSES, REPAIR_KINDS,
  REPAIR_POLICIES, REPAIR_RULES, type GrantsFile, type Incident, type RepairHistory, type RepairKind, type RepairState,
} from "../core/charts/repairs";
import { EXECUTORS, executorTableProblems } from "../core/runs/executors";
import { chartAt } from "./helpers/charts";
import { bind } from "../core/charts/needs";
import { expandChart } from "../core/charts/bindings";

const alta = chartAt(new URL("../engine/chart.json", import.meta.url));
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
// alta-os with its embeddings bound by the need's default (ollama): the provider's row carries need-ollama-pull.
const chart = expandChart(alta as never, { embeddings: bind(alta as never, {}).embeddings }) as never as Parameters<typeof grantSubject>[0];
const T0 = Date.parse("2026-12-06T03:00:00Z");
const digests = Object.fromEntries((chart.repairs ?? []).map(r => [r.id, sha(grantSubject(chart, r.id)!)]));
const grant = (repair: string, kind = "service.restart", digest = digests[repair]) =>
  ({ id: `g_${repair.replace(/-/g, "").slice(0, 10)}`, chart: "alta-os", repair, kind, digest, grantedAt: "2026-12-05T09:00:00Z", expiresAt: null }) as GrantsFile["grants"][number];
const granted = (...g: GrantsFile["grants"]): GrantsFile => ({ ...emptyGrants(), grants: g });
const incident = (o: Partial<Incident> = {}): Incident => ({ chart: "alta-os", proof: "ollama-up", openedAt: T0, failures: 2, attempts: {}, ...o });
const none: RepairHistory = { runs: [], incidents: [{ at: T0, chart: "alta-os", proof: "ollama-up" }] };
const state = (o: Partial<RepairState> = {}): RepairState => ({ capOn: true, paused: false, busy: null, digests, policy: "ask", ...o });
const auto = (o: Partial<RepairState> = {}) => state({ policy: "auto", ...o });
const G = granted(grant("restart-ollama"));

describe("an update due is no breakdown (reason outdated)", () => {
  const due = (o: Partial<Incident> = {}) => incident({ failures: 1, outdated: true, ...o });
  const flapped: RepairHistory = { runs: [], incidents: [1, 2, 3].map(i => ({ at: T0 - i * 3_600_000, chart: "alta-os", proof: "ollama-up" })) };
  it("is due at the first reading, and three incidents before it do not stop it; a breakdown is still stopped", () => {
    expect(decideRepair(due(), chart, emptyGrants(), flapped, auto(), T0)).toMatchObject({ do: "run", attempt: 1 });
    expect(decideRepair(incident(), chart, emptyGrants(), flapped, auto(), T0)).toMatchObject({ do: "ask", reason: "flapping" });
  });
  it("the switch, the pause, the policy, the breaker, busy, the settle time and the attempts still hold", () => {
    const say = (i: Incident, h = none, s = auto(), at = T0) => decideRepair(i, chart, emptyGrants(), h, s, at);
    expect(say(due(), none, auto({ capOn: false }))).toMatchObject({ reason: "switch-off" });
    expect(say(due(), none, auto({ paused: true }))).toMatchObject({ reason: "paused" });
    expect(say(due(), none, state())).toMatchObject({ reason: "not-granted" });
    expect(say(due(), none, auto({ busy: "apply" }))).toMatchObject({ do: "wait", reason: "busy" });
    expect(say(due(), { runs: Array.from({ length: 20 }, () => ({ at: T0 - 1, chart: "x", repair: "y", kind: "service.restart" as const })), incidents: [] })).toMatchObject({ reason: "circuit-breaker" });
    expect(say(due({ attempts: { "restart-ollama": { count: 3, last: T0 } } }), none, auto(), T0 + 600_000)).toMatchObject({ do: "give-up" });
  });
  it("an update that becomes a breakdown is a new incident, which keeps the last run", () => {
    const lastRun = { repair: "link-runtime", kind: "runtime.link" as const, at: T0 };
    const i = due({ failures: 4, lastRun });
    expect(nextIncident(i, "alta-os", "runtime-link", false, T0 + 1, true)).toMatchObject({ failures: 5, outdated: true });
    const broken = nextIncident(i, "alta-os", "runtime-link", false, T0 + 1)!;
    expect(broken).toMatchObject({ failures: 1, openedAt: T0 + 1, attempts: {}, lastRun });
    expect(broken.outdated).toBeUndefined();
    expect(nextIncident(i, "alta-os", "runtime-link", true, T0 + 1)).toBeNull();
  });
});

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
    const c = { ...chart, proofs: { alive: [{ id: "ollama-up", repair: ["need-ollama-pull", "restart-ollama"] }] } };
    expect(decideRepair(incident(), c, G, none, state(), T0)).toMatchObject({ do: "run", repair: { id: "restart-ollama" } });
    const both = granted(grant("restart-ollama"), grant("need-ollama-pull", "model.pull"));
    expect(decideRepair(incident(), c, both, none, state(), T0)).toMatchObject({ do: "run", repair: { id: "need-ollama-pull" } });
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
    const c = { ...chart, proofs: { alive: [{ id: "ollama-up", repair: ["restart-ollama", "need-ollama-pull"] }] } };
    const both = granted(grant("restart-ollama"), grant("need-ollama-pull", "model.pull"));
    const used = incident({ attempts: { "restart-ollama": { count: 3, last: T0 } } });
    expect(decideRepair(used, c, both, none, state(), T0 + 600_000)).toMatchObject({ do: "run", repair: { id: "need-ollama-pull" }, attempt: 1 });
    const all = incident({ attempts: { "restart-ollama": { count: 3, last: T0 }, "need-ollama-pull": { count: 3, last: T0 } } });
    expect(decideRepair(all, c, both, none, state(), T0 + 600_000)).toEqual({ do: "give-up", reason: "RepairGaveUp", condition: "Drifted" });
  });
  it("later (RFC 0088): the attempts used up, one more every 6 hours, under the same limits", () => {
    const H = 3600_000, used = (count: number, last: number) => incident({ attempts: { "restart-ollama": { count, last } } });
    expect(decideRepair(used(3, T0), chart, G, none, state(), T0 + 6 * H - 1)).toMatchObject({ do: "give-up" });
    expect(decideRepair(used(3, T0), chart, G, none, state(), T0 + 6 * H)).toMatchObject({ do: "run", repair: { id: "restart-ollama" }, attempt: 4 });
    expect(decideRepair(used(4, T0 + 6 * H), chart, G, none, state(), T0 + 6 * H + 600_000)).toMatchObject({ do: "give-up" });
    expect(decideRepair(used(4, T0 + 6 * H), chart, G, none, state(), T0 + 12 * H)).toMatchObject({ do: "run", attempt: 5 });
    expect(decideRepair(used(3, T0), chart, G, none, state({ paused: true }), T0 + 6 * H)).toMatchObject({ do: "ask", reason: "paused" });
    expect(decideRepair(used(3, T0), chart, G, none, state({ busy: "job" }), T0 + 6 * H)).toMatchObject({ do: "wait", reason: "busy" });
  });
  it("daily cap: 6 runs of one repair in 24 h, then it is asked", () => {
    const runs = Array.from({ length: 6 }, (_, k) => ({ at: T0 - k * 3_600_000, chart: "alta-os", repair: "restart-ollama", kind: "service.restart" as const }));
    expect(decideRepair(incident(), chart, G, { ...none, runs }, state(), T0 + 1)).toMatchObject({ do: "ask", reason: "daily-cap" });
    const older = runs.map(r => ({ ...r, at: r.at - REPAIR_RULES.dayMs }));
    expect(decideRepair(incident(), chart, G, { ...none, runs: older }, state(), T0 + 1)).toMatchObject({ do: "run" });
  });
  it("daily cap and flapping count one instance: the same chart in another space has its own (RFC 0020 §11)", () => {
    // Six runs of the repair by the instance of the space `atelier`: that instance is capped, the bare one is not.
    const runs = Array.from({ length: 6 }, (_, k) => ({ at: T0 - k * 3_600_000, chart: "alta-os", repair: "restart-ollama", kind: "service.restart" as const, space: "atelier" }));
    expect(decideRepair(incident(), chart, G, { ...none, runs }, state({ space: "atelier" }), T0 + 1)).toMatchObject({ do: "ask", reason: "daily-cap" });
    expect(decideRepair(incident(), chart, G, { ...none, runs }, state(), T0 + 1)).toMatchObject({ do: "run" });
    expect(decideRepair(incident(), chart, G, { ...none, runs }, state({ space: "nord" }), T0 + 1)).toMatchObject({ do: "run" });
    // The bare instance's runs (machine scope or default) cap the bare one only.
    const bare = runs.map(({ space: _s, ...r }) => r);
    expect(decideRepair(incident(), chart, G, { ...none, runs: bare }, state(), T0 + 1)).toMatchObject({ do: "ask", reason: "daily-cap" });
    expect(decideRepair(incident(), chart, G, { ...none, runs: bare }, state({ space: "atelier" }), T0 + 1)).toMatchObject({ do: "run" });
    // Three incidents of the proof in one space: that instance flaps, the other does not.
    const incidents = [0, 1, 2].map(k => ({ at: T0 - k * 3_600_000, chart: "alta-os", proof: "ollama-up", space: "atelier" }));
    expect(decideRepair(incident(), chart, G, { runs: [], incidents }, state({ space: "atelier" }), T0)).toMatchObject({ do: "ask", reason: "flapping" });
    expect(decideRepair(incident(), chart, G, { runs: [], incidents }, state(), T0)).toMatchObject({ do: "run" });
    // The circuit breaker stays the machine's: twenty runs in any spaces pause everything.
    const twenty = Array.from({ length: 20 }, (_, k) => ({ at: T0 - k * 60_000, chart: "alta-os", repair: "r", kind: "service.restart" as const, space: k % 2 ? "atelier" : "nord" }));
    expect(decideRepair(incident(), chart, G, { ...none, runs: twenty }, state(), T0)).toMatchObject({ reason: "circuit-breaker" });
  });
  it("daily cap of automation.rerun is 1 (and it is never granted anyway)", async () => {
    const { repairKind } = await import("../core/charts/repairs");
    expect(repairKind("automation.rerun")).toMatchObject({ dailyCap: 1, grant: "never" });
  });
  it("flapping: 3 incidents of the same proof in 24 h stop automatic repair of that proof", () => {
    const incidents = [0, 1, 2].map(k => ({ at: T0 - k * 3_600_000, chart: "alta-os", proof: "ollama-up" }));
    expect(decideRepair(incident(), chart, G, { runs: [], incidents }, state(), T0)).toMatchObject({ do: "ask", reason: "flapping" });
  });
  it("circuit breaker: 20 automatic runs on the machine in 24 h pause everything and tell the owner", () => {
    const runs = Array.from({ length: 20 }, (_, k) => ({ at: T0 - k * 60_000, chart: `c${k}`, repair: "r", kind: "service.restart" as const }));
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

describe("classes (RFC 0004 section 5b): closed, in code, on the repair kinds", () => {
  it("each kind has its class: safe, person, money or data", () => {
    expect(REPAIR_CLASSES).toEqual(["safe", "person", "money", "data"]);
    expect(Object.fromEntries(REPAIR_KINDS.map(k => [k.kind, k.class]))).toEqual({
      "service.restart": "safe", "model.pull": "safe", "runtime.recover": "safe", "runtime.rollback": "safe", "runtime.settings": "safe", "disk.clean": "safe", "instructions.restore": "safe", "automations.follow": "safe", "runtime.link": "safe",
      "signin.refresh": "person", "channel.reconnect": "safe", "signin.again": "person", "channel.pair": "person",
      "part.reapply": "person", "automation.rerun": "money",
    });
    expect(repairClass("nope")).toBeUndefined();
  });
  it("only a safe kind can be granted (a grant cannot allow another class)", () => {
    for (const k of REPAIR_KINDS.filter(k => k.grant === "yes")) expect(k.class, k.kind).toBe("safe");
  });
  it("repair.class: the tables agree (executorTableProblems)", () => {
    expect(executorTableProblems()).toEqual([]);
  });
  it("repair.class: a kind without a class", () => {
    const kinds = REPAIR_KINDS.map(k => k.kind === "model.pull" ? { ...k, class: undefined as never } : k);
    expect(executorTableProblems(EXECUTORS, kinds)).toEqual(["model.pull: repair.class: a repair kind has a class (safe, person, money, data)"]);
  });
  it("repair.class: a safe kind whose executor is not marked repair auto, is a part or a sign-in", () => {
    const off = EXECUTORS.map(e => e.id === "service.restart" ? { ...e, repair: undefined } : e);
    expect(executorTableProblems(off, REPAIR_KINDS).join("\n")).toContain("service.restart: repair.class: a safe repair runs an executor marked repair \"auto\"");
    const part = REPAIR_KINDS.map(k => k.kind === "part.reapply" ? { ...k, class: "safe" as const } : k);
    expect(executorTableProblems(EXECUTORS, part).join("\n")).toContain("part.reapply: repair.class: a safe repair runs an executor marked repair \"auto\"");
  });
  it("repair.class: a safe kind that needs a secret, pays, widens or removes", () => {
    const bad = (over: Partial<(typeof EXECUTORS)[number]>) =>
      executorTableProblems(EXECUTORS.map(e => e.id === "runtime.recover" ? { ...e, ...over } : e), REPAIR_KINDS).filter(x => x.includes("repair.class")).join("\n");
    expect(bad({ secret: { via: ["tool"] } })).toContain("runtime.recover: repair.class: a safe repair needs no secret");
    expect(bad({ cap: "pay" })).toContain("runtime.recover: repair.class: a safe repair never pays or widens");
    expect(bad({ cap: "forge" })).toContain("runtime.recover: repair.class: a safe repair never pays or widens");
    expect(bad({ undo: "archive" })).toContain("runtime.recover: repair.class: a safe repair never removes");
  });
  it("repair.class: a granted kind that is not safe", () => {
    const kinds = REPAIR_KINDS.map(k => k.kind === "automation.rerun" ? { ...k, grant: "yes" as const } : k);
    expect(executorTableProblems(EXECUTORS, kinds)).toContain("automation.rerun: repair.class: only a safe repair may be granted");
  });
});

// One test per row of RFC 0004 section 5: the policy table (5a), the class table (5b), "allowed to run" (5c) and the
// stop (5e, today's numbers).
describe("decideRepair: the policy (auto | ask)", () => {
  // A proof whose list holds one repair of the given kind (the chart's own declaration otherwise unchanged).
  const one = (kind: RepairKind, args: Record<string, string> = {}) => {
    const r = { id: "r", kind, args };
    return { ...chart, repairs: [...(chart.repairs ?? []), r], proofs: { alive: [{ id: "ollama-up", repair: ["r"] }] } };
  };
  it("the two policies, auto by default (in the guard, when system.toml says nothing)", () => {
    expect(REPAIR_POLICIES).toEqual(["auto", "ask"]);
  });
  it("5a auto: a safe repair runs by itself, with no grant, and says its class", () => {
    expect(decideRepair(incident(), chart, emptyGrants(), none, auto(), T0)).toEqual({ do: "run", repair: chart.repairs!.find(r => r.id === "restart-ollama"), class: "safe", attempt: 1 });
  });
  it("5a ask: nothing granted is asked, as today", () => {
    expect(decideRepair(incident(), chart, emptyGrants(), none, state(), T0)).toEqual({ do: "ask", repairs: ["restart-ollama"], reason: "not-granted" });
  });
  it("5a ask: a standing grant still lets one repair run without a question (the owner's override)", () => {
    expect(decideRepair(incident(), chart, G, none, state(), T0)).toMatchObject({ do: "run", repair: { id: "restart-ollama" }, class: "safe", grant: { repair: "restart-ollama" } });
  });
  it("5a auto: a grant adds nothing to the safe class (the run is the policy's, not the grant's)", () => {
    const d = decideRepair(incident(), chart, G, none, auto(), T0);
    expect(d).toMatchObject({ do: "run", class: "safe" });
    expect(d).not.toHaveProperty("grant");
  });
  for (const kind of ["service.restart", "model.pull", "runtime.recover"] as const)
    it(`5b safe: ${kind} runs by itself in auto`, () => {
      expect(decideRepair(incident(), one(kind, kind === "service.restart" ? { id: "ollama" } : kind === "model.pull" ? { model: "x" } : {}), emptyGrants(), none, auto(), T0))
        .toMatchObject({ do: "run", repair: { kind }, class: "safe" });
    });
  for (const [kind, needs] of [
    ["signin.again", "person"], ["channel.pair", "person"], ["signin.refresh", "person"],
    ["part.reapply", "person"], ["automation.rerun", "money"],
  ] as const)
    it(`5b ${needs}: ${kind} never runs by itself in auto, it is asked with its class`, () => {
      expect(decideRepair(incident(), one(kind), emptyGrants(), none, auto(), T0)).toEqual({ do: "ask", repairs: ["r"], reason: "not-safe", needs });
    });
  it("5b data: a kind of the class data never runs by itself in auto (none is in the list yet)", () => {
    expect(REPAIR_KINDS.filter(k => k.class === "data")).toEqual([]);
  });
  it("5c auto: the proof's list in order; a repair that is not safe is skipped for the next safe one", () => {
    const c = { ...one("automation.rerun"), proofs: { alive: [{ id: "ollama-up", repair: ["r", "restart-ollama"] }] } };
    expect(decideRepair(incident(), c, emptyGrants(), none, auto(), T0)).toMatchObject({ do: "run", repair: { id: "restart-ollama" }, class: "safe" });
  });
  it("5c auto: a grant cannot allow another class", () => {
    const c = one("automation.rerun");
    const forged = granted({ ...grant("r", "automation.rerun"), digest: sha(grantSubject(c, "r")!) });
    expect(decideRepair(incident(), c, forged, none, auto({ digests: { r: sha(grantSubject(c, "r")!) } }), T0)).toMatchObject({ do: "ask", reason: "not-safe", needs: "money" });
    expect(decideRepair(incident(), c, forged, none, state({ digests: { r: sha(grantSubject(c, "r")!) } }), T0)).toMatchObject({ do: "ask", reason: "not-granted" });
  });
  it("5a a part says ask: its proof's repairs are asked under auto; a grant still overrides ask", () => {
    const c = { ...chart, parts: [{ id: "ollama", repair: "ask" as const }], proofs: { alive: [{ id: "ollama-up", repair: ["restart-ollama"], part: "ollama" }] } };
    expect(proofPolicy(c, "ollama-up", "auto")).toBe("ask");
    expect(proofPolicy({ ...c, parts: [{ id: "ollama" }] }, "ollama-up", "auto")).toBe("auto");
    expect(proofPolicy(chart, "ollama-up", "auto")).toBe("auto");
    expect(proofPolicy(c, "ollama-up", "ask")).toBe("ask");
    expect(decideRepair(incident(), c, emptyGrants(), none, auto(), T0)).toEqual({ do: "ask", repairs: ["restart-ollama"], reason: "not-granted" });
    expect(decideRepair(incident(), c, G, none, auto(), T0)).toMatchObject({ do: "run", grant: { repair: "restart-ollama" } });
  });
  it("5e a stop and its reason: gave up, flapping, paused (the circuit breaker or the owner)", () => {
    expect(stopReason({ do: "give-up", reason: "RepairGaveUp", condition: "Drifted" })).toBe("RepairGaveUp");
    expect(stopReason({ do: "ask", repairs: [], reason: "flapping" })).toBe("RepairFlapping");
    expect(stopReason({ do: "ask", repairs: [], reason: "circuit-breaker", pause: true })).toBe("RepairsPaused");
    expect(stopReason({ do: "ask", repairs: [], reason: "paused" })).toBe("RepairsPaused");
    for (const reason of ["not-granted", "not-safe", "nothing-declared", "switch-off", "daily-cap"] as const) expect(stopReason({ do: "ask", repairs: [], reason })).toBeNull();
    expect(stopReason({ do: "wait", until: T0, reason: "busy" })).toBeNull();
  });
  it("5c auto: the machine switch off still asks everything", () => {
    expect(decideRepair(incident(), chart, emptyGrants(), none, auto({ capOn: false }), T0)).toMatchObject({ do: "ask", reason: "switch-off" });
  });
  it("5c auto: paused is the one button that stops every automatic repair", () => {
    expect(decideRepair(incident(), chart, emptyGrants(), none, auto({ paused: true }), T0)).toMatchObject({ do: "ask", reason: "paused" });
  });
  it("5e auto: 3 attempts of one repair in one incident, then give up (today's numbers)", () => {
    expect(REPAIR_RULES).toMatchObject({ attempts: 3, flapping: 3, circuit: 20, backoffS: [0, 60, 300] });
    const used = incident({ attempts: { "restart-ollama": { count: 3, last: T0 } } });
    expect(decideRepair(used, chart, emptyGrants(), none, auto(), T0 + 600_000)).toEqual({ do: "give-up", reason: "RepairGaveUp", condition: "Drifted" });
  });
  it("5e auto: 3 incidents of one proof in 24 h stop it (flapping)", () => {
    const incidents = [0, 1, 2].map(k => ({ at: T0 - k * 3_600_000, chart: "alta-os", proof: "ollama-up" }));
    expect(decideRepair(incident(), chart, emptyGrants(), { runs: [], incidents }, auto(), T0)).toMatchObject({ do: "ask", reason: "flapping" });
  });
  it("5e auto: 20 automatic runs on the machine in 24 h pause everything (circuit breaker)", () => {
    const runs = Array.from({ length: 20 }, (_, k) => ({ at: T0 - k * 60_000, chart: `c${k}`, repair: "r", kind: "service.restart" as const }));
    expect(decideRepair(incident(), chart, emptyGrants(), { ...none, runs }, auto(), T0)).toMatchObject({ do: "ask", reason: "circuit-breaker", pause: true });
  });
  it("5e auto: the daily cap and the backoff hold as under a grant", () => {
    const runs = Array.from({ length: 6 }, (_, k) => ({ at: T0 - k * 3_600_000, chart: "alta-os", repair: "restart-ollama", kind: "service.restart" as const }));
    expect(decideRepair(incident(), chart, emptyGrants(), { ...none, runs }, auto(), T0 + 1)).toMatchObject({ do: "ask", reason: "daily-cap" });
    const first = incident({ attempts: { "restart-ollama": { count: 1, last: T0 } } });
    expect(decideRepair(first, chart, emptyGrants(), none, auto(), T0 + 40_000)).toEqual({ do: "wait", until: T0 + 60_000, reason: "backoff" });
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
    expect((alta as never as typeof chart).repairs!.every(r => r.suggest === true)).toBe(true);
    expect(decideRepair(incident(), chart, emptyGrants(), none, state(), T0)).toMatchObject({ do: "ask" });
  });
});

describe("what the owner agrees to at install (RFC 0004 sections 5c and \"How it is shown\"): repairPlan, repairLines", () => {
  const brief = {
    id: "brief",
    parts: [{ id: "schedule", repair: "ask" as const }, { id: "memory" }],
    proofs: { alive: [
      { id: "ollama-up", repair: ["restart-ollama", "rerun"], part: "memory" },
      { id: "tuned", repair: ["pull"], part: "schedule" },
    ] },
    repairs: [
      { id: "restart-ollama", kind: "service.restart" as const, args: { id: "ollama" }, title: { en: "Restart Ollama", fr: "Relancer Ollama" } },
      { id: "rerun", kind: "automation.rerun" as const, args: { key: "morning" } },
      { id: "pull", kind: "model.pull" as const, args: { model: "qwen3" } },
      { id: "again", kind: "signin.again" as const, args: { signin: "claude" } },
    ],
  };
  it("auto (the default): a safe repair runs by itself; money, a person and a part that says ask are asked, with why", () => {
    expect(repairPlan(brief, "auto").map(r => [r.id, r.class, r.alone, r.asked ?? null])).toEqual([
      ["restart-ollama", "safe", true, null],
      ["rerun", "money", false, "money"],
      ["pull", "safe", false, "part"],
      ["again", "person", false, "person"],
    ]);
  });
  it("ask: nothing runs by itself; a standing grant stays the owner's override", () => {
    expect(repairPlan(brief, "ask").every(r => !r.alone && r.asked)).toBe(true);
    expect(repairPlan(brief, "ask")[0].asked).toBe("policy");
  });
  it("a safe repair no alive proof names never runs: it is not said to run by itself", () => {
    const c = { ...brief, proofs: { alive: [] } };
    expect(repairPlan(c, "auto")[0]).toMatchObject({ id: "restart-ollama", alone: false, asked: "no-proof" });
  });
  it("the consent block, in English and French: what runs by itself and is reported, then what is always asked", () => {
    const l = repairLines(repairPlan(brief, "auto"));
    expect(l.en).toEqual([
      "Fixed without asking, and reported:",
      "- Restart Ollama",
      "Always asked:",
      "- Run morning again: it may cost money.",
      "- Download qwen3 again: its part is always asked.",
      "- Sign in to Claude again: a person must act.",
    ]);
    expect(l.fr).toEqual([
      "Réparé sans demander, et signalé :",
      "- Relancer Ollama",
      "Toujours demandé :",
      "- Refaire tourner morning : ça peut coûter de l'argent.",
      "- Retélécharger qwen3 : sa partie demande toujours.",
      "- Se reconnecter à Claude : quelqu'un doit agir.",
    ]);
  });
  it("two repairs that read the same are one line of the block", () => {
    const twice = { ...brief, repairs: [...brief.repairs, { id: "need-ollama-restart", kind: "service.restart", args: { id: "ollama" } }],
      proofs: { alive: [...brief.proofs.alive, { id: "ollama-up-2", repair: ["need-ollama-restart"], part: "memory" }] } };
    const l = repairLines(repairPlan(twice as never, "auto"));
    expect(l.en.filter(x => x === "- Restart Ollama")).toHaveLength(1);
    expect(l.fr.filter(x => x === "- Relancer Ollama")).toHaveLength(1);
  });
  it("under ask the block says the machine asks before every repair; no repair, no block", () => {
    expect(repairLines(repairPlan(brief, "ask")).en[0]).toBe("Asked before it runs (this machine asks before every repair):");
    expect(repairLines(repairPlan(brief, "ask")).fr[0]).toBe("Demandé avant de tourner (cette machine demande avant chaque réparation) :");
    expect(repairLines(repairPlan({ id: "x" }, "auto"))).toEqual({ en: [], fr: [] });
  });
  it("the block addresses nobody, in both languages, for every kind and every reason", async () => {
    const { addressWords } = await import("../core/charts/chart");
    const every = { id: "all", repairs: REPAIR_KINDS.map((k, i) => ({ id: `r${i}`, kind: k.kind, args: { id: "x", model: "m", tool: "t", channel: "c", key: "k", part: "p", signin: "s" } })), proofs: { alive: [] } };
    for (const policy of REPAIR_POLICIES) {
      const l = repairLines(repairPlan(every as never, policy));
      for (const x of [...l.en, ...l.fr, ...repairLines(repairPlan(brief, policy)).en, ...repairLines(repairPlan(brief, policy)).fr]) expect(addressWords({ en: x, fr: x }), x).toEqual({ en: [], fr: [] });
    }
  });
  it("alta-os: its repairs, and those of its embeddings provider, run by themselves under auto", () => {
    const of = (agent: string) => repairPlan(chart, "auto", { agent }).map(r => [r.id, r.alone]);
    expect(of("openclaw")).toEqual([["clean-disk", true], ["restart-ollama", true], ["settings-openclaw", true], ["restart-openclaw", true], ["rollback-openclaw", true], ["link-runtime", true], ["restore-instructions", true], ["follow-automations", true], ["need-ollama-pull", true], ["need-ollama-restart", true]]);
    // The memory's own server only when the memory is the one that has it.
    expect(repairPlan(chart, "auto", { agent: "openclaw", memory: "gbrain" }).map(r => r.id)).toContain("restart-memory");
    // The repairs of the runtime that was not chosen are never listed; with no answer given, all are.
    expect(of("hermes")).toEqual([["clean-disk", true], ["restart-ollama", true], ["restore-instructions", true], ["restart-hermes", true], ["link-hermes", true], ["need-ollama-pull", true], ["need-ollama-restart", true]]);
    expect(repairPlan(chart, "auto")).toHaveLength(13);
  });
  it("alta-os: OpenClaw stopped gets its settings back when they are the cause, else is restarted by itself, three times, then the version that worked comes back, then the guard gives up; three stops in a day are flapping", () => {
    const down = (o: object = {}) => incident({ proof: "openclaw-up", ...o });
    expect(decideRepair(down(), chart, emptyGrants(), none, state({ policy: "auto" }), T0)).toMatchObject({ do: "run", repair: { id: "settings-openclaw" }, class: "safe", attempt: 1 });
    // The settings are read: that repair has nothing to do.
    expect(decideRepair(down(), chart, emptyGrants(), none, state({ policy: "auto", idle: ["settings-openclaw"] }), T0)).toMatchObject({ do: "run", repair: { id: "restart-openclaw", args: { id: "openclaw" } }, class: "safe", attempt: 1 });
    const thrice = down({ attempts: { "restart-openclaw": { count: 3, last: T0 } } });
    expect(decideRepair(thrice, chart, emptyGrants(), none, state({ policy: "auto", idle: ["settings-openclaw"] }), T0 + 3_600_000)).toMatchObject({ do: "run", repair: { id: "rollback-openclaw" }, class: "safe", attempt: 1 });
    // No version to go back to: nothing is left to run.
    expect(decideRepair(thrice, chart, emptyGrants(), none, state({ policy: "auto", idle: ["settings-openclaw", "rollback-openclaw"] }), T0 + 3_600_000)).toMatchObject({ do: "give-up", reason: "RepairGaveUp" });
    const incidents = [0, 1, 2].map(k => ({ at: T0 - k * 3_600_000, chart: "alta-os", proof: "openclaw-up" }));
    expect(decideRepair(down(), chart, emptyGrants(), { ...none, incidents }, state({ policy: "auto" }), T0)).toMatchObject({ do: "ask", reason: "flapping" });
  });
});

describe("the sync repair (RFC 0004 lot 4e): part.reapply is safe only for a missing object", () => {
  const ex = (id: string) => EXECUTORS.find(e => e.id === id);
  it("reapplyClass: safe only for ObjectMissing with an executor marked repair auto that spends nothing", () => {
    expect(reapplyClass("ObjectMissing", ex("skill.install"))).toBe("safe");
    expect(reapplyClass("ObjectMissing", ex("automation.enable"))).toBe("safe");
    expect(reapplyClass("ObjectMissing", ex("automation.enable"), true)).toBe("money");
    expect(reapplyClass("ObjectMissing", ex("agent.create"))).toBe("person");
    expect(reapplyClass("ObjectMissing", undefined)).toBe("person");
    for (const reason of ["ObjectModified", "PartDrift", "ObjectExtra"]) expect(reapplyClass(reason, ex("skill.install"))).toBe("person");
    // The kind itself stays `person` for a proof's repair list: a proof never puts a part back by itself.
    expect(repairClass("part.reapply")).toBe("person");
  });
  it("decideReapply: once, under auto, switch on, not paused, under the circuit breaker", () => {
    const on = { capOn: true, paused: false, policy: "auto" as const, recentRuns: 0, busy: null };
    const safe = { reason: "ObjectMissing", class: "safe" as const };
    expect(decideReapply(safe, on)).toEqual({ do: "run", class: "safe" });
    expect(decideReapply({ ...safe, tried: true }, on)).toMatchObject({ do: "ask", reason: "tried", needs: "person" });
    expect(decideReapply(safe, { ...on, busy: "job" })).toEqual({ do: "wait", reason: "busy" });
    expect(decideReapply(safe, { ...on, capOn: false })).toMatchObject({ do: "ask", reason: "switch-off" });
    expect(decideReapply(safe, { ...on, paused: true })).toMatchObject({ do: "ask", reason: "paused" });
    expect(decideReapply(safe, { ...on, recentRuns: REPAIR_RULES.circuit })).toMatchObject({ do: "ask", reason: "circuit-breaker" });
    expect(decideReapply(safe, { ...on, policy: "ask" })).toMatchObject({ do: "ask", reason: "policy" });
    expect(decideReapply({ ...safe, partAsks: true }, on)).toMatchObject({ do: "ask", reason: "policy" });
  });
  it("decideReapply: a changed object or a drifted part is never run, whatever its executor", () => {
    expect(decideReapply({ reason: "ObjectModified", class: "safe" }, { capOn: true, paused: false, policy: "auto", recentRuns: 0 })).toMatchObject({ do: "ask", reason: "not-safe" });
    expect(decideReapply({ reason: "PartDrift", class: "person" }, { capOn: true, paused: false, policy: "auto", recentRuns: 0 })).toMatchObject({ do: "ask", reason: "not-safe", needs: "person" });
    expect(decideReapply({ reason: "ObjectMissing", class: "money" }, { capOn: true, paused: false, policy: "auto", recentRuns: 0 })).toMatchObject({ do: "ask", needs: "money" });
  });
  it("the executors marked repair auto still pass the table's rule", () => {
    expect(ex("skill.install")?.repair).toBe("auto");
    expect(ex("automation.enable")?.repair).toBe("auto");
    expect(ex("agent.create")?.repair).toBeUndefined();
    expect(executorTableProblems()).toEqual([]);
  });
});

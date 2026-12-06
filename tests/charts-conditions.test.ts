// Conditions (docs/standards/alta-chart-0.1.md §14, core/charts/conditions.ts): every row of the mapping, the order of
// `worst`, and the words of every state and reason in English and French.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CONDITION_REASONS, CONDITION_STATES, conditionKey, conditionProblems, fromCheck, fromJob, fromRun, fromStep, worst } from "../core/charts/conditions";

const T = "2026-12-05T10:00:00Z";
const pick = (c: { state: string; reason?: string }) => [c.state, c.reason];

describe("toCondition", () => {
  it("maps every alta.step/1 status", () => {
    expect(pick(fromStep("ok", "check", T))).toEqual(["Ready", undefined]);
    expect(pick(fromStep("ok", "apply", T))).toEqual(["Unknown", undefined]);
    expect(pick(fromStep("diff", "plan", T))).toEqual(["Planned", undefined]);
    expect(pick(fromStep("drift", "check", T))).toEqual(["Drifted", "ProofFails"]);
    expect(pick(fromStep("need", "plan", T))).toEqual(["NeedsInput", "AnswerMissing"]);
    expect(pick(fromStep("blocked", "plan", T))).toEqual(["Blocked", "PartFirst"]);
    expect(pick(fromStep("unsupported", "plan", T))).toEqual(["Unsupported", undefined]);
    expect(pick(fromStep("fail", "apply", T))).toEqual(["Failed", "ApplyFailed"]);
    expect(pick(fromStep("busy", "apply", T))).toEqual(["Blocked", "Busy"]);
    for (const s of ["engine", "usage", "???"]) expect(pick(fromStep(s, "apply", T))).toEqual(["Failed", "EngineSilent"]);
  });
  it("maps runs, jobs and checks", () => {
    expect(["planned", "running", "ok", "failed"].map(s => fromRun(s, T).state)).toEqual(["Planned", "Running", "Unknown", "Failed"]);
    expect(pick(fromJob("running", T))).toEqual(["Running", undefined]);
    expect(pick(fromJob("done", T))).toEqual(["Unknown", undefined]);
    expect(pick(fromJob("failed", T, "stopped"))).toEqual(["Failed", "JobFailed"]);
    expect(pick(fromJob("unknown", T))).toEqual(["Unknown", "JobLost"]);
    expect(fromCheck("pass", undefined, T).state).toBe("Ready");
    expect(fromCheck("unverifiable", undefined, T).state).toBe("Unknown");
    expect(pick(fromCheck("fail", { state: "Ready", since: "x" }, T))).toEqual(["Drifted", "ProofFails"]);
    expect(fromCheck("fail", { state: "Planned", since: "x" }, T).state).toBe("Planned");
  });
  it("worst follows Failed, Drifted, Repairing, Blocked, NeedsInput, Planned, Running, Unknown, Ready", () => {
    const c = (state: any) => ({ state, since: T });
    expect(worst([c("Ready"), c("Running"), c("Blocked")]).state).toBe("Blocked");
    expect(worst([c("Ready"), c("Drifted"), c("Failed")]).state).toBe("Failed");
    expect(worst([c("Ready")]).state).toBe("Ready");
    expect(worst([]).state).toBe("Unknown");
    expect(conditionProblems("c", { state: "Ready", reason: "Nope", since: T })).toHaveLength(1);
  });
});

describe("words", () => {
  for (const lang of ["en", "fr"]) it(`every state and reason has its ${lang} words`, () => {
    const copy = JSON.parse(readFileSync(join(import.meta.dirname, "..", "content", "copy", lang, "conditions.json"), "utf8"));
    for (const s of CONDITION_STATES) expect(copy[conditionKey({ state: s })], s).toBeTruthy();
    for (const r of CONDITION_REASONS) expect(copy[conditionKey({ state: "Blocked", reason: r })], r).toBeTruthy();
  });
});

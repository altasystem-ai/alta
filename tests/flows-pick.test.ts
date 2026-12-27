// A pick and an agreeable review (RFC 0022 §3, alta-flow-0.1 §4 and §5.4): the flow's rules `flow.pick`,
// `flow.agreeable` and the widened `flow.ask`, the pure functions that read `items.json` and an answer and say what
// `picked.json` holds, `StepRun.by`, and the example `examples/flow/weekly-posts`.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { checkFlow, flowWarnings, listItems, spendsService, untilNextHuman, type Flow } from "../core/flows/flow";
import { itemsProblems, readItems, itemsError, pickBounds, pickProblem, pickedOf, pickOutcome, type PickItem } from "../core/flows/pick";
import { ANSWERED_BY, begin, ready, settle, startRun } from "../core/flows/run";
import { validate } from "../packages/sdk/src/kinds";
import { ruleInfo } from "../packages/sdk/src/rules";
import { SCHEMAS, validateSchema } from "../packages/sdk/src/schemas";

const json = (p: string) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), "utf8"));
const example = (): Flow => json("examples/flow/weekly-posts/flow.json");
const edit = (f: (x: any) => void) => { const x: any = example(); f(x); return x as Flow; };
const rules = (f: Flow) => checkFlow(f).map(m => /\((flow\.[a-z-]+)\)$/.exec(m)?.[1]);
const files = ["briefs/ideas.md", "briefs/drafts.md"];

describe("the example weekly-posts", () => {
  it("passes checkFlow with its folder, the SDK and its JSON Schema", () => {
    expect(checkFlow(example(), { files, agents: ["writer"] })).toEqual([]);
    expect(flowWarnings(example(), { files, agents: ["writer"] })).toEqual([]);
    expect(validate(example(), { flowFiles: files, flowAgents: ["writer"] }).problems).toEqual([]);
    expect(validateSchema(SCHEMAS["alta.flow"], example())).toEqual([]);
  });
});

describe("flow.ask, flow.pick", () => {
  it("pick is one of the asks; an unknown ask names it", () => {
    expect(checkFlow(edit(x => { x.steps[1].ask = "choose"; })).join("\n")).toMatch(/review, files, text, pick \(flow\.ask\)/);
  });
  it("refuses a pick without items, with items no step writes, or written by a step that does not come before", () => {
    expect(rules(edit(x => { delete x.steps[1].items; }))).toEqual(["flow.pick"]);
    expect(rules(edit(x => { x.steps[1].items = "nothing"; }))).toEqual(["flow.pick"]);
    expect(rules(edit(x => { x.steps[1].items = "posts"; }))).toContain("flow.pick");
  });
  it("refuses min above max, a bound out of range, an unknown key, a pick with no writes", () => {
    expect(rules(edit(x => { x.steps[1].pick = { min: 4, max: 2 }; }))).toEqual(["flow.pick"]);
    expect(rules(edit(x => { x.steps[1].pick = { max: 0 }; }))).toEqual(["flow.pick"]);
    expect(rules(edit(x => { x.steps[1].pick = { max: 51 }; }))).toEqual(["flow.pick"]);
    expect(rules(edit(x => { x.steps[1].pick = { most: 2 }; }))).toEqual(["flow.pick"]);
    expect(rules(edit(x => { delete x.steps[1].writes; x.steps[2].reads = ["ideas"]; }))).toEqual(["flow.pick"]);
  });
  it("refuses items or pick on a step that does not ask pick", () => {
    expect(rules(edit(x => { x.steps[3].items = "ideas"; }))).toEqual(["flow.pick"]);
    expect(rules(edit(x => { x.steps[0].pick = { max: 2 }; }))).toEqual(["flow.pick"]);
  });
  it("refuses a pick per item of items written once for all, or the other way round", () => {
    const f = edit(x => {
      x.inputs.langs = { kind: "choices", label: { en: "L" }, choices: [{ id: "en", label: { en: "English" } }] };
      x.steps[0].each = "langs";
    });
    expect(rules(f)).toContain("flow.pick");
  });
});

describe("flow.agreeable", () => {
  const paid = (x: any) => {
    x.services = [{ id: "poster", title: { en: "Poster" }, hosts: ["api.example.com"], data: ["messages"], spends: "service" }];
    x.steps.push({ id: "publish", title: { en: "Publish" }, by: "script", run: "scripts/publish.mjs", service: "poster", after: ["review-drafts"], reads: ["posts"], timeout: "5m" });
  };
  it("is for a human review only", () => {
    expect(rules(edit(x => { x.steps[1].agreeable = true; }))).toEqual(["flow.agreeable"]);
    expect(rules(edit(x => { x.steps[0].agreeable = true; }))).toEqual(["flow.agreeable"]);
    expect(rules(edit(x => { x.steps[3].agreeable = false; }))).toEqual(["flow.agreeable"]);
  });
  it("refuses a review whose run goes on into a paid service before the next person", () => {
    expect(rules(edit(paid))).toEqual(["flow.agreeable"]);
    // the service's own spends counts when the step says none
    expect(rules(edit(x => { paid(x); }))).toEqual(["flow.agreeable"]);
    // a step that spends says so itself
    expect(rules(edit(x => { x.steps.push({ id: "ads", title: { en: "Ads" }, by: "agent", agent: "writer", brief: "briefs/drafts.md", after: ["review-drafts"], spends: "service", timeout: "5m" }); }))).toEqual(["flow.agreeable"]);
  });
  it("accepts it when a person is asked before the paid step", () => {
    const f = edit(x => {
      paid(x);
      x.steps.push({ id: "last-look", title: { en: "Last look" }, by: "human", ask: "review", after: ["review-drafts"], verdict: { back: "drafts" } });
      x.steps[4].after = ["last-look"];
    });
    expect(rules(f)).toEqual([]);
  });
  it("untilNextHuman and spendsService", () => {
    const f = edit(paid);
    expect(untilNextHuman(f, "review-drafts").map(s => s.id)).toEqual(["publish"]);
    expect(untilNextHuman(f, "ideas").map(s => s.id)).toEqual([]);
    expect(untilNextHuman(f, "choose").map(s => s.id)).toEqual(["drafts"]);
    expect(spendsService(f, f.steps.find(s => s.id === "publish")!)).toBe(true);
    expect(spendsService(f, f.steps[0])).toBe(false);
  });
  it("every new rule has its fix", () => {
    for (const id of ["flow.pick", "flow.agreeable", "flow.ask"]) expect(ruleInfo(id)?.fix, id).toMatch(/\.$/);
    expect(validate(edit(x => { delete x.steps[1].items; })).problems.map(p => `${p.rule} ${p.field}`)).toContain("flow.pick steps[1]");
  });
  it("the refused fixtures are refused for their rule", () => {
    for (const r of ["flow.pick", "flow.agreeable"]) expect(validate(json(`tests/fixtures/decisions/refused/${r}.json`)).problems.map(p => p.rule), r).toEqual([r]);
  });
});

describe("items.json, the answer, picked.json", () => {
  const items: PickItem[] = [{ id: "idea-1", title: "One", file: "idea-1.md" }, { id: "idea-2", title: "Two" }, { id: "idea-3", title: "Three" }];
  const step = { pick: { min: 1, max: 2 } };
  it("reads a valid items.json and refuses a malformed one", () => {
    expect(readItems({ items })).toEqual(items);
    expect(itemsProblems({ items: [] })).toEqual(["items: a list of 1 to 50 items"]);
    expect(itemsProblems({ items: Array.from({ length: 51 }, (_, i) => ({ id: `i${i}`, title: "x" })) })).toEqual(["items: a list of 1 to 50 items"]);
    expect(itemsProblems({ items: [{ id: "A", title: "x" }] })).toEqual([`items[0].id: must match ^[a-z][a-z0-9-]{0,31}$`]);
    expect(itemsProblems({ items: [{ id: "a", title: "x" }, { id: "a", title: "y" }] })).toEqual(["items[1].id: a is listed twice"]);
    expect(itemsProblems({ items: [{ id: "a", title: "x".repeat(121) }] })).toHaveLength(1);
    expect(itemsProblems({ items: [{ id: "a", title: "two\nlines" }] })).toHaveLength(1);
    for (const file of ["../x.md", "/etc/passwd", ".hidden/x", "a/../b", "C:/x"]) expect(itemsProblems({ items: [{ id: "a", title: "x", file }] }), file).toHaveLength(1);
    expect(itemsProblems({ items: [{ id: "a", title: "x", more: 1 }] })).toEqual(["items[0].more: unknown key"]);
    expect(readItems("nope")).toBeNull();
    expect(itemsError("ideas", "ideas")).toEqual({ en: "ideas wrote no valid items.json under ideas", fr: "ideas n'a pas écrit de items.json valide sous ideas" });
  });
  it("is the file of a list too (RFC 0024): one grammar, the pick's bounds on top", () => {
    expect(listItems({ items })).toEqual({ items });
    expect(itemsProblems({ items: [{ id: "a".repeat(33), title: "x" }] })).toHaveLength(1);
    expect(listItems({ items: [{ id: "a".repeat(33) }] })).toHaveProperty("problem");
    expect(listItems({ items: [{ id: "a", file: "../x.md" }] })).toHaveProperty("problem");
    // a list may have no title and no item; a pick may not
    expect(listItems({ items: [{ id: "a" }] })).toEqual({ items: [{ id: "a" }] });
    expect(itemsProblems({ items: [{ id: "a" }] })).toHaveLength(1);
  });
  it("refuses an unknown or repeated id, too few, too many", () => {
    expect(pickBounds({}, 3)).toEqual({ min: 0, max: 3 });
    expect(pickBounds({ pick: { max: 9 } }, 3)).toEqual({ min: 0, max: 3 });
    expect(pickProblem(step, items, { picked: ["idea-1"] })).toBeNull();
    expect(pickProblem(step, items, { picked: ["idea-9"] })).toBe("picked: idea-9 is not one of the items");
    expect(pickProblem(step, items, { picked: ["idea-1", "idea-1"] })).toBe("picked: idea-1 is given twice");
    expect(pickProblem(step, items, { picked: [] })).toBe("picked: at least 1");
    expect(pickProblem(step, items, { picked: ["idea-1", "idea-2", "idea-3"] })).toBe("picked: at most 2");
    expect(pickProblem(step, items, { decision: "yes" })).toBe("picked: a list of the ids kept");
    expect(pickProblem(step, items, null)).toBe("no answer");
  });
  it("with a verdict, keeping none is a no that says what to change", () => {
    const v = { verdict: { back: "ideas" } };
    expect(pickProblem(v, items, { picked: [] })).toMatch(/comment/);
    expect(pickProblem(v, items, { picked: [], comment: "other ideas" })).toBeNull();
    expect(pickOutcome(v, items, { picked: [], comment: "other ideas" })).toEqual({ ok: true, verdict: "no", note: { en: "0 of 3 kept", fr: "0 sur 3 gardé" }, picked: 0, comment: "other ideas" });
    expect(pickOutcome(v, items, { picked: ["idea-2"] })).toEqual({ ok: true, verdict: "yes", note: { en: "1 of 3 kept", fr: "1 sur 3 gardé" }, picked: 1 });
    expect(pickOutcome({}, items, { picked: ["idea-2"] })).toEqual({ ok: true, note: { en: "1 of 3 kept", fr: "1 sur 3 gardé" }, picked: 1 });
  });
  it("picked.json keeps the order of items.json, the ids left, the comment", () => {
    expect(pickedOf(items, { picked: ["idea-3", "idea-1"], comment: "  " })).toEqual({ picked: [items[0], items[2]], left: ["idea-2"] });
    expect(pickedOf(items, { picked: [], comment: "none" })).toEqual({ picked: [], left: ["idea-1", "idea-2", "idea-3"], comment: "none" });
  });
});

describe("StepRun.by", () => {
  it("is kept on a human step from the closed list only, and cleared when the work is sent back", () => {
    expect([...ANSWERED_BY]).toEqual(["owner", "cli", "agreement"]);
    const f = example();
    let run = startRun(f, "run-weekly-1", {}, "2026-12-14T08:00:00Z");
    run = begin(f, run, "ideas", "2026-12-14T08:00:00Z");
    run = settle(f, run, "ideas", { ok: true }, "2026-12-14T08:01:00Z");
    run = begin(f, run, ready(f, run)[0], "2026-12-14T08:01:00Z");
    expect(run.steps.choose.state).toBe("asking");
    const human = settle(f, run, "choose", { ok: true, note: { en: "2 of 10 kept", fr: "2 sur 10 gardés" }, picked: 2, by: "human" }, "2026-12-14T09:00:00Z");
    expect(human.steps.choose.by).toBeUndefined();
    run = settle(f, run, "choose", { ok: true, note: { en: "2 of 10 kept", fr: "2 sur 10 gardés" }, picked: 2, by: "owner" }, "2026-12-14T09:00:00Z");
    expect(run.steps.choose.by).toBe("owner");
    run = begin(f, run, "drafts", "2026-12-14T09:00:00Z");
    run = settle(f, run, "drafts", { ok: true, by: "agreement" }, "2026-12-14T09:10:00Z");
    expect(run.steps.drafts.by).toBeUndefined();
    run = begin(f, run, "review-drafts", "2026-12-14T09:10:00Z");
    run = settle(f, run, "review-drafts", { ok: true, verdict: "yes", by: "agreement" }, "2026-12-14T09:11:00Z");
    expect(run.steps["review-drafts"].by).toBe("agreement");
    expect(run.state).toBe("done");
  });
});

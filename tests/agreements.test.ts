// Standing agreements (alta.agreements/0.1, RFC 0022 §4): the example passes the core, the SDK and its schema; each
// broken field gets its agreements.* rule; with the machine's flows, an unknown instance, flow or step, an unmarked
// review and a changed approval are refused; `agreementProblems` refuses everything that can never run under an
// agreement; `agreementDue` holds the limits, the end, the pause and the digest. A fake clock: every time is given.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  AGREEMENTS_RULES, NEVER_UNDER_AGREEMENT, agreementDue, agreementProblems, agreementsProblems, approvalText, checkAgreements, usedInWindow,
  type Agreement, type AgreementCase,
} from "../core/decisions/agreements";
import type { Flow } from "../core/flows/flow";
import { detect, validate } from "../packages/sdk/src/kinds";
import { RULES, ruleInfo } from "../packages/sdk/src/rules";
import { SCHEMAS, schemaFor, validateSchema } from "../packages/sdk/src/schemas";

const json = (p: string) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), "utf8"));
const example = () => json("examples/decisions/agreements.json");
const flow = (): Flow => json("examples/flow/weekly-posts/flow.json");
const edit = (f: (d: any) => void) => { const d = example(); f(d); return d; };
const lint = (d: unknown) => validate(d).problems.map(p => `${p.rule} ${p.field}`);
const schema = SCHEMAS["alta.agreements"];
const DIGEST = "9c56cc51b374c3ba189210d5b6d4bf57790d351c96c47c02190ecf1e430635ab";
const T = (h: number, d = 14) => new Date(Date.UTC(2026, 11, d, h)).toISOString();

describe("the agreements file in alta lint", () => {
  it("is detected by its schema; the example passes the core, the SDK and its schema", () => {
    expect(detect(example())).toBe("agreements");
    expect(checkAgreements(example())).toEqual([]);
    expect(validate(example()).problems).toEqual([]);
    expect(schemaFor(example().schema)).toBe(schema);
    expect(validateSchema(schema, example())).toEqual([]);
  });

  it("each broken field gets its agreements.* rule and its field", () => {
    expect(lint(edit(d => { d.paused = "no"; }))).toEqual(["agreements.schema paused"]);
    expect(lint(edit(d => { d.extra = 1; }))).toEqual(["agreements.schema extra"]);
    expect(lint(edit(d => { d.agreements[0].answer = "no"; }))).toEqual(["agreements.agreement agreements[0].answer"]);
    expect(lint(edit(d => { d.agreements[0].until = "2027-06-30T00:00:00Z"; }))).toEqual(["agreements.agreement agreements[0].until"]);
    expect(lint(edit(d => { d.agreements[0].until = "2026-12-01T00:00:00Z"; }))).toEqual(["agreements.agreement agreements[0].until"]);
    expect(lint(edit(d => { d.agreements[0].limits = { uses: 21, per: "7d" }; }))).toEqual(["agreements.agreement agreements[0].limits"]);
    expect(lint(edit(d => { d.agreements[0].limits = { uses: 3, per: "2w" }; }))).toEqual(["agreements.agreement agreements[0].limits"]);
    expect(lint(edit(d => { d.agreements[0].id = "grant-1"; }))).toEqual(["agreements.agreement agreements[0].id"]);
    expect(lint(edit(d => { d.agreements.push({ ...d.agreements[0] }); }))).toEqual(["agreements.agreement agreements[1].id"]);
    expect(lint(edit(d => { d.agreements[0].space = "machine"; }))).toEqual(["agreements.agreement agreements[0].space"]);
    expect(lint(edit(d => { d.agreements[0].digest = "sha256:abc"; }))).toEqual(["agreements.agreement agreements[0].digest"]);
    expect(lint(edit(d => { d.agreements[0].scope = "all"; }))).toEqual(["agreements.agreement agreements[0].scope"]);
  });

  it("with the machine's flows: an unknown instance, flow or step, an unmarked review, a changed approval", () => {
    const env = (f: Flow | undefined, digest = DIGEST) => ({ flowOf: (space: string | undefined, chart: string, id: string) => (space === "acme" && chart === "social-posts" && f && id === f.id ? { flow: f, digest } : undefined) });
    const rules = (d: unknown, e: ReturnType<typeof env>) => agreementsProblems(d, e).map(p => `${p.rule} ${p.field}`);
    expect(checkAgreements(example(), env(flow()))).toEqual([]);
    expect(rules(example(), env(undefined))).toEqual(["agreements.agreement agreements[0].flow"]);
    expect(rules(edit(d => { d.agreements[0].space = "studio"; }), env(flow()))).toEqual(["agreements.agreement agreements[0].flow"]);
    expect(rules(edit(d => { d.agreements[0].step = "nope"; }), env(flow()))).toEqual(["agreements.agreement agreements[0].step"]);
    expect(rules(edit(d => { d.agreements[0].step = "choose"; }), env(flow()))).toEqual(["agreements.agreement agreements[0].step"]);
    const unmarked = flow(); delete unmarked.steps[3].agreeable;
    expect(rules(example(), env(unmarked))).toEqual(["agreements.agreement agreements[0].step"]);
    expect(rules(example(), env(flow(), "0".repeat(64)))).toEqual(["agreements.digest agreements[0].digest"]);
  });

  it("the refused fixtures are refused for their rule", () => {
    for (const r of ["agreements.schema", "agreements.agreement"]) expect(validate(json(`tests/fixtures/decisions/refused/${r}.json`)).problems.map(p => p.rule), r).toEqual([r]);
  });

  it("every rule has its fix and its standard; the schema refuses what the core refuses for its shape", () => {
    for (const id of AGREEMENTS_RULES) { expect(ruleInfo(id)?.standard, id).toBe("agreements"); expect(ruleInfo(id)?.fix, id).toMatch(/\.$/); }
    expect(RULES.filter(r => r.standard === "agreements").map(r => r.id).sort()).toEqual([...AGREEMENTS_RULES].sort());
    for (const f of [(d: any) => { d.schema = "alta.agreements/0.2"; }, (d: any) => { d.agreements[0].answer = "no"; }, (d: any) => { d.agreements[0].limits.per = "1w"; }, (d: any) => { d.agreements[0].limits.uses = 0; }, (d: any) => { delete d.agreements[0].until; }]) {
      const d = edit(f);
      expect(checkAgreements(d).length).toBeGreaterThan(0);
      expect(validateSchema(schema, d).length).toBeGreaterThan(0);
    }
  });

  it("approvalText: one line per approved file, sorted", () => {
    expect(approvalText({ "flow.json": "b".repeat(64), "briefs/a.md": "a".repeat(64) })).toBe(`briefs/a.md ${"a".repeat(64)}\nflow.json ${"b".repeat(64)}\n`);
  });
});

describe("agreementProblems: what can never run under an agreement", () => {
  const a = { space: "acme", chart: "social-posts", flow: "weekly-posts", step: "review-drafts", answer: "yes" };
  const item = { kind: "step" as const, space: "acme", chart: "social-posts", flow: "weekly-posts", step: "review-drafts", round: 1 };
  const base = (over: Partial<AgreementCase> = {}): AgreementCase => ({ agreement: a, item, flow: flow(), ...over });

  it("an agreeable review of its own instance, first round, nothing paid after it: may", () => {
    expect(agreementProblems(base())).toEqual([]);
    expect(NEVER_UNDER_AGREEMENT.length).toBe(6);
  });
  it("refuses a pick, files, a text, or a review the author left unmarked", () => {
    expect(agreementProblems(base({ agreement: { ...a, step: "choose" }, item: { ...item, step: "choose" } }))).toEqual(["only a review marked agreeable can be answered by an agreement: a pick, files or a text ask a person to choose or write"]);
    const f = flow(); delete f.steps[3].agreeable;
    expect(agreementProblems(base({ flow: f }))).toEqual(["the author did not mark this review agreeable: a person makes it"]);
  });
  it("refuses a run that goes on into a paid service, or into a service with data the approved flow did not list", () => {
    const f = flow();
    f.services = [{ id: "poster", title: { en: "Poster" }, hosts: ["api.example.com"], data: ["messages", "media"] }];
    f.steps.push({ id: "publish", title: { en: "Publish" }, by: "script", run: "scripts/publish.mjs", service: "poster", after: ["review-drafts"] });
    expect(agreementProblems(base({ flow: f }))).toEqual([]);
    expect(agreementProblems(base({ flow: f, approvedData: { poster: ["messages"] } }))).toEqual(["the run goes on into a service with data the approved flow did not list (publish: media to poster)"]);
    f.services[0].spends = "service";
    expect(agreementProblems(base({ flow: f }))).toEqual(["the run goes on into publish, which spends on a paid service, before the next person"]);
  });
  it("refuses a round after a no, an answer other than yes, a todo, a block, another space or instance, a removed instance", () => {
    expect(agreementProblems(base({ item: { ...item, again: true } }))).toEqual(["a step sent back after a no is asked again"]);
    expect(agreementProblems(base({ agreement: { ...a, answer: "no" } }))).toEqual(["an agreement answers yes, never no, a comment or a pick"]);
    expect(agreementProblems(base({ item: { kind: "todo", chart: "social-posts" } }))).toEqual(["a todo is answered by its own plan card, never by an agreement"]);
    expect(agreementProblems(base({ item: { kind: "block", space: "acme" } }))).toEqual(["only the owner confirms a block"]);
    expect(agreementProblems(base({ item: { ...item, space: "studio" } }))).toEqual(["the item is of another space or another instance"]);
    expect(agreementProblems(base({ item: { ...item, space: undefined } }))).toEqual(["the item is of another space or another instance"]);
    expect(agreementProblems(base({ item: { ...item, step: "choose" } }))).toEqual(["the item is another flow's or another step's"]);
    expect(agreementProblems(base({ instance: false }))).toEqual(["the instance was removed: its agreements are gone"]);
    expect(agreementProblems(base({ flow: undefined }))).toEqual(["the flow or the step is not on the machine"]);
  });
});

describe("agreementDue: limits, end, pause, a changed flow", () => {
  const ag: Agreement = example().agreements[0];
  it("answers under its limit, and stops over it without waiting for the window", () => {
    expect(agreementDue(ag, { uses: [], now: T(10), digest: DIGEST })).toEqual({ due: true, used: 0 });
    expect(agreementDue(ag, { uses: [T(9, 10), T(9, 12)], now: T(10), digest: DIGEST })).toEqual({ due: true, used: 2 });
    expect(agreementDue(ag, { uses: [T(9, 10), T(9, 12), T(9, 13)], now: T(10), digest: DIGEST })).toEqual({ due: false, why: "over", used: 3 });
    // a use older than the window does not count
    expect(usedInWindow(ag, [T(9, 6), T(9, 12)], T(10))).toBe(1);
  });
  it("paused, void, ended", () => {
    expect(agreementDue(ag, { uses: [], now: T(10), digest: DIGEST, paused: true }).why).toBe("paused");
    expect(agreementDue(ag, { uses: [], now: T(10), digest: "1".repeat(64) }).why).toBe("void");
    expect(agreementDue(ag, { uses: [], now: "2027-02-01T00:00:00Z", digest: DIGEST }).why).toBe("ended");
  });
});

// The decisions as the pages of spaces open and answer them (@altasystem/ui-core spaces-decisions): each call is the
// route its standard gives (alta-decisions-0.1 §7, alta-flow-0.1 §12), with the token; the queue arranged without
// counting (what waits, put aside, closed; by space, the machine's own last); the files an instance reads; a pick and
// an agreement's limits checked by the core's rules before they leave; the demo refuses every gesture.
import { describe, expect, it } from "vitest";
import {
  AltaError, agreementDays, agreementsOf, bySpace, decisionsSourceOver, flowKeyOf, laterUntil, LATER_DAYS, limitProblems, pickAnswerProblem,
  pickedInOrder, queueView, readFilesOf, targetOf, untilOfDay, type PickView, type RunDetail, type Transport,
} from "../packages/ui-core/src/index";
import { DEMO_DECISIONS, decisionsDemo } from "../packages/ui-core/src/testing/fake-client";

function fake(answer: (path: string) => unknown = () => ({})) {
  const calls: { path: string; method: string; body: unknown; token?: string }[] = [];
  const transport: Transport = async (path, init) => {
    calls.push({ path, method: init.method, body: init.body ? JSON.parse(init.body) : undefined, token: init.headers["X-Alta-Token"] });
    return { status: 200, json: answer(path) };
  };
  return { calls, source: decisionsSourceOver(transport, { token: () => "tok" }) };
}

describe("decisionsSource", () => {
  it("calls each route with the token, and the answer of a step through the flows API", async () => {
    const { calls, source } = fake(p => (p.endsWith("/answer") ? { run: { id: "r1" } } : {}));
    await source.run("r1");
    await source.runFile("r1", "work/ideas/idea 1.md");
    await source.pick("r1", "choose@x");
    expect(await source.answer("r1", { key: "choose", picked: ["idea-1"] })).toEqual({ id: "r1" });
    await source.later("step:r1:review", "2026-12-15T10:00:00Z");
    await source.notify({ perDay: 2 });
    await source.agreements();
    await source.offer({ chart: "social-posts", flow: "weekly-posts", step: "review" });
    await source.offer({ space: "bakery", chart: "marketing-machine", flow: "ads-create", step: "golive" });
    await source.give({ chart: "c", flow: "f", step: "s", limits: { uses: 2, per: "7d" }, until: "2027-01-01T23:59:59Z", digest: "d" });
    await source.revoke("a_123456");
    await source.pause(true);
    await source.pause(false);
    expect(calls.map(c => `${c.method} ${c.path}`)).toEqual([
      "GET /api/flows/runs/r1", "GET /api/flows/runs/r1/file?path=work%2Fideas%2Fidea%201.md", "GET /api/flows/runs/r1/pick?key=choose%40x",
      "POST /api/flows/runs/r1/answer", "POST /api/decisions/later", "POST /api/decisions/notify", "GET /api/agreements",
      "GET /api/agreements/offer?chart=social-posts&flow=weekly-posts&step=review",
      "GET /api/agreements/offer?space=bakery&chart=marketing-machine&flow=ads-create&step=golive",
      "POST /api/agreements/give", "POST /api/agreements/revoke", "POST /api/agreements/pause", "POST /api/agreements/resume",
    ]);
    expect(calls.every(c => c.token === "tok")).toBe(true);
    // Who answered is the server's to say: never in the body.
    expect(calls[3].body).toEqual({ key: "choose", picked: ["idea-1"] });
    expect(calls[4].body).toEqual({ id: "step:r1:review", until: "2026-12-15T10:00:00Z" });
    expect(calls[10].body).toEqual({ id: "a_123456" });
  });

  it("the demo: the runs of the queue's steps and what their picks offer, no agreement, every gesture refused as the demo server refuses it", async () => {
    const d = decisionsDemo();
    expect((await d.run("wk51-bakery-seo")).run.steps.choose.state).toBe("asking");
    const pick = await d.pick("wk51-bakery-seo", "choose");
    expect([pick.folder, pick.items.length, pick.min, pick.max]).toEqual(["work/fixes", 6, 0, 6]);
    expect((await d.runFile("wk51-bakery-seo", `work/fixes/${pick.items[0].file}`)).text).toContain("Proposed:");
    await expect(d.run("wk51-none")).rejects.toMatchObject({ status: 404, code: "no run wk51-none" });
    expect(await d.agreements()).toEqual({ paused: false, agreements: [] });
    for (const f of [() => d.answer("r", { key: "k", decision: "yes" }), () => d.later("x", "y"), () => d.notify({}), () => d.give({} as never), () => d.revoke("a"), () => d.pause(true), () => d.offer({ chart: "c", flow: "f", step: "s" })]) {
      const e = await f().catch(x => x);
      expect(e).toBeInstanceOf(AltaError);
      expect(e).toMatchObject({ status: 403, code: "turned off" });
    }
  });
});

describe("the queue as a page arranges it", () => {
  it("what waits, what was put aside, what closed, in the queue's order", () => {
    const v = queueView(DEMO_DECISIONS);
    expect(v.waiting.map(d => d.id)).toEqual(["todo:machine/briefing:ready-1", "step:wk51-bakery-seo:choose", "step:wk51-bakery-ads:golive"]);
    expect(v.aside.map(d => d.id)).toEqual(["block:bakery:audience"]);
    expect(v.closed.map(c => c.id)).toEqual(["step:wk50-bakery-ads:golive", "step:wk50-bakery-seo:choose"]);
    // The count is the queue's, never the page's: the rows the page lists agree with it.
    expect(v.waiting.length).toBe(DEMO_DECISIONS.waiting.total);
    expect(queueView(null)).toEqual({ waiting: [], aside: [], closed: [] });
  });
  it("by space, in the document's order, a space the document lacks after, the machine's own last", () => {
    const g = bySpace([{ id: 1 }, { id: 2, space: "b" }, { id: 3, space: "z" }, { id: 4, space: "a" }, { id: 5, space: "b" }], ["default", "a", "b"]);
    expect(g.map(x => [x.space, x.items.map(i => i.id)])).toEqual([["a", [4]], ["b", [2, 5]], ["z", [3]], [undefined, [1]]]);
  });
  it("where a decision is answered, by kind", () => {
    const [todo, pick, , block] = DEMO_DECISIONS.open;
    expect(targetOf(pick)).toEqual({ kind: "step", run: "wk51-bakery-seo", flow: "seo-audit", key: "choose" });
    expect(targetOf(todo)).toEqual({ kind: "todo", chart: "briefing", step: "ready-1" });
    expect(targetOf(block)).toEqual({ kind: "block", space: "bakery", block: "audience" });
    expect(targetOf({ kind: "step", ref: { chart: "x", step: "y" } })).toBeNull();
  });
  it("Later: days within the route's bound", () => {
    expect(LATER_DAYS).toEqual([1, 3, 7]);
    expect(laterUntil(3, Date.parse("2026-12-14T10:00:00Z"))).toBe("2026-12-17T10:00:00.000Z");
  });
  it("a flow's key in the flows console", () => {
    expect(flowKeyOf("seo-audit", "bakery")).toBe("bakery--seo-audit");
    expect(flowKeyOf("seo-audit", "default")).toBe("seo-audit");
    expect(flowKeyOf("weekly-posts")).toBe("weekly-posts");
  });
});

describe("answering", () => {
  const run = (steps: Record<string, { step: string; item?: string }>, flowSteps: { id: string; each?: string; reads?: string[]; writes?: string[] }[], files: string[]) =>
    ({ run: { steps }, flow: { steps: flowSteps }, files } as unknown as RunDetail);
  it("the files an instance reads: a plain name, one item's under the same each, every item's in a join", () => {
    const flowSteps = [
      { id: "draft", each: "langs", writes: ["text"] }, { id: "notes", writes: ["notes"] },
      { id: "check", each: "langs", reads: ["text", "notes"] }, { id: "all", reads: ["text"] },
    ];
    const files = ["work/text@en/t.md", "work/text@de/t.md", "work/notes/n.md", "work/notesx/n.md", "inputs/a.md"];
    expect(readFilesOf(run({ "check@en": { step: "check", item: "en" } }, flowSteps, files), "check@en")).toEqual(["work/text@en/t.md", "work/notes/n.md"]);
    expect(readFilesOf(run({ all: { step: "all" } }, flowSteps, files), "all")).toEqual(["work/text@en/t.md", "work/text@de/t.md"]);
    expect(readFilesOf(run({}, flowSteps, files), "nothing")).toEqual([]);
  });
  const view: PickView = { key: "choose", folder: "work/ideas", items: [{ id: "a", title: "A" }, { id: "b", title: "B" }, { id: "c", title: "C" }], min: 1, max: 2, verdict: false };
  it("a pick, by the core's rule, its ids in the order of the items", () => {
    expect(pickAnswerProblem(view, [])).toBe("picked: at least 1");
    expect(pickAnswerProblem(view, ["a", "b", "c"])).toBe("picked: at most 2");
    expect(pickAnswerProblem(view, ["c", "a"])).toBeNull();
    expect(pickedInOrder(view, new Set(["c", "a"]))).toEqual(["a", "c"]);
    const back = { ...view, min: 0, verdict: true };
    expect(pickAnswerProblem(back, [])).toMatch(/keeping none is a no/);
    expect(pickAnswerProblem(back, [], "a new angle")).toBeNull();
  });
});

describe("an agreement's limits", () => {
  const now = Date.parse("2026-12-14T10:00:00Z");
  it("each limit given, no default: uses 1 to 20, a window of the standard, an end within 90 days", () => {
    expect(agreementDays(now)).toEqual({ first: "2026-12-15", last: "2027-03-14" });
    expect(limitProblems({}, now)).toEqual(["uses", "per", "until"]);
    expect(limitProblems({ uses: 21, per: "2d", day: "2027-03-15" }, now)).toEqual(["uses", "per", "until"]);
    expect(limitProblems({ uses: 2, per: "7d", day: "2026-12-14" }, now)).toEqual(["until"]);
    expect(limitProblems({ uses: 20, per: "30d", day: "2027-03-14" }, now)).toEqual([]);
    expect(untilOfDay("2027-01-31")).toBe("2027-01-31T23:59:59Z");
  });
  it("the agreements of one space, of the machine, or all", () => {
    const v = { paused: false, agreements: [{ id: "a_1", space: "bakery" }, { id: "a_2" }] as never[] };
    expect(agreementsOf(v, "bakery").map((a: { id: string }) => a.id)).toEqual(["a_1"]);
    expect(agreementsOf(v, undefined).map((a: { id: string }) => a.id)).toEqual(["a_2"]);
    expect(agreementsOf(v, null)).toHaveLength(2);
    expect(agreementsOf(undefined, null)).toEqual([]);
  });
});

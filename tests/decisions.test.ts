// The owner's queue of decisions (alta.decisions/0.1, RFC 0022 §2, §5, §6): the example passes the core, the SDK and
// its JSON Schema; each broken field gets its decisions.* rule; the builder keeps items stable, closes what left with
// its answer or by the engine, and says the decision.* events; the budget of messages and the digest; and the warning
// chart.owner-channel. A fake clock: every time is given.
import { describe, expect, it } from "vitest";
import {
  DECISIONS_RULES, buildDecisions, checkDecisions, decisionQueue, decisionsProblems, parseDecisionId, putAside, queueOfSpace,
  stepDecisionId, todoDecisionId, blockDecisionId, type DecisionSources, type Decisions, type Notify,
} from "../core/decisions/queue";
import { digestOf, digestText, inQuiet, localTime, nextMessage, notifyProblems, notifySettings, notifyState, reminderDue, NOTIFY_DEFAULTS } from "../core/decisions/notify";
import { checkEventData, saidByEngine } from "../core/events/events";
import { ownerChannelWarnings } from "../core/charts/owner-channel";
import { chartWarnings } from "../core/charts/chart";
import { detect, validate } from "../packages/sdk/src/kinds";
import { RULES, ruleInfo } from "../packages/sdk/src/rules";
import { SCHEMAS, schemaFor, validateSchema } from "../packages/sdk/src/schemas";
import { readJson } from "./helpers/charts";

const json = (p: string) => readJson(new URL(`../${p}`, import.meta.url));
const example = (): Decisions => json("examples/decisions/decisions.json");
const edit = (f: (d: any) => void) => { const d: any = example(); f(d); return d; };
const lint = (d: unknown) => validate(d).problems.map(p => `${p.rule} ${p.field}`);
const schema = SCHEMAS["alta.decisions"];

describe("the queue in alta lint", () => {
  it("is detected by its format; the example passes the core, the SDK and its schema", () => {
    const d = example();
    expect(detect(d)).toBe("decisions");
    expect(detect({ schema: "alta.decisions/0.1" })).toBeUndefined();
    expect(decisionsProblems(d)).toEqual([]);
    expect(validate(d).problems).toEqual([]);
    expect(schemaFor(d.format)).toBe(schema);
    expect(validateSchema(schema, d)).toEqual([]);
  });

  it("each broken field gets its decisions.* rule and its field", () => {
    expect(lint(edit(d => { d.extra = 1; }))).toEqual(["decisions.key extra"]);
    expect(lint(edit(d => { d.at = "today"; }))).toEqual(["decisions.format at"]);
    expect(lint(edit(d => { d.open[1].count = 0; }))).toEqual(["decisions.format open[1].count"]);
    expect(lint(edit(d => { d.open[0].count = 3; }))).toEqual(["decisions.format open[0].count"]);
    expect(lint(edit(d => { delete d.open[0].needs; }))).toEqual(["decisions.format open[0].needs"]);
    expect(lint(edit(d => { d.open[1].ask = "card"; }))).toEqual(["decisions.status open[1].ask", "decisions.format open[1].count"]);
    expect(lint(edit(d => { d.open[1].kind = "nope"; }))).toContain("decisions.status open[1].kind");
    expect(lint(edit(d => { d.open[2].id = "block:acme:offer"; }))).toEqual(["decisions.id open[2].id", "decisions.id open[2].id"]);
    expect(lint(edit(d => { d.open[1].ref.key = "review"; }))).toEqual(["decisions.id open[1].id"]);
    expect(lint(edit(d => { d.open.push({ ...d.open[0] }); d.waiting.total++; }))).toEqual(["decisions.id open[3].id"]);
    expect(lint(edit(d => { d.open[1].reminded = 3; }))).toEqual(["decisions.format open[1].reminded"]);
    expect(lint(edit(d => { d.open[2].later = "2026-12-30T00:00:00Z"; }))).toEqual(["decisions.format open[2].later"]);
    expect(lint(edit(d => { d.open[1].agreeable = true; }))).toEqual(["decisions.format open[1].agreeable"]);
    expect(lint(edit(d => { d.open[0].subject = "Week 51"; }))).toEqual(["decisions.format open[0].subject"]);
    expect(lint(edit(d => { d.open[1].space = "machine"; }))).toEqual(["decisions.format open[1].space"]);
    expect(lint(edit(d => { d.closed[1].outcome = "confirmed"; }))).toEqual(["decisions.status closed[1].outcome"]);
    expect(lint(edit(d => { d.closed[1].by = "engine"; }))).toEqual(["decisions.status closed[1].by"]);
    expect(lint(edit(d => { d.closed[0].outcome = "no"; }))).toEqual(["decisions.status closed[0].outcome"]);
    expect(lint(edit(d => { delete d.closed[0].agreement; }))).toEqual(["decisions.format closed[0].agreement"]);
    expect(lint(edit(d => { d.notify.perDay = 13; }))).toEqual(["decisions.format notify.perDay"]);
    expect(lint(edit(d => { d.notify.quiet = "9pm-8am"; }))).toEqual(["decisions.format notify.quiet"]);
    expect(lint(edit(d => { d.waiting.total = 3; }))).toEqual(["decisions.format waiting"]);
    expect(lint(edit(d => { d.waiting.spaces = { studio: 1 }; }))).toEqual(["decisions.format waiting"]);
    expect(lint(edit(d => { d.waiting.spaces = { acme: 0 }; }))).toEqual(["decisions.format waiting"]);
    expect(lint(edit(d => { delete d.waiting; }))).toEqual(["decisions.format waiting"]);
    expect(validate("nope", {}, "decisions").problems.map(p => p.rule)).toEqual(["decisions.format"]);
  });

  it("the refused fixtures are refused for their rule", () => {
    for (const r of DECISIONS_RULES) expect(validate(json(`tests/fixtures/decisions/refused/${r}.json`)).problems.map(p => p.rule), r).toContain(r);
  });

  it("every rule of checkDecisions has its fix and its standard", () => {
    for (const id of DECISIONS_RULES) { expect(ruleInfo(id)?.standard, id).toBe("decisions"); expect(ruleInfo(id)?.fix, id).toMatch(/\.$/); }
    expect(RULES.filter(r => r.standard === "decisions").map(r => r.id).sort()).toEqual([...DECISIONS_RULES].sort());
  });

  it("the schema refuses what the core refuses for its shape", () => {
    for (const f of [(d: any) => { d.format = "alta.decisions/0.2"; }, (d: any) => { d.open[0].kind = "x"; }, (d: any) => { d.closed[0].by = "x"; },
      (d: any) => { d.notify.perDay = 20; }, (d: any) => { d.open[1].reminded = 5; }, (d: any) => { d.extra = 1; }, (d: any) => { d.open[1].id = "run:x"; }]) {
      const d = edit(f);
      expect(checkDecisions(d).length).toBeGreaterThan(0);
      expect(validateSchema(schema, d).length).toBeGreaterThan(0);
    }
  });

  it("ids: one per source, parsed back", () => {
    expect(stepDecisionId("wk51-acme-posts", "choose")).toBe("step:wk51-acme-posts:choose");
    expect(todoDecisionId(undefined, "morning-brief", "signin-mail")).toBe("todo:machine/morning-brief:signin-mail");
    expect(todoDecisionId("acme", "social-posts", "need-channel")).toBe("todo:acme/social-posts:need-channel");
    expect(blockDecisionId("acme", "social-posts/voice")).toBe("block:acme:social-posts/voice");
    expect(parseDecisionId("todo:acme/social-posts:need-channel")).toEqual({ kind: "todo", space: "acme", chart: "social-posts", step: "need-channel" });
    expect(parseDecisionId("step:wk51-acme-posts:translate@en")).toEqual({ kind: "step", run: "wk51-acme-posts", key: "translate@en" });
    expect(parseDecisionId("block:machine:offer")).toBeNull();
    expect(parseDecisionId("todo:acme/social-posts:fix-it")).toBeNull();
  });
});

// ---------------------------------------------------------------- the builder

const NOTIFY: Notify = { perDay: 4, quiet: "21:00-08:00", gap: "2h", used: 0 };
const T = (h: number, m = 0, d = 14) => new Date(Date.UTC(2026, 11, d, h, m)).toISOString();
const sources = (over: Partial<DecisionSources> = {}): DecisionSources => ({
  target: "mac-mini",
  steps: [
    { run: "wk51-acme-posts", key: "choose", flow: "weekly-posts", step: "choose", title: { en: "Choose the ideas", fr: "Choisir les idées" }, ask: "pick", count: 10, runTitle: "Week 51\nof the year", chart: "social-posts", space: "acme", since: T(8) },
    { run: "wk51-acme-posts", key: "review-drafts", flow: "weekly-posts", step: "review-drafts", title: { en: "Review" }, ask: "review", agreeable: true, chart: "social-posts", space: "acme", since: T(9) },
    { run: "brand-run-01", key: "draft", flow: "brand", step: "draft", title: { en: "Draft" }, ask: "review", space: "acme", since: T(9, 30), waitsForBlock: "voice" },
  ],
  todos: [{ chart: "morning-brief", step: "signin-mail", title: { en: "Sign in again", fr: "Se reconnecter" }, needs: "person" }],
  blocks: [{ space: "studio", key: "offer", title: { en: "Offer", fr: "Offre" }, since: T(7) }],
  notify: NOTIFY,
  ...over,
});

describe("decisionQueue", () => {
  it("builds one valid queue from the sources, oldest first, with no content of a run", () => {
    const q = decisionQueue(sources(), null, T(10));
    expect(checkDecisions(q)).toEqual([]);
    expect(validateSchema(schema, q)).toEqual([]);
    expect(q.open.map(d => d.id)).toEqual(["block:studio:offer", "step:wk51-acme-posts:choose", "step:wk51-acme-posts:review-drafts", "todo:machine/morning-brief:signin-mail"]);
    const pick = q.open[1];
    expect(pick).toMatchObject({ kind: "step", space: "acme", ask: "pick", count: 10, subject: "Week 51 of the year", ref: { run: "wk51-acme-posts", flow: "weekly-posts", key: "choose" }, reminded: 0 });
    expect(q.open[2].agreeable).toBe(true);
    expect(q.open[3]).toMatchObject({ kind: "todo", ask: "card", needs: "person", since: T(10) });
    expect(q.open[3].space).toBeUndefined();
    // a todo of the machine's document says its scope as alta-system-1 writes it (`machine` or a space id)
    const scoped = decisionQueue(sources({ todos: [
      { space: "machine", chart: "morning-brief", step: "signin-mail", title: { en: "Sign in again" }, needs: "person" },
      { space: "acme", chart: "social-posts", step: "need-channel", title: { en: "Choose a channel" }, needs: "person" },
    ] }), null, T(10));
    expect(checkDecisions(scoped)).toEqual([]);
    expect(scoped.open.filter(d => d.kind === "todo").map(d => [d.id, d.space])).toEqual([["todo:acme/social-posts:need-channel", "acme"], ["todo:machine/morning-brief:signin-mail", undefined]]);
    // the step that waits for a block is not an item of its own
    expect(q.open.some(d => d.id.includes("brand-run-01"))).toBe(false);
  });

  it("keeps since, reminded and later from one build to the next, and drops a later that passed", () => {
    const q1 = decisionQueue(sources(), null, T(10));
    const aside = putAside(q1, "step:wk51-acme-posts:choose", T(9, 0, 15), T(10));
    if (!("queue" in aside)) throw new Error("not put aside");
    const q2 = decisionQueue(sources(), { ...aside.queue, open: aside.queue.open.map(d => d.kind === "todo" ? { ...d, reminded: 1 as const } : d) }, T(12));
    expect(q2.open.find(d => d.kind === "todo")).toMatchObject({ since: T(10), reminded: 1 });
    expect(q2.open.find(d => d.ask === "pick")?.later).toBe(T(9, 0, 15));
    const q3 = decisionQueue(sources(), q2, T(10, 0, 15));
    expect(q3.open.find(d => d.ask === "pick")?.later).toBeUndefined();
  });

  it("closes what left with its answer, else by the engine, and says the events", () => {
    const q1 = decisionQueue(sources(), null, T(10));
    const s = sources({
      steps: [], todos: [], blocks: [],
      settled: [
        { id: "step:wk51-acme-posts:choose", outcome: "picked", by: "owner", at: T(10, 30), picked: 4 },
        { id: "step:wk51-acme-posts:review-drafts", outcome: "yes", by: "agreement", agreement: "a_7hq2m4", at: T(11) },
        { id: "block:studio:offer", outcome: "done", by: "owner", at: T(11) },
      ],
    });
    const { queue, events } = buildDecisions(s, q1, T(12));
    expect(checkDecisions(queue)).toEqual([]);
    expect(queue.open).toEqual([]);
    const by = Object.fromEntries(queue.closed.map(c => [c.id, `${c.outcome}/${c.by}`]));
    expect(by).toEqual({
      "step:wk51-acme-posts:choose": "picked/owner",
      "step:wk51-acme-posts:review-drafts": "yes/agreement",
      "block:studio:offer": "gone/engine",
      "todo:machine/morning-brief:signin-mail": "done/engine",
    });
    expect(queue.closed.map(c => c.at)).toEqual([...queue.closed.map(c => c.at)].sort().reverse());
    const closed = events.filter(e => e.name === "decision.closed");
    expect(closed).toHaveLength(4);
    const pick = closed.find(e => e.data.decision === "step:wk51-acme-posts:choose")!;
    expect(pick).toEqual({ name: "decision.closed", source: "decisions", space: "acme", data: { decision: "step:wk51-acme-posts:choose", kind: "step", outcome: "picked", by: "owner", chart: "social-posts", run: "wk51-acme-posts", flow: "weekly-posts", step: "choose", count: 10, picked: 4, ms: 9_000_000 } });
    expect(closed.find(e => e.data.agreement)?.data.agreement).toBe("a_7hq2m4");
    for (const e of [...events, ...buildDecisions(sources(), null, T(10)).events]) expect(checkEventData(e.name, e.data), e.name).toEqual([]);
    expect(buildDecisions(sources(), null, T(10)).events.map(e => e.name)).toEqual(Array(4).fill("decision.opened"));
  });

  it("keeps closed items 7 days, 200 at most, newest first", () => {
    const old = { id: "todo:machine/morning-brief:need-mind", kind: "todo" as const, chart: "morning-brief", title: { en: "x" }, outcome: "done" as const, by: "engine" as const, at: T(10, 0, 1) };
    const prev = { ...decisionQueue(sources(), null, T(10)), closed: [old, ...Array.from({ length: 250 }, (_, i) => ({ ...old, at: T(10, i % 60, 13) }))] };
    const q = decisionQueue(sources(), prev, T(12));
    expect(q.closed.length).toBe(200);
    expect(q.closed.some(c => c.at === old.at)).toBe(false);
  });

  it("a newer proposal of the same block keeps its item; a space filter keeps that space only", () => {
    const q1 = decisionQueue(sources(), null, T(10));
    const q2 = decisionQueue(sources({ blocks: [{ space: "studio", key: "offer", title: { en: "Offer" }, since: T(11) }] }), q1, T(11));
    expect(q2.open.find(d => d.kind === "block")?.since).toBe(T(7));
    expect(queueOfSpace(q2, "acme").open.map(d => d.space)).toEqual(["acme", "acme"]);
  });

  it("putAside: 7 days at most, an open item only", () => {
    const q = decisionQueue(sources(), null, T(10));
    expect(putAside(q, "step:nope-nope:x", T(11), T(10))).toEqual({ error: "not-open" });
    expect(putAside(q, q.open[0].id, T(10, 0, 22), T(10))).toEqual({ error: "bad-date" });
    expect(putAside(q, q.open[0].id, T(9), T(10))).toEqual({ error: "bad-date" });
  });

  it("waiting: the open items not put aside, in all and by space, written by every build, put aside and filter", () => {
    const q = decisionQueue(sources(), null, T(10));
    const bySpace = (sp?: string) => q.open.filter(d => !d.later && (sp === undefined || d.space === sp)).length;
    expect(q.waiting.total).toBe(bySpace());
    for (const [sp, n] of Object.entries(q.waiting.spaces)) expect(n, sp).toBe(bySpace(sp));
    const aside = putAside(q, "step:wk51-acme-posts:choose", T(9, 0, 15), T(10));
    if (!("queue" in aside)) throw new Error("not put aside");
    expect(aside.queue.waiting.total).toBe(q.waiting.total - 1);
    expect(checkDecisions(aside.queue)).toEqual([]);
    const acme = queueOfSpace(q, "acme");
    expect(acme.waiting).toEqual({ total: q.waiting.spaces.acme, spaces: { acme: q.waiting.spaces.acme } });
  });
});

describe("the decision.* events", () => {
  it("are of the catalog, said by the engine only, with facts and never content", () => {
    expect(saidByEngine("decision.opened")).toBe(true);
    expect(checkEventData("decision.opened", { decision: "x", kind: "step", ask: "pick", count: 3 })).toEqual([]);
    expect(checkEventData("decision.opened", { decision: "x", kind: "step", ask: "pick", title: "words" })).toHaveLength(1);
    expect(checkEventData("decision.closed", { decision: "x", kind: "step", outcome: "yes" })).toEqual(["data.by: decision.closed says it"]);
    expect(checkEventData("person.answered", { run: "r", flow: "f", step: "s", ask: "pick", picked: 2 })).toEqual([]);
  });
});

// ---------------------------------------------------------------- the budget of messages

describe("the budget of messages", () => {
  const q = (open: Partial<Decisions["open"][number]>[] = [{ since: T(9) }]) => ({ open: open.map((o, i) => ({ id: `todo:machine/c${i}x:need-x`, kind: "todo", title: { en: "T" }, ask: "card", needs: "person", reminded: 0, ref: { chart: `c${i}x`, step: "need-x" }, since: T(9), ...o })) as Decisions["open"] });

  it("settings: defaults, bounds", () => {
    expect(notifySettings({ perDay: 2 })).toEqual({ ...NOTIFY_DEFAULTS, perDay: 2 });
    expect(notifyProblems({ perDay: 13, quiet: "9-8", gap: "2d", x: 1 })).toEqual(["x: unknown key", "perDay: 0 to 12", "quiet: HH:MM-HH:MM, the owner's time", "gap: 1m to 24h, in minutes or hours: 30m, 2h"]);
    expect(notifyProblems({ gap: "25h" })).toHaveLength(1);
    expect(notifyProblems({})).toEqual([]);
  });

  it("quiet hours, in the owner's time zone", () => {
    expect(inQuiet(22 * 60, "21:00-08:00")).toBe(true);
    expect(inQuiet(7 * 60 + 59, "21:00-08:00")).toBe(true);
    expect(inQuiet(8 * 60, "21:00-08:00")).toBe(false);
    expect(inQuiet(13 * 60, "12:00-14:00")).toBe(true);
    expect(inQuiet(13 * 60, "00:00-00:00")).toBe(false);
    expect(localTime(T(23), "Europe/Paris")).toEqual({ day: "2026-12-15", minute: 0 });
    expect(localTime(T(23), "Not/AZone")).toEqual({ day: "2026-12-14", minute: 23 * 60 });
  });

  it("a message leaves when something new waits, after the gap, outside quiet hours, under the day's count", () => {
    expect(nextMessage({}, q(), { sent: [], now: T(10) })).toEqual({ now: true, used: 0, due: true });
    // the gap
    expect(nextMessage({}, q([{ since: T(9, 30) }]), { sent: [T(9)], now: T(10) })).toEqual({ now: false, at: T(11), used: 1, due: true });
    // nothing new since the last message: nothing due
    expect(nextMessage({}, q([{ since: T(9) }]), { sent: [T(9, 30)], now: T(12) }).due).toBe(false);
    // the quiet hours: the next morning
    expect(nextMessage({}, q([{ since: T(22) }]), { sent: [T(12)], now: T(22, 30) })).toMatchObject({ now: false, at: T(8, 0, 15) });
    // in Paris, 22:30 UTC is 23:30: quiet until 08:00 Paris, 07:00 UTC
    expect(nextMessage({}, q([{ since: T(22) }]), { sent: [T(12)], now: T(22, 30), tz: "Europe/Paris" }).at).toBe(T(7, 0, 15));
    // the day's count
    expect(nextMessage({ perDay: 2 }, q([{ since: T(15) }]), { sent: [T(9), T(12)], now: T(16) })).toMatchObject({ now: false, at: T(8, 0, 15), used: 2 });
    // 0: the apps only
    expect(nextMessage({ perDay: 0 }, q(), { sent: [], now: T(10) })).toEqual({ now: false, used: 0, due: true });
    // nothing waits; an item put aside does not wait
    expect(nextMessage({}, q([]), { sent: [], now: T(10) }).due).toBe(false);
    expect(nextMessage({}, q([{ later: T(12, 0, 15) }]), { sent: [], now: T(10) }).due).toBe(false);
  });

  it("the first message after the quiet hours is the day's digest", () => {
    expect(nextMessage({}, q([{ since: T(9, 0, 13) }]), { sent: [T(20, 0, 13)], now: T(8, 5) })).toEqual({ now: true, used: 0, due: true });
    expect(nextMessage({}, q([{ since: T(9, 0, 13), reminded: 1 }]), { sent: [T(8, 1)], now: T(11) }).due).toBe(false);
  });

  it("notifyState says it to a page", () => {
    expect(notifyState({}, q([{ since: T(9, 30) }]), { sent: [T(9)], now: T(10) })).toEqual({ perDay: 4, quiet: "21:00-08:00", gap: "2h", used: 1, next: T(11) });
    expect(notifyState({}, q([]), { sent: [], now: T(10) })).toEqual({ perDay: 4, quiet: "21:00-08:00", gap: "2h", used: 0 });
  });

  it("reminders: after one day, then three, never before later, twice at most", () => {
    expect(reminderDue({ since: T(9, 0, 13), reminded: 0 }, T(10))).toBe(true);
    expect(reminderDue({ since: T(9, 0, 13), reminded: 1 }, T(10))).toBe(false);
    expect(reminderDue({ since: T(9, 0, 11), reminded: 1 }, T(10))).toBe(true);
    expect(reminderDue({ since: T(9, 0, 1), reminded: 2 }, T(10))).toBe(false);
    expect(reminderDue({ since: T(9, 0, 1), reminded: 0, later: T(10, 0, 15) }, T(10))).toBe(false);
  });

  it("a digest holds counts, the spaces' titles and the chart's words of the oldest item; never a run's title", () => {
    const queue = decisionQueue(sources(), null, T(10));
    const { digest, queue: after } = digestOf(queue, T(11, 0, 15), { acme: "Acme", studio: "Studio" });
    expect(digest).toEqual({
      total: 4,
      spaces: [{ space: "acme", title: "Acme", count: 2 }, { count: 1 }, { space: "studio", title: "Studio", count: 1 }],
      reminders: [
        { id: "block:studio:offer", days: 1, ask: "confirm", space: "studio", title: "Studio" },
        { id: "step:wk51-acme-posts:choose", days: 1, ask: "pick", space: "acme", title: "Acme" },
        { id: "step:wk51-acme-posts:review-drafts", days: 1, ask: "review", space: "acme", title: "Acme" },
        { id: "todo:machine/morning-brief:signin-mail", days: 1, ask: "card" },
      ],
      oldest: { title: { en: "Offer", fr: "Offre" }, space: "studio" },
    });
    expect(JSON.stringify(digest)).not.toMatch(/Week 51|Choose the ideas/);
    expect(after.open.every(d => d.reminded === 1)).toBe(true);
    expect(digestOf(after, T(12, 0, 15)).digest.reminders).toEqual([]);
    const two = { ...digest, reminders: digest.reminders.slice(0, 1) };
    expect(digestText(two)).toBe("4 decisions are waiting: 2 for Acme, 1 for the machine, 1 for Studio.\nWaiting for 1 day: Confirm (Studio).");
    expect(digestText(two, "fr")).toBe("4 décisions en attente : 2 pour Acme, 1 pour la machine, 1 pour Studio.\nEn attente depuis 1 jour : Confirmer (Studio).");
    expect(digestText({ total: 1, spaces: [{ space: "default", count: 1 }], reminders: [{ id: "x", days: 3, ask: "card" }] })).toBe("1 decision is waiting.\nWaiting for 3 days: Agree.");
    for (const t of [digestText(digest), digestText(digest, "fr")]) expect(t).not.toMatch(/\b(you|your|tu|vous)\b/i);
  });
});

// ---------------------------------------------------------------- chart.owner-channel

describe("chart.owner-channel", () => {
  const chart = (space: unknown) => ({ kind: "team", ...(space ? { space } : {}), agents: [
    { id: "lead", channel: "need:chat", permissions: { tools: { allow: ["channel.send"], deny: [] } } },
    { id: "writer", permissions: { tools: { allow: ["fs.read", "channel.send"], deny: [] } } },
    { id: "quiet", channel: { kind: "none" }, permissions: { tools: { allow: ["fs.read"], deny: [] } } },
    { id: "poster", permissions: { tools: { allow: [], deny: [] }, channels: ["telegram"] } },
  ] });
  it("warns on each agent of a space chart with roles that is not its lead and may write on a channel", () => {
    expect(ownerChannelWarnings(chart({ roles: { lead: "lead", marketing: "writer" } })).map(w => w.field)).toEqual(["agents[1].permissions.tools.allow", "agents[3].permissions.channels"]);
    expect(ownerChannelWarnings(chart({ roles: { marketing: "writer" } })).map(w => w.field)).toEqual(["agents[0].permissions.tools.allow", "agents[1].permissions.tools.allow", "agents[3].permissions.channels"]);
  });
  it("says nothing for a chart that gives no role, or of the machine scope", () => {
    expect(ownerChannelWarnings(chart(null))).toEqual([]);
    expect(ownerChannelWarnings(chart({ scope: "machine", roles: { marketing: "writer" } }))).toEqual([]);
    expect(ownerChannelWarnings({ ...chart({ roles: { marketing: "writer" } }), kind: "module" })).toEqual([]);
  });
  it("is a warning of chartWarnings, with its rule (an editor that may send on a channel)", () => {
    const studio = JSON.parse(JSON.stringify(json("examples/chart-team/studio/chart.json")));
    studio.agents[1].permissions.tools.allow = ["fs.read", "channel.send"];
    expect(ruleInfo("chart.owner-channel")?.standard).toBe("chart");
    expect(chartWarnings({ ...studio, space: { roles: { lead: "writer" } } }).filter(x => x.endsWith("(chart.owner-channel)"))).toEqual([
      "agents[1].permissions.tools.allow: editor is a member of its space (not its lead) and may write to the owner on a channel, outside the budget of messages: let the lead speak to the owner, and ask through a flow's human step (chart.owner-channel)",
    ]);
    expect(chartWarnings({ ...studio, space: { roles: { lead: "editor" } } }).filter(x => x.endsWith("(chart.owner-channel)"))).toEqual([]);
    expect(chartWarnings(studio).filter(x => x.endsWith("(chart.owner-channel)"))).toEqual([]);
  });
});

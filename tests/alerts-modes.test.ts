// The owner's alert modes (core/alerts/modes.ts, docs/standards/alta-alerts-0.1.md).
import { describe, expect, it } from "vitest";
import { ALERTS_DEFAULT, ALERTS_SCHEMA, alertsProblems, briefsBetween, decide, instantOf, modeAt, nextBrief, planAhead, settle, type Alerts } from "../core/alerts/modes";

const TZ = "Europe/Paris";
const file = (more: Partial<Alerts> = {}): Alerts => ({
  schema: ALERTS_SCHEMA, mode: "normal",
  week: [{ days: [1, 2, 3, 4, 5], from: "08:00", to: "18:00", mode: "focus" }],
  modes: [
    { id: "normal", title: "Normal", briefs: ["08:00"], interrupt: "all" },
    { id: "focus", title: "Deep focus", briefs: ["08:00", "12:00", "18:00"], interrupt: { words: "A customer cannot pay.", always: [{ from: "Bank" }], never: [{ source: "guard", contains: "réparé" }] } },
    { id: "away", title: "Away", briefs: ["18:00"], interrupt: "none" },
  ], ...more,
});
// Tuesday 3 March 2026, in Paris (UTC+1).
const at = (hhmm: string, day = "2026-03-03") => Date.parse(`${day}T${hhmm}:00+01:00`);
const iso = (hhmm: string, day?: string) => new Date(at(hhmm, day)).toISOString();

describe("the file", () => {
  it("takes a whole file, and the default", () => {
    expect(alertsProblems(file({ now: { mode: "away", until: iso("20:00") }, dates: [{ from: "2026-08-01", to: "2026-08-15", mode: "away" }] }))).toEqual([]);
    expect(alertsProblems(ALERTS_DEFAULT)).toEqual([]);
  });
  it.each([
    ["not an object", [], /an object/],
    ["an unknown key", { ...file(), quiet: "21:00-08:00" }, /quiet: unknown key/],
    ["a mode that is not there", file({ mode: "gone" }), /^mode:/],
    ["silence without a brief", file({ modes: [{ id: "normal", title: "N", briefs: [], interrupt: "none" }], week: [] }), /one at least/],
    ["an empty rule", file({ week: [], modes: [{ id: "normal", title: "N", briefs: ["08:00"], interrupt: { always: [{}] } }] }), /one at least/],
    ["a criterion that says nothing", file({ week: [], modes: [{ id: "normal", title: "N", briefs: ["08:00"], interrupt: {} }] }), /words or a rule/],
    ["a day that does not exist", file({ dates: [{ from: "2026-02-30", to: "2026-03-01", mode: "away" }] }), /YYYY-MM-DD/],
    ["dates the wrong way round", file({ dates: [{ from: "2026-03-02", to: "2026-03-01", mode: "away" }] }), /not before/],
    ["an end without its zone", file({ now: { mode: "away", until: "2026-03-03T20:00:00" } }), /now\.until/],
    ["an agent asked first without words", file({ week: [], modes: [{ id: "normal", title: "N", briefs: ["08:00"], interrupt: "none", before: [{ agent: "ops", minutes: 15 }] }] }), /before: only with words/],
    ["an agent that has too long", file({ week: [], modes: [{ id: "normal", title: "N", briefs: ["08:00"], interrupt: { words: "w" }, before: [{ agent: "ops", minutes: 999 }] }] }), /before\[0\]\.minutes/],
    ["a person the file does not know", file({ week: [], modes: [{ id: "normal", title: "N", briefs: ["08:00"], interrupt: { words: "w" }, before: [{ person: "sam", minutes: 15 }] }] }), /before\[0\]\.person/],
    ["the same one twice", file({ week: [], modes: [{ id: "normal", title: "N", briefs: ["08:00"], interrupt: { words: "w" }, before: [{ agent: "ops", minutes: 15 }, { agent: "ops", minutes: 5 }] }] }), /before\[1\]: there twice/],
    ["a person's own chat, where an answer needs access to the agents", file({ people: [{ id: "sam", name: "Sam", channel: "telegram", to: "8734062810", share: "The shop" }] }), /people\[0\]\.to: a group/],
    ["a person without words on what may be passed on", file({ people: [{ id: "sam", name: "Sam", channel: "telegram", to: "-1001234567890", share: " " }] }), /people\[0\]\.share/],
    ["an hour that does not exist", file({ week: [{ days: [1], from: "25:00", to: "26:00", mode: "away" }] }), /HH:MM/],
  ])("refuses %s", (_name, f, why) => { expect(alertsProblems(f).join("\n")).toMatch(why); });
});

describe("the mode at a time", () => {
  it("follows the week, its end left out", () => {
    expect(["07:59", "08:00", "17:59", "18:00"].map(h => modeAt(file(), at(h), TZ).id)).toEqual(["normal", "focus", "focus", "normal"]);
    expect(modeAt(file(), at("10:00", "2026-03-07"), TZ).id).toBe("normal");
  });
  it("a part of the week that passes midnight belongs to the day it starts", () => {
    const f = file({ week: [{ days: [7], from: "22:00", to: "07:00", mode: "away" }] });
    expect([modeAt(f, at("23:00", "2026-03-01"), TZ).id, modeAt(f, at("06:59", "2026-03-02"), TZ).id, modeAt(f, at("06:59", "2026-03-01"), TZ).id]).toEqual(["away", "away", "normal"]);
  });
  it("dates win over the week, the owner's choice over both, until it ends", () => {
    const f = file({ dates: [{ from: "2026-03-03", to: "2026-03-03", mode: "away" }], now: { mode: "normal", until: iso("11:00") } });
    expect([modeAt(f, at("10:59"), TZ).id, modeAt(f, at("11:00"), TZ).id, modeAt(f, at("10:00", "2026-03-04"), TZ).id]).toEqual(["normal", "away", "focus"]);
  });
});

describe("the briefs", () => {
  it("come at the hours of the mode, the one that ends included", () => {
    expect(briefsBetween(file(), at("00:00"), at("23:59"), TZ).map(t => new Date(t).toISOString())).toEqual([iso("08:00"), iso("12:00"), iso("18:00")]);
    expect(nextBrief(file(), at("12:00"), TZ)).toBe(iso("18:00"));
    expect(nextBrief(file(), at("18:00"), TZ)).toBe(iso("08:00", "2026-03-04"));
  });
  it("none when no mode has one", () => { expect(nextBrief(ALERTS_DEFAULT, at("12:00"), TZ)).toBeUndefined(); });
  it("keep the owner's hour across a change of clocks", () => {
    expect(new Date(instantOf("2026-03-28", 480, TZ)).toISOString()).toBe("2026-03-28T07:00:00.000Z");
    expect(new Date(instantOf("2026-03-29", 480, TZ)).toISOString()).toBe("2026-03-29T06:00:00.000Z");
  });
});

describe("a message", () => {
  const say = (m: Parameters<typeof decide>[1], hhmm = "10:00", f = file()) => decide(f, m, at(hhmm), TZ);
  it("alerts in a mode where everything does", () => { expect(say({ source: "agent" }, "20:00")).toEqual({ alert: "now", why: "mode-all", mode: "normal" }); });
  it("waits where nothing does", () => { expect(say({ source: "agent" }, "10:00", file({ now: { mode: "away" } })).alert).toBe("brief"); });
  it("follows the exact rules first, whatever the accents and the case", () => {
    expect(say({ source: "agent", from: ["x1", "BANK"] })).toMatchObject({ alert: "now", why: "always" });
    expect(say({ source: "guard", text: "Canal REPARE" })).toMatchObject({ alert: "read", why: "never" });
    expect(say({ source: "guard", from: ["bank"], text: "réparé" }).alert).toBe("now");
  });
  it("is judged by the owner's words, never by the word URGENT", () => { expect(say({ source: "agent", text: "URGENT: a partnership" })).toEqual({ alert: "judge", mode: "focus" }); });
  it("a judgment that did not come puts it first in the brief", () => {
    const d = say({ source: "agent" });
    expect(settle(d, "yes")).toMatchObject({ alert: "now", why: "judged-yes" });
    expect(settle(d, "no")).toEqual({ alert: "brief", why: "judged-no", mode: "focus" });
    for (const odd of [undefined, null, "maybe", { yes: true }]) expect(settle(d, odd)).toMatchObject({ alert: "brief", why: "unsure", first: true });
  });
});

it("the days ahead are segments that touch, one per change of mode", () => {
  const plan = planAhead(file(), at("10:00"), 1, TZ);
  expect(plan.map(s => [s.from, s.to, s.mode])).toEqual([
    [iso("10:00"), iso("18:00"), "focus"], [iso("18:00"), iso("08:00", "2026-03-04"), "normal"], [iso("08:00", "2026-03-04"), iso("10:00", "2026-03-04"), "focus"]]);
});

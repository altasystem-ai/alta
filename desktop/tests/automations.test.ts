// The pages of automations: their addresses (#automations, the week, a new one, one and its form, a project's tab),
// their words (the same keys in both languages, nobody addressed), how a time is said, the shape of a `when` and the
// fields of the form, the week of a day in the machine's zone and its cards, and the demo's source (the example
// space's eight automations, where what is done is played in memory).
import { describe, expect, it } from "vitest";
import { addressWords } from "@alta/core/charts/chart";
import { automationGroups, dayIn, shapeOf, weekCells, weekOf, whenOfShape, zoneInstant, type When } from "@altasystem/ui-core";
import { automationsDemo } from "@altasystem/ui-core/testing";
import { PAGES, automationsHash, automationsRouteOf, pageOf, spacesHash, spacesRouteOf } from "../src/chrome/pages";
import { FRESH, agentsFor, fieldsOf, nameOf, whenOfFields, zoneOf } from "../src/automations/AutomationForm";
import { momentWords, t, tookWords, whenWords } from "../src/automations/strings";

const PARIS = "Europe/Paris";
// Monday 21 December 2026, 15:55 in Paris.
const NOW = Date.parse("2026-12-21T14:55:00Z");

describe("the agents a form offers", () => {
  const ada = { chart: "team-lead", agent: "ada", title: "Ada" } as never, iris = { chart: "marketing", agent: "iris", title: "Iris" } as never;
  it("the automation's own stays the one picked when the workspace no longer lists it", () => {
    expect(agentsFor([ada, iris])).toEqual([ada, iris]);
    expect(agentsFor([ada, iris], iris)).toEqual([ada, iris]);
    expect(agentsFor([ada], iris)).toEqual([iris, ada]);
  });
});

describe("the addresses", () => {
  it("#automations is the list; the week, a new one, one automation and its form have their own", () => {
    expect(PAGES).toContain("automations");
    expect(pageOf("#automations/week")).toBe("automations");
    expect(automationsRouteOf("#automations")).toEqual({ view: "list" });
    expect(automationsRouteOf("#automations/week")).toEqual({ view: "week" });
    expect(automationsRouteOf("#automations/new")).toEqual({ view: "new" });
    expect(automationsRouteOf("#automations/new?project=site")).toEqual({ view: "new", project: "site" });
    expect(automationsRouteOf("#automations/id/YWx0YS1saW5rcw")).toEqual({ view: "one", id: "YWx0YS1saW5rcw" });
    expect(automationsRouteOf("#automations/id/YWx0YS1saW5rcw/change")).toEqual({ view: "one", id: "YWx0YS1saW5rcw", change: true });
    expect(automationsRouteOf("#automations/id/..%2Fx")).toEqual({ view: "list" });
    expect(automationsRouteOf("#system")).toBeUndefined();
    for (const r of [{ view: "list" }, { view: "week" }, { view: "new", project: "site" }, { view: "one", id: "abc_-" }, { view: "one", id: "abc", change: true }] as const)
      expect(automationsRouteOf(automationsHash(r))).toEqual(r);
  });
  it("a project has a tab Automations", () => {
    expect(spacesRouteOf("#spaces/bakery/projects/site/automations")).toEqual({ view: "project", space: "bakery", project: "site", tab: "automations" });
    expect(spacesHash({ view: "project", space: "bakery", project: "site", tab: "automations" })).toBe("#spaces/bakery/projects/site/automations");
  });
});

describe("the words", () => {
  it("the same keys in both languages, none empty, nobody addressed", () => {
    const en = t.tables.en as Record<string, string>, fr = t.tables.fr as Record<string, string>;
    expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
    for (const k of Object.keys(en)) {
      expect(en[k].trim(), k).not.toBe("");
      expect(fr[k].trim(), k).not.toBe("");
      const a = addressWords({ en: en[k], fr: fr[k] });
      expect([...a.en, ...a.fr], k).toEqual([]);
    }
  });
  it("say when an automation runs", () => {
    expect(whenWords({ cron: "0 8 * * *" }, "en")).toBe("Every day at 8:00 AM");
    expect(whenWords({ cron: "0 8 * * *" }, "fr")).toBe("Chaque jour à 8:00");
    expect(whenWords({ cron: "0 16 * * 1-5" }, "fr")).toBe("En semaine à 16:00");
    expect(whenWords({ cron: "0 6 * * 1" }, "en")).toBe("Monday at 6:00 AM");
    expect(whenWords({ cron: "30 9 * * 1,3,5" }, "en")).toBe("Mon, Wed, Fri at 9:30 AM");
    expect(whenWords({ cron: "5 * * * *" }, "en")).toBe("Every hour at :05");
    expect(whenWords({ cron: "0 6-18 * * *" }, "fr")).toBe("Chaque heure de 6:00 à 18:00");
    expect(whenWords({ every: "30m" }, "fr")).toBe("Toutes les 30 min");
    expect(whenWords({ cron: "0 18 1 * *" }, "fr")).toBe("Le 1 de chaque mois à 18:00");
    expect(whenWords({ cron: "0 18 1 * *" }, "en")).toBe("Day 1 of every month at 6:00 PM");
    expect(whenWords({ cron: "*/15 9-17 * * 1-5" }, "en")).toBe("Weekdays, every 15 min from 9:00 AM to 5:45 PM");
    expect(whenWords(undefined, "en")).toBe("Time not known");
  });
  it("any other cron that can be read is said in words, never shown as written", () => {
    const said: [string, string, string][] = [
      ["30-55/5 21 * * *", "Every day, every 5 min from 9:30 PM to 9:55 PM", "Chaque jour, toutes les 5 min de 21:30 à 21:55"],
      ["*/10 * * * *", "Every day, every 10 min", "Chaque jour, toutes les 10 min"],
      ["* * * * *", "Every day, every minute", "Chaque jour, chaque minute"],
      ["0 9,18 * * *", "Every day, at 9:00 AM and 6:00 PM", "Chaque jour, à 9:00 et 18:00"],
      ["0 */6 * * *", "Every day, at 12:00 AM, 6:00 AM, 12:00 PM, and 6:00 PM", "Chaque jour, à 0:00, 6:00, 12:00 et 18:00"],
      ["0 8-20/2 * * 1-5", "Weekdays, every 2 h from 8:00 AM to 8:00 PM", "En semaine, toutes les 2 h de 8:00 à 20:00"],
      ["0 9-17 * * MON-FRI", "Weekdays, every hour from 9:00 AM to 5:00 PM", "En semaine, chaque heure de 9:00 à 17:00"],
      ["*/20 8,12,19 * * *", "Every day, every 20 min in the hours of 8:00 AM, 12:00 PM, and 7:00 PM", "Chaque jour, toutes les 20 min dans les heures de 8:00, 12:00 et 19:00"],
      ["5,20 * * * *", "Every day, at minutes 5 and 20 of every hour", "Chaque jour, aux minutes 5 et 20 de chaque heure"],
      ["0 7 1,15 * *", "Day 1 and 15 of every month, at 7:00 AM", "Le 1 et 15 de chaque mois, à 7:00"],
      ["0 7 1 1 *", "Day 1 of every month (January), at 7:00 AM", "Le 1 de chaque mois (janvier), à 7:00"],
      ["0 7 1 * 1", "Day 1 of every month and Monday, at 7:00 AM", "Le 1 de chaque mois et lundi, à 7:00"],
    ];
    for (const [cron, en, fr] of said) expect([cron, whenWords({ cron }, "en").replace(/\u202f/g, " "), whenWords({ cron }, "fr")]).toEqual([cron, en, fr]);
    expect(whenWords({ cron: "@reboot" }, "en")).toBe("Schedule @reboot");
  });
  it("a schedule of another zone than the machine's names it", () => {
    const w: When = { cron: "0 8 * * *", tz: PARIS };
    expect(whenWords(w, "en", "America/New_York")).toBe("Every day at 8:00 AM (Europe/Paris)");
    expect(whenWords(w, "fr", "America/New_York")).toBe("Chaque jour à 8:00 (Europe/Paris)");
    expect(whenWords(w, "en", PARIS)).toBe("Every day at 8:00 AM");
  });
  it("say an instant in the machine's zone, and how long a run took", () => {
    expect(momentWords("2026-12-21T15:00:00Z", NOW, "en", PARIS)).toBe("Today, 4:00 PM");
    expect(momentWords("2026-12-22T07:00:00Z", NOW, "fr", PARIS)).toBe("Demain, 8:00");
    expect(momentWords("2026-12-20T22:00:00Z", NOW, "fr", PARIS)).toBe("Hier, 23:00");
    expect(momentWords("2026-12-28T05:00:00Z", NOW, "en", PARIS)).toMatch(/^Mon, Dec 28, 6:00 AM$/);
    expect(tookWords(41000, "en")).toBe("41 s");
    expect(tookWords(240000, "fr")).toBe("4 min");
    expect(tookWords(3_900_000, "en")).toBe("1 h 05 min");
  });
});

describe("the shape of a time", () => {
  it("a plain cron has a shape with a name, and the shape gives the cron back", () => {
    const cases: When[] = [{ cron: "0 8 * * *", tz: PARIS }, { cron: "0 16 * * 1,2,3,4,5", tz: PARIS }, { cron: "5 * * * *", tz: PARIS }, { cron: "0 6-18 * * *", tz: PARIS }, { every: "2h" }, { cron: "0 18 1 * *", tz: PARIS }, { at: "2026-12-24T09:00:00.000Z" }, { cron: "*/15 9-17 * * 1-5", tz: PARIS }];
    for (const w of cases) expect(whenOfShape(shapeOf(w), PARIS)).toEqual(w);
    expect(shapeOf({ cron: "0 16 * * 1-5" })).toEqual({ kind: "daily", hour: 16, minute: 0, days: [1, 2, 3, 4, 5] });
    expect(shapeOf({ cron: "0 8 * * 0-6" })).toEqual({ kind: "daily", hour: 8, minute: 0 });
  });
  it("the fields of the form say a `when` in the machine's zone, or what is wrong", () => {
    expect(whenOfFields(FRESH, PARIS, NOW)).toEqual({ when: { cron: "0 8 * * *", tz: PARIS } });
    expect(whenOfFields({ ...FRESH, kind: "weekdays", time: "16:30" }, PARIS, NOW)).toEqual({ when: { cron: "30 16 * * 1,2,3,4,5", tz: PARIS } });
    expect(whenOfFields({ ...FRESH, kind: "weekly", days: [5, 1] }, PARIS, NOW)).toEqual({ when: { cron: "0 8 * * 1,5", tz: PARIS } });
    expect(whenOfFields({ ...FRESH, kind: "weekly", days: [] }, PARIS, NOW)).toEqual({ problem: "form.days.bad" });
    expect(whenOfFields({ ...FRESH, kind: "hourly", minute: 15 }, PARIS, NOW)).toEqual({ when: { cron: "15 * * * *", tz: PARIS } });
    // 24 December, 10:00 in Paris is 09:00 UTC.
    expect(whenOfFields({ ...FRESH, kind: "once", date: "2026-12-24", time: "10:00" }, PARIS, NOW)).toEqual({ when: { at: "2026-12-24T09:00:00.000Z" } });
    expect(whenOfFields({ ...FRESH, kind: "once", date: "2026-12-20", time: "10:00" }, PARIS, NOW)).toEqual({ problem: "form.once.bad" });
    expect(whenOfFields({ ...FRESH, kind: "cron", cron: "*/15 9-17 * * 1-5" }, PARIS, NOW)).toEqual({ when: { cron: "*/15 9-17 * * 1-5", tz: PARIS } });
    expect(whenOfFields({ ...FRESH, kind: "cron", cron: "@30m" }, PARIS, NOW)).toEqual({ when: { every: "30m" } });
    expect(whenOfFields({ ...FRESH, kind: "cron", cron: "every morning" }, PARIS, NOW)).toEqual({ problem: "form.cron.bad" });
    expect(whenOfFields({ ...FRESH, kind: "cron", cron: "a b c d e" }, PARIS, NOW)).toEqual({ problem: "form.cron.bad" });
    expect(whenOfFields({ ...FRESH, kind: "cron", cron: "99 8 * * *" }, PARIS, NOW)).toEqual({ problem: "form.cron.bad" });
  });
  it("an automation set in another zone keeps it when it is saved from a machine that changed zone", () => {
    const NY = "America/New_York";
    for (const cron of ["0 8 * * *", "0 6 * * 1", "5 * * * *", "0 6-18 * * *", "0 18 1 * *"]) {
      const when: When = { cron, tz: PARIS };
      expect(whenOfFields(fieldsOf(when, NY), NY, NOW)).toEqual({ when });
    }
    // Made a date, it is read in the machine's zone, the one the form then says.
    const once = { ...fieldsOf({ cron: "0 8 * * *", tz: PARIS }, NY), kind: "once", date: "2026-12-24", time: "10:00" } as const;
    expect(zoneOf(once, NY)).toBe(NY);
    expect(whenOfFields(once, NY, NOW)).toEqual({ when: { at: "2026-12-24T15:00:00.000Z" } });
  });
  it("an automation gives its fields back to the form", () => {
    expect(fieldsOf({ cron: "30 16 * * 1-5", tz: PARIS }, PARIS)).toMatchObject({ kind: "weekdays", time: "16:30" });
    expect(fieldsOf({ cron: "0 6 * * 1", tz: PARIS }, PARIS)).toMatchObject({ kind: "weekly", days: [1], time: "06:00" });
    expect(fieldsOf({ at: "2026-12-24T09:00:00.000Z" }, PARIS)).toMatchObject({ kind: "once", date: "2026-12-24", time: "10:00" });
    expect(fieldsOf({ cron: "0 6-18 * * *" }, PARIS)).toMatchObject({ kind: "cron", cron: "0 6-18 * * *" });
    expect(fieldsOf({ every: "30m" }, PARIS)).toMatchObject({ kind: "cron", cron: "@30m" });
    expect(nameOf("  Read   the orders\nof yesterday ")).toBe("Read the orders of yesterday");
    expect(nameOf("word ".repeat(40)).length).toBeLessThanOrEqual(60);
  });
});

describe("a week in the machine's zone", () => {
  it("starts on Monday at midnight there, and holds a change of hour", () => {
    const w = weekOf(NOW, PARIS);
    expect(w.days).toEqual(["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"]);
    expect(w.today).toBe("2026-12-21");
    expect(w.from).toBe("2026-12-20T23:00:00.000Z");
    expect(w.to).toBe("2026-12-27T23:00:00.000Z");
    expect(weekOf(NOW, PARIS, 1).days[0]).toBe("2026-12-28");
    // The week the clocks go forward in Paris (29 March 2026): an hour shorter.
    const spring = weekOf(Date.parse("2026-03-25T12:00:00Z"), PARIS);
    expect((Date.parse(spring.to) - Date.parse(spring.from)) / 3_600_000).toBe(167);
    expect(dayIn("2026-12-21T23:30:00Z", PARIS)).toBe("2026-12-22");
    expect(new Date(zoneInstant(2026, 12, 24, 10, 0, PARIS)).toISOString()).toBe("2026-12-24T09:00:00.000Z");
  });
  it("the cards of each day are in the order of their time, an automation that runs often folded into one", async () => {
    const s = automationsDemo({ now: () => NOW });
    const w = weekOf(NOW, PARIS);
    const page = await s.list("bakery", { from: w.from, to: w.to });
    const cells = weekCells(page.automations, page.times, w, page.zone);
    const monday = cells["2026-12-21"]!;
    expect(monday.map(c => c.row.title)).toEqual(["Broken links of the site", "Flour stock", "Morning brief", "Morning point", "Yesterday's sales", "Christmas orders to chase", "Site backup"]);
    expect(monday[1]).toMatchObject({ count: 13, at: "2026-12-21T05:00:00.000Z", last: "2026-12-21T17:00:00.000Z" });
    // Saturday: no weekday automation, and the one that is paused never shows.
    expect(cells["2026-12-26"]!.map(c => c.row.title)).not.toContain("Christmas orders to chase");
    expect(Object.values(cells).flat().map(c => c.row.title)).not.toContain("Week in review");
  });
});

describe("the demo's source", () => {
  it("lists the example space's automations in three groups, each with its next time and its last run", async () => {
    const s = automationsDemo({ now: () => NOW });
    const page = await s.list("bakery");
    expect(page).toMatchObject({ support: "full", zone: PARIS });
    expect(page.automations).toHaveLength(8);
    const g = automationGroups(page.automations);
    expect(g.look.map(r => r.title)).toEqual(["Yesterday's sales"]);
    expect(g.off.map(r => r.title)).toEqual(["Week in review"]);
    expect(g.on).toHaveLength(6);
    const sales = g.look[0]!;
    expect(sales.next).toBe("2026-12-22T07:00:00.000Z");
    expect(sales.lastRun).toMatchObject({ at: "2026-12-21T07:00:00.000Z", status: "failed" });
    expect((await s.list("bakery", { project: "site" })).automations.map(r => r.title).sort()).toEqual(["Broken links of the site", "Site backup"]);
    expect((await s.list("other")).automations).toEqual([]);
    const one = await s.get(sales.id);
    expect(one.text).toContain("sales sheet");
    expect(one.runs).toHaveLength(4);
    expect(one.runs[0]).toMatchObject({ at: "2026-12-21T07:00:00.000Z", status: "failed" });
  });
  it("plays what is done: a new one in a project, a pause, a run, a change, a removal; a chart's is not changed", async () => {
    const s = automationsDemo({ now: () => NOW });
    const made = await s.create({ space: "bakery", agent: { chart: "team-lead", agent: "director" }, project: "site", title: "Prices", when: { cron: "0 9 * * *", tz: PARIS }, text: "Check the prices." });
    expect(made).toMatchObject({ title: "Prices", state: "on", mine: true, project: { id: "site", title: "Site" }, next: "2026-12-22T08:00:00.000Z" });
    expect((await s.list("bakery", { project: "site" })).automations).toHaveLength(3);
    expect((await s.turn(made.id, "off")).next).toBeUndefined();
    await s.run(made.id);
    expect((await s.get(made.id)).runs[0]).toMatchObject({ at: new Date(NOW).toISOString(), status: "ok" });
    const changed = await s.change(made.id, { title: "Prices of the site", when: { every: "2h" }, text: "Check them.", project: null });
    expect(changed.title).toBe("Prices of the site");
    expect(changed.project).toBeUndefined();
    await s.remove(made.id);
    await expect(s.get(made.id)).rejects.toMatchObject({ status: 404 });
    const brief = (await s.list("bakery")).automations.find(r => r.chart)!;
    await expect(s.change(brief.id, { title: "x", when: { every: "1h" }, text: "x" })).rejects.toMatchObject({ status: 409 });
    await expect(s.remove(brief.id)).rejects.toMatchObject({ status: 409 });
    await expect(s.create({ space: "bakery", agent: { chart: "no", agent: "one" }, title: "x", when: { every: "1h" }, text: "x" })).rejects.toMatchObject({ status: 400 });
  });
});

// The page Notifications, Home's group and the menu's mode (src/alerts/): what they show of the server's view, their
// addresses, the week as bars, and what a form writes.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it } from "vitest";
import { demoView, type AlertsDemo } from "@alta/core/alerts/view";
import { alertsDefault, alertsProblems } from "@alta/core/alerts/modes";
import demo from "../../content/demo/alerts.demo.json";
import { HomeBrief } from "../src/alerts/HomeBrief";
import { ModePicker } from "../src/alerts/ModePicker";
import { NotificationsPage } from "../src/alerts/NotificationsPage";
import { liveAlerts, Refused, show } from "../src/alerts/source";
import { dayOf } from "../src/alerts/Week";
import { endsOf, idFor, isoOf, namesMode, withPeople } from "../src/alerts/words";
import { systemHash, systemRouteOf } from "../src/chrome/pages";
import { tabsOf } from "../src/chrome/parts";

const view = (lang: "en" | "fr" = "en") => demoView(demo as unknown as AlertsDemo, lang), source = liveAlerts(() => "t");
const words = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const page = (tail?: string[], lang: "en" | "fr" = "en") => words(renderToStaticMarkup(createElement(NotificationsPage, { lang, source, tail })));
beforeEach(() => show(view()));

describe("the pages", () => {
  it("the mode of now, the modes, the week", () => {
    const html = page();
    expect(html).toContain("Deep focus Until 18:00. Next brief 12:00. 7 messages without an alert");
    for (const m of ["Normal", "Holidays", "Offline"]) expect(html).toContain(m);
  });
  it("the messages, each where it stands and why", () => {
    const html = page(["messages"]);
    expect(html).toContain("Since the brief of 08:00");
    expect(html).toMatch(/Alerted 1 .*Online payment.*In the brief of 12:00 4 .*To read only 1 .*Rule “never”: Automatic repairs/);
  });
  it("a message an agent has, and until when; the agent chosen in the form of a mode", () => {
    expect(page(["messages"])).toMatch(/With an agent or a person 1 .*The order page answers with an error .*With Sam\. Alerts at 10:51 if it is not settled\./);
    expect(page(["mode", "offline"])).toContain("Who takes it first");
    expect(page(["mode", "normal"])).not.toContain("Who takes it first");
  });
  it("in French, and says it when nothing can ring", () => {
    show({ ...view("fr"), channel: null });
    expect(page(undefined, "fr")).toContain("Pas encore de canal d&#x27;alerte");
  });
  it("Home lists what waits, the doubtful first; nothing when nothing waits", () => {
    const html = () => words(renderToStaticMarkup(createElement(HomeBrief, { lang: "en", source, seeAll: "See all" })));
    expect(html()).toMatch(/In the brief of 12:00 4 .*Choose the headline of the ad Iris · First in the brief/);
    show({ ...view(), messages: [] });
    expect(html()).toBe("");
  });
  it("the menu names the mode and the next brief", () => {
    expect(words(renderToStaticMarkup(createElement(ModePicker, { lang: "en", source })))).toContain("Deep focus Next brief at 12:00");
  });
});

describe("the addresses", () => {
  it("each page of Notifications has its own, and the tab holds them", () => {
    for (const h of ["#system/notifications", "#system/notifications/messages", "#system/notifications/week", "#system/notifications/new", "#system/notifications/mode/deep-focus"]) expect(systemHash(systemRouteOf(h)!)).toBe(h);
    expect(systemRouteOf("#system/notifications/x")).toEqual({ view: "notifications" });
    const on = (h: string) => tabsOf({ page: "system", system: systemRouteOf(h) }, "default").find(x => x.id === "notifications")?.on;
    expect([on("#system/notifications"), on("#system/notifications/week")]).toEqual(["page", "true"]);
  });
});

describe("the owner's time and the file", () => {
  it("the ends offered, and a date, are on the owner's clocks", () => {
    expect(endsOf({ at: "2026-12-14T10:40:00Z", tz: "Europe/Paris" })).toEqual({ tonight: "2026-12-14T17:00:00.000Z", tomorrow: "2026-12-15T07:00:00.000Z" });
    expect(endsOf({ at: "2026-12-14T17:30:00Z", tz: "Europe/Paris" }).tonight).toBeUndefined();
    expect(isoOf("2026-07-01T09:30", "Europe/Paris")).toBe("2026-07-01T07:30:00.000Z");
    expect(isoOf("", "UTC")).toBeUndefined();
  });
  it("a day as bars, a night that ends the next day included", () => {
    const f = { ...alertsDefault(), week: [{ days: [1], from: "22:00", to: "07:00", mode: "offline" }] };
    expect(dayOf(f, 1).map(x => [x.mode, x.from, x.to])).toEqual([["normal", 0, 1320], ["offline", 1320, 1440]]);
    expect(dayOf(f, 2).map(x => [x.mode, x.from, x.to])).toEqual([["offline", 0, 420], ["normal", 420, 1440]]);
  });
  it("a new mode has an id the file takes", () => {
    const f = alertsDefault();
    for (const [name, id] of [["Été à la mer", "ete-a-la-mer"], ["Normal", "normal-2"], ["123", "mode"], ["Week", "week-2"]]) {
      expect(idFor(name, f)).toBe(id);
      expect(alertsProblems({ ...f, modes: [...f.modes, { ...f.modes[0], id, title: name }] })).toEqual([]);
    }
    expect([namesMode(f, "normal"), namesMode(f, "offline")]).toEqual([true, false]);
  });
  it("only the people a mode names stay in the file, and it is one the server takes", () => {
    const f = alertsDefault(), sam = { id: "person", name: " Sam ", channel: "telegram" as const, to: "-1001234567890", share: "The shop" }, off = f.modes[3]!;
    const named = withPeople({ ...f, modes: [f.modes[0]!, { ...off, before: [{ person: "person", minutes: 30 }] }] }, [sam, { ...sam, id: "person-2" }]);
    expect(named.people).toEqual([{ ...sam, name: "Sam" }]);
    expect(alertsProblems(named)).toEqual([]);
    expect(withPeople({ ...named, modes: f.modes }, [sam])).not.toHaveProperty("people");
  });
  it("a refusal keeps the server's words", async () => {
    const refuses = liveAlerts(() => "t", (async () => new Response(JSON.stringify({ problems: ["now.mode: x"] }), { status: 400 })) as typeof fetch);
    await expect(refuses.choose("x")).rejects.toEqual(new Refused(["now.mode: x"]));
  });
});

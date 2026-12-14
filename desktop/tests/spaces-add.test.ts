// The addresses of the removal and of a value's change of an instance of a space (`?space=` on the Charts page's own
// routes), and the words of adding a chart to a space in both languages.
import { describe, expect, it } from "vitest";
import { chartsHash, chartsRouteOf, pageOf, spacesHash, spacesRouteOf } from "../src/chrome/pages";
import { t } from "../src/spaces/strings-add";

describe("the Charts page's routes for an instance of a space", () => {
  it("the removal and a value's change carry the space; without it nothing changes", () => {
    expect(chartsRouteOf("#charts/marketing-machine/remove?space=atelier")).toEqual({ chart: "marketing-machine", act: "remove", space: "atelier" });
    expect(chartsRouteOf("#charts/team-lead/change/report-day?space=atelier")).toEqual({ chart: "team-lead", act: "change", value: "report-day", space: "atelier" });
    expect(chartsRouteOf("#charts/briefing/remove")).toEqual({ chart: "briefing", act: "remove" });
    expect(pageOf("#charts/marketing-machine/remove?space=atelier")).toBe("charts");
    for (const r of [{ chart: "x", act: "remove" as const, space: "atelier" }, { chart: "x", act: "change" as const, value: "v", space: "atelier" }, { chart: "x", act: "remove" as const }])
      expect(chartsRouteOf(chartsHash(r))).toEqual(r);
    expect(chartsHash({ chart: "x", act: "remove", space: "atelier" })).toBe("#charts/x/remove?space=atelier");
    expect(chartsHash({ chart: "x", act: "change", value: "v", space: "atelier" })).toBe("#charts/x/change/v?space=atelier");
  });
  it("a space on another act, or a space id outside the grammar, is not a route", () => {
    expect(chartsRouteOf("#charts/x/add?space=atelier")).toEqual({});
    expect(chartsRouteOf("#charts/x?space=atelier")).toEqual({});
    expect(chartsRouteOf("#charts/x/remove?space=Bad")).toEqual({});
    expect(chartsHash({ chart: "x", act: "add", space: "atelier" })).toBe("#charts/x/add");
    expect(chartsHash({ chart: "x", space: "atelier" })).toBe("#charts/x");
  });
  it("adding a chart to a space: the list and one chart", () => {
    expect(spacesRouteOf("#spaces/atelier/add")).toEqual({ view: "add", space: "atelier" });
    expect(spacesRouteOf(spacesHash({ view: "add", space: "atelier", chart: "team-lead" }))).toEqual({ view: "add", space: "atelier", chart: "team-lead" });
  });
});

describe("the words of adding a chart", () => {
  it("fill their names in both languages", () => {
    expect(t("en", "title", { space: "Atelier" })).toBe("Add to Atelier");
    expect(t("fr", "title", { space: "Atelier" })).toBe("Ajouter à Atelier");
    expect(t("fr", "not.RoleMissing", { roles: "lead" })).toContain("lead");
  });
});

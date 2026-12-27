// Where the end of an add goes: the page it was asked from, never the page of the chart that is being added.
import { describe, expect, it } from "vitest";
import { addedFrom, noteAddress } from "../desktop/src/chrome/origin";

const at = (h: string) => `file:///app/index.html${h}`;
const from = (page: string, add: string) => { noteAddress(at(""), at(page)); noteAddress(at(page), at(add)); return addedFrom(); };

describe("the page an add goes back to", () => {
  it("the page it was asked from", () => {
    expect(from("#spaces/studio?tab=team", "#spaces/studio/add")).toBe("#spaces/studio?tab=team");
    expect(from("#charts/briefing", "#charts/ideation/add")).toBe("#charts/briefing");
  });
  it("the catalog, or the chart's own page opened before it is there: the page that says it is added", () => {
    for (const p of ["", "#charts", "#charts/ideation", "#charts/ideation/", "#charts/ideation?x=1"]) expect(from(p, "#charts/ideation/add")).toBeUndefined();
  });
});

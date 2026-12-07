import { describe, expect, it } from "vitest";
// @ts-expect-error a server module in plain JS
import { milestones } from "../server/runs/milestones.mjs";

describe("milestones: the percent of a program that prints none", () => {
  const at = milestones([[/step one/, 10], [/step two/, 50]], { match: /pouring/, from: 10, to: 49, step: 1 });
  it("a known line reaches its milestone; an unknown one moves nothing", () => {
    expect(at("==> step one", 0)).toBe(10);
    expect(at("something else", 10)).toBeUndefined();
  });
  it("creeps between two milestones, never past the next one", () => {
    expect(at("pouring a", 10)).toBe(11);
    expect(at("pouring b", 48.5)).toBe(49);
    expect(at("pouring c", 49)).toBeUndefined();
    expect(at("pouring d", 5)).toBeUndefined();
  });
  it("never goes back", () => {
    expect(at("step one", 60)).toBe(60);
  });
});

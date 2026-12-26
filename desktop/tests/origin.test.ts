// Adding a chart goes back to the page it was asked from (2026-12-26: asked from the page of the memory, it ended on
// the team's page).
import { beforeEach, expect, it } from "vitest";
import { addedFrom, noteAddress } from "../src/chrome/origin";

const u = (hash: string) => `http://127.0.0.1:8765/${hash}`;
const walk = (...hashes: string[]) => { for (let i = 1; i < hashes.length; i++) noteAddress(u(hashes[i - 1]), u(hashes[i])); return addedFrom(); };
beforeEach(() => { walk("#spaces/x/add", "#home"); });

it("the page an add was asked from is kept through the add's own addresses, and forgotten once another page opens", () => {
  expect(walk("#system/sources", "#charts/google/add")).toBe("#system/sources");
  expect(walk("#memory", "#charts/memory-wiki/add", "#spaces/default/add/memory-wiki")).toBe("#memory");
  expect(walk("#spaces/bakery/projects", "#spaces/bakery/add", "#spaces/bakery/add/sales")).toBe("#spaces/bakery/projects");
  expect(walk("#spaces/bakery/add/sales", "#home")).toBeUndefined();
});
it("the catalog, the setup, a session and a page opened from nothing are no page to go back to", () => {
  for (const from of ["#charts", "#charts?tab=updates", "#setup", "#sessions/new", ""]) expect(walk("#home", from, "#charts/google/add"), from).toBeUndefined();
});

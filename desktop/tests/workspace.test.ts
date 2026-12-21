// The workspace shown (src/chrome/workspace.ts): the one the address names, else the one kept, always one of the
// machine's; and the picker at the foot of the left bar (src/chrome/WorkspacePicker.tsx).
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { currentOf, keptSpace, spaceOfHash } from "../src/chrome/workspace";
import { WorkspacePicker } from "../src/chrome/WorkspacePicker";

const SPACES = [{ id: "default", title: "This machine" }, { id: "bakery", title: "Corner Bakery" }];
const store = new Map<string, string>();
const fake = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); } };

describe("the workspace shown", () => {
  afterEach(() => { store.clear(); delete (globalThis as { localStorage?: unknown }).localStorage; });
  it("is the one an address of a workspace names", () => {
    expect(spaceOfHash("#spaces/bakery/decisions")).toBe("bakery");
    expect(spaceOfHash("#spaces/bakery/add/spirit-guide")).toBe("bakery");
    expect(spaceOfHash("#spaces")).toBeUndefined();
    expect(spaceOfHash("#charts")).toBeUndefined();
  });
  it("is kept once an address names it, and read back on a page that names none", () => {
    (globalThis as { localStorage?: unknown }).localStorage = fake;
    expect(keptSpace("#charts")).toBeNull();
    expect(keptSpace("#spaces/bakery")).toBe("bakery");
    expect(keptSpace("#charts")).toBe("bakery");
  });
  it("is always one of the machine's: the first when the one kept is gone or none is kept", () => {
    expect(currentOf(SPACES, "bakery")?.id).toBe("bakery");
    expect(currentOf(SPACES, "gone")?.id).toBe("default");
    expect(currentOf(SPACES, null)?.id).toBe("default");
    expect(currentOf([], "bakery")).toBeUndefined();
  });
});

describe("the picker", () => {
  const picker = (lang: "en" | "fr" = "en") => renderToStaticMarkup(createElement(WorkspacePicker, { lang, spaces: SPACES, current: SPACES[1], waiting: (s: string) => (s === "bakery" ? 2 : 0) }));
  it("names the workspace shown, closed until it is pressed", () => {
    const html = picker();
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-label="Workspace shown: Corner Bakery. Change"');
    expect(html).toContain('<span class="ws-name">Corner Bakery</span>');
    expect(html).not.toContain(`class="ws-pop"`);
    expect(picker("fr")).toContain('<span class="ws-label">Espace de travail</span>');
  });
});

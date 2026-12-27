// The guard around the page shown (src/chrome/PageBoundary.tsx): an error a page meets stops that page only. The
// notice names the page, says the error as it was met, offers to try again and a way back to System, in English and
// French; a new address clears the error. The whole shell with a page that throws is checked in a browser by
// tests/e2e/spaces-decisions.spec.ts.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PageBoundary, PageStopped, errorLine } from "../src/chrome/PageBoundary";

describe("the guard around a page", () => {
  it("says which page stopped, the error, a way to try again and a way back, in both languages", () => {
    const en = renderToStaticMarkup(createElement(PageStopped, { lang: "en", page: "Decisions", error: new TypeError("Cannot read properties of undefined (reading 'total')") }));
    expect(en).toContain("The page Decisions stopped on an error");
    expect(en).toContain("Cannot read properties of undefined (reading &#x27;total&#x27;)");
    expect(en).toContain("Try again");
    expect(en).toContain('href="#system"');
    expect(en).toContain("Back to Settings");
    expect(en).toContain('role="alert"');
    const fr = renderToStaticMarkup(createElement(PageStopped, { lang: "fr", page: "Décisions", error: "x" }));
    expect(fr).toContain("La page Décisions s&#x27;est arrêtée sur une erreur");
    expect(fr).toContain("Réessayer");
    expect(fr).toContain("Revenir à : Réglages");
  });

  it("keeps the error until the address changes", () => {
    const e = new Error("boom");
    expect(PageBoundary.getDerivedStateFromError(e)).toEqual({ error: e });
    const p = { lang: "en" as const, page: "Spaces", at: "#spaces", children: null };
    expect(PageBoundary.getDerivedStateFromProps(p, { at: "#spaces", error: e })).toBeNull();
    expect(PageBoundary.getDerivedStateFromProps({ ...p, at: "#system" }, { at: "#spaces", error: e })).toEqual({ at: "#system", error: undefined });
  });

  it("says an error in one line, 300 characters at most", () => {
    expect(errorLine(new Error("a\n  b"))).toBe("a b");
    expect(errorLine("x".repeat(400))).toHaveLength(300);
  });
});

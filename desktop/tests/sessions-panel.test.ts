// What a session makes, sessions side by side and the home: a patch read as hunks and drawn as a diff, the files a
// session wrote, the tiles of the side-by-side page (four at most, each once), their address, what the home gathers
// of the sessions, and the demo's changes (their counts are those of their patches and of the session's row).
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  SIDE_MAX, homeSessions, openTiles, parsePatch, sessionTail, tilesOf, tilesWith, tilesWithout, writtenPaths,
  type SessionItem, type SessionRow,
} from "@altasystem/ui-core";
import { sessionsDemo } from "@altasystem/ui-core/testing";
import { pageOf, sessionsHash, sessionsRouteOf } from "../src/chrome/pages";
import { spaceOfHash } from "../src/chrome/workspace";
import { Diff, SessionPanel } from "../src/sessions/SessionPanel";

const PATCH = `diff --git a/src/a.ts b/src/a.ts
index 1a2b3c4..5d6e7f8 100644
--- a/src/a.ts
+++ b/src/a.ts
@@ -11,4 +11,5 @@ export function taxFor(item: Item) {
 export function taxFor(item: Item) {
-  return item.price * 0.2;
+  const rate = RATES[item.category] ?? 0.2;
+  return round2(item.price * rate);
 }
@@ -40,3 +41,3 @@
 const a = 1;
-const b = "<b>";
+const b = "<i>";
\\ No newline at end of file
`;

describe("a patch read as a unified diff", () => {
  it("each hunk with its lines: kept, added, removed, numbered as the files number them", () => {
    const hunks = parsePatch(PATCH);
    expect(hunks).toHaveLength(2);
    expect(hunks[0].at).toBe("export function taxFor(item: Item) {");
    expect(hunks[0].lines.map(l => `${l.kind} ${l.n} ${l.text}`)).toEqual([
      "same 11 export function taxFor(item: Item) {", "del 12   return item.price * 0.2;", "add 12   const rate = RATES[item.category] ?? 0.2;",
      "add 13   return round2(item.price * rate);", "same 14 }",
    ]);
    expect(hunks[1].at).toBeUndefined();
    expect(hunks[1].lines.map(l => `${l.kind} ${l.n}`)).toEqual(["same 41", "del 41", "add 42"]);
  });
  it("no hunk: a binary file, an empty patch, the headers alone; a patch cut short is read as far as it goes", () => {
    expect(parsePatch("")).toEqual([]);
    expect(parsePatch("diff --git a/x.png b/x.png\nBinary files a/x.png and b/x.png differ\n")).toEqual([]);
    expect(parsePatch("--- a/x\n+++ b/x\n")).toEqual([]);
    expect(parsePatch("@@ -1,2 +1,2 @@\r\n a\r\n+b")[0].lines.map(l => `${l.kind} ${l.n} ${l.text}`)).toEqual(["same 1 a", "add 2 b"]);
  });
  it("is drawn as text: a line of a patch is never markup", () => {
    const html = renderToStaticMarkup(createElement(Diff, { lang: "fr", hunks: parsePatch(PATCH) }));
    expect(html).toContain("&lt;i&gt;");
    expect(html).not.toContain("<i>");
    expect(html.match(/data-kind="add"/g)).toHaveLength(3);
    expect(html).toContain('role="img" aria-label="Ajouté"');
    expect(html).toContain('role="img" aria-label="Retiré"');
  });
});

const step = (id: string, tool: "read" | "edit", paths: string[], status: "done" | "failed" | "running" = "done"): SessionItem => ({ kind: "step", id, at: "2026-12-21T10:00:00Z", title: id, status, tool, paths });

describe("the files a session wrote", () => {
  it("the paths of its edit steps that did not fail, each once, the latest first", () => {
    const items: SessionItem[] = [step("1", "read", ["guide.md"]), step("2", "edit", ["a.md", "b.md"]), { kind: "agent", id: "3", at: "", text: "x" }, step("4", "edit", ["c.md"], "failed"), step("5", "edit", ["a.md"], "running")];
    expect(writtenPaths(items)).toEqual(["a.md", "b.md"]);
    expect(writtenPaths([])).toEqual([]);
  });
});

const row = (id: string, at: string, state?: "running" | "waiting"): SessionRow => ({ id, space: "bakery", agent: { chart: "team-lead", agent: "director", title: "Ada" }, title: id, at, ...(state ? { state } : {}) });
const ROWS = [row("a", "2026-12-21T10:00:00Z"), row("b", "2026-12-21T09:00:00Z", "running"), row("c", "2026-12-20T09:00:00Z", "waiting"), row("d", "2026-12-21T08:00:00Z"), row("e", "2026-12-21T07:00:00Z", "waiting"), row("f", "2026-12-21T11:00:00Z", "running"), row("g", "2026-12-21T12:00:00Z", "running")];

describe("sessions side by side", () => {
  it("four tiles at most, each session once; one taken out", () => {
    expect(SIDE_MAX).toBe(4);
    expect(tilesWith(["a", "b"], "c")).toEqual(["a", "b", "c"]);
    expect(tilesWith(["a", "b"], "a")).toEqual(["a", "b"]);
    expect(tilesWith(["a", "b", "c", "d"], "e")).toEqual(["a", "b", "c", "d"]);
    expect(tilesWithout(["a", "b", "c"], "b")).toEqual(["a", "c"]);
    expect(tilesOf(["a", "", "b", "a", "c", "d", "e"])).toEqual(["a", "b", "c", "d"]);
  });
  it("no tile named: the sessions the server holds open, those that wait first", () => {
    expect(openTiles(ROWS)).toEqual(["e", "c", "g", "f"]);
    expect(openTiles([row("a", "2026-12-21T10:00:00Z")])).toEqual([]);
  });
  it("a tile shows the end of its session: its last parts, the steps in a row counted for one", () => {
    const items: SessionItem[] = [{ kind: "owner", id: "1", at: "", text: "q" }, { kind: "agent", id: "2", at: "", text: "r" }, step("3", "read", []), step("4", "edit", [])];
    expect(sessionTail(items).map(p => p.kind)).toEqual(["agent", "steps"]);
    expect(sessionTail(items, 5)).toHaveLength(3);
  });
  it("its address names its workspace and its tiles", () => {
    expect(sessionsRouteOf("#sessions/side")).toEqual({ view: "side", ids: [] });
    expect(sessionsRouteOf("#sessions/side?space=bakery")).toEqual({ view: "side", ids: [], space: "bakery" });
    expect(sessionsRouteOf("#sessions/side?space=bakery&ids=a,b%2Fc")).toEqual({ view: "side", ids: ["a", "b/c"], space: "bakery" });
    expect(sessionsRouteOf("#sessions/side?ids=a")).toEqual({ view: "side", ids: ["a"] });
    for (const r of [{ view: "side" as const, ids: [] }, { view: "side" as const, ids: ["a", "b,c", "d e"], space: "bakery" }, { view: "side" as const, ids: ["x"] }])
      expect(sessionsRouteOf(sessionsHash(r))).toEqual(r);
    expect(sessionsHash({ view: "side", ids: ["a", "b"], space: "bakery" })).toBe("#sessions/side?space=bakery&ids=a,b");
    expect(spaceOfHash("#sessions/side?space=bakery&ids=a")).toBe("bakery");
    // The other addresses of sessions are as they were.
    expect(sessionsHash({ view: "new", space: "bakery", project: "site" })).toBe("#sessions/new?space=bakery&project=site");
    expect(sessionsHash({ view: "session", id: "a b", space: "bakery" })).toBe("#sessions/id/a%20b?space=bakery");
  });
});

describe("the home", () => {
  it("is a page of its own", () => {
    expect(pageOf("#home")).toBe("home");
  });
  it("gathers the sessions as the server marks them: those that wait, those that run, the newest others", () => {
    const g = homeSessions(ROWS, 1);
    expect(g.waiting.map(r => r.id)).toEqual(["e", "c"]);
    expect(g.running.map(r => r.id)).toEqual(["g", "f", "b"]);
    expect(g.recent.map(r => r.id)).toEqual(["a"]);
    expect(homeSessions([])).toEqual({ waiting: [], running: [], recent: [] });
  });
});

describe("the demo's changes", () => {
  const now = new Date(2026, 11, 21, 15, 0).getTime();
  it("a session on a branch: its files, whose counts are those of their patches and add up to the row's", async () => {
    const s = sessionsDemo({ tick: 0, now: () => now });
    for (const id of ["demo-cart-vat", "demo-broken-links"]) {
      const { session } = await s.read(id);
      const c = await s.changes(id);
      expect(c.branch).toBe(session.git!.branch);
      expect(c.patch).toBeUndefined();
      expect(c.files.length).toBeGreaterThan(0);
      expect(c.files.reduce((n, f) => n + f.added, 0)).toBe(session.git!.added);
      expect(c.files.reduce((n, f) => n + f.removed, 0)).toBe(session.git!.removed);
      for (const f of c.files) {
        const lines = parsePatch((await s.changes(id, f.path)).patch!).flatMap(h => h.lines);
        expect([lines.filter(l => l.kind === "add").length, lines.filter(l => l.kind === "del").length], f.path).toEqual([f.added, f.removed]);
      }
    }
    expect((await s.changes("demo-cart-vat")).files.map(f => f.path)).toEqual(["src/cart/tax.ts", "src/cart/tax.test.ts", "src/catalog/rates.ts"]);
    expect((await s.changes("demo-cart-vat", "nope")).patch).toBe("");
  });
  it("a session outside a git folder has none", async () => {
    const s = sessionsDemo({ tick: 0, now: () => now });
    expect(await s.changes("demo-sourdough")).toEqual({ branch: null, files: [] });
  });
});

describe("the panel of an open session", () => {
  const now = new Date(2026, 11, 21, 15, 0).getTime();
  const panel = async (id: string, lang: "en" | "fr" = "fr") => {
    const s = sessionsDemo({ tick: 0, now: () => now, lang: () => lang });
    const v = await s.read(id);
    return renderToStaticMarkup(createElement(SessionPanel, { lang, source: s, live: v, turns: 0, onFold: () => {} }));
  };
  const tabs = (html: string) => [...html.matchAll(/role="tab"[^>]*data-tab="([a-z]+)" aria-selected="(true|false)"/g)].map(m => `${m[1]}:${m[2]}`);
  it("a folder under git: Changes then Plan; files written and no git: Files then Plan; a plan alone; nothing: no panel", async () => {
    expect(tabs(await panel("demo-cart-vat"))).toEqual(["changes:true", "plan:false"]);
    const daily = await panel("demo-sourdough");
    expect(tabs(daily)).toEqual(["files:true", "plan:false"]);
    expect(daily).toContain("letters/january/sourdough.md");
    expect(daily).toContain("Fichiers écrits par la session");
    expect(tabs(await panel("demo-christmas-orders", "en"))).toEqual(["plan:true"]);
    expect(await panel("demo-morning")).toBe("");
  });
  it("the plan: each entry with its status in words", async () => {
    const html = await panel("demo-christmas-orders", "en");
    expect([...html.matchAll(/<li data-status="([a-z]+)">/g)].map(m => m[1])).toEqual(["done", "done", "pending"]);
    expect(html).toContain('role="img" aria-label="To come"');
    expect(html).toContain("Send the reminder");
  });
});

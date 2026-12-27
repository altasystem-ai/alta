// Apps for Alta OS (rfcs/0017, docs/standards/alta-app-0.1.md): the manifest's validator (core/apps/app.ts), `alta lint`
// in the SDK, and the server: GET /api/apps, each app's page under /apps/<app id>/, an app left out or refused.
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { checkApp, checkApps } from "../core/apps/app";
import { validate } from "../packages/sdk/src/index";
import { launchServer, runServer, sandboxEnv, type Running } from "./helpers/server";

const ROOT = join(__dirname, "..");
const T = { "X-Alta-Token": "test-token" };
const good = () => ({
  schema: "alta.app/0.1", id: "acme.notes", name: { en: "Notes", fr: "Notes" }, summary: { en: "Notes of the team.", fr: "Les notes de l'équipe." },
  version: "0.1.0", view: "view/index.html", nav: [{ id: "all", label: { en: "All notes", fr: "Toutes les notes" }, path: "#" }, { id: "today", label: { en: "Today", fr: "Aujourd'hui" }, path: "#today" }],
});
/** An app folder on disk: its manifest, its page, maybe its icon. */
function appFolder(manifest: object, page = "<!doctype html><title>notes</title>", icon?: string): string {
  const dir = mkdtempSync(join(tmpdir(), "alta-app-"));
  writeFileSync(join(dir, "alta-app.json"), JSON.stringify(manifest));
  mkdirSync(join(dir, "view"));
  writeFileSync(join(dir, "view", "index.html"), page);
  writeFileSync(join(dir, "view", "app.js"), "console.log(1)");
  if (icon) writeFileSync(join(dir, "icon.svg"), icon);
  return dir;
}

describe("checkApp (alta.app/0.1)", () => {
  it("passes a whole manifest, with its files", () => {
    expect(checkApp(good())).toEqual([]);
    expect(checkApp({ ...good(), icon: "icon.svg", register: "familiar", docs: "https://docs.example.com/notes/", requires: { alta: ">=0.1" } }, { files: { "view/index.html": 10, "icon.svg": 200 } })).toEqual([]);
  });
  it("names the rule each problem breaks", () => {
    const rule = (doc: unknown, env = {}) => checkApp(doc, env).map(p => /\((app\.[a-z-]+)\)$/.exec(p)?.[1]);
    expect(rule(null)).toEqual(["app.schema"]);
    expect(rule({ ...good(), schema: "alta.app/0.2" })).toEqual(["app.schema"]);
    expect(rule({ ...good(), color: "red" })).toEqual(["app.unknown-key"]);
    expect(rule({ ...good(), id: "notes" })).toEqual(["app.id"]);
    expect(rule({ ...good(), id: "Acme.Notes" })).toEqual(["app.id"]);
    expect(rule({ ...good(), name: { en: "Notes" } })).toEqual(["app.text"]);
    expect(rule({ ...good(), summary: { en: "x".repeat(201), fr: "x" } })).toEqual(["app.text"]);
    expect(rule({ ...good(), version: "1" })).toEqual(["app.version"]);
    expect(rule({ ...good(), requires: { alta: "soon" } })).toEqual(["app.version"]);
    for (const view of ["/abs/index.html", "../index.html", "view/../index.html", "view/index.js", "view\\index.html"]) expect(rule({ ...good(), view }), view).toEqual(["app.view"]);
    expect(rule(good(), { files: {} })).toEqual(["app.view"]);
    expect(rule({ ...good(), icon: "icon.png" })).toEqual(["app.icon"]);
    expect(rule({ ...good(), icon: "icon.svg" }, { files: { "view/index.html": 1 } })).toEqual(["app.icon"]);
    expect(rule({ ...good(), icon: "icon.svg" }, { files: { "view/index.html": 1, "icon.svg": 17 * 1024 } })).toEqual(["app.icon"]);
    expect(rule({ ...good(), nav: [] })).toEqual(["app.nav"]);
    expect(rule({ ...good(), nav: Array.from({ length: 9 }, (_, i) => ({ id: `n${i}`, label: { en: "x", fr: "x" }, path: "#" })) })).toEqual(["app.nav"]);
    expect(rule({ ...good(), nav: [good().nav[0], good().nav[0]] })).toEqual(["app.nav"]);
    expect(rule({ ...good(), nav: [{ ...good().nav[0], path: "/today" }] })).toEqual(["app.nav"]);
    expect(rule({ ...good(), register: "tu" })).toEqual(["app.register"]);
    expect(rule({ ...good(), docs: "http://docs.example.com" })).toEqual(["app.docs"]);
  });
  it("refuses two apps with one id", () => {
    expect(checkApps([{ id: "acme.notes", where: "a" }, { id: "acme.tasks", where: "b" }])).toEqual([]);
    expect(checkApps([{ id: "acme.notes", where: "a" }, { id: "acme.notes", where: "b" }])).toEqual(["b: the id acme.notes is already the one of a (app.duplicate)"]);
  });
  it("Alta World's manifest passes", () => {
    expect(checkApp(JSON.parse(readFileSync(join(ROOT, "apps", "world", "alta-app.json"), "utf8")))).toEqual([]);
  });
  it("the SDK knows the kind and explains its rules", () => {
    const r = validate({ ...good(), nav: [] }, { appFiles: { "view/index.html": 1 } });
    expect(r.kind).toBe("app");
    expect(r.problems.map(p => [p.rule, p.field])).toEqual([["app.nav", "nav"]]);
    // A page not built yet is a warning for `alta lint`; the server refuses it (below).
    const unbuilt = validate(good(), { appFiles: {} });
    expect(unbuilt.ok).toBe(true);
    expect(unbuilt.warnings.map(w => w.rule)).toEqual(["app.view"]);
  });
});

describe("the server's apps", () => {
  let s: Running;
  const notes = appFolder({ ...good(), icon: "icon.svg" }, "<!doctype html><title>notes page</title>", "<svg xmlns='http://www.w3.org/2000/svg'/>");
  const broken = appFolder({ ...good(), id: "acme.broken", nav: [] });
  beforeAll(async () => {
    const e = sandboxEnv();
    s = await launchServer(["--demo", "--app", notes, "--app", broken], { env: e, home: e.ALTA_USER_HOME });
  });
  afterAll(() => s?.stop());

  it("lists them with the token, by English name, and leaves out one that fails its checks", async () => {
    expect((await fetch(`${s.base}/api/apps`)).status).toBe(403);
    const { apps } = await (await fetch(`${s.base}/api/apps`, { headers: T })).json();
    // Alta World is listed too once the game is built (its page is dist/): the unit tests do not build it.
    const ids = apps.map((a: { id: string }) => a.id).filter((id: string) => id !== "alta.world");
    expect(ids).toEqual(["acme.notes"]);
    const n = apps.find((a: { id: string }) => a.id === "acme.notes");
    expect(n).toEqual({ ...good(), schema: undefined, view: undefined, register: "impersonal", icon: "/apps/acme.notes/~icon", href: "/apps/acme.notes/" });
  });
  it("serves each app's page on the same origin, never a file outside its view", async () => {
    const page = await fetch(`${s.base}/apps/acme.notes/`);
    expect(page.status).toBe(200);
    expect(await page.text()).toContain("notes page");
    // Framed only by a page of this server.
    expect(page.headers.get("content-security-policy")).toContain("frame-ancestors 'self'");
    expect((await fetch(`${s.base}/apps/acme.notes/app.js`)).headers.get("content-type")).toMatch(/javascript/);
    expect((await fetch(`${s.base}/apps/acme.notes/~icon`)).headers.get("content-type")).toBe("image/svg+xml");
    expect((await fetch(`${s.base}/apps/acme.notes/%zz`)).status).toBe(400);
    const bare = await fetch(`${s.base}/apps/acme.notes?t=x`, { redirect: "manual" });
    expect([bare.status, bare.headers.get("location")]).toEqual([302, "/apps/acme.notes/?t=x"]);
    for (const bad of ["/apps/acme.notes/..%2falta-app.json", "/apps/acme.notes/%2e%2e/alta-app.json", "/apps/acme.broken/", "/apps/nobody/", "/apps/acme.notes/missing.js"])
      expect([403, 404], bad).toContain((await fetch(`${s.base}${bad}`)).status);
  });
});

describe("two apps with one id", () => {
  it("stop the start", async () => {
    const a = appFolder(good()), b = mkdtempSync(join(tmpdir(), "alta-app-copy-"));
    cpSync(a, b, { recursive: true });
    const r = await runServer(["--demo", "--app", a, "--app", b], sandboxEnv());
    expect(r.code).toBe(2);
    expect(r.out).toContain("(app.duplicate)");
  });
});

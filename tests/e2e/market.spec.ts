// The catalogue window (client/features/market), on the demo server (no --allow-install). Its temporary home gets the
// example repository: the cached list of three charts, and one of them pulled (what `alta repo update` and `alta pull`
// leave). Search, filters, the chart page (network, what it asks, services, risk with its reasons, review, files,
// versions, report link), and the Install control: off with its sentence while the review is pending, while the chart
// is not on this machine (the command to copy), and while the server may not install. Then the click itself, with the
// capability given to the page only (the demo server keeps it off), and the window in French at a narrow width.
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { api, expect, openGame, test } from "./fixtures";

// A request still answered through a route when a test ends is no failure of the file.
test.afterEach(({ page }) => page.unrouteAll({ behavior: "ignoreErrors" }));

const FIXTURE = join(process.cwd(), "examples", "charts-repo");

test.beforeAll(() => {
  const home = process.env.ALTA_E2E_DEMO_HOME!;
  if (existsSync(join(home, ".cache/alta/repos/demo/index.json"))) return;
  mkdirSync(join(home, ".config/alta"), { recursive: true });
  writeFileSync(join(home, ".config/alta/repos.json"), JSON.stringify({ schema: "alta.repos/0.1", repos: [{ name: "demo", url: "https://charts.example.org/index.json", added: "2026-12-05T00:00:00Z", unsigned: true }] }));
  mkdirSync(join(home, ".cache/alta/repos/demo"), { recursive: true });
  writeFileSync(join(home, ".cache/alta/repos/demo/index.json"), readFileSync(join(FIXTURE, "index.json")));
  writeFileSync(join(home, ".cache/alta/repos/demo/meta.json"), JSON.stringify({ updatedAt: "2026-12-05T01:00:00Z" }));
  cpSync(join(FIXTURE, "charts/night-reading"), join(home, ".local/share/alta/charts/demo/night-reading"), { recursive: true });
});

const lang = (request: any, l: "en" | "fr") => api(request, "demo", "POST", "/api/save", { v: 2, lang: l, introSeen: true, onb: { at: "done", done: true } });

test("list, search and filters read GET /api/market", async ({ page, request }) => {
  await lang(request, "en");
  const errors = await openGame(page, "demo");
  expect(await page.evaluate(() => (window as any).__world.features)).toContain("market");
  await page.keyboard.press("h");
  const win = page.locator("#window [data-market]");
  await expect(win.locator("h2")).toHaveText("Catalog");
  const cards = win.locator(".mktCard");
  await expect(cards).toHaveCount(3);
  await expect(win.locator('[data-chart="night-reading"] [data-part="pulled"]')).toBeVisible();
  await expect(win.locator('[data-chart="tea-timer"] [data-part="audit"]')).toHaveText("Review pending");

  // Search: words of a name or a summary; the field keeps its focus while the list changes.
  const search = win.locator('[data-part="search"]');
  await search.fill("tea");
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toHaveAttribute("data-chart", "tea-timer");
  await expect(search).toBeFocused();
  await search.fill("");
  await expect(cards).toHaveCount(3);

  await win.locator('select[data-part="locality"]').selectOption("local");
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toHaveAttribute("data-chart", "night-reading");
  await win.locator('select[data-part="locality"]').selectOption("");
  await win.locator('select[data-part="tier"]').selectOption("verified");
  await expect(cards).toHaveCount(2);
  await win.locator('select[data-part="tier"]').selectOption("");
  await win.locator('input[data-part="free"]').check();
  await win.locator('input[data-part="fits"]').check();
  await expect(cards).toHaveCount(3);
  await win.locator('input[data-part="free"]').uncheck();
  await win.locator('input[data-part="fits"]').uncheck();
  await win.locator('[data-part="search"]').fill("nothing-like-this");
  await expect(win.locator('[data-part="empty"]')).toHaveText("No chart matches these filters.");
  await win.locator('[data-part="search"]').fill("");
  await expect(cards).toHaveCount(3);
  expect(errors).toEqual([]);
});

test("chart page: what it asks, services, risk and its reasons, versions, report; Install off with its sentence", async ({ page, request }) => {
  await lang(request, "en");
  const errors = await openGame(page, "demo");
  await page.keyboard.press("h");
  const win = page.locator("#window [data-market]");

  // Not on this machine: the command to copy, never a download from the game.
  await win.locator('.mktCard[data-chart="sky-notes"]').click();
  const p = win.locator('.mktPage[data-chart="sky-notes"]');
  await expect(p.locator("h3")).toHaveText("Sky notes");
  await expect(p.locator(".mktBy")).toContainText("by Quiet Lab");
  await expect(p.locator('[data-part="install"]')).toHaveAttribute("data-state", "pull");
  await expect(p.locator('[data-part="install"] button.primary')).toBeDisabled();
  await expect(p.locator('[data-part="pull"] code')).toHaveText("alta pull sky-notes@0.1.0 --repo demo");
  await expect(p.locator('[data-section="locality"]')).toContainText("Needs online services to work.");
  await expect(p.locator('[data-section="asks"]')).toContainText("Install programs");
  await expect(p.locator('[data-section="services"] [data-service="claude"]')).toContainText("Claude");
  await expect(p.locator('[data-section="services"]')).toContainText("api.anthropic.com");
  await expect(p.locator('[data-section="risk-reasons"]')).toContainText("Medium risk");
  await expect(p.locator('[data-section="risk-reasons"] li')).toHaveCount(2);
  await expect(p.locator('[data-section="files"]')).toContainText("once the chart is on this machine");
  await expect(p.locator('[data-section="versions"] [data-version="0.1.0"]')).toBeVisible();
  await expect(p.locator('[data-section="report"] a')).toHaveAttribute("href", "https://charts.example.org/report");
  await expect(p.locator('[data-section="report"] a')).toHaveAttribute("rel", "noopener noreferrer");

  // Review pending: nothing installs, and the page says why.
  await p.locator(".mktBack").click();
  await win.locator('.mktCard[data-chart="tea-timer"]').click();
  const t = win.locator('.mktPage[data-chart="tea-timer"]');
  await expect(t.locator('[data-part="install"] button.primary')).toBeDisabled();
  await expect(t.locator("[data-why]")).toHaveAttribute("data-why", "pending");
  await expect(t.locator("[data-why]")).toHaveText("Its review is not finished: nothing installs while a review is pending.");

  // Pulled, reviewed, but this server was started without --allow-install.
  await t.locator(".mktBack").click();
  await win.locator('.mktCard[data-chart="night-reading"]').click();
  const n = win.locator('.mktPage[data-chart="night-reading"]');
  await expect(n.locator('[data-section="files"] li')).toHaveText(["chart.json"]);
  await expect(n.locator("[data-why]")).toHaveAttribute("data-why", "capOff");
  await expect(n.locator('[data-part="install"] button.primary')).toBeDisabled();
  expect(errors).toEqual([]);
});

test("Install asks for the install quest of the pulled chart, then opens the journal", async ({ page, request }) => {
  await lang(request, "en");
  // The demo server keeps the capability off: the page is told it is on, and the request is answered here.
  await page.route("**/api/game*", async route => {
    const r = await route.fetch();
    const body = await r.json();
    await route.fulfill({ response: r, json: { ...body, caps: { ...(body.caps ?? {}), install: true } } });
  });
  const asked: unknown[] = [];
  await page.route("**/api/charts/install", async route => {
    asked.push(route.request().postDataJSON());
    await route.fulfill({ json: { ok: true, chart: "night-reading", version: "1.0.0", revision: 1, quest: "core.night-reading.install" } });
  });
  const errors = await openGame(page, "demo");
  await page.keyboard.press("h");
  const win = page.locator("#window [data-market]");
  await win.locator('.mktCard[data-chart="night-reading"]').click();
  const go = win.locator('[data-part="install-go"]');
  await expect(go).toBeEnabled();
  await go.click();
  expect(asked).toEqual([{ id: "night-reading" }]);
  await expect(page.locator("#window [data-market]")).toHaveCount(0);
  await expect(page.locator('#winHead button.on')).toHaveText(/Quest|Journal/i);
  expect(errors).toEqual([]);
});

test("in French, at a narrow width", async ({ page, request }) => {
  await lang(request, "fr");
  await page.setViewportSize({ width: 390, height: 844 });
  const errors = await openGame(page, "demo");
  await page.keyboard.press("h");
  const win = page.locator("#window [data-market]");
  await expect(win.locator("h2")).toHaveText("Catalogue");
  await expect(win.locator(".mktCard")).toHaveCount(3);
  await expect(win.locator('label.mktTick:has([data-part="fits"])')).toHaveText("Va sur ma machine");
  // One column: no card wider than the window.
  const sizes = await win.locator(".mktCard").evaluateAll(els => els.map(e => e.getBoundingClientRect().width));
  for (const w of sizes) expect(w).toBeLessThanOrEqual(390);
  await win.locator('.mktCard[data-chart="tea-timer"]').click();
  await expect(win.locator("[data-why]")).toHaveText("Sa relecture n'est pas finie : rien ne s'installe tant qu'une relecture est en cours.");
  await expect(win.locator('[data-section="services"]')).toContainText("compte payant");
  await lang(request, "en");
  expect(errors).toEqual([]);
});

test("a plugin is marked, filtered, and its page says what it brings and what is left out", async ({ page, request }) => {
  await lang(request, "en");
  // The example repository, with one of its charts listed as an Agent Plugin: what `alta repo index` writes of one.
  const plugin = { skills: ["say-weather"], servers: ["forecast"], left: [{ what: "hooks", name: "hooks.json", msg: { en: "Its hooks are not run.", fr: "Ses hooks ne sont pas lancés." } }] };
  const mark = (c: any) => (c.id === "sky-notes" ? { ...c, kind: "skill", ...(c.version ? { plugin: true } : {}), versions: c.versions.map((v: any) => ({ ...v, plugin })) } : c);
  const asked: (string | null)[] = [];
  await page.route(/\/api\/market(\?|$)/, async route => {
    const url = new URL(route.request().url()), only = url.searchParams.get("plugin");
    asked.push(only);
    url.searchParams.delete("plugin");
    const r = await route.fetch({ url: url.href }), body = await r.json();
    await route.fulfill({ response: r, json: { ...body, charts: body.charts.map(mark).filter((c: any) => only === null || !!c.plugin === (only === "1")) } });
  });
  await page.route("**/api/market/chart*", async route => { const r = await route.fetch(); await route.fulfill({ response: r, json: mark(await r.json()) }); });
  const errors = await openGame(page, "demo");
  await page.keyboard.press("h");
  const win = page.locator("#window [data-market]"), cards = win.locator(".mktCard");
  await expect(cards).toHaveCount(3);
  await expect(win.locator('.mktCard [data-part="plugin"]')).toHaveText(["Plugin"]);
  await win.locator('select[data-part="type"]').selectOption("chart");
  await expect(cards).toHaveCount(2);
  await win.locator('select[data-part="type"]').selectOption("plugin");
  await expect(cards).toHaveCount(1);
  expect(asked.slice(-2)).toEqual(["0", "1"]);
  await cards.first().click();
  const p = win.locator('.mktPage[data-chart="sky-notes"]');
  await expect(p.locator('[data-part="plugin"]')).toHaveText("Plugin");
  await expect(p.locator('[data-section="plugin-taken"] li')).toHaveText(["Skills: say-weather", "MCP servers: forecast"]);
  await expect(p.locator('[data-section="plugin-left"] li')).toHaveText(["Its hooks are not run."]);
  expect(errors).toEqual([]);
});

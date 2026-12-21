// The dashboards made by agents in Alta OS's own page (RFC 0043), on the demo server: the gallery of the example
// space's three dashboards, the filter by place, one dashboard opened at full size in a frame that can run scripts and
// nothing else, the page's own policy as the server sends it, and what a script inside a dashboard cannot do (reach
// the server's API, read the window that shows it). The same gallery without a token (the demo's own files). In
// English and in French. Nothing is run anywhere.
import { expect, test, type Page } from "@playwright/test";
import { SERVERS } from "./fixtures";

const errorsOf = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  return errors;
};
/** The page on the example space (the workspace shown is the one last opened), then at `hash`. */
const at = async (page: Page, query: string, hash: string) => {
  await page.goto(`${SERVERS.demo.base}/?${query}#spaces/bakery`);
  await expect(page.locator('[data-part="nav-projects"] a[data-project]')).toHaveCount(2);
  await page.evaluate(h => { location.hash = h; }, hash);
};
const served = (page: Page, hash: string) => at(page, `t=${SERVERS.demo.token}`, hash);

test.describe("the dashboards of the example space", () => {
  test("the gallery, the filter by place, one dashboard at full size, in French", async ({ page }) => {
    const errors = errorsOf(page);
    await served(page, "dashboards");
    const gallery = page.locator('#dashboards[data-view="gallery"]');
    await expect(gallery.locator("h1")).toHaveText("Dashboards");
    const cards = gallery.locator("li[data-dashboard]");
    await expect(cards).toHaveCount(3);
    await expect(cards.nth(0)).toContainText("Orders of the week");
    await expect(cards.nth(0)).toContainText("Ada");
    await expect(cards.nth(0)).toContainText("updated 8 min ago");
    await expect(cards.nth(1)).toContainText("Site visits");
    await expect(cards.nth(1)).toContainText("Site");
    // Each card previews its page in a frame that takes no click and has the same sandbox.
    for (const f of await cards.locator("iframe").all()) await expect(f).toHaveAttribute("sandbox", "allow-scripts");

    // The filter: the workspace's own, or one project's.
    await gallery.locator('[data-part="places"] button[data-place="site"]').click();
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toHaveAttribute("data-dashboard", "p~site~site-visits");
    await gallery.locator('[data-part="places"] button[data-place="all"]').click();
    await expect(cards).toHaveCount(3);

    // One dashboard: its page in a frame, scripts only.
    await cards.nth(0).locator("a.dashboard-card").click();
    await expect(page).toHaveURL(/#dashboards\/a~team-lead~director~orders-week$/);
    const one = page.locator('#dashboards[data-view="one"]');
    const frame = one.locator("iframe.dashboard-frame");
    await expect(frame).toHaveAttribute("sandbox", "allow-scripts");
    const src = (await frame.getAttribute("src"))!;
    expect(src).toMatch(/\/dashboards\/bakery\/a~team-lead~director~orders-week\/[A-Za-z0-9_-]{43}#en$/);
    expect(src).not.toContain(SERVERS.demo.token);
    await expect(page.frameLocator("iframe.dashboard-frame").locator("main#en h1")).toHaveText("Orders of the week");
    await expect(page.frameLocator("iframe.dashboard-frame").locator("main#fr")).toBeHidden();
    await expect(page.frameLocator("iframe.dashboard-frame").locator("svg").first()).toBeVisible();

    // In French: the window's words, and the page's part in that language.
    await page.locator(".lang button", { hasText: "FR" }).click();
    await expect(frame).toHaveAttribute("src", /#fr$/);
    await expect(page.frameLocator("iframe.dashboard-frame").locator("main#fr h1")).toHaveText("Commandes de la semaine");
    await one.locator(".spaces-back").click();
    await expect(page).toHaveURL(/#dashboards$/);
    await expect(page.locator('#dashboards[data-view="gallery"] h1')).toHaveText("Tableaux de bord");
    await page.locator(".lang button", { hasText: "EN" }).click();

    // A dashboard that is not there says so.
    await served(page, "dashboards/p~site~nowhere");
    await expect(page.locator('#dashboards [data-part="missing"]')).toHaveText("This dashboard is no longer there.");
    expect(errors).toEqual([]);
  });

  test("the page is served under its own policy, and a script inside it reaches nothing", async ({ page, request }) => {
    const list = await (await request.get(`${SERVERS.demo.base}/api/dashboards?space=bakery`, { headers: { "X-Alta-Token": SERVERS.demo.token } })).json();
    const row = list.dashboards[0];
    const res = await request.get(SERVERS.demo.base + row.frame);
    expect(res.status()).toBe(200);
    const csp = res.headers()["content-security-policy"];
    expect(csp).toContain("sandbox allow-scripts");
    expect(csp).toContain("default-src 'none'");
    expect(csp).not.toContain("allow-same-origin");
    expect((await request.get(SERVERS.demo.base + row.frame.slice(0, -1) + (row.frame.endsWith("A") ? "B" : "A"))).status()).toBe(404);
    expect((await request.get(`${SERVERS.demo.base}/api/dashboards?space=bakery`)).status()).toBe(403);

    // Inside the frame, as a dashboard's own script would run: an origin of its own, no storage, no parent, no request.
    await served(page, "dashboards/a~team-lead~director~orders-week");
    await expect(page.locator("iframe.dashboard-frame")).toBeVisible();
    const frameOf = () => page.frames().find(f => f.url().includes("/dashboards/bakery/"));
    await expect.poll(() => !!frameOf()).toBe(true);
    const inside = frameOf()!;
    await inside.waitForLoadState("load");
    const seen = await inside.evaluate(async (api: string) => {
      const tryIt = async (fn: () => unknown) => { try { return String(await fn()); } catch (e) { return `refused: ${(e as Error).name}`; } };
      return {
        origin: self.origin,
        storage: await tryIt(() => sessionStorage.getItem("alta-token")),
        cookie: await tryIt(() => document.cookie),
        parent: await tryIt(() => parent.location.href),
        parentDoc: await tryIt(() => parent.document.title),
        api: await tryIt(async () => (await fetch(api)).status),
        system: await tryIt(async () => (await fetch("/api/system")).status),
      };
    }, `${SERVERS.demo.base}/api/dashboards?space=bakery`);
    expect(seen.origin).toBe("null");
    for (const k of ["storage", "cookie", "parent", "parentDoc", "api", "system"] as const) expect(seen[k], k).toMatch(/^refused: /);
    // The window is still where it was: the frame moved nothing.
    await expect(page).toHaveURL(/#dashboards\/a~team-lead~director~orders-week$/);
  });

  test("without a token, the demo shows the same three from its own files", async ({ page }) => {
    const errors = errorsOf(page);
    await at(page, "demo", "dashboards");
    const cards = page.locator('#dashboards[data-view="gallery"] li[data-dashboard]');
    await expect(cards).toHaveCount(3);
    await cards.nth(2).locator("a.dashboard-card").click();
    await expect(page.locator("iframe.dashboard-frame")).toHaveAttribute("sandbox", "allow-scripts");
    await expect(page.frameLocator("iframe.dashboard-frame").locator("main#en h1")).toHaveText("Pending invoices");
    expect(errors).toEqual([]);
  });
});

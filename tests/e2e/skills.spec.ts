// The tab Skills of a workspace (alta-skill-0.1 §5) on the demo server: what its agents learned, who has which version,
// the text of one, and nothing given in a demo.
import { expect, test } from "@playwright/test";
import { SERVERS } from "./fixtures";

test("a workspace lists what its agents learned, never another workspace's, and reads one", async ({ page }) => {
  await page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}#spaces/bakery/skills`);
  const tab = page.locator('[data-part="skills"]');
  await expect(tab.locator("[data-skill]")).toHaveCount(2);
  await expect(tab.locator('[data-skill="backup-check"]')).toHaveCount(0);
  const orders = tab.locator('[data-skill="supplier-orders"]');
  await expect(orders).toContainText("Learned by Ada");
  await expect(orders).toContainText("3 versions");
  await expect(orders.locator('[data-part="has"]')).toContainText("version 3 is newer");
  await orders.locator('[data-part="read"]').click();
  await expect(orders.locator('[data-part="text"]')).toContainText("The mill takes orders until 11:00");
});

test("a finished run leads to the skill it wrote, its text open", async ({ page }) => {
  // The demo's flows keep no skill: the run read is given one of the workspace's.
  await page.route(/\/api\/flows\/runs\/[^/?]+(\?|$)/, async route => {
    const r = await route.fetch(), d = await r.json();
    await route.fulfill({ response: r, json: { ...d, run: { ...d.run, skills: [{ name: "skill", skill: "supplier-orders", revision: 3 }] } } });
  });
  const at = (hash: string) => page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}${hash}`);
  await at("#spaces/bakery");
  await expect(page.locator("#space h1")).toHaveText("Corner Bakery");
  const { runs } = await (await page.request.get(`${SERVERS.demo.base}/api/flows/runs`, { headers: { "X-Alta-Token": SERVERS.demo.token } })).json();
  await page.evaluate(h => { location.hash = h; }, `#flows/${runs[0].flow.id}/runs/${runs[0].id}`);
  await page.locator('.flow-skills a[href="#spaces/bakery/skills/supplier-orders"]').click();
  const orders = page.locator('[data-skill="supplier-orders"]');
  await expect(orders).toBeInViewport();
  await expect(orders.locator('[data-part="text"]')).toContainText("The mill takes orders until 11:00");
  await expect(page.locator('[data-skill] [data-part="text"]')).toHaveCount(1);
});

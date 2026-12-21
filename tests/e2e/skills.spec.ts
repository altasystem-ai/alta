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

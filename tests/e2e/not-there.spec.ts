// An address of something this machine does not have says so, with the way back: never "the server did not answer", nor
// tabs over nothing. And an automation opened while another workspace is shown keeps its own agent in the form.
import { expect, test } from "@playwright/test";
import { SERVERS } from "./fixtures";

const at = (hash: string) => `${SERVERS.demo.base}/?t=${SERVERS.demo.token}#${hash}`;

test("a flow and a run that are not there", async ({ page }) => {
  await page.goto(at("flows/nowhere"));
  await expect(page.locator('alta-flow-header [data-part="error"]')).toHaveText("This flow is not on this machine.");
  await expect(page.locator(".flows-tabs")).toHaveCount(0);
  await page.goto(at("flows/bakery--seo-audit/runs/nowhere"));
  await expect(page.locator('alta-run-header [data-part="error"]')).toHaveText("This run is not on this machine.");
  await expect(page.locator('[data-part="retry"]')).toHaveCount(0);
});

test("an app that is not there leads to the apps", async ({ page }) => {
  await page.goto(at("app/nowhere"));
  await page.locator('[data-part="missing"] a').click();
  await expect(page).toHaveURL(/#apps$/);
});

test("the form of an automation of a workspace that is not the one shown keeps its agent and its project", async ({ page }) => {
  await page.goto(at("automations/id/YWx0YS1saW5rcw/change"));
  await expect(page.locator('[data-part="workspace"] .ws-button')).toContainText("This machine");
  await expect(page.locator('select[name="agent"] option:checked')).toHaveText("Ada");
  await expect(page.locator('select[name="project"] option:checked')).toHaveText("Site");
});

test("an address that opens no page leads to Home, never to the first install", async ({ page }) => {
  await page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}#nowhere`);
  await expect(page).toHaveURL(/#home$/);
  await expect(page.locator("#home h1")).toBeVisible();
  await page.evaluate(() => { location.hash = "#nowhere/again"; });
  await expect(page).toHaveURL(/#home$/);
  await expect(page.locator("#home h1")).toBeVisible();
});

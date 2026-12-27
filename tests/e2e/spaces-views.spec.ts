// The tabs a chart declares on the page of its instance (extensions["alta.os"], docs/standards/alta-os-extension-0.1.md),
// in Alta OS's own page, on the demo server: the member marketing-machine of the example space shows its common tab and
// its three tabs, in English and in French; each tab shows its sections (the documents of its kinds, what waits from its
// flows, its flows with their runs, its values), each linked where the page leads; an address naming a tab the chart
// does not declare shows the common tab; the lead, whose chart declares no tab, shows no tab bar.
import { expect, test, type Page } from "@playwright/test";
import { SERVERS, speak } from "./fixtures";

const errorsOf = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error" && !/the server responded with a status of 4\d\d/.test(m.text())) errors.push(m.text()); });
  return errors;
};
const demo = (hash: string) => `${SERVERS.demo.base}/?t=${SERVERS.demo.token}#${hash}`;
const tabs = (page: Page) => page.locator(".instance-tabs [role=tab]");

test.describe("the tabs of the page of an instance, on the demo machine", () => {
  test("the common tab first, then the chart's tabs, in English and in French", async ({ page }) => {
    const errors = errorsOf(page);
    await page.goto(demo("spaces/bakery/agents/marketing-machine"));
    await expect(tabs(page)).toHaveText(["Overview", "Content", "Search", "Ads"]);
    await expect(tabs(page).nth(0)).toHaveAttribute("aria-selected", "true");
    await expect(page.locator(".instance-tabs")).toHaveAttribute("aria-label", "Tabs of this agent");
    // The common tab is the page as it was: what waits, the documents by kind, the threads.
    await expect(page.locator('[role=tabpanel][data-tab="overview"] [data-part="waits"] [data-decision]')).toHaveCount(2);
    await expect(tabs(page).nth(3)).toHaveAttribute("href", "#spaces/bakery/agents/marketing-machine/ads");

    await speak(page, "fr");
    await expect(tabs(page)).toHaveText(["Vue d'ensemble", "Contenus", "Référencement", "Publicité"]);
    await tabs(page).nth(2).click();
    await expect(page).toHaveURL(/#spaces\/bakery\/agents\/marketing-machine\/search$/);
    await expect(tabs(page).nth(2)).toHaveAttribute("aria-selected", "true");
    await expect(page.locator('[role=tabpanel][data-tab="search"] .instance-section h2')).toHaveText(["Corrections à garder", "Audits et visibilité", "Le travail", "Missions"]);
    expect(errors).toEqual([]);
  });

  test("the machine's document read again leaves the tab open as it is", async ({ page }) => {
    await page.goto(demo("spaces/bakery/agents/marketing-machine/ads"));
    const panel = page.locator('[role=tabpanel][data-tab="ads"]');
    await expect(panel.locator(".instance-lead")).toBeVisible();
    await panel.evaluate(e => { e.dataset.kept = "yes"; });
    // The window comes back to the front: the document is read at once, as it is every 20 seconds.
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await page.waitForTimeout(500);
    await expect(panel).toHaveAttribute("data-kept", "yes");
  });

  test("each tab shows its sections, linked where the page leads", async ({ page }) => {
    const errors = errorsOf(page);
    await page.goto(demo("spaces/bakery/agents/marketing-machine/ads"));
    const panel = page.locator('[role=tabpanel][data-tab="ads"]');
    await expect(panel.locator(".instance-lead")).toContainText("created paused");
    // What waits from its flows: the ad to put online.
    const waits = panel.locator('[data-part="view-decisions"] [data-decision]');
    await expect(waits).toHaveCount(1);
    await expect(waits.locator("a")).toHaveAttribute("href", `#spaces/bakery/decisions/${encodeURIComponent("step:wk51-bakery-ads:golive")}`);
    // The documents of its kinds, newest first.
    const docs = panel.locator('[data-part="view-documents"] [data-document]');
    await expect(docs).toHaveCount(2);
    await expect(docs.first().locator("a")).toHaveAttribute("href", "#spaces/bakery/knowledge/d-20261214-r2f6ad");
    // Its flows, in the chart's order: one never run, one with a run waiting for a person.
    const flows = panel.locator('[data-part="view-flows"] [data-flow]');
    await expect(flows).toHaveCount(2);
    await expect(flows.nth(0)).toHaveAttribute("data-flow", "bakery--ads-review");
    await expect(flows.nth(0)).toContainText("No run yet");
    await expect(flows.nth(1).locator("a").first()).toHaveAttribute("href", "#flows/bakery--ads-create");
    await expect(flows.nth(1)).toContainText("1 waiting for a person");
    // Its values, with the way to change each.
    const values = panel.locator('[data-part="view-values"] [data-setting]');
    await expect(values).toHaveCount(2);
    await expect(values.nth(1).locator("[data-change]")).toHaveAttribute("href", "#charts/marketing-machine/change/ads-create?space=bakery");

    // A link leads where it says: the prepared ad, in the tab Knowledge.
    await docs.first().locator("a").click();
    await expect(page).toHaveURL(/#spaces\/bakery\/knowledge\/d-20261214-r2f6ad$/);

    // Content: nothing waits from its flows, said in words.
    await page.goto(demo("spaces/bakery/agents/marketing-machine/content"));
    const content = page.locator('[role=tabpanel][data-tab="content"]');
    await expect(content.locator('[data-part="view-decisions"]')).toContainText("Nothing waits from this work.");
    await expect(content.locator('[data-part="view-documents"] [data-document]')).toHaveCount(1);
    await expect(content.locator('[data-part="view-flows"] [data-flow]')).toHaveCount(1);
    expect(errors).toEqual([]);
  });

  test("a tab the chart does not declare shows the common tab; a chart without tabs shows no tab bar", async ({ page }) => {
    const errors = errorsOf(page);
    await page.goto(demo("spaces/bakery/agents/marketing-machine/nothing"));
    await expect(tabs(page).nth(0)).toHaveAttribute("aria-selected", "true");
    await expect(page.locator('[role=tabpanel][data-tab="overview"]')).toBeVisible();
    await page.goto(demo("spaces/bakery/agents/team-lead"));
    await expect(page.locator('[data-part="role"]')).toHaveText("Lead of the workspace");
    await expect(page.locator(".instance-tabs")).toHaveCount(0);
    await expect(page.locator('[data-part="documents"] [data-document]')).toHaveCount(2);
    expect(errors).toEqual([]);
  });
});

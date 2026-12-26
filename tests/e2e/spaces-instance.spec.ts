// The page of one instance, in Alta OS's own page. On the demo server: what waits from it, what it wrote by kind, its
// threads with the other agents; the page opened alone (no server: the UI library's demo) shows the instance's settings.
import { expect, test, type Page } from "@playwright/test";
import { SERVERS } from "./fixtures";

const errorsOf = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error" && !/the server responded with a status of 4\d\d/.test(m.text())) errors.push(m.text()); });
  return errors;
};
const demo = (hash: string) => `${SERVERS.demo.base}/?t=${SERVERS.demo.token}#${hash}`;

test.describe("on the demo machine", () => {
  test("the page of an instance: what waits from it, what it wrote by kind, its threads", async ({ page }) => {
    const errors = errorsOf(page);
    await page.goto(demo("spaces/bakery/agents/marketing-machine"));
    await expect(page.locator('[data-part="role"]')).toHaveText("Member of the workspace");
    await expect(page.locator('[data-part="agents"]')).toHaveText("Agents: Iris");
    const waits = page.locator('[data-part="waits"] [data-decision]');
    await expect(waits).toHaveCount(2);
    await expect(waits.nth(0).locator("a")).toHaveAttribute("href", `#spaces/bakery/decisions/${encodeURIComponent("step:wk51-bakery-seo:choose")}`);
    const docs = page.locator('[data-part="documents"]');
    await expect(docs.locator('[data-kind="marketing-machine.article"] .instance-kind')).toHaveText("Article");
    await expect(docs.locator('[data-document="d-20261214-k3p9qa"] a')).toHaveAttribute("href", "#spaces/bakery/knowledge/d-20261214-k3p9qa");
    const threads = page.locator('[data-part="threads"] [data-thread]');
    await expect(threads).toHaveCount(2);
    await expect(threads.nth(0)).toHaveAttribute("data-thread", "th-p7w2n5c8r4ze");
    // The threads are told here, and nowhere else: no page of their own to open.
    await expect(page.locator('a[href*="/threads"]')).toHaveCount(0);

    await page.goto(demo("spaces/bakery/agents/team-lead"));
    await expect(page.locator('[data-part="role"]')).toHaveText("Lead of the workspace");
    await expect(page.locator('[data-part="waits"]')).toContainText("Nothing waits from this agent.");
    await expect(page.locator('[data-part="documents"] [data-document]')).toHaveCount(2);
    await expect(page.locator('[data-part="documents"] [data-kind]').first()).toHaveAttribute("data-kind", "team-lead.decision-note");

    await page.goto(demo("spaces/bakery/agents/nothing-here"));
    await expect(page.locator('[data-part="missing"]')).toHaveText("The workspace bakery has no instance of nothing-here.");
    expect(errors).toEqual([]);
  });

  test("the page opened alone: the example's instance with its title and its settings", async ({ page }) => {
    const errors = errorsOf(page);
    await page.goto(`${SERVERS.demo.base}/#spaces/bakery/agents/marketing-machine`);
    await expect(page.locator('[data-part="title"]')).not.toHaveText("marketing-machine");
    await expect(page.locator('[data-part="settings"] [data-setting]').first()).toBeVisible();
    await expect(page.locator('[data-part="threads"] [data-thread]')).toHaveCount(2);
    expect(errors).toEqual([]);
  });
});

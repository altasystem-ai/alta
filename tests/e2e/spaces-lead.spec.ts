// The machine's main agent leads "This machine" (RFC 0032), on the demo server: the card of the space names it as its
// lead with its directing off; the tab Team shows it first, with the way to turn its directing on; the catalog of the
// space offers the lead's chart as the main agent's directing, with what it gives and takes back. In English and French.
import { expect, test, type Page } from "@playwright/test";
import { SERVERS } from "./fixtures";

const errorsOf = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error" && !/the server responded with a status of 4\d\d/.test(m.text())) errors.push(m.text()); });
  return errors;
};
const card = (page: Page, id: string) => page.locator(`.spaces-list > li[data-space="${id}"]`);

test("This machine: the main agent is its lead, its directing off, turned on from the catalog of the workspace", async ({ page }) => {
  const errors = errorsOf(page);
  await page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}#spaces`);
  const lead = card(page, "default").locator('[data-part="lead"]');
  await expect(lead).toContainText("Main agent");
  await expect(lead).toContainText("main agent of this machine");
  await expect(lead).toContainText("directing off");
  await expect(lead.locator("[data-main]")).toHaveAttribute("data-main", "off");
  // The bakery keeps its own director.
  await expect(card(page, "bakery").locator('[data-part="lead"]')).toContainText("Ada");

  // The tab Team: the main agent first, directing off, and the way to turn it on.
  await card(page, "default").locator(".spaces-card-title a").click();
  await expect(page).toHaveURL(/#spaces\/default(\/team)?$/);
  await expect(page.locator(".space-head [data-part=lead]")).toContainText("Main agent");
  const main = page.locator('[data-part="main-lead"]');
  await expect(main).toHaveAttribute("data-directing", "off");
  await expect(main.locator(".space-member-role")).toHaveText("Lead");
  await expect(main.locator('[data-part="directing"]')).toContainText("Directing: off.");
  await main.locator('[data-part="directing-on"]').click();
  await expect(page).toHaveURL(/#spaces\/default\/add$/);
  // The catalog of the workspace: no "add a lead first"; the lead's chart is the main agent's directing.
  await expect(page.locator('[data-part="lead-first"]')).toHaveCount(0);
  const tl = page.locator('.space-add-list > li[data-chart="team-lead"]');
  await expect(tl.locator('[data-part="role"]')).toHaveText("Directing of the main agent");
  await expect(tl.locator('[data-part="main-note"]')).toContainText("no other agent is created");
  // A member needs no other lead here.
  await expect(page.locator('.space-add-list > li[data-chart="marketing-machine"] [data-part="not"][data-why="RoleMissing"]')).toHaveCount(0);

  // In French.
  await page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}#spaces`);
  await page.locator(".lang button", { hasText: "FR" }).click();
  await expect(card(page, "default").locator('[data-part="lead"]')).toContainText("agent principal de cette machine · direction désactivée");
  await card(page, "default").locator(".spaces-card-title a").click();
  await expect(page.locator('[data-part="main-lead"] [data-part="directing-on"]')).toContainText("Activer la direction");
  await page.locator('[data-part="main-lead"] [data-part="directing-on"]').click();
  await expect(page.locator('.space-add-list > li[data-chart="team-lead"] [data-part="role"]')).toHaveText("Direction par l'agent principal");
  await page.locator(".lang button", { hasText: "EN" }).click();
  expect(errors).toEqual([]);
});

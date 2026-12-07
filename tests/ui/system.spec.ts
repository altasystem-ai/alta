// <alta-system-list> and <alta-system-drawer> in a browser (provisional: the System view over the demo source of
// ui-core). The tabs and their counts, the groups, a row that opens the one drawer, the links of the drawer, its action
// as an event, Escape that closes it and gives the focus back, the words with "vous", and the states without a server.
import { expect, test, type Page } from "@playwright/test";

const open = async (page: Page, q = "") => {
  await page.goto(`/?page=system&fonts=off${q}`);
  await expect(page.locator("html[data-ready]")).toHaveCount(1);
};
const list = (page: Page) => page.locator("alta-system-list");
const drawer = (page: Page) => page.locator("alta-system-drawer");
const row = (page: Page, key: string) => page.locator(`alta-system-list [data-part="row"][data-key="${key}"]`);
const groups = (page: Page) => page.locator('alta-system-list [data-part="group"]');

test("the tabs, the groups, a row that opens the drawer, its links and its action", async ({ page }) => {
  await open(page, "&theme=alta&scheme=light");
  await expect(list(page)).toHaveAttribute("data-state", "ready");
  await expect(page.getByRole("tab")).toHaveText(["Charts8", "Agents6", "Skills2", "Automations7", "Connections4", "Proofs5"]);
  await expect(page.getByRole("tab", { name: /Charts/ })).toHaveAttribute("aria-selected", "true");
  await expect(groups(page)).toHaveCount(3);
  await expect(page.locator('alta-system-list [data-part="group-title"]')).toHaveText(["To do · 2", "Installed · 4", "Available · 2"]);
  await expect(drawer(page)).toBeHidden();

  // The agents tab: the keeper to repair, its line "role · from <chart>".
  await page.getByRole("tab", { name: /Agents/ }).click();
  await expect(row(page, "agent:note-keeper/keeper")).toContainText("Sorts the notes · from Note keeper");
  await expect(row(page, "agent:note-keeper/keeper").locator('[data-part="row-word"]')).toHaveText("Needs a repair");

  // A click opens the one drawer; the focus goes to its heading.
  await row(page, "agent:note-keeper/keeper").click();
  await expect(drawer(page)).toBeVisible();
  await expect(drawer(page)).toHaveAttribute("data-kind", "agent");
  await expect(drawer(page).locator('[data-part="title"]')).toBeFocused();
  await expect(drawer(page).locator('[data-part="title"]')).toHaveText("keeper");
  await expect(row(page, "agent:note-keeper/keeper")).toHaveAttribute("aria-expanded", "true");

  // Its action is an event for the page: the step of the chart's install quest that waits.
  await drawer(page).locator('[data-part="action"]').click();
  await expect(page.locator('[data-test="said"]')).toHaveText(JSON.stringify({ chart: "note-keeper", do: "step", step: "part-agents" }));

  // "Comes from" opens the chart in the same drawer; its contents open an object again.
  await drawer(page).locator('[data-part="link"]', { hasText: "Note keeper" }).click();
  await expect(drawer(page)).toHaveAttribute("data-kind", "chart");
  await expect(drawer(page).locator('[data-part="eyebrow"]')).toHaveText("Agent · from the registry");
  await expect(drawer(page).locator('[data-section="contents"] [data-part="section-row"]')).toHaveCount(3);
  await drawer(page).locator('[data-section="contents"] [data-part="link"]', { hasText: "keeper is there" }).click();
  await expect(drawer(page)).toHaveAttribute("data-kind", "proof");
  await expect(drawer(page).locator('[data-part="action"]')).toHaveText("Repair");
  await expect(list(page)).toHaveAttribute("open", "proof:note-keeper/keeper-alive");

  // Escape closes it; the focus goes back to the row that opened it.
  await page.keyboard.press("Escape");
  await expect(drawer(page)).toBeHidden();
  await expect(list(page)).toHaveAttribute("data-drawer", "closed");
  await expect(row(page, "agent:note-keeper/keeper")).toBeFocused();
});

test("the arrows move between the tabs; an automation the runtime has not read stays unknown", async ({ page }) => {
  await open(page);
  await page.getByRole("tab", { name: /Charts/ }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("tab", { name: /Proofs/ })).toBeFocused();
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: /Automations/ })).toHaveAttribute("aria-selected", "true");
  await expect(row(page, "automation:core-agents/disk-cleanup").locator('[data-part="row-word"]')).toHaveText("Unknown");
  await expect(row(page, "automation:briefing/morning").locator('[data-part="row-word"]')).toHaveText("Off");
  await row(page, "automation:core-agents/disk-cleanup").click();
  await expect(drawer(page).locator('[data-part="note"]')).toHaveText("Not read yet: the runtime has not said.");
  await expect(drawer(page).locator('[data-part="action"]')).toHaveCount(0);
});

test("in French with vous: the words, an available chart and its plan", async ({ page }) => {
  await open(page, "&lang=fr&theme=alta&scheme=light&open=chart:google");
  await expect(page.locator('alta-system-list [data-part="group-title"]').first()).toHaveText("À faire · 2");
  await expect(drawer(page).locator('[data-part="condition"]')).toHaveText("Pas installé.");
  await expect(drawer(page).locator('[data-part="action-note"]')).toHaveText("Rien ne démarre sans votre accord.");
  await drawer(page).locator('[data-part="action"]').click();
  await expect(page.locator('[data-test="said"]')).toHaveText(JSON.stringify({ chart: "google", do: "install" }));
  await drawer(page).locator('[data-part="close"]').click();
  await expect(drawer(page)).toBeHidden();
});

test("without a server: the error and its retry; a bare machine: only what is available", async ({ page }) => {
  await open(page, "&fail&lang=fr");
  await expect(list(page)).toHaveAttribute("data-state", "error");
  await expect(page.locator('alta-system-list [data-part="error"]')).toHaveText("Le serveur n'a pas répondu. Réessayez dans un instant.");
  await open(page, "&empty");
  await expect(page.locator('alta-system-list [data-part="group-title"]')).toHaveText(["Available · 2"]);
  await page.getByRole("tab", { name: /Agents/ }).click();
  await expect(page.locator('alta-system-list [data-part="empty"]')).toHaveText("Nothing here yet.");
});

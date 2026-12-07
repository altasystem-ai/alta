// <alta-system-list> and <alta-system-drawer> in a browser (provisional: the System view over the demo source of
// ui-core, alta.system/1 of RFC 0004). The tabs and their counts, the groups ("outside any chart" on a company's page,
// not in a game), a row's two states in words, the one drawer with its two axes, its links, its action as an event, the
// last repair, Escape that closes it and gives the focus back, the words with "vous", and the states without a server.
import { expect, test, type Page } from "@playwright/test";

const open = async (page: Page, q = "") => {
  await page.goto(`/?page=system&fonts=off${q}`);
  await expect(page.locator("html[data-ready]")).toHaveCount(1);
};
const list = (page: Page) => page.locator("alta-system-list");
const drawer = (page: Page) => page.locator("alta-system-drawer");
const row = (page: Page, key: string) => page.locator(`alta-system-list [data-part="row"][data-key="${key}"]`);
const KEEPER = "mac-mini/note-keeper/agent/keeper";
const groups = (page: Page) => page.locator('alta-system-list [data-part="group"]');

test("the tabs, the groups, a row that opens the drawer, its links and its action", async ({ page }) => {
  await open(page, "&theme=alta&scheme=light");
  await expect(list(page)).toHaveAttribute("data-state", "ready");
  await expect(page.getByRole("tab")).toHaveText(["Charts8", "Agents7", "Skills2", "Automations7", "Connections4", "Proofs5"]);
  await expect(page.getByRole("tab", { name: /Charts/ })).toHaveAttribute("aria-selected", "true");
  await expect(groups(page)).toHaveCount(3);
  await expect(page.locator('alta-system-list [data-part="group-title"]')).toHaveText(["To do · 2", "Installed · 4", "Available · 2"]);
  await expect(drawer(page)).toBeHidden();

  // The agents tab: the keeper to repair, its line "role · from <chart>".
  await page.getByRole("tab", { name: /Agents/ }).click();
  await expect(row(page, KEEPER)).toContainText("Sorts the notes · from Note keeper");
  await expect(row(page, KEEPER).locator('[data-part="row-word"]')).toHaveText("Different · Missing");
  await expect(page.locator('alta-system-list [data-part="group-title"]')).toHaveText(["To do · 1", "Installed · 5", "Outside any chart · 1"]);

  // A click opens the one drawer; the focus goes to its heading.
  await row(page, KEEPER).click();
  await expect(drawer(page)).toBeVisible();
  await expect(drawer(page)).toHaveAttribute("data-kind", "agent");
  await expect(drawer(page).locator('[data-part="title"]')).toBeFocused();
  await expect(drawer(page).locator('[data-part="title"]')).toHaveText("keeper");
  await expect(drawer(page).locator('[data-part="axis-word"]')).toHaveText(["Different", "Missing"]);
  await expect(drawer(page).locator('[data-part="why-words"]')).toHaveText("It is not in the runtime any more.");
  await expect(row(page, KEEPER)).toHaveAttribute("aria-expanded", "true");

  // Its action is an event for the page: the step of the chart's install quest that waits.
  await drawer(page).locator('[data-part="action"]').click();
  await expect(page.locator('[data-test="said"]')).toHaveText(JSON.stringify({ chart: "note-keeper", do: "step", step: "part-agents" }));

  // "Comes from" opens the chart in the same drawer; its contents open an object again.
  await drawer(page).locator('[data-part="link"]', { hasText: "Note keeper" }).click();
  await expect(drawer(page)).toHaveAttribute("data-kind", "chart");
  await expect(drawer(page).locator('[data-part="eyebrow"]')).toHaveText("Agent · from the registry");
  await expect(drawer(page).locator('[data-section="contents"] [data-part="section-row"]')).toHaveCount(3);
  await expect(drawer(page).locator('[data-section="todo"] [data-part="section-row"]')).toHaveText(["StepRecreate the keeper agent"]);
  await drawer(page).locator('[data-section="contents"] [data-part="link"]', { hasText: "keeper is there" }).click();
  await expect(drawer(page)).toHaveAttribute("data-kind", "proof");
  await expect(drawer(page).locator('[data-part="axis-word"]')).toHaveText(["Broken"]);
  await expect(drawer(page).locator('[data-part="why-message"]')).toHaveText("agent keeper: not found");
  await expect(drawer(page).locator('[data-section="repaired"] [data-part="row-value"]')).toHaveText("recreate-keeper: waits for a yes");
  await expect(list(page)).toHaveAttribute("open", "mac-mini/note-keeper/proof/alive/keeper");

  // Escape closes it; the focus goes back to the row that opened it.
  await page.keyboard.press("Escape");
  await expect(drawer(page)).toBeHidden();
  await expect(list(page)).toHaveAttribute("data-drawer", "closed");
  await expect(row(page, KEEPER)).toBeFocused();
});

test("the arrows move between the tabs; what the runtime has not read stays unknown; a game leaves out what is outside", async ({ page }) => {
  await open(page);
  await page.getByRole("tab", { name: /Charts/ }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("tab", { name: /Proofs/ })).toBeFocused();
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: /Automations/ })).toHaveAttribute("aria-selected", "true");
  const cleanup = row(page, "mac-mini/core-agents/automation/disk-cleanup");
  await expect(cleanup.locator('[data-part="row-word"]')).toHaveText("Not read yet · Not read yet");
  await cleanup.click();
  await expect(drawer(page).locator('[data-part="why-words"]')).toHaveText("The runtime did not say.");
  await expect(drawer(page).locator('[data-part="action"]')).toHaveCount(0);

  // Outside any chart: no state, a note, never an action.
  await page.getByRole("tab", { name: /Agents/ }).click();
  await row(page, "outside/agent/scratch").click();
  await expect(drawer(page).locator('[data-part="note"]')).toContainText("without coming from a chart");
  await expect(drawer(page).locator('[data-part="axes"]')).toHaveCount(0);

  await open(page, "&game&tab=agent");
  await expect(page.getByRole("tab", { name: /Agents/ })).toHaveText("Agents6");
  await expect(row(page, "outside/agent/scratch")).toHaveCount(0);
});

test("a repair the guard did by itself (auto) is shown with its result", async ({ page }) => {
  await open(page, "&tab=proof&open=mac-mini/alta-os/proof/alive/need-ollama");
  await expect(drawer(page).locator('[data-part="axis-word"]')).toHaveText(["Works"]);
  await expect(drawer(page).locator('[data-section="repaired"] [data-part="row-value"]')).toHaveText("restart-ollama: it works again");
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

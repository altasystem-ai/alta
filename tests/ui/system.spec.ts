// <alta-system-list> and <alta-system-drawer> in a browser, over the demo source of ui-core: the standard's example
// alta.system/1 (a morning brief whose chat channel lost its sign-in). The tabs and their counts, the groups ("outside
// any chart" on a company's page, not in a game), a row's two states in words, the one drawer with its two axes, why,
// its links, its action as an event, Escape that closes it and gives the focus back, what is not read yet, the words
// with "vous", and the states without a server.
import { expect, test, type Page } from "@playwright/test";

const open = async (page: Page, q = "") => {
  await page.goto(`/?page=system&fonts=off${q}`);
  await expect(page.locator("html[data-ready]")).toHaveCount(1);
};
const list = (page: Page) => page.locator("alta-system-list");
const drawer = (page: Page) => page.locator("alta-system-drawer");
const K = (kind: string, id: string) => `mac-mini/morning-brief/${kind}/${id}`;
const row = (page: Page, key: string) => page.locator(`alta-system-list [data-part="row"][data-key="${key}"]`);
const titles = (page: Page) => page.locator('alta-system-list [data-part="group-title"]');

test("the tabs, the groups, a row that opens the drawer, its links and its action", async ({ page }) => {
  await open(page, "&theme=alta&scheme=light");
  await expect(list(page)).toHaveAttribute("data-state", "ready");
  await expect(page.getByRole("tab")).toHaveText(["Charts3", "Agents2", "Skills0", "Automations1", "Connections2", "Proofs5"]);
  await expect(titles(page)).toHaveText(["To do · 1", "Available · 2"]);
  await expect(drawer(page)).toBeHidden();

  // The connections tab: the channel to sign in again, its line "from <chart>", its two states.
  await page.getByRole("tab", { name: /Connections/ }).click();
  // The chosen tab stays readable under the pointer: its word is not the colour of its box.
  const chosen = page.getByRole("tab", { name: /Connections/ });
  const [ink, box] = await chosen.evaluate(b => [getComputedStyle(b).color, getComputedStyle(b).backgroundColor]);
  expect(ink).not.toBe(box);
  const channel = row(page, K("connection", "channel"));
  await expect(channel).toContainText("from Morning brief");
  await expect(channel.locator('[data-part="row-word"]')).toHaveText("In sync · Broken");

  // A click opens the one drawer; the focus goes to its heading.
  await channel.click();
  await expect(drawer(page)).toBeVisible();
  await expect(drawer(page)).toHaveAttribute("data-kind", "connection");
  await expect(drawer(page).locator('[data-part="title"]')).toBeFocused();
  await expect(drawer(page).locator('[data-part="title"]')).toHaveText("Its chat channel");
  await expect(drawer(page).locator('[data-part="axis-word"]')).toHaveText(["In sync", "Broken"]);
  await expect(drawer(page).locator('[data-part="why-words"]')).toHaveText("A sign-in is missing.");
  await expect(drawer(page).locator('[data-part="why-message"]')).toHaveText("token refused");
  await expect(channel).toHaveAttribute("aria-expanded", "true");

  // Its action is an event for the page: the step that waits.
  await drawer(page).locator('[data-part="action"]').click();
  await expect(page.locator('[data-test="said"]')).toHaveText(JSON.stringify({ chart: "morning-brief", do: "step", step: "signin-need-telegram" }));

  // "Comes from" opens the chart in the same drawer; its contents open an object again.
  await drawer(page).locator('[data-part="link"]', { hasText: "Morning brief" }).click();
  await expect(drawer(page)).toHaveAttribute("data-kind", "chart");
  await expect(drawer(page).locator('[data-part="eyebrow"]')).toHaveText("Module · from Alta");
  await expect(drawer(page).locator('[data-section="contents"] [data-part="section-row"]')).toHaveCount(9);
  await expect(drawer(page).locator('[data-section="todo"] [data-part="row-value"]')).toHaveText(["Reconnect Telegram", "Turn the morning brief back on"]);
  await drawer(page).locator('[data-section="contents"] [data-part="link"]', { hasText: "The brief ran in the last 26 h" }).click();
  await expect(drawer(page)).toHaveAttribute("data-kind", "proof");
  await expect(drawer(page).locator('[data-part="axis-word"]')).toHaveText(["Works"]);
  await expect(list(page)).toHaveAttribute("open", K("proof", "alive/ran"));

  // Escape closes it; the focus goes back to the row that opened it.
  await page.keyboard.press("Escape");
  await expect(drawer(page)).toBeHidden();
  await expect(list(page)).toHaveAttribute("data-drawer", "closed");
  await expect(channel).toBeFocused();
});

test("the arrows move between the tabs; what the runtime has not read yet says so; a game leaves out what is outside", async ({ page }) => {
  await open(page);
  await page.getByRole("tab", { name: /Charts/ }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("tab", { name: /Proofs/ })).toBeFocused();
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: /Automations/ })).toHaveAttribute("aria-selected", "true");
  const brief = row(page, K("automation", "morning-brief"));
  // Neither axis read: said once.
  await expect(brief.locator('[data-part="row-word"]')).toHaveText("Not read yet");
  await brief.click();
  await expect(drawer(page).locator('[data-part="why-words"]')).toHaveText("The runtime did not say.");
  await expect(drawer(page).locator('[data-part="action"]')).toHaveCount(0);

  // Outside any chart: no state, a note, never an action.
  await page.getByRole("tab", { name: /Agents/ }).click();
  await row(page, "outside/agent/helper").click();
  await expect(drawer(page).locator('[data-part="note"]')).toContainText("without coming from a chart");
  await expect(drawer(page).locator('[data-part="axes"]')).toHaveCount(0);

  await open(page, "&game&tab=agent");
  await expect(page.getByRole("tab", { name: /Agents/ })).toHaveText("Agents1");
  await expect(row(page, "outside/agent/helper")).toHaveCount(0);
});

test("an install under way says so", async ({ page }) => {
  await open(page, "&tab=agent");
  await page.evaluate(() => {
    const el = document.querySelector("alta-system-list") as HTMLElement & { view: { items: { key: string; health?: string; sync?: string }[] } };
    const v = structuredClone(el.view);
    Object.assign(v.items.find(i => i.key === "mac-mini/morning-brief/agent/brief")!, { health: "progressing", sync: "synced" });
    el.view = v;
  });
  await expect(row(page, K("agent", "brief")).locator('[data-part="row-word"]')).toHaveText("In sync · In progress");
});

test("once observed: the automation turned off in the runtime is different, with what was wanted and seen", async ({ page }) => {
  await open(page, `&observed&tab=automation&open=${K("automation", "morning-brief")}`);
  await expect(drawer(page).locator('[data-part="axis-word"]')).toHaveText(["Different", "Works"]);
  await expect(drawer(page).locator('[data-part="why-words"]')).toHaveText("It was changed outside its chart.");
  // Asked, seen, last run.
  await expect(drawer(page).locator('[data-section="details"] [data-part="row-value"]')).toHaveText(["on", "off", /went well/]);
});

test("in French with vous: the words, an available chart, the agents it would bring, and its plan", async ({ page }) => {
  await open(page, "&lang=fr&theme=alta&scheme=light&open=chart:google");
  await expect(drawer(page).locator('[data-section="contents"] [data-part="row-value"]')).toHaveText(["Lecteur de mails · Trie les mails et dit ce qui attend une réponse"]);
  await expect(titles(page).first()).toHaveText("À faire · 1");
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
  await expect(titles(page)).toHaveText(["Available · 2"]);
  await page.getByRole("tab", { name: /Agents/ }).click();
  await expect(page.locator('alta-system-list [data-part="empty"]')).toHaveText("Nothing here yet.");
});

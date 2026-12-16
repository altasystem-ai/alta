// <alta-connection-list> in a browser, over the demo source of ui-core: the demo machine's alta.system/1 as it is
// (Maya's Mac: Telegram set at setup and used to talk, the local inbox, WhatsApp, Slack and Discord available, Google mail and calendar
// set by hand, three accounts). What each direction means, the groups, a row's directions (used: solid, possible:
// dashed), its state in the standard's words, who set it up and who uses it, the one action that exists (a todo's
// step, a connector's page, the drawer that adds it) as an event, "Soon" for what is announced, French, and the states
// without a server.
import { expect, test, type Page } from "@playwright/test";

const open = async (page: Page, q = "") => {
  await page.goto(`/?page=connections&fonts=off${q}`);
  await expect(page.locator("html[data-ready]")).toHaveCount(1);
};
const list = (page: Page) => page.locator("alta-connection-list");
const row = (page: Page, id: string) => page.locator(`alta-connection-list [data-part="row"][data-id="${id}"]`);
const said = (page: Page) => page.locator('[data-test="said"]');

test("the channels: the legend, connected then available, the directions, the state, the origin, the users", async ({ page }) => {
  await open(page, "&theme=alta&scheme=dark");
  await expect(list(page)).toHaveAttribute("data-state", "ready");
  await expect(list(page)).toHaveAttribute("data-kind", "channel");
  await expect(page.locator('[data-part="legend-dir"]')).toHaveText(["Talk", "Read"]);
  await expect(page.locator('[data-part="group-title"]')).toHaveText(["Connected · 1", "Available · 4"]);

  const tg = row(page, "provider/telegram");
  await expect(tg).toHaveAttribute("data-group", "connected");
  await expect(tg.locator('[data-part="row-name"]')).toHaveText("Telegram");
  await expect(tg.locator('[data-part="dir"]')).toHaveText(["Talk", "Read"]);
  await expect(tg.locator('[data-part="dir"][data-dir="talk"]')).toHaveAttribute("data-used", "");
  await expect(tg.locator('[data-part="dir"][data-dir="read"]')).not.toHaveAttribute("data-used", "");
  await expect(tg.locator('[data-part="dir"][data-dir="read"]')).toHaveAttribute("title", "Read: possible, not used on this machine");
  await expect(tg.locator('[data-part="state-word"]')).toHaveText("Works");
  // Who uses it is folded into a count; the button unfolds who set it up and the list.
  const who = tg.getByRole("button", { name: "Used by 3" });
  await expect(who).toHaveAttribute("aria-expanded", "false");
  await expect(tg.locator('[data-part="more"]')).toHaveCount(0);
  await who.click();
  await expect(who).toHaveAttribute("aria-expanded", "true");
  await expect(tg.locator('[data-part="from"]')).toHaveText("Set at setup");
  await expect(tg.locator('[data-part="user"]')).toHaveText(["The core agents", "Alta OS", "Briefs"]);
  await who.click();
  await expect(tg.locator('[data-part="more"]')).toHaveCount(0);
  // A provider of the table has no action yet: nothing dead is drawn.
  await expect(tg.locator('[data-part="row-action"]')).toHaveCount(0);

  await expect(row(page, "provider/inbox").locator('[data-part="state-word"]')).toHaveText("Not connected");
  const slack = row(page, "provider/slack");
  await expect(slack).toHaveAttribute("data-status", "available");
  await expect(slack.locator('[data-part="dir"]')).toHaveText(["Talk", "Read"]);
  await expect(slack.locator('[data-part="row-action"]')).toHaveCount(0);
});

test("the sources: a connector's page and the drawer that adds one, as events", async ({ page }) => {
  await open(page, "&kind=source");
  await expect(page.locator('[data-part="legend-dir"]')).toHaveText(["Read", "Send"]);
  const google = row(page, "chart/google");
  await google.getByRole("button", { name: "Not used yet" }).click();
  await expect(google.locator('[data-part="from"]')).toHaveText("Set by hand");
  await expect(google.locator('[data-part="used"]')).toHaveCount(0);
  await google.getByRole("button", { name: "Manage: Google mail and calendar" }).click();
  await expect(said(page)).toHaveText(JSON.stringify({ id: "chart/google", do: "open", chart: "google" }));
  // The iPad can only send: a single pill.
  await expect(row(page, "chart/ipad").locator('[data-part="dir"]')).toHaveText(["Send"]);
  await row(page, "chart/remarkable").getByRole("button", { name: /^Connect/ }).click();
  await expect(said(page)).toHaveText(JSON.stringify({ id: "chart/remarkable", do: "add", chart: "remarkable" }));
});

test("the accounts: no direction, brought by a chart; a todo about a connection gives its step", async ({ page }) => {
  await open(page, "&kind=account");
  await expect(page.locator('[data-part="legend"]')).toHaveCount(0);
  await row(page, "provider/gemini").locator('[data-part="who"]').click();
  await expect(row(page, "provider/gemini").locator('[data-part="from"]')).toHaveText("Brought by The core agents");
  await expect(row(page, "provider/gemini").locator('[data-part="dir"]')).toHaveCount(0);

  await open(page, "&todo");
  const tg = row(page, "provider/telegram");
  await expect(tg.locator('[data-part="state-todo"]')).toHaveText("To do: Sign in to Telegram");
  await tg.getByRole("button", { name: "Resume: Telegram" }).click();
  await expect(said(page)).toHaveText(JSON.stringify({ id: "provider/telegram", do: "step", chart: "alta-os", step: "signin-need-telegram", space: "machine", connection: "provider/telegram" }));
});

test("in French, words that address nobody", async ({ page }) => {
  await open(page, "&lang=fr&kind=source");
  await expect(page.locator('[data-part="legend-dir"]')).toHaveText(["Lire", "Envoyer"]);
  await expect(page.locator('[data-part="group-title"]')).toHaveText(["Connectés · 2", "Disponibles · 4"]);
  await row(page, "chart/google").getByRole("button", { name: "Pas encore utilisé" }).click();
  await expect(row(page, "chart/google").locator('[data-part="from"]')).toHaveText("Réglé à la main");
  await expect(row(page, "chart/notion").locator('[data-part="tag"]')).toHaveText("Bientôt");
  await expect(list(page)).not.toContainText(/\b(tu|vous|ton|ta|tes|votre|vos)\b/i);
});

test("without a server, not read yet", async ({ page }) => {
  await open(page, "&fail");
  await expect(list(page)).toHaveAttribute("data-state", "error");
  await expect(page.getByRole("alert")).toHaveText("The server did not answer. Try again in a moment.");
  await open(page, "&unread");
  await expect(page.locator('alta-connection-list [data-part="unread"]')).toBeVisible();
});

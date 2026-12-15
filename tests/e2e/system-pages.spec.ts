// System's pages in Alta OS's own page, on the demo server (a machine set up: its document says `setup.done`): the
// menu (no Setup; what is used, then System with the count of todos, its five pages under it once open), the address
// with no page going to the spaces and Setup alone going to System's overview, the overview (its todo with the button
// that opens its step in Setup, the four cards, what runs and the way to every object), Channels, Sources and
// Accounts (their rows from the document's `connections`, a connector's "Connect" opening its drawer in Charts), and
// Machine (what the routes say: the system chart, the language switch, the guard, what the server may do).
import { expect, test, type Page } from "@playwright/test";
import { SERVERS } from "./fixtures";

const errorsOf = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error" && !/the server responded with a status of 4\d\d/.test(m.text())) errors.push(m.text()); });
  return errors;
};
const open = (page: Page, hash = "") => page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}${hash}`);
const nav = (page: Page) => page.locator("nav .nav-item");

test("the menu of a machine set up, the home, and Setup alone going to System", async ({ page }) => {
  const errors = errorsOf(page);
  await open(page);
  await expect(page).toHaveURL(/#spaces$/);
  // The spaces' entry keeps its own words (nav.spaces); the others, in this order, then System apart.
  await expect(nav(page)).toHaveCount(5);
  expect(await nav(page).evaluateAll(as => as.map(a => a.getAttribute("href")))).toEqual(["#spaces", "#charts", "#flows", "#apps", "#system"]);
  await expect(page.locator('a.nav-item[href="#setup"]')).toHaveCount(0);
  await expect(page.locator('.nav-count[href="#system"]')).toHaveText("1");
  await expect(page.locator('.nav-count[href="#system"]')).toHaveAttribute("aria-label", "1 thing to do");

  await page.evaluate(() => { location.hash = "#setup"; });
  await expect(page).toHaveURL(/#system$/);
  await expect(page.locator("#system h1")).toHaveText("This Mac's settings");
  await expect(page.locator(".nav-sub")).toHaveText(["Overview", "Channels", "Sources", "Accounts", "Machine"]);
  await expect(page.locator('.nav-sub[href="#system"]')).toHaveAttribute("aria-current", "page");
  await expect(page.locator('.nav-count[href="#system"]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("the overview: the todo opens its step, the cards open their pages, what runs opens every object", async ({ page }) => {
  const errors = errorsOf(page);
  await open(page, "#system");
  const todo = page.locator(".system-todo-row");
  await expect(todo).toHaveCount(1);
  await expect(todo.locator("b")).toHaveText("Link the tablet");
  await expect(todo.getByRole("link", { name: "Resume: Link the tablet" })).toHaveAttribute("href", "#setup/briefing/ready-1");
  await expect(page.locator(".system-card")).toHaveCount(4);
  await expect(page.locator('.system-card[data-kind="channel"]')).toContainText("Telegram · talk");
  await expect(page.locator('.system-card[data-kind="machine"]')).toContainText("Repairs: automatic");
  await expect(page.locator(".system-runs b")).toHaveText(/^\d+ agents · \d+ charts · \d+ objects$/);
  await page.getByRole("link", { name: "See everything, object by object" }).click();
  await expect(page).toHaveURL(/#system\/objects$/);
  await expect(page.locator("alta-system-list")).toHaveAttribute("data-state", "ready");
  // Every object is under the overview: it stays the current entry, the page itself is not.
  await expect(page.locator('.nav-sub[href="#system"]')).toHaveAttribute("aria-current", "true");
  await open(page, "#system");
  await page.locator('.system-card[data-kind="source"]').click();
  await expect(page).toHaveURL(/#system\/sources$/);
  expect(errors).toEqual([]);
});

test("channels, sources and accounts: the document's connections; a connector's Connect opens its drawer", async ({ page }) => {
  const errors = errorsOf(page);
  await open(page, "#system/channels");
  await expect(page.locator("#system h1")).toHaveText("Channels");
  const row = (id: string) => page.locator(`alta-connection-list [data-part="row"][data-id="${id}"]`);
  await expect(row("provider/telegram").locator('[data-part="state-word"]')).toHaveText("Works");
  await expect(row("chart/slack").locator('[data-part="tag"]')).toHaveText("Soon");

  await page.locator('.nav-sub[href="#system/sources"]').click();
  await expect(page.locator("#system h1")).toHaveText("Sources and devices");
  await expect(row("chart/google").locator('[data-part="from"]')).toHaveText("Set by hand");
  await row("chart/remarkable").getByRole("button", { name: "Connect: reMarkable" }).click();
  await expect(page).toHaveURL(/#charts\/remarkable\/add$/);

  await open(page, "#system/accounts");
  await expect(page.locator("#system h1")).toHaveText("Accounts");
  await expect(row("provider/claude").locator('[data-part="used"]')).toContainText("Used by");
  await expect(page.locator('alta-connection-list [data-part="dir"]')).toHaveCount(0);

  // French: the same pages, words that address nobody.
  await page.getByRole("button", { name: "FR" }).click();
  await expect(page.locator("#system h1")).toHaveText("Comptes");
  await expect(page.locator('alta-connection-list [data-part="group-title"]').first()).toHaveText(/^Connectés · \d+$/);
  // A connection with no page of its own yet: its row alone, the way back.
  await open(page, "#system/channels/provider/telegram");
  await expect(page.locator('alta-connection-list [data-part="row"]')).toHaveCount(1);
  await expect(page.locator(".system-back a")).toHaveAttribute("href", "#system/channels");
  expect(errors).toEqual([]);
});

test("machine: the system chart, the language switch, the guard, what the server may do, the first install", async ({ page }) => {
  const errors = errorsOf(page);
  await open(page, "#system/machine");
  await expect(page.locator("#system h1")).toHaveText("This Mac");
  await expect(page.locator(".system-kv-row", { hasText: "System chart" })).toContainText("Works");
  await expect(page.locator(".system-kv-row", { hasText: "Repairs" })).toContainText("Automatic when nobody is needed");
  await expect(page.locator(".system-kv-row", { hasText: "Install and change charts" })).toContainText(/Yes|No/);
  await expect(page.locator(".system-runs")).toContainText("Finished on");
  await expect(page.getByRole("link", { name: "See the steps" })).toHaveAttribute("href", "#setup/alta-os");
  await page.getByRole("button", { name: "Show the pages in French" }).click();
  await expect(page.locator("#system h1")).toHaveText("Ce Mac");
  await expect(page.locator(".nav-sub")).toHaveText(["Vue d'ensemble", "Canaux", "Sources", "Comptes", "Machine"]);
  expect(errors).toEqual([]);
});

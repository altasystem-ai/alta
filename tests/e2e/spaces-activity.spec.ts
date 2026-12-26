// The tab Activity of a space and the cap of messages in Settings › This Mac, in Alta OS's own page, on the demo server:
// one day of the example space (its words, the messages against the caps, each agent of the team with its work and
// threads, the runs and decisions of its chart, the latest events with their catalog's titles), another day empty,
// and the cap shown but not writable in the demo.
import { expect, test, type Page } from "@playwright/test";
import { SERVERS } from "./fixtures";

const errorsOf = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error" && !/the server responded with a status of 4\d\d/.test(m.text())) errors.push(m.text()); });
  return errors;
};
const demo = (hash: string) => `${SERVERS.demo.base}/?t=${SERVERS.demo.token}#${hash}`;

test("one day of the space: what each agent did, against its cap", async ({ page }) => {
  const errors = errorsOf(page);
  await page.goto(demo("spaces/bakery/activity"));
  const tab = page.locator('[data-part="activity"]');
  await expect(tab).toHaveAttribute("data-day", "2026-12-14");
  await expect(page.locator('[data-part="words"]')).toHaveText("9 messages to 6 agents.");
  await expect(page.locator('[data-part="used"]')).toContainText("9 of 1000 for the workspace");
  const rows = page.locator('[data-part="agents"] tbody tr');
  await expect(rows).toHaveCount(7);
  const marketer = page.locator('tr[data-agent="marketing-machine/marketer"]');
  await expect(marketer.locator('[data-part="messages"]')).toHaveText("2 of 200");
  await expect(marketer).toContainText("given: 1 · done: 1");
  await expect(marketer).toContainText("opened: 1 · turns: 2");
  await expect(page.locator('tr[data-agent="marketing-machine/designer"]')).toContainText("Nothing that day");
  await expect(page.locator('[data-part="charts"] tr[data-chart="marketing-machine"]')).toContainText("started: 3 · done: 3");
  await expect(page.locator('[data-part="recent"] li').first()).toContainText("An agent answered in a thread");
  // The previous day: nothing kept in the demo, the team still listed.
  await page.locator('[data-part="previous"]').click();
  await expect(tab).toHaveAttribute("data-day", "2026-12-13");
  await expect(page.locator('[data-part="words"]')).toHaveText("No message to an agent.");
  await expect(page.locator('[data-part="no-events"]')).toBeVisible();
  expect(errors).toEqual([]);
});

test("in French, addressing nobody", async ({ page }) => {
  await page.goto(demo("spaces/bakery/activity"));
  await page.evaluate(() => sessionStorage.setItem("alta-os.lang", "fr"));
  await page.reload();
  await expect(page.locator('[data-part="words"]')).toHaveText("9 messages à 6 agents.");
  await expect(page.locator('tr[data-agent="marketing-machine/marketer"]')).toContainText("reçus : 1 · faits : 1");
});

test("the cap in Settings › This Mac: read from the server, a write refused by the demo server in its words", async ({ page }) => {
  const errors = errorsOf(page);
  await page.goto(demo("system/machine"));
  const cap = page.locator('[data-part="activity-cap"]');
  await expect(cap.locator('[data-part="perAgent"]')).toHaveValue("200");
  await expect(cap.locator('[data-part="perSpace"]')).toHaveValue("1000");
  await expect(cap.locator('[data-part="save"]')).toBeDisabled();
  await cap.locator('[data-part="perAgent"]').fill("50");
  await cap.locator('[data-part="save"]').click();
  await expect(cap.locator('[data-part="refused"]')).toContainText("turned off");
  expect(errors).toEqual([]);
});

test("a cap that cannot be read says so, and is read again on a press", async ({ page }) => {
  let down = true;
  await page.route("**/api/activity/cap", r => (down ? r.fulfill({ status: 500, json: { error: "server error" } }) : r.fallback()));
  await page.goto(demo("system/machine"));
  const cap = page.locator('[data-part="activity-cap"]');
  await expect(cap.locator('[data-part="failed"]')).toHaveText("The cap could not be read: server error.");
  down = false;
  await cap.getByRole("button", { name: "Try again" }).click();
  await expect(cap.locator('[data-part="perAgent"]')).toHaveValue("200");
  await expect(cap.locator('[data-part="failed"]')).toHaveCount(0);
});

// The automations in Alta OS's own page, on the demo server: the list of the example space's eight automations in
// three groups, the filters, the days of a week with every time each one runs, one automation with its instruction
// and its runs, a project's tab, and what the demo server answers to a change (it changes nothing). Then the same
// pages without a token (the demo's own source), where what is done is played in memory: a new automation in a
// project, paused, run, changed and removed. In English and in French. Nothing is run anywhere.
import { expect, test, type Page } from "@playwright/test";
import { SERVERS } from "./fixtures";

const errorsOf = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));
  // The demo server's answer to a change is a 403 the page says in words: the browser logs it too.
  page.on("console", m => { if (m.type() === "error" && !/403/.test(m.text())) errors.push(m.text()); });
  return errors;
};
/** The page on the example space (the workspace shown is the one last opened), then at `hash`. */
const at = async (page: Page, query: string, hash: string) => {
  await page.goto(`${SERVERS.demo.base}/?${query}#spaces/bakery`);
  await expect(page.locator('[data-part="nav-projects"] a[data-project]')).toHaveCount(2);
  await page.evaluate(h => { location.hash = h; }, hash);
};
const LINKS = "YWx0YS1saW5rcw", BRIEF = "bW9ybmluZy1icmllZg";

test.describe("the automations of the example space, as the server answers them", () => {
  test("the list in three groups, the filters, one automation, the week, a project's tab", async ({ page }) => {
    const errors = errorsOf(page);
    await at(page, `t=${SERVERS.demo.token}`, "automations");
    const list = page.locator('#automations[data-view="list"]');
    await expect(list.locator("h1")).toHaveText("Automations");
    await expect(list.locator("[data-automation]")).toHaveCount(8);
    await expect(list.locator('[data-group="look"] [data-automation]')).toHaveCount(1);
    await expect(list.locator('[data-group="look"]')).toContainText("Yesterday's sales");
    await expect(list.locator('[data-group="look"]')).toContainText("Failed");
    await expect(list.locator('[data-group="on"] [data-automation]')).toHaveCount(6);
    await expect(list.locator('[data-group="off"]')).toContainText("Week in review");
    await expect(list.locator(`[data-automation="${BRIEF}"]`)).toContainText("team-lead");
    await expect(list.locator(`[data-automation="${LINKS}"]`)).toContainText("Monday at 6:00 AM");
    // The menu counts the one whose last run failed.
    await expect(page.locator('a.nav-item[href="#automations"] + .nav-count')).toHaveText("1");

    // The filters: one agent, one project.
    await list.locator('[data-part="agents"] button', { hasText: "Iris" }).click();
    await expect(list.locator("[data-automation]")).toHaveCount(2);
    await list.locator('[data-part="agents"] button[data-agent="all"]').click();
    await list.locator('[data-part="projects"]').selectOption("site");
    await expect(list.locator("[data-automation]")).toHaveCount(2);
    await list.locator('[data-part="projects"]').selectOption("");

    // The demo server changes nothing: the switch says so and stays as it was.
    await list.locator(`[data-automation="${LINKS}"] [data-part="switch"]`).click();
    await expect(list.locator('[data-part="refused"]')).toContainText("changes no automation");
    await expect(list.locator(`[data-automation="${LINKS}"] [data-part="switch"]`)).toHaveAttribute("aria-checked", "true");

    // One automation: its settings, its instruction, its runs; a chart's has no Change.
    await list.locator(`[data-automation="${LINKS}"] a`, { hasText: "Broken links" }).click();
    await expect(page).toHaveURL(new RegExp(`#automations/id/${LINKS}$`));
    const one = page.locator('#automations[data-view="one"]');
    await expect(one.locator("h1")).toHaveText("Broken links of the site");
    await expect(one.locator('[data-part="project"]')).toHaveText("Site");
    await expect(one.locator('[data-part="text"]')).toContainText("Go through every page of the site");
    await expect(one.locator('[data-part="runs"] li')).toHaveCount(7);
    await expect(one.locator('[data-part="runs"] li[data-status="failed"]')).toContainText("The site did not answer.");
    await expect(one.locator('[data-part="change"]')).toBeVisible();
    await page.evaluate(h => { location.hash = h; }, `automations/id/${BRIEF}`);
    await expect(one.locator("h1")).toHaveText("Morning brief");
    await expect(one.locator('[data-part="chart-note"]')).toContainText("team-lead");
    await expect(one.locator('[data-part="change"]')).toHaveCount(0);
    await expect(one.locator('[data-part="remove"]')).toHaveCount(0);

    // The week: seven days, today marked with the line of now, the hourly one folded into one card a day.
    await page.evaluate(() => { location.hash = "automations/week"; });
    const week = page.locator('#automations[data-view="week"]');
    await expect(week.locator(".week-day")).toHaveCount(7);
    await expect(week.locator('.week-day[data-today] [data-part="now"]')).toHaveCount(1);
    await expect(week.locator(".week-day").nth(1).locator(".week-cell[data-fold]")).toContainText("13 times");
    await expect(week.locator(".week-cell", { hasText: "Week in review" })).toHaveCount(0);
    const monday = await week.locator(".week-day").first().getAttribute("data-day");
    await week.locator('[data-part="week-next"]').click();
    await expect(week.locator(".week-day").first()).not.toHaveAttribute("data-day", monday!);
    await expect(week.locator(".week-day[data-today]")).toHaveCount(0);

    // A project's tab: its two automations.
    await page.evaluate(() => { location.hash = "spaces/bakery/projects/site/automations"; });
    const tab = page.locator('[data-part="automations"]');
    await expect(tab.locator("[data-automation].automations-row")).toHaveCount(2);
    await expect(page.locator('.project-tabs a[data-tab="automations"]')).toContainText("2");
    await expect(tab.locator('[data-part="new"]')).toHaveAttribute("href", "#automations/new?project=site");
    expect(errors).toEqual([]);
  });

  test("in French", async ({ page }) => {
    await at(page, `t=${SERVERS.demo.token}`, "automations");
    await page.locator(".lang button", { hasText: "FR" }).click();
    const list = page.locator('#automations[data-view="list"]');
    await expect(list.locator("h1")).toHaveText("Automatisations");
    await expect(list.locator('[data-group="look"] h2')).toContainText("À regarder");
    await expect(list.locator(`[data-automation="${LINKS}"]`)).toContainText("Lundi à 6:00");
    await expect(page.locator('a.nav-item[href="#automations"]')).toContainText("Automatisations");
  });
});

test.describe("the automations without a server", () => {
  test("a new automation in a project, paused, run, changed and removed, played in memory", async ({ page }) => {
    const errors = errorsOf(page);
    await at(page, "demo", "spaces/bakery/projects/site/automations");
    await page.locator('[data-part="automations"] [data-part="new"]').click();
    const form = page.locator('#automations[data-view="new"] [data-part="form"]');
    await form.locator('textarea[name="text"]').fill("Check that the prices of the site match the price list.");
    await form.locator('[data-part="kinds"] button[data-kind="weekly"]').click();
    await form.locator('[data-part="days"] button[data-day="3"]').click();
    await form.locator('input[name="time"]').fill("09:30");
    await expect(form.locator('[data-part="says"]')).toContainText("Monday and Wednesday at 9:30 AM");
    await expect(form.locator('select[name="project"]')).toHaveValue("site");
    await form.locator('[data-part="submit"]').click();

    const one = page.locator('#automations[data-view="one"]');
    await expect(one.locator("h1")).toHaveText("Check that the prices of the site match the price list.");
    await expect(one.locator('[data-part="project"]')).toHaveText("Site");
    await expect(one.locator('[data-part="no-runs"]')).toBeVisible();
    // Run now, then pause.
    await one.locator('[data-part="run"]').click();
    await expect(one.locator('[data-part="done"]')).toBeVisible();
    await expect(one.locator('[data-part="runs"] li')).toHaveCount(1);
    await one.locator('[data-part="switch"]').click();
    await expect(one.locator('[data-part="switch"]')).toHaveAttribute("aria-checked", "false");
    // Changed: a name of its own, every day.
    await one.locator('[data-part="change"]').click();
    const change = page.locator('#automations[data-view="change"] [data-part="form"]');
    await expect(change.locator('[data-part="kinds"] button[data-kind="weekly"]')).toHaveAttribute("aria-pressed", "true");
    await change.locator('input[name="title"]').fill("Prices of the site");
    await change.locator('[data-part="kinds"] button[data-kind="daily"]').click();
    await change.locator('[data-part="submit"]').click();
    await expect(one.locator("h1")).toHaveText("Prices of the site");
    await expect(one.locator(".automation-sub")).toContainText("Every day at 9:30 AM");
    // The project's tab has it; removed, it is gone.
    await page.evaluate(() => { location.hash = "spaces/bakery/projects/site/automations"; });
    await expect(page.locator('[data-part="automations"] .automations-row')).toHaveCount(3);
    await page.locator('[data-part="automations"] .automations-row a', { hasText: "Prices of the site" }).click();
    await one.locator('[data-part="remove"]').click();
    await one.locator('[data-part="remove-yes"]').click();
    await expect(page.locator('#automations[data-view="list"] [data-automation]')).toHaveCount(8);
    expect(errors).toEqual([]);
  });
});

test("one paused because the AI of the machine is too slow says so, in the list and on its page", async ({ page }) => {
  await page.route(/\/api\/automations(\?|\/)/, async route => {
    const res = await route.fetch(), j = await res.json();
    for (const a of j.automations ?? [j.automation]) if (a?.state === "off") Object.assign(a, { paused: "slow-ai", mine: false });
    await route.fulfill({ response: res, json: j });
  });
  await at(page, `t=${SERVERS.demo.token}`, "automations");
  const off = page.locator('[data-group="off"]');
  await expect(off.locator("p[data-part=paused]")).toContainText("the AI of this machine is too slow");
  await expect(off.locator(".automation-tag[data-part=paused]").first()).toHaveText("AI too slow");
  await off.locator(".automations-title a").first().click();
  await expect(page.locator("p[data-part=paused]")).toContainText("Paused by Alta");
  await page.unrouteAll({ behavior: "ignoreErrors" });
});

// A project with its context in Alta OS's own page (RFC 0042). Without a server's token the page plays the demo (the
// UI library's demo source: the example space's projects, their contexts kept in memory): the cards of the page
// Projects, the parts of a project's page (Overview, Sessions, Automations, Context), a session started from the overview,
// the instructions written, a file of the folder marked and taken out, an agent added. With the token, the page reads
// the demo server's routes, which refuse the write and say so. Nothing is run anywhere.
import { expect, test, type Page } from "@playwright/test";
import { SERVERS } from "./fixtures";

const errorsOf = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error" && !/the server responded with a status of 4\d\d/.test(m.text())) errors.push(m.text()); });
  return errors;
};
const demo = (page: Page, hash: string) => page.goto(`${SERVERS.demo.base}/?demo#${hash}`);
const served = (page: Page, hash: string) => page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}#${hash}`);

test.describe("a project and its context, in the demo", () => {
  test("the cards of Projects, then the three parts of a project's page", async ({ page }) => {
    const errors = errorsOf(page);
    await demo(page, "spaces/bakery/projects");
    await expect(page.locator("#projects-title")).toHaveText("Projects");
    const site = page.locator('.space-projects-list > li[data-project="site"]');
    await expect(site.locator('[data-part="context"]')).toContainText("Instructions");
    await expect(site.locator('[data-part="context"]')).toContainText("3 files");
    await expect(site.locator('[data-part="context"] [data-part="path"]')).toHaveText("~/code/corner-bakery-site");
    await expect(site.locator('[data-part="agents"]')).toHaveText("Ada, Iris");
    await expect(site.locator('[data-part="sessions"]')).toContainText("2 sessions");
    await expect(page.locator('.space-projects-list > li[data-project="app"] [data-part="agents"]')).toHaveText("None yet");
    await site.locator(".spaces-card-title a").click();
    await expect(page).toHaveURL(/#spaces\/bakery\/projects\/site$/);

    // Overview: what the sessions share, a field to start one, the project's sessions.
    const tabs = page.locator(".project-tabs a");
    await expect(tabs).toHaveText([/Overview/, /Sessions/, /Automations/, /Context/]);
    await expect(page.locator('.project-tabs a[data-tab="overview"]')).toHaveAttribute("aria-current", "page");
    const summary = page.locator('[data-part="context-summary"]');
    await expect(summary).toContainText("3 files");
    await expect(summary).toContainText("prices-2027.md");
    const composer = page.locator('[data-part="composer"]');
    await expect(composer.locator("textarea")).toHaveAttribute("placeholder", "Write to Ada in this project");
    await expect(composer.locator('[data-part="given"]')).toHaveText("Ada is given the project's context");
    await expect(page.locator('[data-part="project-sessions"] a[data-session]')).toHaveCount(2);

    // Sessions: the same list as the page of sessions, kept to this project.
    await page.locator('.project-tabs a[data-tab="sessions"]').click();
    await expect(page).toHaveURL(/#spaces\/bakery\/projects\/site\/sessions$/);
    await expect(page.locator(".project-sessions a[data-session]")).toHaveCount(2);

    // Context: the instructions, the files with their sizes, the agents.
    await page.locator('.project-tabs a[data-tab="context"]').click();
    await expect(page).toHaveURL(/#spaces\/bakery\/projects\/site\/context$/);
    const ctx = page.locator('[data-part="context"]').first();
    await expect(page.locator('[data-part="instructions-text"]')).toContainText("Prices come from the price list");
    await expect(page.locator("li[data-file]")).toHaveCount(3);
    await expect(page.locator('li[data-file="docs/prices-2027.md"]')).toContainText("4.7 KB");
    await expect(page.locator("li[data-agent]")).toHaveCount(2);
    await expect(ctx).toBeVisible();

    // In French, the same parts.
    await page.locator(".lang button", { hasText: "FR" }).click();
    await expect(tabs).toHaveText([/Vue d'ensemble/, /Sessions/, /Automatisations/, /Contexte/]);
    await expect(page.locator('li[data-file="docs/prices-2027.md"]')).toContainText("4,7 Ko");
    await page.locator(".lang button", { hasText: "EN" }).click();
    expect(errors).toEqual([]);
  });

  test("a session started from the overview opens in the project", async ({ page }) => {
    const errors = errorsOf(page);
    await demo(page, "spaces/bakery/projects/site");
    const composer = page.locator('[data-part="composer"]');
    await composer.locator("textarea").fill("Put the January prices on the page");
    await composer.locator(".session-send").click();
    await expect(page).toHaveURL(/#sessions\/[A-Za-z0-9_-]+/);
    await expect(page.locator("#sessions")).toContainText("Put the January prices on the page");
    await demo(page, "spaces/bakery/projects/site/sessions");
    await expect(page.locator(".project-sessions a[data-session]")).toHaveCount(3);
    expect(errors).toEqual([]);
  });

  test("the context editor: instructions written, a file marked and taken out, an agent added", async ({ page }) => {
    const errors = errorsOf(page);
    await demo(page, "spaces/bakery/projects/app/context");
    await expect(page.locator('[data-part="instructions-none"]')).toHaveText("No instructions yet.");
    await expect(page.locator('[data-part="context"] [data-part="files"]')).toContainText("No file marked yet.");

    // Instructions: written, saved, shown.
    await page.locator('[data-part="instructions"] [data-part="edit"]').click();
    const field = page.locator('textarea[name="instructions"]');
    await field.fill("Screens stay readable with one hand.");
    await page.locator('[data-part="instructions"] button[type="submit"]').click();
    await expect(page.locator('[data-part="instructions-text"]')).toHaveText("Screens stay readable with one hand.");
    await expect(page.locator('[data-part="saved"]')).toBeVisible();

    // Files: the folder is listed read only; a file is marked, then taken out.
    await page.locator('[data-part="add-file"]').click();
    const picker = page.locator('[data-part="file-picker"]');
    await expect(picker.locator("[data-entry]").first()).toBeVisible();
    await picker.locator('button[data-entry="src"]').click();
    await expect(picker.locator('[data-entry=".."]')).toBeVisible();
    const file = picker.locator("li", { has: page.locator('[data-part="mark"]') }).first();
    const name = await file.locator("span[data-entry]").getAttribute("data-entry");
    expect(name).toBe("src/main.ts");
    await file.locator('[data-part="mark"]').click();
    await expect(page.locator(`li[data-file="${name}"]`)).toBeVisible();
    await expect(picker.locator('span[data-entry="src/main.ts"] [data-part="marked"]')).toBeVisible();
    await picker.locator('[data-part="picker-close"]').click();
    await expect(picker).toHaveCount(0);
    await page.locator(`li[data-file="${name}"] button`).click();
    await expect(page.locator("li[data-file]")).toHaveCount(0);

    // Agents: one of the workspace is added to the project, and comes first on the overview.
    await page.locator('[data-part="add-agent"] > button').click();
    await page.locator('[data-part="add-agent"] [data-option="marketing-machine/marketer"]').click();
    await expect(page.locator("li[data-agent]")).toHaveCount(1);
    await expect(page.locator("li[data-agent]")).toContainText("Iris");
    await page.locator('.project-tabs a[data-tab="overview"]').click();
    await expect(page.locator('[data-part="composer"] textarea')).toHaveAttribute("placeholder", "Write to Iris in this project");
    await expect(page.locator('[data-part="context-summary"]')).toContainText("Screens stay readable with one hand.");
    expect(errors).toEqual([]);
  });
});

test.describe("a project's context read from the demo server", () => {
  test("the context is the server's; writing it is refused, in the server's words", async ({ page }) => {
    const errors = errorsOf(page);
    await served(page, "spaces/bakery/projects/site/context");
    await expect(page.locator('[data-part="instructions-text"]')).toContainText("Prices come from the price list");
    await expect(page.locator("li[data-file]")).toHaveCount(3);
    await page.locator('[data-part="instructions"] [data-part="edit"]').click();
    await page.locator('textarea[name="instructions"]').fill("Something else.");
    await page.locator('[data-part="instructions"] button[type="submit"]').click();
    await expect(page.locator('[data-part="context"] [data-part="refused"]').first()).toBeVisible();
    await page.reload();
    await expect(page.locator('[data-part="instructions-text"]')).toContainText("Prices come from the price list");
    expect(errors).toEqual([]);
  });
});

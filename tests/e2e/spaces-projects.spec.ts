// The projects of a space in Alta OS's own page (RFC 0029), on the demo server: the tab Projects of the example space
// (its two projects from the machine's document, each one's context, agents and sessions, "New project" refused by the
// demo server), the page of a project (its title; under its part Context, its folder shown only where the owner's
// route gives it, what is installed, the team in the folder not read yet, "Ask the team" refused by the demo server), and the same page with a project instance as the document would name it (the answer of
// GET /api/system given one more release, `project` set): the instance and its state, the team's sections, the request
// to change the model that is not a field. In English and in French. The demo server changes nothing.
import { expect, test, type Page } from "@playwright/test";
import { SERVERS, versionOf } from "./fixtures";

const errorsOf = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error" && !/the server responded with a status of 4\d\d/.test(m.text())) errors.push(m.text()); });
  return errors;
};
const open = (page: Page, hash: string) => page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}#${hash}`);

test.describe("the projects of the example space", () => {
  test("the tab Projects: each project with its state; adding one, refused by the demo server", async ({ page }) => {
    const errors = errorsOf(page);
    await open(page, "spaces/bakery");
    // The menu lists the projects of the workspace shown; "See all" opens the tab.
    await expect(page.locator('[data-part="nav-projects"] .nav-group-title')).toHaveText("Projects");
    await expect(page.locator('[data-part="nav-projects"] a[data-project]')).toHaveText(["Site", "App"]);
    const entry = page.locator('a.nav-more[href="#spaces/bakery/projects"]');
    await expect(entry).toHaveText("See all →");
    await entry.click();
    await expect(page).toHaveURL(/#spaces\/bakery\/projects$/);
    await expect(entry).toHaveAttribute("aria-current", "page");
    const list = page.locator(".space-projects-list > li[data-project]");
    await expect(list).toHaveCount(2);
    const site = page.locator('.space-projects-list > li[data-project="site"]');
    await expect(site.locator(".spaces-card-title")).toHaveText("Site");
    await expect(site.locator('[data-part="instances"]')).toContainText("alta-architecture");
    const app = page.locator('.space-projects-list > li[data-project="app"]');
    await expect(app.locator('[data-part="instances"]')).toHaveText("Nothing installed yet");
    // What the sessions of a project share, who works on it, and its sessions, on its card.
    await expect(site.locator('[data-part="context"]')).toContainText("Instructions");
    await expect(site.locator('[data-part="context"]')).toContainText("3 files");
    await expect(site.locator('[data-part="agents"]')).toHaveText("Ada, Iris");
    await expect(site.locator('[data-part="sessions"]')).toContainText("2 sessions");
    await expect(app.locator('[data-part="context"]')).toContainText("no instructions yet");
    await expect(page.locator('.space-projects-list > li[data-project="app"] .spaces-card-title')).toHaveText("App");
    // Adding one: a name, the id proposed from it (editable), a folder; the demo server refuses, in its own words.
    await page.locator('[data-part="add-project"]').click();
    const form = page.locator('[data-part="add-project-form"]');
    await form.locator('input[name="title"]').fill("Mobile App");
    await expect(form.locator('input[name="id"]')).toHaveValue("mobile-app");
    await form.locator('input[name="title"]').fill("Site");
    await expect(form.locator('input[name="id"]')).toHaveValue("site-2");
    await form.locator('input[name="path"]').fill("/Users/maya/code/corner-bakery-api");
    await form.getByRole("button", { name: "Add the project" }).click();
    await expect(form.locator('[data-part="refused"]')).toBeVisible();
    await expect(list).toHaveCount(2);
    await form.getByRole("button", { name: "Cancel" }).click();
    // The team's tab leaves the project instances out.
    await open(page, "spaces/bakery");
    await expect(page.locator(".space-team-grid > li[data-chart]")).toHaveCount(2);
    // In French.
    await open(page, "spaces/bakery/projects");
    await page.locator(".lang button", { hasText: "FR" }).click();
    await expect(page.locator('[data-part="nav-projects"] .nav-group-title')).toHaveText("Projets");
    await expect(entry).toHaveText("Tout voir →");
    await expect(page.locator('[data-part="add-project"]')).toHaveText("Nouveau projet");
    await expect(app.locator('[data-part="instances"]')).toHaveText("Rien d'installé pour l'instant");
    await page.locator(".lang button", { hasText: "EN" }).click();
    expect(errors).toEqual([]);
  });

  test("a project's page: its title, its folder, nothing installed yet, a missing project", async ({ page }) => {
    const errors = errorsOf(page);
    await open(page, "spaces/bakery/projects");
    await page.locator('.space-projects-list > li[data-project="app"] .spaces-card-title a').click();
    await expect(page).toHaveURL(/#spaces\/bakery\/projects\/app$/);
    await expect(page.locator("#space-project h1")).toHaveText("App");
    await expect(page.locator("#space-project .eyebrow a")).toHaveText("Projects of Corner Bakery");
    // What is installed and the folder are under the part Context.
    await page.locator('.project-tabs a[data-tab="context"]').click();
    await expect(page).toHaveURL(/#spaces\/bakery\/projects\/app\/context$/);
    await expect(page.locator('[data-part="charts"]')).toContainText("No chart installed in this project yet.");
    await expect(page.locator('[data-part="team-none"]')).toBeVisible();
    // The folder is the owner's route's alone; where it is not given, the page says so.
    await expect(page.locator('[data-part="path"]')).not.toHaveText("…");
    await expect(page.locator('[data-part="folder"]')).toContainText("plan card");
    // Its removal starts from its plan; the demo server gives none, and says so.
    await page.locator('[data-part="remove"]').click();
    await expect(page.locator('#space-project [data-part="refused"]')).toBeVisible();
    await page.getByRole("button", { name: "Close" }).click();
    await page.locator("#space-project .eyebrow a").click();
    await expect(page).toHaveURL(/#spaces\/bakery\/projects$/);
    await open(page, "spaces/bakery/projects/nowhere");
    await expect(page.locator('[data-part="missing"]')).toHaveText("Corner Bakery has no project “nowhere”.");
    expect(errors).toEqual([]);
  });

  test("a project with its development team installed: the instance, its state, the team not read yet, in French", async ({ page }) => {
    const errors = errorsOf(page);
    await open(page, "spaces/bakery/projects");
    await expect(page.locator('.space-projects-list > li[data-project="site"] [data-part="instances"]')).toContainText("alta-architecture");
    await open(page, "spaces/bakery/projects/site/context");
    const row = page.locator('[data-part="charts"] li[data-chart="alta-architecture"]');
    await expect(row).toContainText(`version ${versionOf("alta-architecture")}`);
    await expect(row).toContainText("Works");
    await expect(page.locator('[data-part="team-agents"]')).toHaveText("Not read yet");
    await expect(page.locator('[data-part="team-reports"]')).toHaveText("Not read yet");
    await expect(page.locator('[data-part="team-questions"]')).toHaveText("Not read yet");
    // Changing a model is a request to the team, never a field.
    await expect(page.locator('[data-part="ask-model"]')).toHaveText("Ask the team to change the model");
    await expect(page.locator('[data-part="team"] input, [data-part="team"] select')).toHaveCount(0);
    // Asking the team goes through its plan card; the demo server starts no team (turned off), and says so.
    await expect(page.locator('[data-part="ask-team"]')).toHaveText("Ask the team");
    await page.locator('[data-part="ask-team"]').click();
    await page.locator('[data-part="ask-form"] textarea').fill("Add a contact page");
    await page.locator('[data-part="ask-form"] button[type="submit"]').click();
    await expect(page.locator('[data-part="ask-form"] [data-part="refused"]')).toContainText("turned off");
    await page.locator('[data-part="ask-form"] button', { hasText: "Cancel" }).click();
    await expect(page.locator('[data-part="ask-form"]')).toHaveCount(0);
    await page.locator(".lang button", { hasText: "FR" }).click();
    await expect(page.locator('[data-part="ask-team"]')).toHaveText("Demander à l'équipe");
    await expect(page.locator('[data-part="ask-model"]')).toHaveText("Demander à l'équipe de changer le modèle");
    await expect(page.locator('[data-part="team"] h2')).toHaveText("L'équipe dans le dossier");
    await expect(page.locator("#space-project .eyebrow a")).toHaveText("Projets de Corner Bakery");
    await page.locator(".lang button", { hasText: "EN" }).click();
    // The team's tab still lists the space's own instances only.
    await open(page, "spaces/bakery");
    await expect(page.locator('.space-team-grid > li[data-chart="alta-architecture"]')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});

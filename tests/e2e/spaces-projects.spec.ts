// The projects of a space in Alta OS's own page (RFC 0029), on the demo server: the tab Projects of the example space
// (its two projects from the machine's document, the state of each, "Add a project" refused by the demo server), the
// page of a project (its title, its folder shown only where the owner's route gives it, what is installed, the team in
// the folder not read yet), and the same page with a project instance as the document would name it (the answer of
// GET /api/system given one more release, `project` set): the instance and its state, the team's sections, the request
// to change the model that is not a field. In English and in French. The demo server changes nothing.
import { expect, test, type Page, type Route } from "@playwright/test";
import { SERVERS } from "./fixtures";

const errorsOf = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error" && !/the server responded with a status of 4\d\d/.test(m.text())) errors.push(m.text()); });
  return errors;
};
const open = (page: Page, hash: string) => page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}#${hash}`);

/** The demo's document with the development team installed in the project Site (`bakery/alta-architecture@site`). */
async function withInstance(page: Page) {
  await page.route("**/api/system", async (route: Route) => {
    const r = await route.fetch();
    const doc = await r.json();
    doc.releases.push({
      chart: "alta-architecture", space: "bakery", project: "site", version: "0.1.0", revision: 1, target: doc.target,
      objects: [{ kind: "proof", id: `${doc.target}/bakery/alta-architecture@site/proof/part/kit`, title: { en: "The team is in the folder as installed", fr: "L'équipe est dans le dossier telle qu'installée" }, sync: "synced", health: "healthy", since: "2026-12-14T11:20:00Z" }],
      sync: "synced", health: "healthy",
    });
    await route.fulfill({ response: r, json: doc });
  });
}

test.describe("the projects of the example space", () => {
  test("the tab Projects: each project with its state; adding one, refused by the demo server", async ({ page }) => {
    const errors = errorsOf(page);
    await open(page, "spaces/bakery");
    await expect(page.locator('.space-tabs [data-tab="projects"]')).toContainText("Projects");
    await expect(page.locator('.space-tabs [data-tab="projects"]')).toContainText("2");
    await page.locator('.space-tabs [data-tab="projects"]').click();
    await expect(page).toHaveURL(/#spaces\/bakery\/projects$/);
    await expect(page.locator('.space-tabs [data-tab="projects"]')).toHaveAttribute("aria-selected", "true");
    const list = page.locator(".space-projects-list > li");
    await expect(list).toHaveCount(2);
    const site = page.locator('.space-projects-list > li[data-project="site"]');
    await expect(site.locator(".spaces-card-title")).toHaveText("Site");
    await expect(site.locator('[data-part="instances"]')).toHaveText("Nothing installed yet");
    await expect(site.locator('[data-part="tools"]')).toHaveText("Not read yet");
    await expect(site.locator('[data-part="state"]')).toHaveText("Works");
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
    await expect(page.locator(".space-projects-list > li")).toHaveCount(2);
    await form.getByRole("button", { name: "Cancel" }).click();
    // The team's tab leaves the project instances out.
    await open(page, "spaces/bakery");
    await expect(page.locator(".space-team-grid > li[data-chart]")).toHaveCount(2);
    // In French.
    await open(page, "spaces/bakery/projects");
    await page.locator(".lang button", { hasText: "FR" }).click();
    await expect(page.locator('.space-tabs [data-tab="projects"]')).toContainText("Projets");
    await expect(page.locator('[data-part="add-project"]')).toHaveText("Ajouter un projet");
    await expect(site.locator('[data-part="instances"]')).toHaveText("Rien d'installé pour l'instant");
    await page.locator(".lang button", { hasText: "EN" }).click();
    expect(errors).toEqual([]);
  });

  test("a project's page: its title, its folder, nothing installed yet, a missing project", async ({ page }) => {
    const errors = errorsOf(page);
    await open(page, "spaces/bakery/projects");
    await page.locator('.space-projects-list > li[data-project="site"] .spaces-card-title a').click();
    await expect(page).toHaveURL(/#spaces\/bakery\/projects\/site$/);
    await expect(page.locator("#space-project h1")).toHaveText("Site");
    await expect(page.locator("#space-project .eyebrow a")).toHaveText("Projects of Corner Bakery");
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
    await expect(page.locator('[data-part="missing"]')).toHaveText("No project nowhere in Corner Bakery.");
    expect(errors).toEqual([]);
  });

  test("a project with its development team installed: the instance, its state, the team not read yet, in French", async ({ page }) => {
    const errors = errorsOf(page);
    await withInstance(page);
    await open(page, "spaces/bakery/projects");
    await expect(page.locator('.space-projects-list > li[data-project="site"] [data-part="instances"]')).toContainText("alta-architecture");
    await open(page, "spaces/bakery/projects/site");
    const row = page.locator('[data-part="charts"] li[data-chart="alta-architecture"]');
    await expect(row).toContainText("version 0.1.0");
    await expect(row).toContainText("Works");
    await expect(page.locator('[data-part="team-agents"]')).toHaveText("Not read yet");
    await expect(page.locator('[data-part="team-reports"]')).toHaveText("Not read yet");
    await expect(page.locator('[data-part="team-questions"]')).toHaveText("Not read yet");
    // Changing a model is a request to the team, never a field.
    await expect(page.locator('[data-part="ask-model"]')).toHaveText("Ask the team to change the model");
    await expect(page.locator('#space-project input, #space-project select')).toHaveCount(0);
    await page.locator(".lang button", { hasText: "FR" }).click();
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

// <alta-journey> in a browser: the example guide without the game (examples/journey/onboarding.json) over the real
// quests, with the harness's fake server (GET /api/game and /api/save in memory). The list and its states, a step
// played in the chain under it, a choice kept in the save that brings its steps in, and the words outside the game
// ("vous", neutral words).
import { expect, test, type Page } from "@playwright/test";

const open = async (page: Page, q = "") => {
  await page.goto(`/?c=journey-live&fonts=off${q}`);
  await expect(page.locator("html[data-ready]")).toHaveCount(1);
};
const rows = (page: Page) => page.locator('alta-journey > [data-part="list"] > [data-part="step"]');
const row = (page: Page, step: string) => page.locator(`alta-journey > [data-part="list"] > [data-part="step"][data-step="${step}"]`);
const current = (page: Page) => page.locator('alta-journey > [data-part="list"] > [data-part="step"][aria-current="step"] [data-part="step-title"]');
const play = (page: Page) => page.locator('alta-journey > [data-part="play"]');

test("the journey: the list, a step played under it, a choice kept in the save", async ({ page }) => {
  test.setTimeout(60_000);
  await open(page);
  const j = page.locator("alta-journey");
  await expect(j).toHaveAttribute("data-state", "ready");
  await expect(rows(page)).toHaveCount(13);
  await expect(page.locator('alta-journey [data-part="progress-text"]')).toHaveText("0 of 8");
  await expect(current(page)).toHaveText("Prepare your Mac");
  await expect(page.locator('alta-journey > [data-part="list"] > [data-part="step"][data-state="skipped"]')).toHaveCount(5);
  // No film, no game words in what the guide says.
  await expect(j).not.toContainText("Watch the film");
  await expect(row(page, "name")).toContainText("Name your assistant");
  // The current step is played in the chain under the list: Install, the run, the proof from the server.
  for (const [step, next, n] of [["base", "Bring in OpenClaw and its tools", 1], ["machine", "Choose its mind", 2]] as const) {
    await play(page).locator('[data-part="step"][data-state="current"] [data-part="action"]').first().click();
    await expect(row(page, step)).toHaveAttribute("data-state", "done", { timeout: 15_000 });
    await expect(current(page)).toHaveText(next);
    await expect(page.locator('alta-journey [data-part="progress-text"]')).toHaveText(`${n} of 8`);
  }
  // The choice, in the guide's words (alta.onboarding/0.3 `choices`): kept in the save, its steps come in.
  await expect(play(page).locator('[data-part="choice"]')).toHaveCount(3);
  await expect(play(page)).not.toContainText("My Claude subscription");
  await play(page).locator('[data-part="choice"]', { hasText: "A Claude subscription" }).click();
  await expect(row(page, "signin-claude")).toHaveAttribute("data-state", "current", { timeout: 5000 });
  await expect(row(page, "signin-codex")).toHaveAttribute("data-state", "skipped");
  expect(await page.evaluate(() => (window as any).__journeyFake.state.save.answers)).toEqual({ "answers.wake.mind": "claude" });
  await expect(page.locator('alta-journey [data-part="progress-text"]')).toHaveText("3 of 10");
  await expect(page.locator('alta-journey > [role="status"]')).toHaveText("Now: Sign in to Claude, step 4 of 10.");
});

test("French with vous and neutral words: register and words on the provider", async ({ page }) => {
  await open(page, "&lang=fr&register=formal&words=neutral&fail");
  const j = page.locator("alta-journey");
  await expect(j).toHaveAttribute("data-state", "error");
  await expect(j.locator('[data-part="error"]')).toHaveText("Le serveur n'a pas répondu. Réessayez dans un instant.");
  await expect(j.locator('[data-part="retry"]')).toHaveText("Réessayer");
});

test("the default stays the game's: French with tu", async ({ page }) => {
  await open(page, "&lang=fr&fail");
  await expect(page.locator('alta-journey [data-part="error"]')).toHaveText("Le serveur n'a pas répondu. Réessaie dans un instant.");
});

test("line=\"plain\": the step's line under the step as a sentence, no narrator; the choices in the guide's words", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 900 });
  await page.goto("/?page=kitchen&only=journey&fonts=off&motion=off");
  await expect(page.locator("html[data-ready]")).toHaveCount(1);
  const cell = page.locator('[data-cell="a mind to choose · plain line"]');
  const chain = cell.locator('alta-journey > [data-part="play"]');
  await expect(chain).toHaveAttribute("data-line", "plain");
  const why = chain.locator('[data-part="step"][aria-current="step"] [data-part="step-why"]');
  await expect(why).toBeVisible();
  await expect(why).toHaveText("The model your assistant thinks with. You can change it later");
  expect(await why.evaluate(n => n.tagName)).toBe("P");
  await expect(chain.locator("alta-narrator-line")).toHaveCount(0);
  await expect(chain.locator('[data-part="choice"]').first()).toContainText("A Claude subscription");
  await expect(cell).toHaveScreenshot("journey-plain-line.png", { maxDiffPixelRatio: 0.01 });
});

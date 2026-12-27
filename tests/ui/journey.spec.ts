// <alta-journey> in a browser: the example guide without the game (examples/journey/onboarding.json) over the real
// quests rendered from the chart alta-os, with the harness's fake server (GET /api/game, /api/save and the release in
// memory). The list and its states, the chart's consent, a step played in the chain under it, a need's answer kept in
// the release that brings its provider's steps in, Change on a done need, and the words outside the game (impersonal,
// neutral words).
import { expect, test, type Page } from "@playwright/test";

const open = async (page: Page, q = "") => {
  await page.goto(`/?c=journey-live&fonts=off${q}`);
  await expect(page.locator("html[data-ready]")).toHaveCount(1);
};
const rows = (page: Page) => page.locator('alta-journey > [data-part="list"] > [data-part="step"]');
// Two quests of the guide carry a step "consent" (core.wake's chart alta-os, core.hear's local-transcription): a row is
// named by its step id, and by its quest when the id alone names more than one.
const row = (page: Page, step: string, quest?: string) =>
  page.locator(`alta-journey > [data-part="list"] > [data-part="step"]${quest ? `[data-quest="${quest}"]` : ""}[data-step="${step}"]`);
const current = (page: Page) => page.locator('alta-journey > [data-part="list"] > [data-part="step"][aria-current="step"] [data-part="step-title"]');
const play = (page: Page) => page.locator('alta-journey > [data-part="play"]');
// The step to do now is played brief: its one action, or its choices settled by "Continue".
const act = (page: Page) => play(page).locator('[data-part="action"]').click();
const choose = async (page: Page, words: string) => {
  await play(page).locator('[data-part="choice"]', { hasText: words }).click();
  await play(page).locator('[data-part="continue"]').click();
};

test("the journey: the chart's consent, a step played under it, the need's answer kept in the release, then Change", async ({ page }) => {
  test.setTimeout(90_000);
  await open(page);
  const j = page.locator("alta-journey");
  const progress = page.locator('alta-journey [data-part="progress-text"]');
  await expect(j).toHaveAttribute("data-state", "ready");
  await expect(rows(page)).toHaveCount(18);
  await expect(progress).toHaveText("0 of 18");
  await expect(current(page)).toHaveText("What the setup asks for");
  // No film, no game words in what the guide says.
  await expect(j).not.toContainText("Watch the film");
  await expect(j).not.toContainText("Daemon");
  await expect(row(page, "value-name")).toContainText("Name your assistant");
  // The consent: what the chart asks for, then an explicit yes, kept in the release.
  await expect(play(page).locator('[data-part="consent-text"]')).toContainText("Asked by Alta OS");
  await act(page);
  await expect(row(page, "consent", "core.wake")).toHaveAttribute("data-state", "done", { timeout: 10_000 });
  // The current step is played in the chain under the list: Install, the run, the proof from the server.
  for (const [step, next, n] of [["part-base", "Install OpenClaw", 4], ["part-machine", "Choose the model", 5]] as const) {
    await act(page);
    await expect(row(page, step)).toHaveAttribute("data-state", "done", { timeout: 15_000 });
    await expect(current(page)).toHaveText(next);
    await expect(progress).toHaveText(`${n} of 18`);
  }
  // The need, in the guide's words (alta.onboarding/0.3 `choices`): kept in the release, never in the save.
  await expect(play(page).locator('[data-part="choice"]')).toHaveCount(3);
  await expect(play(page)).not.toContainText("My Claude subscription");
  await choose(page, "A ChatGPT subscription");
  await expect(row(page, "signin-need-codex")).toHaveAttribute("data-state", "current", { timeout: 10_000 });
  await expect(row(page, "signin-need-claude")).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).__journeyFake.state.release.picked)).toEqual({ mind: "codex" });
  expect(await page.evaluate(() => (window as any).__journeyFake.state.save.answers)).toEqual({});
  await expect(progress).toHaveText("6 of 18");
  // Done, the need can change: its row's Change button reopens the choice in the chain; the new answer goes to the
  // release, and the server renders that provider's steps.
  const change = row(page, "need-mind").locator('[data-part="change"]');
  await expect(change).toHaveText("Change");
  await expect(change).toHaveAttribute("aria-label", "Change: Choose the model");
  await change.click();
  const reopened = play(page).locator('[data-part="step"][data-step="need-mind"]');
  await expect(reopened).toHaveAttribute("data-open", "");
  await expect(reopened.locator('[data-part="choice"][aria-checked="true"]')).toContainText("A ChatGPT subscription");
  await reopened.locator('[data-part="choice"]', { hasText: "A Claude subscription" }).click();
  await expect(row(page, "signin-need-claude")).toHaveAttribute("data-state", "current", { timeout: 10_000 });
  await expect(row(page, "signin-need-codex")).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).__journeyFake.state.release.picked)).toEqual({ mind: "claude" });
  await expect(page.locator('alta-journey > [role="status"]')).toHaveText("Now: Sign in to Claude, step 6 of 18.");
});

test("a hosted machine: the same chart without the Mac's own part, and a value typed into the release", async ({ page }) => {
  await open(page, "&host=hosted");
  await expect(page.locator("alta-journey")).toHaveAttribute("data-state", "ready");
  await expect(row(page, "part-base")).toHaveCount(0);
  // The voice beat is the Mac's own (host "local"): its chart, local transcription, renders no step for this machine.
  await expect(rows(page).and(page.locator('[data-quest="core.hear"]'))).toHaveCount(0);
  await expect(row(page, "part-memory")).toHaveCount(1);
});

test("French that addresses nobody and neutral words: register and words on the provider", async ({ page }) => {
  await open(page, "&lang=fr&register=impersonal&words=neutral&fail");
  const j = page.locator("alta-journey");
  await expect(j).toHaveAttribute("data-state", "error");
  await expect(j.locator('[data-part="error"]')).toHaveText("Le serveur n'a pas répondu. Nouvel essai possible dans un instant.");
  await expect(j.locator('[data-part="retry"]')).toHaveText("Réessayer");
});

test("the default stays the game's: French with tu", async ({ page }) => {
  await open(page, "&lang=fr&fail");
  await expect(page.locator('alta-journey [data-part="error"]')).toHaveText("Le serveur n'a pas répondu. Réessaie dans un instant.");
});

test('line="plain" goes to the chain, and the step\'s line is still said once: in the list, not again under it', async ({ page }) => {
  await open(page, "&line=plain");
  await expect(play(page)).toHaveAttribute("data-line", "plain");
  await expect(row(page, "consent", "core.wake").locator('[data-part="step-note"]')).toBeVisible();
  await expect(play(page).locator('[data-part="step"][aria-current="step"] [data-part="step-why"]')).toBeHidden();
});

test("with the panel on demand, the current row opens the panel again after it was closed", async ({ page }) => {
  await open(page);
  await page.evaluate(() => { const j = document.querySelector("alta-journey")!; j.setAttribute("panel", ""); });
  const rail = page.locator("alta-journey alta-quest-rail");
  await expect(rail).toHaveAttribute("data-panel", /open|sealing/, { timeout: 10_000 });
  await rail.evaluate((r: any) => r.close());
  await expect(rail).toHaveAttribute("data-panel", "closed");
  const cur = page.locator('alta-journey > [data-part="list"] > [data-part="step"][aria-current="step"]');
  await expect(cur).toHaveAttribute("tabindex", "0");
  await cur.click();
  await expect(rail).toHaveAttribute("data-panel", "open");
  await rail.evaluate((r: any) => r.close());
  await cur.focus();
  await page.keyboard.press("Enter");
  await expect(rail).toHaveAttribute("data-panel", "open");
});

test("a step proven before the person did anything here says it is already in place; one done by the person does not", async ({ page }) => {
  await open(page, "&already");
  await expect(page.locator("alta-journey")).toHaveAttribute("data-state", "ready");
  for (const step of ["part-base", "part-machine"]) {
    await expect(row(page, step)).toHaveAttribute("data-state", "done");
    await expect(row(page, step)).toHaveAttribute("data-already", "");
    await expect(row(page, step).locator('[data-part="step-state"]')).toHaveText("Already in place");
  }
  await expect(current(page)).toHaveText("What the setup asks for");
  // The person's own answers (the consent, the need): done, never "already in place".
  await act(page);
  await expect(row(page, "consent", "core.wake")).toHaveAttribute("data-state", "done", { timeout: 10_000 });
  await choose(page, "A Claude subscription");
  for (const step of ["consent", "need-mind"]) {
    await expect(row(page, step, "core.wake")).toHaveAttribute("data-state", "done", { timeout: 5000 });
    await expect(row(page, step, "core.wake")).not.toHaveAttribute("data-already", "");
    await expect(row(page, step, "core.wake").locator('[data-part="step-state"]')).toHaveText("Done");
  }
  await expect(row(page, "part-base").locator('[data-part="step-state"]')).toHaveText("Already in place");
});

test("already in place, in French", async ({ page }) => {
  await open(page, "&already&lang=fr");
  await expect(row(page, "part-base").locator('[data-part="step-state"]')).toHaveText("Déjà en place, repris");
});

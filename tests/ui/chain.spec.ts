// The step chain and its small pieces in a browser: "Wake your Daemon" played from the first step to "complete" by
// keyboard only (the fake client plans, runs, signs in and proves each step), the chain's words for a screen reader,
// the guide's line, the unlock tags, the toast.
import { expect, test, type Page } from "@playwright/test";

const open = async (page: Page, q: string) => {
  await page.goto(`/?${q}&fonts=off`);
  await expect(page.locator("html[data-ready]")).toHaveCount(1);
};
const focused = (page: Page) => page.evaluate(() => {
  const a = document.activeElement as HTMLElement | null;
  return a && a !== document.body ? `${a.dataset.part ?? a.localName}:${(a.textContent ?? "").trim().slice(0, 30)}` : "";
});
const current = (page: Page) => page.locator('alta-step-chain [data-part="step"][aria-current="step"] [data-part="step-title"]');

for (const motion of ["on", "off"]) {
  test(`Wake your Daemon, by keyboard only, to "complete" (motion ${motion})`, async ({ page }) => {
    test.setTimeout(90_000);
    await open(page, `c=quest&motion=${motion}`);
    const said = page.locator('alta-step-chain > [role="status"]');
    // Tab into the chain: the film's "It is done".
    for (let i = 0; i < 20 && !(await focused(page)).startsWith("confirm"); i++) await page.keyboard.press("Tab");
    await expect(current(page)).toHaveText("Watch the film");
    await page.keyboard.press("Enter");
    await expect(said).toHaveText("Step 1 of 6 done: Watch the film.");
    // Each setup: the focus waits on its primary action; Enter agrees; the run goes; the proof passes; the chain moves.
    // Each step's own verb (`cta`) on its button.
    for (const [title, n, verb] of [["Prepare your Mac", 2, "Install the tools"], ["Bring in OpenClaw and its tools", 3, "Bring them in"]] as const) {
      await expect(current(page)).toHaveText(title);
      await expect.poll(() => focused(page), { timeout: 8000 }).toBe(`action:${verb}`);
      await page.keyboard.press("Enter");
      await expect(said).toHaveText(`Step ${n} of 6 done: ${title}.`, { timeout: 15_000 });
    }
    // The choice: arrows and Enter; the Claude steps come in (6 → 8 steps).
    await expect(current(page)).toHaveText("Choose its mind");
    await expect.poll(() => focused(page)).toMatch(/^choice:My Claude subscription/);
    await page.keyboard.press("Enter");
    await expect(said).toHaveText("Step 4 of 8 done: Choose its mind.", { timeout: 5000 });
    await expect(page.locator('alta-step-chain [data-part="step"]')).toHaveCount(8);
    await expect(page.locator('[data-part="step"][data-state="done"] [data-part="step-value"]')).toHaveText("My Claude subscription");
    // The sign-in: Sign in, the link takes the focus, Tab to the field, the code, Enter.
    await expect(current(page)).toHaveText("Sign in to Claude");
    await expect.poll(() => focused(page), { timeout: 8000 }).toBe("action:Sign in");
    await page.keyboard.press("Enter");
    await expect.poll(() => focused(page), { timeout: 8000 }).toBe("link:Open claude.ai");
    await page.keyboard.press("Tab");
    await expect.poll(() => focused(page)).toBe("code-field:");
    await page.keyboard.type("a-code-from-the-page");
    await page.keyboard.press("Enter");
    await expect(said).toHaveText("Step 5 of 8 done: Sign in to Claude.", { timeout: 15_000 });
    for (const [title, n, verb] of [["Let it think with your Claude subscription", 6, "Connect"], ["Finish setting up its mind", 7, "Finish"]] as const) {
      await expect(current(page)).toHaveText(title);
      await expect.poll(() => focused(page), { timeout: 8000 }).toBe(`action:${verb}`);
      await page.keyboard.press("Enter");
      await expect(said).toHaveText(`Step ${n} of 8 done: ${title}.`, { timeout: 15_000 });
    }
    // The name: a form first (nothing is planned while it is empty), the focus on its field; Enter sends it, the
    // plan comes, Tab reaches the agreement.
    await expect(current(page)).toHaveText("Name your Daemon");
    await expect.poll(() => focused(page), { timeout: 8000 }).toBe("control:");
    await page.keyboard.type("Nova");
    await page.keyboard.press("Enter");
    await expect(page.locator('[aria-current="step"] alta-plan-card')).toHaveAttribute("data-state", "planned", { timeout: 8000 });
    for (let i = 0; i < 6 && (await focused(page)) !== "action:Give this name"; i++) await page.keyboard.press("Tab");
    await expect.poll(() => focused(page)).toBe("action:Give this name");
    await page.keyboard.press("Enter");
    await expect(page.locator("alta-step-chain")).toHaveAttribute("data-state", "complete", { timeout: 15_000 });
    await expect(said).toHaveText("Every step is done.");
    await expect(page.locator('alta-unlock-tags')).toHaveAttribute("data-state", "unlocked");
    await expect(page.locator('alta-achievement-toast[data-kind="quest"]')).toHaveCount(1, { timeout: 30_000 });
    expect(await page.content()).not.toContain("a-code-from-the-page");
  });
}

test("the heads: done steps are buttons that unfold to read; Up and Down move between them", async ({ page }) => {
  await open(page, "page=kitchen&only=step-chain&state=choose its mind");
  const cell = page.locator('[data-cell="choose its mind"]');
  const heads = cell.locator('button[data-part="step-head"]');
  await expect(heads).toHaveCount(4); // three done, the current one
  await heads.first().focus();
  await page.keyboard.press("ArrowDown");
  expect(await focused(page)).toMatch(/^step-head:Prepare your Mac/);
  await expect(heads.nth(1)).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.press("Enter");
  await expect(heads.nth(1)).toHaveAttribute("aria-expanded", "true");
  await expect(cell.locator('[data-part="step"][data-open]')).toHaveCount(2);
  await page.keyboard.press("End");
  expect(await focused(page)).toMatch(/^step-head:Choose its mind/);
  // The next steps are text, not buttons; the current one says so.
  await expect(cell.locator('[data-part="step"][aria-current="step"]')).toHaveCount(1);
  await expect(cell.locator('[data-part="step"][data-state="next"] button')).toHaveCount(0);
});

test("the guide's line: the whole sentence in the DOM at once, typed by a clip, said once", async ({ page }) => {
  await open(page, "c=quest");
  const line = page.locator('alta-narrator-line').first();
  await expect(line.locator('[data-part="text"]')).toHaveText("You can skip it");
  await expect(line).toHaveAttribute("data-state", "said", { timeout: 5000 });
  await open(page, "c=quest&motion=off");
  await expect(page.locator('alta-narrator-line').first()).toHaveAttribute("data-state", "said");
});

test('line="plain": the step\'s line is a sentence, no narrator\'s name, avatar or typing; back to the narrator without it', async ({ page }) => {
  await open(page, "page=kitchen&only=step-chain");
  const chain = page.locator('[data-cell="prepare your Mac"] alta-step-chain');
  const why = chain.locator('[data-part="step"][aria-current="step"] [data-part="step-why"]');
  await expect(why).toHaveJSProperty("localName", "alta-narrator-line");
  await expect(why.locator('[data-part="speaker"]')).toHaveCount(1);
  const line = (await why.locator('[data-part="text"]').textContent())!.trim();
  await chain.evaluate(n => n.setAttribute("line", "plain"));
  await expect(chain).toHaveAttribute("data-line", "plain");
  await expect(why).toHaveJSProperty("localName", "p");
  await expect(why).toHaveText(line);
  await expect(chain.locator("alta-narrator-line, [data-part='avatar'], [data-part='speaker']")).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
  await expect(chain).toHaveScreenshot("chain-plain-line.png", { maxDiffPixelRatio: 0.01 });
  await chain.evaluate(n => n.removeAttribute("line"));
  await expect(chain).not.toHaveAttribute("data-line", /.*/);
  await expect(why).toHaveJSProperty("localName", "alta-narrator-line");
});

test("unlock tags: locked said in words; the toast is a status with a close button, and never takes the focus", async ({ page }) => {
  await open(page, "page=kitchen&only=unlock-tags");
  const locked = page.locator('[data-cell="locked"] alta-unlock-tags');
  await expect(locked).toHaveAttribute("data-state", "locked");
  await expect(locked.getByRole("heading", { name: "Unlocks" })).toBeVisible();
  await expect(locked.locator('[data-part="tag"]').first()).toContainText("Quest, after this quest");
  await expect(page.locator('[data-cell="unlocked · max 2"] [data-part="more"]')).toHaveText("+1");
  await open(page, "page=kitchen&only=achievement-toast");
  const toast = page.locator('[data-cell="proof"] alta-achievement-toast');
  await expect(toast).toHaveAttribute("role", "status");
  await expect(toast).toHaveAttribute("data-state", /shown|entering/);
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  const closed = page.evaluate(() => new Promise(r => document.addEventListener("alta-toast-closed", e => r((e as CustomEvent).detail), { once: true })));
  await toast.getByRole("button", { name: "Close" }).click();
  expect(await closed).toEqual({ by: "person" });
  await expect(toast).toBeHidden();
});

for (const theme of ["galaxy", "alta&scheme=dark"]) {
  test(`shots: chain, guide, tags, toast, ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const only of ["step-chain", "narrator-line", "unlock-tags", "achievement-toast"]) {
      await open(page, `page=kitchen&only=${only}&theme=${theme}&motion=off`);
      // The chain's steps plan through the fake client: wait until no step is still planning.
      await expect(page.locator('[data-aui="plan-card"][data-state="planning"]')).toHaveCount(0);
      await expect(page).toHaveScreenshot(`chain-${only}-${theme.replace(/&scheme=/, "-")}.png`, { fullPage: true, maxDiffPixelRatio: 0.01 });
    }
  });
}

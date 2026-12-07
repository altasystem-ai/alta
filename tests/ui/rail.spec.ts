// <alta-quest-rail> in a browser: the handle dragged and moved by keys, the sizes, full screen as a dialog (Escape
// and the focus back), folded with the rest inert, `persist`, and on a phone the bottom sheet whose grip cycles.
// Then the approved mock's states as shots, in both themes.
import { expect, test, type Page } from "@playwright/test";

const open = async (page: Page, q: string) => {
  await page.goto(`/?page=rail&fonts=off&motion=off&${q}`);
  await expect(page.locator("html[data-ready]")).toHaveCount(1);
  await expect(page.locator('alta-quest-rail [data-aui="plan-card"][data-state="planned"]')).toHaveCount(1);
};
const rail = (page: Page) => page.locator("alta-quest-rail");
const width = (page: Page) => rail(page).evaluate(e => Math.round(e.getBoundingClientRect().width));
async function sizes(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { __sizes: unknown[] };
    w.__sizes = [];
    document.addEventListener("alta-rail-size", e => w.__sizes.push((e as CustomEvent).detail));
  });
  return () => page.evaluate(() => (window as unknown as { __sizes: unknown[] }).__sizes);
}

test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 1440, height: 900 }); });

test("the rail: an aside named by its quest, with its progress and its current step", async ({ page }) => {
  await open(page, "");
  await expect(rail(page)).toHaveAttribute("role", "complementary");
  await expect(rail(page)).toHaveAttribute("aria-label", "Wake your Daemon");
  await expect(rail(page)).toHaveAttribute("data-state", "normal");
  await expect(rail(page).locator('[data-part="progress-text"]')).toHaveText("2 of 10");
  await expect(rail(page).locator('[aria-current="step"] [data-part="step-title"]')).toHaveText("Prepare your Mac");
  expect(await width(page)).toBe(440);
});

test("the handle: dragged, then Left/Right by 16 (Shift 64), Home/End, Enter resets; said in pixels", async ({ page }) => {
  await open(page, "");
  const seen = await sizes(page);
  const handle = rail(page).getByRole("separator", { name: "Panel width" });
  const box = (await handle.boundingBox())!;
  await page.mouse.move(box.x + 4, box.y + 300);
  await page.mouse.down();
  await page.mouse.move(box.x - 56, box.y + 300, { steps: 4 });
  await page.mouse.up();
  expect(await width(page)).toBe(500);
  await expect(handle).toHaveAttribute("aria-valuenow", "500");
  await handle.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(handle).toHaveAttribute("aria-valuenow", "516");
  await page.keyboard.press("Shift+ArrowRight");
  await expect(handle).toHaveAttribute("aria-valuenow", "452");
  await page.keyboard.press("End");
  await expect(handle).toHaveAttribute("aria-valuenow", "560");
  await page.keyboard.press("Home");
  await expect(handle).toHaveAttribute("aria-valuenow", "320");
  await expect(handle).toHaveAttribute("aria-valuetext", "Normal, 320 pixels");
  await page.keyboard.press("Enter");
  await expect(handle).toHaveAttribute("aria-valuenow", "380");
  expect((await seen()).at(-1)).toEqual({ size: "normal", width: 380 });
});

test("full screen: a modal dialog, the focus kept inside, Escape returns to the size before and to its button", async ({ page }) => {
  await open(page, "size=wide");
  expect(await width(page)).toBe(720);
  const sizesGroup = rail(page).getByRole("radiogroup", { name: "Panel size" });
  await sizesGroup.getByRole("radio", { name: "Full screen" }).click();
  await expect(rail(page)).toHaveAttribute("role", "dialog");
  await expect(rail(page)).toHaveAttribute("aria-modal", "true");
  expect(await width(page)).toBe(1440);
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => !!document.activeElement?.closest("alta-quest-rail"))).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(rail(page)).toHaveAttribute("data-state", "wide");
  await expect(rail(page)).toHaveAttribute("role", "complementary");
  expect(await page.evaluate(() => document.activeElement?.getAttribute("aria-label"))).toBe("Full screen");
});

test("the sizes are a radiogroup moved by arrows", async ({ page }) => {
  await open(page, "");
  const group = rail(page).getByRole("radiogroup", { name: "Panel size" });
  await group.getByRole("radio", { checked: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(rail(page)).toHaveAttribute("data-state", "wide");
  await expect(group.getByRole("radio", { checked: true })).toHaveAttribute("aria-label", "Wide");
});

test("folded: a tab, the rest inert; the tab opens it again; persist keeps the size and the width", async ({ page }) => {
  await open(page, "persist=rail-test");
  const seen = await sizes(page);
  const toggled = page.evaluate(() => new Promise(r => document.addEventListener("alta-rail-toggle", e => r((e as CustomEvent).detail), { once: true })));
  await rail(page).getByRole("button", { name: "Fold the panel" }).click();
  expect(await toggled).toEqual({ collapsed: true });
  await expect(rail(page)).toHaveAttribute("data-state", "collapsed");
  expect(await width(page)).toBe(56);
  await expect(rail(page).locator(':scope > [data-part="body"]')).toHaveAttribute("inert", "");
  expect((await seen()).at(-1)).toEqual({ size: "collapsed", width: 56 });
  expect(await page.evaluate(() => localStorage.getItem("rail-test"))).toBe('{"size":"collapsed","width":440}');
  await page.reload();
  await expect(page.locator("html[data-ready]")).toHaveCount(1);
  await expect(rail(page)).toHaveAttribute("data-state", "collapsed");
  const tab = rail(page).getByRole("button", { name: "Open the panel: Wake your Daemon" });
  await tab.click();
  await expect(rail(page)).toHaveAttribute("data-state", "normal");
  await expect(rail(page).locator(':scope > [data-part="body"]')).not.toHaveAttribute("inert", "");
  await page.evaluate(() => localStorage.removeItem("rail-test"));
});

test("on a phone (390 × 844): a bottom sheet; its grip cycles peek, half, full", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "");
  await expect(rail(page)).toHaveAttribute("data-layout", "sheet");
  await expect(rail(page)).toHaveAttribute("data-sheet", "half");
  await expect(rail(page).getByRole("separator")).toHaveCount(0);
  const grip = rail(page).getByRole("button", { name: /^Panel height/ });
  await expect(grip).toHaveAccessibleName("Panel height: Half");
  await grip.click();
  await expect(rail(page)).toHaveAttribute("data-sheet", "full");
  await grip.click();
  await expect(rail(page)).toHaveAttribute("data-sheet", "peek");
  await expect(rail(page).locator(':scope > [data-part="body"]')).toBeHidden();
  // The page behind is not inert at peek and half.
  await expect(page.locator('[data-test="world"]')).not.toHaveAttribute("inert", "");
  await page.setViewportSize({ width: 1200, height: 844 });
  await expect(rail(page)).toHaveAttribute("data-layout", "side");
});

for (const theme of ["galaxy", "alta&scheme=dark", "alta&scheme=light&lang=fr"]) {
  test(`shots: the approved rail, ${theme}`, async ({ page }) => {
    for (const size of ["normal", "wide", "full", "collapsed"]) {
      await open(page, `theme=${theme}&size=${size}`);
      await expect(page).toHaveScreenshot(`rail-${size}-${theme.replace(/&scheme=/, "-").replace(/&lang=/, "-")}.png`, { maxDiffPixelRatio: 0.01 });
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, `theme=${theme}`);
    await expect(page).toHaveScreenshot(`rail-sheet-${theme.replace(/&scheme=/, "-").replace(/&lang=/, "-")}.png`, { maxDiffPixelRatio: 0.01 });
  });
}

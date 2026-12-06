// The tokens page of the UI harness, in the three looks (galaxy, alta Jour, alta Nuit), and motion off. The shots are
// a review aid (baselines in tests/ui/__shots__/, taken on the owner's Mac with Chrome); the state checks are the gate.
import { expect, test } from "@playwright/test";

const LOOKS = [["galaxy", "theme=galaxy"], ["alta-light", "theme=alta&scheme=light"], ["alta-dark", "theme=alta&scheme=dark"]] as const;

for (const [name, q] of LOOKS) {
  test(`tokens page: ${name}`, async ({ page }) => {
    await page.goto(`/?page=tokens&${q}&fonts=off`);
    await expect(page.locator("html[data-ready]")).toHaveCount(1);
    const radius = await page.locator("[data-variant=primary]").evaluate(e => getComputedStyle(e).borderTopLeftRadius);
    // alta: radius 0 everywhere, including what reads a radius through another token.
    if (name.startsWith("alta")) expect(radius).toBe("0px"); else expect(radius).not.toBe("0px");
    await expect(page).toHaveScreenshot(`tokens-${name}.png`, { fullPage: true, maxDiffPixelRatio: 0.01 });
  });
}

test("reduced motion: no animation runs, by the system setting or by data-motion=off", async ({ page }) => {
  const names = async () => page.locator("[data-motion-demo]").evaluateAll(els => els.map(e => getComputedStyle(e).animationName));
  const play = async () => { await page.getByRole("button", { name: "Play" }).click(); };
  await page.goto("/?page=tokens");
  await play();
  expect(await names()).toEqual(["aui-enter", "aui-pulse", "aui-enter"]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?page=tokens");
  await play();
  expect(await names()).toEqual(["none", "none", "none"]);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/?page=tokens&motion=off");
  await play();
  expect(await names()).toEqual(["none", "none", "none"]);
  // The durations themselves drop: a fade is capped at `instant`, a move is 0.
  const dur = await page.locator("alta-provider").evaluate(e => [getComputedStyle(e).getPropertyValue("--aui-dur-base").trim(), getComputedStyle(e).getPropertyValue("--aui-dur-slow").trim()]);
  expect(dur).toEqual(["80ms", "0ms"]);
});

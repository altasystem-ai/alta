import { expect, test } from "@playwright/test";
import { playGuide, resetSave, W } from "./fixtures";

// The guided onboarding (alta.onboarding/0.2), played from the first line to the end on the demo state, on the local
// door: the install quests complete by themselves, the wake quest is played in place, the tour walks the camera to the
// four agents, cutscenes can be skipped (their recap shows), and the world stays locked until the guide ends.

test("the guide plays from hello to the end, then frees the world", async ({ page, request }) => {
  test.setTimeout(120_000);
  await resetSave(request);
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto("/apps/alta.world/?t=e2e-token&guide&host=local");
  await page.waitForFunction(() => (window as any).__world?.eval);
  await expect(page.locator("#guide")).toBeVisible();
  await expect(page.locator("#gStep")).toHaveText(/^1 \/ \d+$/);

  // While guiding, the world does not answer: keys and clicks are held.
  await page.keyboard.press("l");
  await expect(page.locator("#window")).toBeHidden();
  await page.mouse.click(700, 400);
  await expect(page.locator("#panel")).toBeHidden();

  const xp0 = await W(page, "w.eval.xp");
  const played = await playGuide(page);

  await expect(page.locator("#guide")).toBeHidden();
  expect(played.beats.length).toBe(played.total);
  expect(played.cutscenes).toBeGreaterThan(0);
  expect(await W(page, "w.eval.xp")).toBeGreaterThan(xp0);
  for (const uid of ["core.get", "core.install", "core.launch"]) expect(await W(page, `w.eval.views.find(v => v.quest.uid === "${uid}").status`)).toBe("done");
  await page.screenshot({ path: "test-results/guide-end.png" });

  // The world is free again, and the guide does not come back after a reload.
  await page.keyboard.press("l");
  await expect(page.locator("#window")).toBeVisible();
  await page.reload();
  await page.waitForFunction(() => (window as any).__world?.eval);
  await expect(page.locator("#guide")).toBeHidden();
  expect(errors).toEqual([]);
});

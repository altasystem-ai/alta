// The world creator (lot W). On the write server (8798: --allow-forge, a sandbox, so the forge stays offline: the
// fake, never the Claude API): description → agreement → draft → preview → activate → the world changes; then
// archive, and the world leaves the switcher (never erased). On the demo server (no --allow-forge): 403.
import { api, expect, openGame, resetSave, test, W } from "./fixtures";

test("demo server: the forge is refused (403) and the page says why", async ({ page, request }) => {
  expect((await api(request, "demo", "GET", "/api/forge")).status).toBe(403);
  expect((await api(request, "demo", "POST", "/api/forge", { description: "A reef of glass", consent: true })).status).toBe(403);
  expect((await api(request, "demo", "GET", "/api/universes")).status).toBe(200);
  const errors = await openGame(page, "demo");
  await page.keyboard.press("f");
  const pageBox = page.locator('#window [data-forge="page"]');
  await expect(pageBox).toBeVisible();
  await expect(pageBox.locator(".fwhy")).toContainText("--allow-forge");
  await expect(pageBox.locator('[data-forge="create"]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("description → draft → preview → activate: the world changes; archive takes it out", async ({ page, request }, info) => {
  test.setTimeout(60_000);
  await resetSave(request, "write");
  const errors = await openGame(page, "write");
  expect(await W(page, "w.features")).toContain("forge");
  const before = await W(page, "w.universe");

  await page.keyboard.press("f");
  const box = page.locator('#window [data-forge="page"]');
  await expect(box.locator('[data-forge="description"]')).toBeVisible();
  const create = box.locator('[data-forge="create"]');
  const text = "Une ville flottante au-dessus des nuages, des cerfs-volants qui portent les messages";
  await box.locator('[data-forge="description"]').fill(text);
  // The exact text is shown under the agreement; nothing can be sent before the box is ticked.
  await expect(box.locator(".fquote")).toHaveText(text);
  await expect(create).toBeDisabled();
  await box.locator('[data-axis="play"]').check();
  await box.locator('[data-forge="consent"]').check();
  await expect(create).toBeEnabled();
  await page.screenshot({ path: info.outputPath("1-form.png") });
  await create.click();

  // The draft and its preview, drawn by the parametric renderer.
  const preview = page.locator("#window .fpreview");
  await expect(preview).toBeVisible();
  await expect(preview.locator("canvas.fcanvas")).toBeVisible();
  const id = await preview.getAttribute("data-preview");
  expect(id).toMatch(/^[a-z][a-z0-9-]+$/);
  expect(await page.locator(`#window .fitem[data-world="${id}"]`).getAttribute("data-state")).toBe("draft");
  await page.screenshot({ path: info.outputPath("2-preview.png") });

  // Activate: the world changes (palette, name, switcher).
  await preview.locator('[data-forge="activate"]').click();
  await expect.poll(() => W(page, "w.universe")).toBe(id);
  expect(id).not.toBe(before);
  await expect(page.locator("html")).toHaveAttribute("data-universe", id!);
  await expect(page.locator(`#switch button[data-universe="${id}"]`)).toBeVisible();
  await page.waitForTimeout(600);
  await page.screenshot({ path: info.outputPath("3-active.png") });

  // After a reload, the active world is loaded from the server at boot and is still the chosen one.
  await page.reload();
  await page.waitForFunction(() => (window as any).__world?.eval);
  expect(await W(page, "w.universe")).toBe(id);

  // Archive: out of the switcher, still on disk.
  const arch = await api(request, "write", "POST", `/api/universes/${id}/archive`);
  expect(arch.body.state).toBe("archived");
  const list = await api(request, "write", "GET", "/api/universes");
  expect(list.body.packs.find((p: any) => p.id === id).state).toBe("archived");
  expect(list.body.active.find((p: any) => p.id === id)).toBeUndefined();
  await resetSave(request, "write");
  await page.reload();
  await page.waitForFunction(() => (window as any).__world?.eval);
  expect(await W(page, "w.universe")).not.toBe(id);
  expect(errors).toEqual([]);
});

test.describe("in French", () => {
  test.use({ locale: "fr-FR" });

  test("a forged world speaks French (subtitle, party, map words); the form starts empty after a creation", async ({ page, request }) => {
    test.setTimeout(60_000);
    await resetSave(request, "write");
    const errors = await openGame(page, "write");
    await page.keyboard.press("f");
    const box = page.locator('#window [data-forge="page"]');
    await box.locator('[data-forge="description"]').fill("Une forêt profonde au crépuscule, de la mousse, des lucioles et des pierres levées");
    await box.locator('[data-axis="fleet"]').check();
    await box.locator('[data-axis="play"]').check();
    await box.locator('[data-forge="consent"]').check();
    await box.locator('[data-forge="create"]').click();
    const preview = page.locator("#window .fpreview");
    await expect(preview).toBeVisible();
    const id = await preview.getAttribute("data-preview");

    // The form starts again empty: no text, no axis, no agreement, and the button is off.
    await expect(box.locator('[data-forge="description"]')).toHaveValue("");
    for (const a of ["fleet", "play", "agent"]) await expect(box.locator(`[data-axis="${a}"]`)).not.toBeChecked();
    await expect(box.locator('[data-forge="consent"]')).not.toBeChecked();
    await expect(box.locator('[data-forge="create"]')).toBeDisabled();

    // The preview's subtitle and words are the French ones.
    await expect(preview.locator(".fhead .gloss")).toHaveText("Chaque esprit est un bosquet.");
    await expect(preview.locator(".fwords")).toContainText("Tisseur de racines");
    await expect(preview.locator(".fwords")).not.toContainText("Root Weaver");

    // Activated: the party (names on the map too) speaks French.
    await preview.locator('[data-forge="activate"]').click();
    await expect.poll(() => W(page, "w.universe")).toBe(id);
    await expect(page.locator('.frame[data-role="architect"] .who b')).toHaveText("Tisseur de racines");
    await expect(page.locator('.frame[data-role="guardian"] .who b')).toHaveText("Gardien des ronces");

    await api(request, "write", "POST", `/api/universes/${id}/archive`);
    await resetSave(request, "write");
    expect(errors).toEqual([]);
  });
});

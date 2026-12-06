// The UI library's harness opens, and <alta-provider> gives its theme, scheme, language and motion to what is inside.
import { expect, test } from "@playwright/test";

test("the harness mounts the provider with its theme, scheme, language and motion", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));
  await page.goto("/?c=provider&theme=alta&scheme=light&lang=fr&motion=off");
  await expect(page.locator("html[data-ready]")).toHaveCount(1);
  const p = page.locator("alta-provider");
  await expect(p).toHaveAttribute("data-aui", "provider");
  await expect(p).toHaveAttribute("data-aui-theme", "alta");
  await expect(p).toHaveAttribute("data-aui-scheme", "light");
  await expect(p).toHaveAttribute("data-motion", "off");
  await expect(p).toHaveAttribute("lang", "fr");
  expect(await p.evaluate(el => getComputedStyle(el).display)).toBe("contents");
  await expect(p.locator("[data-test=inside]")).toBeVisible();
  expect(errors).toEqual([]);
});

test("the harness lists what it can mount", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("a[href='?c=provider']")).toBeVisible();
});

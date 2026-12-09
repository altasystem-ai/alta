// The five sign-in templates of the SDK (`alta world new signin --template …`), played from the example pack
// (examples/signin/practice.fragment.json, added to the write server's game) with the practice program
// (tests/fakes/bin/alta-signin-practice): what a player sees for each one, and the proof. The screenshots are the ones
// of the docs page "Add a sign-in to your quest" (test-results/, and $WORLD_E2E_SHOTS when set).
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import type { Locator, Page } from "@playwright/test";
import { api, expect, freshChecks, openGame, openInRail, railStep, readCalls, resetSave, test } from "./fixtures";

const HOME = process.env.WORLD_E2E_WRITE_HOME!;
const SHOTS = process.env.WORLD_E2E_SHOTS;
const STATE = join(HOME, ".fake-alta-signin-practice-login");
async function shot(page: Page, el: Locator, name: string) {
  await el.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `test-results/${name}.png` });
  if (SHOTS) {
    mkdirSync(SHOTS, { recursive: true });
    await page.screenshot({ path: join(SHOTS, `${name}.png`) });
    await el.screenshot({ path: join(SHOTS, `${name}-step.png`) }); // the step alone, for the docs
  }
}

test.describe.configure({ mode: "serial" });
test.beforeEach(() => rmSync(STATE, { force: true }));
test.afterAll(() => rmSync(STATE, { force: true }));

/** The practice quest of one template, opened in the quest panel; its sign-in (<alta-signin>), agreed when `agree`. */
async function start(page: Page, request: Parameters<typeof resetSave>[0], flow: string, agree = true) {
  await resetSave(request, "write");
  await api(request, "write", "POST", "/api/save", { v: 2, lang: "en", introSeen: true, onb: { at: "done", done: true } });
  await freshChecks(request);
  await page.setViewportSize({ width: 1400, height: 840 });
  const errors = await openGame(page, "write");
  await openInRail(page, `core.practice-${flow}`);
  const step = railStep(page, "sign-in");
  const signin = step.locator("alta-signin");
  await expect(signin).toHaveAttribute("data-kind", flow);
  const action = signin.locator('alta-agreement [data-part="action"]');
  await expect(action).toBeVisible({ timeout: 15_000 });
  if (agree) await action.click();
  return { step, signin, action, errors };
}
const proven = (step: Locator) => expect(step).toHaveAttribute("data-state", "done", { timeout: 20_000 });

test("link-code: a link to open, a code to paste back", async ({ page, request }) => {
  const { step, signin, errors } = await start(page, request, "link-code");
  await expect(signin.locator('[data-part="link"]')).toHaveAttribute("href", "https://signin.example.com/authorize?session=practice", { timeout: 15_000 });
  // The same link to open on a phone (a VM, a shared screen): a QR code, and a button that copies it.
  await expect(signin.locator('[data-part="qr"] svg[role="img"] path')).toHaveCount(1);
  await expect(signin.locator('[data-part="link-copy"]')).toBeVisible();
  const field = signin.locator('alta-secret-field[data-part="code-field"]');
  await expect(field).toHaveAttribute("data-state", "empty");
  await shot(page, step, "signin-template-link-code");
  await field.click();
  await page.keyboard.type("PRACTICE-OK");
  await signin.locator('[data-part="submit"]').click();
  await proven(step);
  expect(errors).toEqual([]);
});

test("device-code: a link and a short code to type there, nothing to paste", async ({ page, request }) => {
  const { step, signin, errors } = await start(page, request, "device-code");
  await expect(signin.locator('[data-part="code"]')).toHaveText("WXYZ-1234", { timeout: 15_000 });
  await expect(signin.locator('[data-part="link"]')).toHaveAttribute("href", "https://signin.example.com/device");
  await expect(signin.locator('[data-part="code-field"]')).toHaveCount(0);
  await shot(page, step, "signin-template-device-code");
  await proven(step);
  expect(errors).toEqual([]);
});

test("email-link: confirm from an e-mail, the step sees it by itself", async ({ page, request }) => {
  const { step, signin, errors } = await start(page, request, "email-link");
  await expect(signin.locator('[data-part="link"]')).toHaveAttribute("href", "https://signin.example.com/check-your-email", { timeout: 15_000 });
  await shot(page, step, "signin-template-email-link");
  await proven(step);
  expect(errors).toEqual([]);
});

test("secret: a token typed in the page, straight to the program's stdin", async ({ page, request }) => {
  const { step, signin, action, errors } = await start(page, request, "secret", false);
  // <alta-secret-field>: a password input, autocomplete off, in a closed root (tests/ui/secret.spec.ts).
  const field = signin.locator('alta-secret-field[data-part="code-field"]');
  await field.click();
  await page.keyboard.type("practice-token");
  await expect(field).toHaveAttribute("data-state", "filled");
  await shot(page, step, "signin-template-secret");
  const before = readCalls().length;
  await action.click();
  await proven(step);
  const call = readCalls().slice(before).find(c => c.bin === "alta-signin-practice" && c.argv[0] === "login");
  expect(call?.argv).toEqual(["login", "--token"]);
  expect(JSON.stringify(readCalls())).not.toContain("practice-token");
  expect(await page.content()).not.toContain("practice-token");
  expect(errors).toEqual([]);
});

test("tool-browser: the tool's own sign-in, in a Terminal window on this Mac", async ({ page, request }) => {
  const { step, action, errors } = await start(page, request, "tool-browser", false);
  await shot(page, step, "signin-template-tool-browser");
  const before = readCalls().length;
  await action.click();
  await proven(step);
  const calls = readCalls().slice(before);
  expect(calls.some(c => c.bin === "alta-signin-practice" && c.argv.join(" ") === "login --browser")).toBe(true);
  expect(calls.some(c => c.bin === "open" && c.argv[0] === "-a" && c.argv[1] === "Terminal")).toBe(true);
  expect(errors).toEqual([]);
});

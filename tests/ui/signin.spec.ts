// <alta-signin> in a browser, played by the fake client: each kind waits the way it should, the link is a real link
// to the tool's own host, a pasted code goes once to the owner's server and is in no DOM, URL or event, a wrong code
// keeps the field and takes the focus back, the link expires, the kinds switch by keyboard.
import { expect, test, type Page } from "@playwright/test";

const CODE = "paste-me-CODE-77f1e0";
async function listen(page: Page, name: string): Promise<() => Promise<unknown>> {
  await page.evaluate(n => {
    const w = window as unknown as { __ev: Record<string, Promise<unknown>> };
    w.__ev ??= {};
    w.__ev[n] = new Promise(r => document.addEventListener(n, e => r((e as CustomEvent).detail ?? null), { once: true }));
  }, name);
  return () => page.evaluate(n => (window as unknown as { __ev: Record<string, Promise<unknown>> }).__ev[n], name);
}
const open = async (page: Page, q: string) => {
  await page.goto(`/?${q}&fonts=off`);
  await expect(page.locator("html[data-ready]")).toHaveCount(1);
};
const requests = (page: Page) => page.evaluate(() => (window as unknown as { __client: { requests: unknown[] } }).__client.requests);
const signin = (page: Page) => page.locator("alta-signin");

test("link and code: a real link to the tool's host, the code pasted once, then the proof", async ({ page }) => {
  await open(page, "c=signin-live&scenario=signin-link");
  await expect(signin(page)).toHaveAttribute("data-state", "ready");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  const link = page.getByRole("link", { name: "Open claude.ai" });
  await expect(link).toBeVisible();
  expect(await link.evaluate(a => [a.getAttribute("target"), a.getAttribute("rel"), new URL((a as HTMLAnchorElement).href).hostname])).toEqual(["_blank", "noopener noreferrer", "claude.ai"]);
  // Opening is announced with the host only, and the page may keep it (here: it does, so no tab opens in the test).
  const opened = await listen(page, "alta-open-link");
  await page.evaluate(() => document.addEventListener("alta-open-link", e => e.preventDefault(), { once: true }));
  await link.click();
  expect(await opened()).toEqual({ host: "claude.ai" });
  await expect(signin(page)).toHaveAttribute("data-wait", "code");
  await page.locator('alta-signin [data-part="code-field"]').click();
  await page.keyboard.type(CODE);
  await page.getByRole("button", { name: "Validate" }).click();
  await expect(page.getByText("Signed in", { exact: true })).toBeVisible({ timeout: 10_000 });
  await expect(signin(page)).toHaveAttribute("data-state", "done");
  // The code went once, to the input route, and is nowhere else.
  const sent = (await requests(page)).filter(r => JSON.stringify(r).includes(CODE)) as { path: string }[];
  expect(sent.map(r => r.path)).toEqual(["/api/runs/input"]);
  expect(await page.content()).not.toContain(CODE);
  expect(page.url()).not.toContain(CODE);
});

test("a plan that answers late: the button says it is getting ready, then turns on", async ({ page }) => {
  await open(page, "c=signin-live&scenario=signin-link&slow=1500");
  const button = page.getByRole("button", { name: "Sign in", exact: true });
  await expect(signin(page)).toHaveAttribute("data-state", "planning");
  await expect(page.getByRole("status")).toHaveText("Getting it ready… the button turns on in a moment.");
  await expect(button).toHaveAttribute("aria-disabled", "true");
  await expect(button).toHaveAttribute("aria-busy", "true");
  await expect(signin(page)).toHaveAttribute("data-state", "ready", { timeout: 10_000 });
  await expect(page.getByText("Getting it ready…")).toHaveCount(0);
  await expect(button).not.toHaveAttribute("aria-disabled", "true");
});

test("a wrong code: said as an alert, the field emptied and focused again", async ({ page }) => {
  await open(page, "c=signin-live&scenario=signin-link-wrong");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(signin(page)).toHaveAttribute("data-wait", "code");
  await page.locator('alta-signin [data-part="code-field"]').click();
  await page.keyboard.type("not-the-code");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alert")).toHaveText("This code was refused. Copy it again from the page, then paste it here.");
  await expect(signin(page)).toHaveAttribute("data-problem", "refused");
  await expect(signin(page)).toHaveAttribute("data-state", "waiting");
  expect(await page.evaluate(() => document.activeElement?.getAttribute("data-part"))).toBe("code-field");
  expect(await page.locator('alta-signin [data-part="code-field"]').evaluate(e => (e as unknown as { filled: boolean }).filled)).toBe(false);
  await page.keyboard.type(CODE);
  await page.keyboard.press("Enter");
  await expect(signin(page)).toHaveAttribute("data-state", "done", { timeout: 10_000 });
});

test("device code: large, spelled for a screen reader, copied with a word", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page, "c=signin-live&scenario=signin-device");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  const code = page.locator('alta-signin output[data-part="code"]');
  await expect(code).toHaveText("K7QM-4XPD");
  await expect(code).toHaveAttribute("aria-label", "Code: K 7 Q M - 4 X P D");
  await page.getByRole("button", { name: "Copy", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Copied" })).toHaveCount(1);
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("K7QM-4XPD");
  await expect(signin(page)).toHaveAttribute("data-state", "done", { timeout: 15_000 });
});

test("e-mail, key and Terminal kinds each end on the proof", async ({ page }) => {
  for (const [scenario, wait] of [["signin-email", "email"], ["signin-tool", "tool"]]) {
    await open(page, `c=signin-live&scenario=${scenario}`);
    await page.getByRole("button", { name: /Sign in|Terminal/ }).first().click();
    await expect(signin(page)).toHaveAttribute("data-wait", wait);
    await expect(signin(page)).toHaveAttribute("data-state", "done", { timeout: 15_000 });
  }
  await open(page, "c=signin-live&scenario=signin-secret");
  const action = page.locator('alta-signin alta-agreement [data-part="action"]');
  await expect(action).toHaveAttribute("aria-description", "Fill in your key first");
  await page.locator('alta-signin [data-part="code-field"]').click();
  await page.keyboard.type("sk-not-a-real-key-123");
  await action.click();
  await expect(signin(page)).toHaveAttribute("data-state", "done", { timeout: 10_000 });
  expect(await page.content()).not.toContain("sk-not-a-real-key-123");
});

test("the link expires: the run is stopped, Start again starts it anew by itself", async ({ page }) => {
  await open(page, "c=signin-live&scenario=signin-expire&expire");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByText("The link expired.")).toBeVisible({ timeout: 10_000 });
  await expect(signin(page)).toHaveAttribute("data-state", "expired");
  await page.getByRole("button", { name: "Start again" }).click();
  // A second run was agreed to, with no press on Sign in (this clock makes its link expire too).
  await expect.poll(() => page.evaluate(() => (window as unknown as { __client: { requests: { path: string }[] } }).__client.requests.filter(r => r.path === "/api/runs/run").length)).toBe(2);
});

test("the kinds: a radiogroup moved by arrows; a hosted machine has no Terminal kind to run", async ({ page }) => {
  await open(page, "c=signin-live&scenario=signin-link");
  const group = page.getByRole("radiogroup", { name: "How to sign in" });
  await expect(group.getByRole("radio", { checked: true })).toHaveText("A link, then a code");
  const switched = await listen(page, "alta-signin-switch");
  await group.getByRole("radio", { checked: true }).focus();
  await page.keyboard.press("ArrowRight");
  expect(await switched()).toEqual({ kind: "tool-browser" });
  await expect(group.getByRole("radio", { checked: true })).toHaveText("In a Terminal window");
  await expect(page.locator("alta-signin")).toHaveAttribute("data-kind", "tool-browser");
  expect(await page.evaluate(() => document.activeElement?.textContent)).toBe("In a Terminal window");
  await open(page, "c=signin&state=blocked · no screen");
  await expect(page.getByText("This way needs a screen on this machine. Choose another way.")).toBeVisible();
  await expect(page.locator("alta-signin alta-agreement")).toHaveCount(0);
});

for (const theme of ["galaxy", "alta&scheme=dark"]) {
  test(`shots: sign-in, ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, `page=kitchen&only=signin&theme=${theme}&motion=off`);
    await expect(page).toHaveScreenshot(`signin-${theme.replace(/&scheme=/, "-")}.png`, { fullPage: true, maxDiffPixelRatio: 0.01 });
  });
}

test("Install it first agreed: the missing program's own card and its Install button, never a bare Sign in", async ({ page }) => {
  await open(page, "page=kitchen&only=signin&motion=off");
  const cell = page.locator('[data-cell="installing first"] alta-signin');
  await expect(cell.getByRole("group", { name: "Install Codex" })).toBeVisible();
  await expect(cell.getByRole("button", { name: "Install" })).toBeVisible();
  await expect(cell.getByRole("button", { name: "Sign in" })).toHaveCount(0);
});

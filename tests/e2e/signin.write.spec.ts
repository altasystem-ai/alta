// The wake quest's sign-in, played as a player does on the write server (capability setup on, fake programs): the
// step's plan card, the agreement, then the sign-in in the player's own browser: the fake `claude auth login` (run with
// $BROWSER set to a program that opens nothing) prints its link, the page shows it as a button and a code field; a
// wrong paste is said in one sentence, a refused code ends the run with "Start again", the right code signs in and the
// step proves itself; same for connecting OpenClaw. Screenshots at 1400x840 and 390x844 go to test-results/ (and to
// $WORLD_E2E_SHOTS when set).
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { api, expect, freshChecks, openGame, railStep, readCalls, resetSave, test } from "./fixtures";

const SHOTS = process.env.WORLD_E2E_SHOTS;
async function shot(page: Page, name: string) {
  await page.screenshot({ path: `test-results/${name}.png` });
  if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${name}.png`) }); }
}
const PHONE = { width: 390, height: 844 }, DESK = { width: 1400, height: 840 };

/** The fakes' machine before the sign-in: OpenClaw installed (the machine part), the Daemon named, nobody signed in. */
function beforeSignIn() {
  const home = process.env.WORLD_E2E_WRITE_HOME!, steps = join(home, ".local/state/alta/steps");
  mkdirSync(steps, { recursive: true });
  writeFileSync(join(steps, "machine.json"), JSON.stringify({ part: "machine", status: "ok", at: new Date().toISOString(), engine: "fake", summary: {} }));
  writeFileSync(join(home, ".fake-openclaw-agents.json"), JSON.stringify({ main: "Nova" }));
  for (const f of [".fake-claude-login", ".fake-claude-login-skip", ".fake-openclaw-models.json"]) rmSync(join(home, f), { force: true });
}

test("sign in to Claude in the player's own browser, then connect OpenClaw: link, code, proof", async ({ page, request }) => {
  test.setTimeout(90_000);
  beforeSignIn();
  await resetSave(request, "write");
  const before = readCalls().length; // the journal of the fakes is shared by every test of the write server
  await api(request, "write", "POST", "/api/save", {
    v: 2, lang: "en", introSeen: true, onb: { at: "wake" },
    answers: { "answers.wake.mind": "claude", "answers.wake.name": "Nova" }, seen: { "trailer:space": true },
  });
  await freshChecks(request); // the machine as it is now, not the checks of the spec before
  await page.setViewportSize(DESK);
  const errors = await openGame(page, "write", "nointro&guide");
  // The quest panel shows the step to do now: the sign-in (<alta-signin>).
  const now = railStep(page, "signin-claude");
  await expect(now).toHaveAttribute("aria-current", "step", { timeout: 15_000 });
  // The film step is proven by the game itself (the trailer was seen).
  await expect(railStep(page, "film")).toHaveAttribute("data-state", "done");

  const signin = now.locator("alta-signin");
  await expect(signin).toHaveAttribute("data-kind", "link-code");
  // On this Mac (a screen and Terminal), the Terminal window stays the other way.
  await expect(signin.locator('[data-part="kind"]')).toHaveText(["A link, then a code", "In a Terminal window"]);
  await page.waitForTimeout(500);
  await shot(page, "signin-1-card");
  await signin.locator('alta-agreement [data-part="action"]').click();

  // The link, as a button that opens a new tab of this browser; the code field, a password field.
  const open = signin.locator('[data-part="link"]');
  await expect(open).toBeVisible({ timeout: 15_000 });
  expect(new URL((await open.getAttribute("href"))!).hostname).toBe("claude.ai");
  await expect(open).toHaveAttribute("target", "_blank");
  await expect(open).toHaveAttribute("rel", /noopener/);
  await expect(signin.locator('[data-part="alternative"]')).toBeVisible();
  const field = signin.locator('alta-secret-field[data-part="code-field"]');
  await expect(field).toHaveAttribute("data-state", "empty");
  await shot(page, "signin-2-link");
  if (SHOTS) await now.screenshot({ path: join(SHOTS, "signin-2-link-step.png") }); // the step alone, for the docs
  await page.setViewportSize(PHONE);
  await page.waitForTimeout(800);
  await field.scrollIntoViewIfNeeded();
  await shot(page, "signin-2-link-phone");
  await page.setViewportSize(DESK);
  const paste = async (code: string) => {
    await field.click();
    await page.keyboard.type(code);
    await expect(field).toHaveAttribute("data-state", "filled");
    await signin.locator('[data-part="submit"]').click();
  };

  // Half a code: said in one sentence, the program still waits, the field is empty again.
  await paste("good-code");
  await expect(signin.locator('[data-part="problem"]')).toHaveText("This does not look like the whole code. Copy it again, all of it.", { timeout: 10_000 });
  await expect(field).not.toHaveAttribute("data-state", "filled");
  await shot(page, "signin-3-problem");

  // A refused code ends the run: one sentence and "Start again" (a new link).
  await paste("wrong-code#fake-state");
  await expect(signin).toHaveAttribute("data-state", "failed", { timeout: 15_000 });
  await expect(signin.locator('[data-part="note"]')).toBeVisible();
  await shot(page, "signin-4-refused");
  await page.setViewportSize(PHONE);
  await page.waitForTimeout(800);
  await signin.locator('[data-part="again"]').scrollIntoViewIfNeeded();
  await shot(page, "signin-4-refused-phone");
  await page.setViewportSize(DESK);
  await signin.locator('[data-part="again"]').click();
  const agree = signin.locator('alta-agreement [data-part="action"]');
  await expect(open.or(agree)).toBeVisible({ timeout: 15_000 });
  if (await agree.isVisible().catch(() => false)) await agree.click();

  // The right code: signed in, the step proves itself.
  await expect(field).toBeVisible({ timeout: 15_000 });
  await paste("good-code#fake-state");
  await expect(railStep(page, "connect-claude")).toHaveAttribute("aria-current", "step", { timeout: 20_000 });
  await expect(railStep(page, "signin-claude")).toHaveAttribute("data-state", "done");
  await shot(page, "signin-5-done");

  // The code is nowhere the page can read back, nor in the run's journal.
  const runs = JSON.stringify((await api(request, "write", "GET", "/api/runs")).body);
  expect(runs).not.toContain("good-code");
  expect(runs).not.toContain("wrong-code");
  expect(await page.content()).not.toContain("good-code#");

  // No Terminal window, no browser opened on the server for the sign-in: the link went to the page only.
  const signinCalls = readCalls().slice(before);
  expect(signinCalls.filter(c => c.bin === "open")).toEqual([]);
  expect(signinCalls.filter(c => c.bin === "claude" && c.argv.join(" ") === "auth login").length).toBe(2);
  expect(JSON.stringify(signinCalls)).not.toContain("good-code");

  const connect = railStep(page, "connect-claude");
  await expect(connect.locator("alta-plan-card")).toContainText("openclaw models auth login --provider anthropic --method cli --set-default", { timeout: 15_000 });
  await connect.locator('alta-agreement [data-part="action"]').click();
  await expect(railStep(page, "connect-claude")).toHaveAttribute("data-state", "done", { timeout: 20_000 });

  const calls = readCalls().slice(before);
  expect(calls.some(c => c.bin === "openclaw" && c.argv.join(" ") === "models auth login --provider anthropic --method cli --set-default")).toBe(true);
  expect(errors).toEqual([]);
});

test("without the right, the step says which option is missing", async ({ page, request }) => {
  // The demo server has no capability: no action is offered, and the step says --allow-setup.
  await resetSave(request, "demo");
  await api(request, "demo", "POST", "/api/save", { v: 2, lang: "fr", introSeen: true, onb: { at: "wake" }, answers: { "answers.wake.mind": "claude", "answers.wake.name": "Nova" }, seen: { "trailer:space": true } });
  // The guide steps aside from a step that cannot run here; the quest panel still shows the step.
  await openGame(page, "demo");
  await expect.poll(() => page.evaluate(() => (window as any).__world.rail)).toBe("core.wake");
  // On the demo machine nothing is installed: the step that brings OpenClaw (the machine part) waits, and says why.
  const now = railStep(page, "machine");
  await expect(now).not.toHaveAttribute("aria-current", "step");
  await expect(now.locator("alta-agreement")).toHaveCount(0);
  await expect(now.locator('[data-part="locked-reason"]')).toContainText("--allow-setup");
  await resetSave(request, "demo");
});

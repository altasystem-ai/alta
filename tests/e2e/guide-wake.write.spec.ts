// "Wake your Daemon" in the guide, the details a player sees on a blank machine: the consent of alta-os first, the mind
// is chosen right after the machine (its answer kept in the chart's release), the narrator being the universe's own word until the Daemon is named (the name, asked once the mind is
// ready, is played in guide-install.write.spec.ts), in the quest panel a done step folds, a
// past choice opens again from its Change button and is changed there (never an internal name), the local model's download
// reads as progress (never as a failure), and a Terminal window that stopped is not said to be open: "Open it
// again", and the way back to the choice. Screenshots go to test-results/ (and to $ALTA_E2E_SHOTS when set).
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { answerChart, api, expect, forgetRelease, freshChecks, nowStep, openGame, proven, railStep, readCalls, resetSave, showRun, test, pick } from "./fixtures";

const HOME = process.env.ALTA_E2E_WRITE_HOME!;
const SHOTS = process.env.ALTA_E2E_SHOTS;
async function shot(page: Page, name: string) {
  await page.screenshot({ path: `test-results/${name}.png` });
  if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${name}.png`) }); }
}
const PHONE = { width: 390, height: 844 }, DESK = { width: 1400, height: 840 };

/** A blank machine for the fakes: no part applied, no sign-in, no name, no release of alta-os (no consent, no answer). */
function blankMachine() {
  rmSync(join(HOME, ".local/state/alta/steps"), { recursive: true, force: true });
  forgetRelease();
  for (const f of [".fake-alta.json", ".fake-openclaw-agents.json", ".openclaw/workspace/IDENTITY.md", ".fake-claude-login", ".fake-claude-login-skip", ".fake-openclaw-models.json",
    ".fake-openclaw-config.json", ".fake-alta-step.json"]) rmSync(join(HOME, f), { force: true });
}
const engineSwitch = (o: { lineMs?: number } | null) => {
  const f = join(HOME, ".fake-alta-step.json");
  if (o) writeFileSync(f, JSON.stringify(o)); else rmSync(f, { force: true });
};
/** A step of the quest panel, once it is the step to do now. */
const now = nowStep;
/** The release of alta-os on the write server (its answers), or null. */
const release = () => { try { return JSON.parse(readFileSync(join(HOME, ".local/state/alta/charts/alta-os/release.json"), "utf8")); } catch { return null; } };
/** The panel on demand's every step (its "All steps"), where a done step shows its Change button. */
async function allSteps(page: Page) {
  const rail = page.locator("#rail");
  if (await rail.getAttribute("data-view") !== "chain") await rail.locator('[data-part="all-steps"]').click();
  await expect(rail).toHaveAttribute("data-view", "chain");
}
/** Its agreement's action (the plan card's "Install", the sign-in's "Sign in"). */
const agree = (page: Page, id: string) => now(page, id).locator('alta-agreement [data-part="action"]').first();

test.describe.configure({ mode: "serial" });
test.afterAll(() => { blankMachine(); });

test("in French, before the naming, the narrator is the universe's own word", async ({ page, request }) => {
  blankMachine();
  await resetSave(request, "write");
  await api(request, "write", "POST", "/api/save", { v: 2, lang: "fr", introSeen: true, onb: { at: "wake" }, seen: { "trailer:space": true } });
  await freshChecks(request);
  const errors = await openGame(page, "write", "nointro&guide");
  await expect(page.locator("#gWho")).toHaveText("Le Daemon");
  expect(errors).toEqual([]);
});

test("clicks and drags never select the guide card's chrome; the narrator's line and Details stay selectable", async ({ page, request }) => {
  blankMachine();
  await resetSave(request, "write");
  await api(request, "write", "POST", "/api/save", { v: 2, lang: "en", introSeen: true, onb: { at: "wake" }, seen: { "trailer:space": true } });
  await freshChecks(request);
  await page.setViewportSize(DESK);
  const errors = await openGame(page, "write", "nointro&guide");
  await expect(now(page, "consent")).toBeVisible({ timeout: 20_000 });
  const sel = (q: string) => page.locator(q).first().evaluate(n => getComputedStyle(n).userSelect);
  for (const q of ["#gWho", "#rail button"]) expect(await sel(q), q).toBe("none");
  expect(await sel("#gSay")).toBe("text");
  // A drag over the whole card, and a triple click on its corner: nothing of the card is selected.
  const box = (await page.locator(".gCard").boundingBox())!;
  await page.mouse.move(box.x + 8, box.y + 8);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 8, box.y + box.height - 8, { steps: 8 });
  await page.mouse.up();
  await page.locator(".gCard").click({ clickCount: 3, position: { x: 8, y: 8 } });
  const picked = await page.evaluate(() => String(window.getSelection() ?? ""));
  expect(picked.replace(/\s+/g, "")).not.toMatch(/Wake|Iagree/);
  await shot(page, "wake-0-no-selection");
  // The narrator's line can still be selected (to copy it), once its typing is over (each typed letter redraws it).
  await page.waitForFunction(() => { const b = document.getElementById("gSay"); return !!b?.dataset.full && b.textContent === b.dataset.full; });
  await page.locator("#gSay").click({ clickCount: 3 });
  expect((await page.evaluate(() => String(window.getSelection() ?? ""))).trim().length).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test("on a machine with less than 16 GB, the local model is greyed with its reason, never recommended", async ({ page, request }) => {
  blankMachine();
  // The machine part already applied, the consent given: the mind is the step to do now.
  mkdirSync(join(HOME, ".local/state/alta/steps"), { recursive: true });
  writeFileSync(join(HOME, ".local/state/alta/steps/machine.json"), JSON.stringify({ part: "machine", status: "ok", at: new Date().toISOString(), engine: "v0.0.0-fake", summary: {} }));
  await resetSave(request, "write");
  await answerChart(request);
  await api(request, "write", "POST", "/api/save", { v: 2, lang: "en", introSeen: true, onb: { at: "wake" }, seen: { "trailer:space": true } });
  await freshChecks(request);
  await page.setViewportSize(DESK);
  // The test server measures a big machine (ALTA_HOST_MACHINE); the demo state takes ?machine= instead, as a small Mac would say.
  for (const [memory, off] of [[8, true], [16, false]] as const) {
    const errors = await openGame(page, "write", `nointro&guide&machine=memory:${memory}Gi`);
    const mind = now(page, "need-mind");
    await expect(mind.locator('[data-part="choice"]')).toHaveCount(3, { timeout: 20_000 });
    const local = mind.locator('[data-part="choice"][data-choice="local"]');
    if (off) {
      await expect(local).toHaveAttribute("data-state", "off");
      await expect(local).toHaveAttribute("aria-disabled", "true");
      await expect(local.locator('[data-part="choice-why"]')).toHaveText("Needs 16 GB of memory (this machine: 8 GB).");
      await expect(local.locator('[data-part="tag"]')).toHaveCount(0);
      // The recommended one can be picked, and comes first.
      await expect(mind.locator('[data-part="choice"]').first()).toHaveAttribute("data-choice", "claude");
      await expect(mind.locator('[data-part="choice"][data-choice="claude"] [data-part="tag"]')).toBeVisible();
      await shot(page, "wake-0-local-greyed");
      await local.click({ force: true });
      await page.waitForTimeout(400);
      await expect(now(page, "need-mind")).toBeVisible();
      // Nothing kept: the release has no mind.
      expect(release()?.bindings?.mind).toBeUndefined();
    } else {
      await expect(local).not.toHaveAttribute("data-state", "off");
      await expect(local.locator('[data-part="choice-hint"]')).toHaveText("Everything stays here. It needs room.");
    }
    expect(errors).toEqual([]);
  }
  blankMachine();
});

test("Wake your Daemon: the mind right after the machine, the choice folded and changed in one click, the stopped window, the model's download", async ({ page, request }) => {
  test.setTimeout(180_000);
  blankMachine();
  await resetSave(request, "write");
  await api(request, "write", "POST", "/api/save", { v: 2, lang: "en", introSeen: true, onb: { at: "wake" }, seen: { "trailer:space": true } });
  await freshChecks(request);
  await page.setViewportSize(DESK);
  const errors = await openGame(page, "write", "nointro&guide");
  await expect(page.locator("#gWho")).toHaveText("The Daemon");

  // The consent first: what the chart asks for, one yes.
  await expect(now(page, "consent")).toBeVisible({ timeout: 20_000 });
  await now(page, "consent").locator('[data-part="action"]').click();
  // The machine, slowly: the run's sentence is its current line, then the step proves itself.
  engineSwitch({ lineMs: 300 });
  await expect(agree(page, "part-machine")).toBeVisible({ timeout: 20_000 });
  await agree(page, "part-machine").click();
  // The panel closes while it runs (its chip): the chip opens it again; the bar says the run's line.
  await showRun(page);
  const bar = now(page, "part-machine").locator('alta-run-progress [data-part="bar"]');
  await expect(bar).toBeVisible();
  await expect(bar).toHaveAttribute("aria-valuetext", /\S/, { timeout: 10_000 });
  await shot(page, "wake-1-running");
  await proven(page, "part-machine", 40_000);
  engineSwitch(null);

  // The mind comes right after the machine, before the name (asked once the Daemon can think): no name yet.
  const mind = now(page, "need-mind");
  await expect(mind).toBeVisible();
  await expect(page.locator("#gWho")).toHaveText("The Daemon");
  await expect(page.locator('#gSay')).toHaveAttribute("data-full", /My mind is the model that thinks for me/);
  // The choice alone in the panel, the cards in view.
  await expect(mind.locator('[data-part="choice"]')).toHaveCount(3);
  await expect(mind.locator('[data-part="choice"]').first()).toBeInViewport();
  await shot(page, "wake-2-choice");
  await page.setViewportSize(PHONE);
  await page.waitForTimeout(800); // the sheet's own entrance
  await shot(page, "wake-2-choice-phone");
  await page.setViewportSize(DESK);
  await pick(mind, "claude");

  // The chosen step, among every step: its Change button opens it again, with the three cards, Claude picked; no
  // internal name anywhere.
  const signin = now(page, "signin-need-claude");
  await expect(signin).toBeVisible();
  await allSteps(page);
  const mindStep = railStep(page, "need-mind");
  await expect(mindStep.locator('[data-part="step-value"]')).toHaveText("My Claude subscription");
  await mindStep.locator('[data-part="change"]').click();
  await expect(mindStep.locator('[data-part="choice"][data-choice="claude"]')).toHaveAttribute("aria-checked", "true");
  await shot(page, "wake-3-change");
  expect(await page.locator("#rail").innerText()).not.toMatch(/core\.wake|step core/);
  await page.setViewportSize(PHONE);
  await page.waitForTimeout(800);
  await mindStep.scrollIntoViewIfNeeded();
  await shot(page, "wake-3-change-phone");
  await page.setViewportSize(DESK);
  // The same answer picked again: nothing changes, the sign-in is still the step to do; the step folds again.
  await pick(mindStep, "claude");
  await expect(signin).toBeVisible();
  await expect(mindStep.locator('[data-part="choice"]')).toHaveCount(0);

  // Sign in, the other way on this Mac: a Terminal window. The player closes it without signing in. The step stops
  // saying it is open.
  writeFileSync(join(HOME, ".fake-claude-login-skip"), "");
  await allSteps(page);
  const box = signin.locator("alta-signin");
  await box.locator('[data-part="kind"]', { hasText: "In a Terminal window" }).click();
  await expect(box).toHaveAttribute("data-kind", "tool-browser");
  const terminals = () => readCalls().filter(c => c.bin === "open" && c.argv[0] === "-a").length;
  const before = terminals();
  await agree(page, "signin-need-claude").click();
  await expect.poll(terminals, { timeout: 15_000 }).toBe(before + 1);
  await expect(box).toHaveAttribute("data-state", "failed", { timeout: 20_000 });
  await expect(box.locator('[data-part="show-window"]')).toHaveCount(0);
  await expect(box.locator('[data-part="note"]')).toHaveText("The Terminal window has stopped, and I don't see you signed in yet.");
  await expect(box.locator('[data-part="again"]')).toHaveText("Open it again");
  await shot(page, "wake-4-window-stopped");
  await page.setViewportSize(PHONE);
  await page.waitForTimeout(800);
  await shot(page, "wake-4-window-stopped-phone");
  await page.setViewportSize(DESK);

  // "Open it again": the window opens again after the agreement, and stops again here.
  await box.locator('[data-part="again"]').click();
  await agree(page, "signin-need-claude").click();
  await expect.poll(terminals, { timeout: 15_000 }).toBe(before + 2);
  await expect(box).toHaveAttribute("data-state", "failed", { timeout: 20_000 });

  // Back to the choice (its Change button): the local model. Its download (the part mind) reads as progress, never as
  // "did not answer".
  await allSteps(page);
  await mindStep.locator('[data-part="change"]').click();
  await pick(mindStep, "local");
  // First the local model is bound into OpenClaw (the need's bind, as for any mind), then the part mind downloads it.
  await expect(agree(page, "part-bind-need-mind")).toBeVisible({ timeout: 15_000 });
  await agree(page, "part-bind-need-mind").click();
  await proven(page, "part-bind-need-mind", 20_000);
  engineSwitch({ lineMs: 450 });
  await expect(agree(page, "part-mind")).toBeVisible({ timeout: 15_000 });
  await agree(page, "part-mind").click();
  await showRun(page);
  const mbar = now(page, "part-mind").locator('alta-run-progress [data-part="bar"]');
  const seen = new Set<string>();
  await expect.poll(async () => { const t = (await mbar.getAttribute("aria-valuetext").catch(() => null)) ?? ""; seen.add(t); return t; }, { timeout: 20_000, intervals: [150] }).toBe("The model in OpenClaw");   // its phase, with the bound runtime's name
  await shot(page, "wake-5-model-download");
  for (const t of seen) expect(t).not.toMatch(/did not answer|Ollama/);
  await expect(now(page, "part-mind").locator('alta-run-progress [data-part="percent"]')).toHaveText(/^\d+ %$/);
  await now(page, "part-mind").locator('alta-run-progress [data-part="stop"]').click();
  engineSwitch(null);
  expect(errors).toEqual([]);
});

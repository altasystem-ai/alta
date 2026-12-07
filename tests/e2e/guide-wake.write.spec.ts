// "Wake your Daemon" in the guide, the details a player sees on a blank machine: the mind is chosen right after the
// machine, the narrator being the universe's own word until the Daemon is named (the name, asked once the mind is
// ready, is played in guide-install.write.spec.ts), in the quest panel a done step folds, a
// past choice opens again from its head and is changed there (never an internal name), the local model's download
// reads as progress (never as a failure), and a Terminal window that stopped is not said to be open: "Open it
// again", and the way back to the choice. Screenshots go to test-results/ (and to $WORLD_E2E_SHOTS when set).
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { api, expect, freshChecks, openGame, railStep, readCalls, resetSave, test } from "./fixtures";

const HOME = process.env.WORLD_E2E_WRITE_HOME!;
const SHOTS = process.env.WORLD_E2E_SHOTS;
async function shot(page: Page, name: string) {
  await page.screenshot({ path: `test-results/${name}.png` });
  if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${name}.png`) }); }
}
const PHONE = { width: 390, height: 844 }, DESK = { width: 1400, height: 840 };

/** A blank machine for the fakes: no part applied, no sign-in, no name. */
function blankMachine() {
  rmSync(join(HOME, ".local/state/alta/steps"), { recursive: true, force: true });
  for (const f of [".fake-alta.json", ".fake-openclaw-agents.json", ".fake-claude-login", ".fake-claude-login-skip", ".fake-openclaw-models.json",
    ".fake-openclaw-config.json", ".fake-alta-step.json"]) rmSync(join(HOME, f), { force: true });
}
const engineSwitch = (o: { lineMs?: number } | null) => {
  const f = join(HOME, ".fake-alta-step.json");
  if (o) writeFileSync(f, JSON.stringify(o)); else rmSync(f, { force: true });
};
/** A step of the quest panel, once it is the step to do now. */
const now = (page: Page, id: string) => page.locator(`#rail [data-part="step"][aria-current="step"][data-step="${id}"]`);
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
  await expect(now(page, "machine")).toBeVisible({ timeout: 20_000 });
  const sel = (q: string) => page.locator(q).first().evaluate(n => getComputedStyle(n).userSelect);
  for (const q of ["#gWho", '#rail [data-part="step-head"]', "#rail button"]) expect(await sel(q), q).toBe("none");
  expect(await sel("#gSay")).toBe("text");
  // A drag over the whole card, and a triple click on the step: nothing of the card is selected.
  const box = (await page.locator(".gCard").boundingBox())!;
  await page.mouse.move(box.x + 8, box.y + 8);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 8, box.y + box.height - 8, { steps: 8 });
  await page.mouse.up();
  await now(page, "machine").locator('[data-part="step-head"]').first().click({ clickCount: 3 });
  const picked = await page.evaluate(() => String(window.getSelection() ?? ""));
  expect(picked.replace(/\s+/g, "")).not.toMatch(/Prepare|Wake|Install/);
  await shot(page, "wake-0-no-selection");
  // The narrator's line can still be selected (to copy it).
  await page.locator("#gSay").click({ clickCount: 3 });
  expect((await page.evaluate(() => String(window.getSelection() ?? ""))).trim().length).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test("on a machine with less than 16 GB, the local model is greyed with its reason, never recommended", async ({ page, request }) => {
  blankMachine();
  // The machine part already applied: the mind is the step to do now.
  mkdirSync(join(HOME, ".local/state/alta/steps"), { recursive: true });
  writeFileSync(join(HOME, ".local/state/alta/steps/machine.json"), JSON.stringify({ part: "machine", status: "ok", at: new Date().toISOString(), engine: "v0.0.0-fake", summary: {} }));
  await resetSave(request, "write");
  await api(request, "write", "POST", "/api/save", { v: 2, lang: "en", introSeen: true, onb: { at: "wake" }, seen: { "trailer:space": true } });
  await freshChecks(request);
  await page.setViewportSize(DESK);
  // The test server measures a big machine (WORLD_HOST_MACHINE); the demo state takes ?machine= instead, as a small Mac would say.
  for (const [memory, off] of [[8, true], [16, false]] as const) {
    const errors = await openGame(page, "write", `nointro&guide&machine=memory:${memory}Gi`);
    const mind = now(page, "mind");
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
      await expect(now(page, "mind")).toBeVisible();
      expect(await api(request, "write", "GET", "/api/save").then(r => r.body?.answers?.["answers.wake.mind"])).toBeUndefined();
    } else {
      await expect(local).not.toHaveAttribute("data-state", "off");
      await expect(local.locator('[data-part="choice-hint"]')).toHaveText("Everything stays here. It needs room.");
    }
    expect(errors).toEqual([]);
  }
  // A step that needs more than the machine has (its `resources`): the line says what is missing, and no "Do it". The
  // local mind chosen earlier (an older save), then the machine measured smaller, in French.
  await page.goto("about:blank"); // the page before keeps its own save: closed first
  await api(request, "write", "POST", "/api/save", { v: 2, lang: "fr", introSeen: true, onb: { at: "wake" }, seen: { "trailer:space": true }, answers: { "answers.wake.mind": "local" } });
  const errors = await openGame(page, "write", "nointro&guide&machine=memory:8Gi,disk:4Gi");
  const model = now(page, "local-model");
  await expect(model).toBeVisible({ timeout: 20_000 });
  await expect(model.locator('[data-part="short"]')).toHaveText("Il faut 16 Go de mémoire (cette machine : 8 Go) et 10 Go libres sur le disque (cette machine : 4 Go).");
  await expect(model.locator('alta-plan-card, alta-agreement, [data-part="controls"] button')).toHaveCount(0);
  await shot(page, "wake-0-local-model-short");
  expect(errors).toEqual([]);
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

  // The machine, slowly: the run's sentence is its current line, then the step proves itself.
  engineSwitch({ lineMs: 300 });
  await expect(agree(page, "machine")).toBeVisible({ timeout: 20_000 });
  await agree(page, "machine").click();
  const line = now(page, "machine").locator('alta-run-progress [data-part="line"]');
  await expect(line).not.toHaveText("", { timeout: 10_000 });
  await expect(now(page, "machine").locator('alta-run-progress [data-part="bar"]')).toBeVisible();
  await shot(page, "wake-1-running");
  await expect(railStep(page, "machine")).toHaveAttribute("data-state", "done", { timeout: 40_000 });
  engineSwitch(null);

  // The mind comes right after the machine, before the name (asked once the Daemon can think): no name yet.
  const mind = now(page, "mind");
  await expect(mind).toBeVisible();
  await expect(page.locator("#gWho")).toHaveText("The Daemon");
  await expect(page.locator('#gSay')).toHaveAttribute("data-full", /My mind is the model that thinks for me/);
  // The choice: the steps done are folded to their line, the cards in view.
  await expect(mind.locator('[data-part="choice"]')).toHaveCount(3);
  await expect(railStep(page, "machine")).not.toHaveAttribute("data-open", "");
  await expect(mind.locator('[data-part="choice"]').first()).toBeInViewport();
  await shot(page, "wake-2-choice");
  await page.setViewportSize(PHONE);
  await page.waitForTimeout(800); // the sheet's own entrance
  await shot(page, "wake-2-choice-phone");
  await page.setViewportSize(DESK);
  await mind.locator('[data-part="choice"][data-choice="claude"]').click();

  // The chosen step: its head (a button) opens it again, with the three cards, Claude picked; no internal name anywhere.
  const signin = now(page, "signin-claude");
  await expect(signin).toBeVisible();
  const mindStep = railStep(page, "mind");
  await expect(mindStep.locator('[data-part="step-value"]')).toHaveText("My Claude subscription");
  await mindStep.locator('[data-part="step-head"]').click();
  await expect(mindStep.locator('[data-part="choice"][data-choice="claude"]')).toHaveAttribute("aria-checked", "true");
  await shot(page, "wake-3-change");
  expect(await page.locator("#rail").innerText()).not.toMatch(/core\.wake|step core/);
  await page.setViewportSize(PHONE);
  await page.waitForTimeout(800);
  await mindStep.scrollIntoViewIfNeeded();
  await shot(page, "wake-3-change-phone");
  await page.setViewportSize(DESK);
  // The same answer picked again: nothing changes, the sign-in is still the step to do; the step folds again.
  await mindStep.locator('[data-part="choice"][data-choice="claude"]').click();
  await expect(signin).toBeVisible();
  await expect(mindStep.locator('[data-part="step-head"]')).toHaveAttribute("aria-expanded", "false");

  // Sign in, the other way on this Mac: a Terminal window. The player closes it without signing in. The step stops
  // saying it is open.
  writeFileSync(join(HOME, ".fake-claude-login-skip"), "");
  const box = signin.locator("alta-signin");
  await box.locator('[data-part="kind"]', { hasText: "In a Terminal window" }).click();
  await expect(box).toHaveAttribute("data-kind", "tool-browser");
  const terminals = () => readCalls().filter(c => c.bin === "open" && c.argv[0] === "-a").length;
  const before = terminals();
  await agree(page, "signin-claude").click();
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
  await agree(page, "signin-claude").click();
  await expect.poll(terminals, { timeout: 15_000 }).toBe(before + 2);
  await expect(box).toHaveAttribute("data-state", "failed", { timeout: 20_000 });

  // Back to the choice (its head): the local model. Its download reads as progress, never as "did not answer".
  await mindStep.locator('[data-part="step-head"]').click();
  await mindStep.locator('[data-part="choice"][data-choice="local"]').click();
  engineSwitch({ lineMs: 450 });
  await expect(agree(page, "local-model")).toBeVisible({ timeout: 15_000 });
  await agree(page, "local-model").click();
  const text = now(page, "local-model").locator('alta-run-progress [data-part="line"]');
  const seen = new Set<string>();
  await expect.poll(async () => { const t = (await text.textContent()) ?? ""; seen.add(t); return t; }, { timeout: 20_000, intervals: [150] }).toBe("The model in OpenClaw");   // its phase, with the bound runtime's name
  await shot(page, "wake-5-model-download");
  for (const t of seen) expect(t).not.toMatch(/did not answer|Ollama/);
  await expect(now(page, "local-model").locator('alta-run-progress [data-part="percent"]')).toHaveText(/^\d+ %$/);
  await now(page, "local-model").locator('alta-run-progress [data-part="stop"]').click();
  engineSwitch(null);
  expect(errors).toEqual([]);
});

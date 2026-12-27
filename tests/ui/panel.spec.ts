// The panel on demand (<alta-quest-rail mode="on-demand">) in a browser, on the harness's ?page=panel: it opens only
// when the step needs the person, the brief card (one action, the rest under Details, the hint said by the guide),
// the chip while a run goes, the failure with its terminal, the seal, closing it, every step, a choice, a sign-in from
// a phone, reduced motion, Alta Company's journey. Then the shots, in both themes.
import { expect, test, type Page } from "@playwright/test";

const open = async (page: Page, q: string) => {
  await page.goto(`/?page=panel&fonts=off&motion=off&${q}`);
  await expect(page.locator("html[data-ready]")).toHaveCount(1);
};
const rail = (page: Page) => page.locator("alta-quest-rail");
// A generated part step: the executor's own verb.
const install = (page: Page) => rail(page).getByRole("button", { name: "Install", exact: true });

test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 1280, height: 800 }); });

test("a step to agree to: the panel opens, briefly; the hint is the guide's line, never in the panel", async ({ page }) => {
  await open(page, "at=part-base");
  await expect(rail(page)).toHaveAttribute("data-panel", "open");
  await expect(rail(page)).toHaveAttribute("data-need", "agree");
  await expect(rail(page)).toHaveAttribute("data-view", "brief");
  const head = rail(page).locator('[data-part="header"]');
  await expect(head.locator('[data-part="eyebrow"]')).toHaveText("Wake your Daemon");
  // The film and the consent.
  await expect(head.locator('[data-part="mark"][data-state="done"]')).toHaveCount(2);
  await expect(head.locator('[data-part="mark"][data-state="current"]')).toHaveCount(1);
  await expect(rail(page).getByRole("heading", { name: "Prepare your Mac" })).toBeVisible();
  // One primary action, its size and duration beside it, the heads-up under it; the rest folded.
  const card = rail(page).locator('[data-aui="plan-card"][data-density="brief"]');
  expect(await card.getByRole("button").filter({ visible: true }).allInnerTexts()).toEqual(["Install", "Details"]);
  // A generated step has no sentence of its own: the card's lead says what the part does, once.
  await expect(rail(page).locator('[data-part="brief-lead"]')).toHaveCount(0);
  await expect(card.locator('[data-part="lead"]')).toHaveText("Homebrew, Git, Python 3.13, and Node.");
  await expect(card.locator('[data-part="facts"]')).toHaveText("about 1 GB · 5 to 60 min");
  await expect(card.locator('[data-part="notice"]')).toContainText("macOS asks for your password");
  await expect(card.getByText("In a Terminal window instead")).toBeHidden();
  await expect(rail(page).locator('[data-part="step-why"]')).toHaveCount(0);
  await expect(page.locator('[data-test="guide"]')).toContainText("Homebrew, git, Python and Node");
  await expect(rail(page).locator('[data-part="footer"]')).toContainText("Step 3 of 10");
});

test("Details: the items, the other way, the exact command in a terminal with Copy", async ({ page }) => {
  await open(page, "at=part-base");
  const card = rail(page).locator('[data-aui="plan-card"]');
  await card.getByRole("button", { name: "Details" }).click();
  await expect(card.getByRole("button", { name: "Details" })).toHaveAttribute("aria-expanded", "true");
  await expect(card.getByText("Homebrew", { exact: true })).toBeVisible();
  await expect(card.getByText("In a Terminal window instead")).toBeVisible();
  const term = card.locator('[data-aui="terminal"]');
  await expect(term.locator('[data-part="command"]')).toContainText("install-alta-os.sh");
  await expect(term.getByRole("button", { name: "Copy" })).toBeVisible();
});

test("a run going: the panel closes, the chip keeps it in sight, and opens it again with the parts and the log", async ({ page }) => {
  await open(page, "at=part-base&run=hold");
  const seen: unknown[] = [];
  await page.exposeFunction("__seen", (d: unknown) => seen.push(d));
  await page.evaluate(() => document.addEventListener("alta-panel", e => (window as unknown as { __seen(d: unknown): void }).__seen((e as CustomEvent).detail)));
  await install(page).click();
  await expect(rail(page)).toHaveAttribute("data-panel", "closed");
  await expect(rail(page)).toHaveAttribute("data-need", "running");
  const chip = rail(page).locator('[data-part="run-chip"]');
  await expect(chip).toBeVisible();
  await expect(chip.locator('[data-part="chip-percent"]')).toHaveText("42 %");
  await expect(chip.locator('[data-part="chip-title"]')).toHaveText("Prepare your Mac");
  await expect(chip).toHaveAttribute("aria-label", /Prepare your Mac.*42/);
  // The run's one state: the phase going (the card's second phase), said by the chip as by the panel.
  await expect(chip.locator('[data-part="chip-line"]')).toContainText("Apple's command line tools");
  // Closed: its parts are out of reach.
  await expect(rail(page).locator('[data-part="body"]')).toHaveAttribute("inert", "");
  expect(seen.some(d => (d as { state: string }).state === "closed")).toBe(true);
  await chip.click();
  await expect(rail(page)).toHaveAttribute("data-panel", "open");
  const prog = rail(page).locator('[data-aui="run-progress"][data-density="brief"]');
  await expect(prog.locator('[data-part="part"][data-state="done"]')).not.toHaveCount(0);
  await expect(prog.locator('[data-part="part"][data-state="running"]')).toHaveCount(1);
  await expect(prog.locator('[data-part="part"][data-state="running"]')).toContainText("Apple's command line tools");
  await expect(prog.locator('[data-part="part"]')).toContainText(["Checking this Mac", "Apple's command line tools", "Homebrew, git, Python and Node", "Alta OS"]);
  const term = prog.locator('[data-aui="terminal"]');
  await expect(term).toBeHidden();
  await prog.getByRole("button", { name: "Show log" }).click();
  await expect(term).toBeVisible();
  await expect(term.locator('[data-part="line"][data-mark="ok"]').first()).toContainText("OpenClaw");
  await expect(term.locator('[data-part="link"]').first()).toHaveText("https://github.com/openclaw/openclaw/releases/latest");
  // A token a program prints is masked.
  await expect(term).toContainText("token •••");
  await expect(term).not.toContainText("ghp_");
});

test("a run that fails: one sentence, nothing was changed, Try again, and what the program said, folded", async ({ page }) => {
  await open(page, "at=part-base&run=fail");
  await install(page).click();
  await expect(rail(page)).toHaveAttribute("data-need", "failed");
  await expect(rail(page)).toHaveAttribute("data-panel", "open");
  const prog = rail(page).locator('[data-aui="run-progress"]');
  await expect(prog.getByRole("alert")).toHaveText("Couldn't download it: this Mac isn't reaching the internet.");
  await expect(prog.locator('[data-part="nothing"]')).toHaveText("Nothing was changed.");
  await expect(prog.getByRole("button", { name: "Try again" })).toBeVisible();
  const term = prog.locator('[data-aui="terminal"]');
  await expect(term).toBeHidden();
  await prog.getByRole("button", { name: /^What .* said$/ }).click();
  await expect(term.locator('[data-part="line"][data-mark="fail"]')).toHaveCount(1);
  await expect(term.locator('[data-part="line"]').last()).toHaveText("curl: (6) Could not resolve host: github.com");
});

test("a run that ended: the chip leaves Working; a proof that cannot be read here asks, with Check again", async ({ page }) => {
  await open(page, "at=part-bind-need-mind&run=unverifiable");
  await rail(page).locator('alta-agreement [data-part="action"]').first().click();
  const chip = rail(page).locator('[data-part="run-chip"]');
  await expect(chip).toBeVisible();
  // The run ended: its proof is being read, the chip says so (never "Working…" at 100 %).
  await expect(chip.locator('[data-part="chip-line"]')).toHaveText("Done. Checking it worked…", { timeout: 8000 });
  await expect(chip.locator('[data-part="chip-line"]')).not.toHaveText(/Working/);
  // Read again a few times, then said: the panel opens on the step, the chip is gone, Check again is there.
  await expect(rail(page)).toHaveAttribute("data-need", "input", { timeout: 15_000 });
  await expect(rail(page)).toHaveAttribute("data-panel", "open");
  await expect(chip).toHaveCount(0);
  const proof = rail(page).locator('[data-aui="proof-badge"]');
  await expect(proof).toHaveAttribute("data-state", "unverifiable");
  await expect(proof).toContainText("Cannot be checked here");
  await proof.getByRole("button", { name: "Check again" }).click();
  await expect(rail(page)).toHaveAttribute("data-panel", "sealing");
});

test("a value to type (a chart's value step): its field, its one button; the answer goes to the release, typing keeps the panel open", async ({ page }) => {
  await open(page, "at=value-name&seal=0");
  const brief = rail(page).locator('[data-part="brief"]');
  await expect(rail(page)).toHaveAttribute("data-need", "input");
  await expect(rail(page)).toHaveAttribute("data-panel", "open");
  const buttons = () => brief.getByRole("button").filter({ visible: true }).allInnerTexts();
  expect(await buttons()).toEqual(["Continue"]);
  await brief.locator('[data-part="control"]').first().click();
  await page.keyboard.type("Nova", { delay: 40 });
  // Typing: the panel stays open.
  await expect(rail(page)).toHaveAttribute("data-panel", "open");
  await brief.getByRole("button", { name: "Continue" }).click();
  await expect(rail(page)).toHaveAttribute("data-panel", "sealing", { timeout: 10_000 });
  const sent = await rail(page).evaluate((r: any) => r.client.requests.filter((x: any) => x.path === "/api/charts/answer").map((x: any) => x.body));
  expect(sent).toEqual([{ id: "alta-os", value: "name", answer: "Nova" }]);
});

test("the seal: a step proven shows it, then closes; what the next step asks opens after it", async ({ page }) => {
  await open(page, "at=part-base&seal=0");
  await install(page).click();
  await expect(rail(page)).toHaveAttribute("data-panel", "sealing");
  await expect(rail(page).locator('[data-part="seal-title"]')).toHaveText("Prepare your Mac");
  // A seal of 0 stays until closed.
  await rail(page).getByRole("button", { name: "Close" }).click();
  await expect(rail(page)).toHaveAttribute("data-panel", "open");
  await expect(rail(page)).toHaveAttribute("data-need", "agree");
  await expect(rail(page).getByRole("heading", { name: "Bring in OpenClaw" })).toBeVisible();
});

test("the seal keeps its quest: a page that moves on to the next quest during the seal does not rename it", async ({ page }) => {
  await open(page, "at=part-base&seal=0");
  const before = await rail(page).locator('[data-part="eyebrow"]').textContent();
  await install(page).click();
  await expect(rail(page)).toHaveAttribute("data-panel", "sealing");
  // What an app with one quest per stage does as soon as the step is proven.
  await page.evaluate(() => {
    const r = (window as unknown as { __rail: { quest: unknown } }).__rail;
    r.quest = { id: "next.quest", title: { en: "What the team asks for", fr: "Ce que l'équipe demande" }, steps: [{ id: "consent", kind: "consent", title: { en: "Agree", fr: "Accord" } }] };
  });
  await expect(rail(page)).toHaveAttribute("data-panel", "sealing");
  await expect(rail(page).locator('[data-part="seal-title"]')).toHaveText("Prepare your Mac");
  await expect(rail(page).locator('[data-part="eyebrow"]')).toHaveText(before!);
  await expect(rail(page).locator('[data-part="eyebrow"]')).not.toHaveText("What the team asks for");
  // Once the seal is closed, the panel is the next quest's.
  await rail(page).getByRole("button", { name: "Close" }).click();
  await expect(rail(page)).not.toHaveAttribute("data-panel", "sealing");
  await expect(rail(page).locator('[data-part="eyebrow"]')).toHaveText("What the team asks for");
});

test("the seal closes by itself after its time", async ({ page }) => {
  await open(page, "at=part-base&seal=1500");
  await install(page).click();
  await expect(rail(page)).toHaveAttribute("data-panel", "sealing");
  await expect(rail(page).locator('[data-part="seal-note"]')).toHaveText("Closing…");
  await expect(rail(page)).not.toHaveAttribute("data-panel", "sealing");
});

test("closed by the person: the close button and Escape; the focus does not stay inside", async ({ page }) => {
  await open(page, "at=part-base");
  await rail(page).getByRole("button", { name: "Close" }).click();
  await expect(rail(page)).toHaveAttribute("data-panel", "closed");
  await page.evaluate(() => (window as unknown as { __rail: { open(): void } }).__rail.open());
  await expect(rail(page)).toHaveAttribute("data-panel", "open");
  await install(page).focus();
  await page.keyboard.press("Escape");
  await expect(rail(page)).toHaveAttribute("data-panel", "closed");
  // The browser takes the focus out of what is hidden at its next frame, not at once.
  await expect.poll(() => rail(page).evaluate(r => r.contains(document.activeElement))).toBe(false);
});

test("All steps: every step, with the size control; back to this step", async ({ page }) => {
  await open(page, "at=part-base");
  await rail(page).getByRole("button", { name: "All steps" }).click();
  await expect(rail(page)).toHaveAttribute("data-view", "chain");
  await expect(rail(page).locator('[data-part="size-button"]')).not.toHaveCount(0);
  await expect(rail(page).locator('[data-aui="step-chain"] [data-part="step"]')).not.toHaveCount(1);
  await expect(rail(page).locator('[data-part="step-why"]')).toHaveCount(0);
  await rail(page).getByRole("button", { name: "Back to this step" }).click();
  await expect(rail(page)).toHaveAttribute("data-view", "brief");
  await expect(rail(page).locator('[data-part="size-button"]')).toHaveCount(0);
});

test("a choice: one row each, the recommended one said and marked, one Continue", async ({ page }) => {
  await open(page, "at=need-mind");
  await expect(rail(page)).toHaveAttribute("data-need", "choose");
  const group = rail(page).locator('[data-aui="choice-group"][data-density="brief"]');
  await expect(group.getByRole("radio")).toHaveCount(3);
  await expect(group.getByRole("radio", { name: /My Claude subscription/ })).toHaveAttribute("aria-checked", "true");
  await expect(group.locator('[data-part="tag"]')).toHaveText("Recommended");
  await group.getByRole("button", { name: "Continue" }).click();
  await expect(rail(page).getByRole("heading", { name: "Sign in to Claude" })).toBeVisible();
});

test("a sign-in: open the page, the code, waiting for you; a phone scans a QR code instead", async ({ page }) => {
  await open(page, "at=signin-need-claude");
  await rail(page).getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(rail(page)).toHaveAttribute("data-need", "input");
  const si = rail(page).locator('[data-aui="signin"][data-density="brief"]');
  await expect(si.getByRole("link", { name: /Open claude\.ai/ })).toBeVisible();
  await expect(si.locator('[data-part="waiting-you"]')).toHaveText("Waiting for you");
  await expect(si.locator('[data-part="qr"]')).toBeHidden();
  await si.getByRole("button", { name: "Use your phone instead" }).click();
  await expect(si.locator('[data-part="qr"]')).toBeVisible();
  await expect(si.locator('[data-part="qr"] svg')).toHaveAttribute("aria-label", /QR/);
});

test("reduced motion: the panel moves without movement", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?page=panel&fonts=off&at=part-base");
  await expect(rail(page)).toHaveAttribute("data-panel", "open");
  const durations = await rail(page).evaluate(e => getComputedStyle(e).transitionDuration);
  expect(durations.split(",").every(d => parseFloat(d) === 0)).toBe(true);
});

test("French: tu, and the panel's words", async ({ page }) => {
  await open(page, "at=part-base&lang=fr");
  await expect(rail(page).locator('[data-part="footer"]')).toContainText("Étape 3 sur 10");
  await expect(rail(page).getByRole("button", { name: "Toutes les étapes" })).toBeVisible();
  await expect(rail(page).locator('[data-part="notice"]')).toContainText("te demande ton mot de passe");
});

test("Alta Company: a guide's journey played in the panel on demand", async ({ page }) => {
  await open(page, "company&theme=alta");
  const panel = page.locator('alta-journey [data-part="panel"]');
  await expect(panel).toHaveAttribute("data-mode", "on-demand");
  await expect(panel).toHaveAttribute("data-panel", "open");
  await expect(panel.getByRole("heading", { name: "What the setup asks for" })).toBeVisible();
});

const SHOTS = ["galaxy", "alta&scheme=dark", "alta&scheme=light&lang=fr"];
for (const theme of SHOTS) {
  const tag = theme.replace(/&scheme=/, "-").replace(/&lang=/, "-");
  test(`shots: the panel, ${theme}`, async ({ page }) => {
    await open(page, `theme=${theme}&at=part-base`);
    await expect(page).toHaveScreenshot(`panel-ask-${tag}.png`, { maxDiffPixelRatio: 0.01 });
    await open(page, `theme=${theme}&at=part-base&run=hold`);
    await install(page).or(rail(page).getByRole("button", { name: "Installer", exact: true })).click();
    await expect(rail(page).locator('[data-part="chip-percent"]')).toBeVisible();
    await expect(page).toHaveScreenshot(`panel-chip-${tag}.png`, { maxDiffPixelRatio: 0.01 });
    await open(page, `theme=${theme}&at=part-base&run=fail`);
    await install(page).or(rail(page).getByRole("button", { name: "Installer", exact: true })).click();
    await expect(rail(page)).toHaveAttribute("data-need", "failed");
    await rail(page).locator('[data-part="log-toggle"]').click();
    await expect(page).toHaveScreenshot(`panel-failed-${tag}.png`, { maxDiffPixelRatio: 0.01 });
    await open(page, `theme=${theme}&at=need-mind`);
    await expect(page).toHaveScreenshot(`panel-choice-${tag}.png`, { maxDiffPixelRatio: 0.01 });
    await open(page, `theme=${theme}&at=part-base&seal=0`);
    await install(page).or(rail(page).getByRole("button", { name: "Installer", exact: true })).click();
    await expect(rail(page)).toHaveAttribute("data-panel", "sealing");
    await expect(page).toHaveScreenshot(`panel-seal-${tag}.png`, { maxDiffPixelRatio: 0.01 });
  });
}

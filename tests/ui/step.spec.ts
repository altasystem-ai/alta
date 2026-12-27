// The step's core components in the harness (docs/ui/COMPONENTS.md §3 to §6, §11): each state's anatomy, ARIA and
// events, a keyboard walk, and the whole step played with the fake client ("plan → agree → running → done →
// proven", and "→ failed with its FAIL lines"), the four components drawing one store.
import { expect, test, type Page } from "@playwright/test";

/** Listens for one event (registered before the next action), then gives its detail. */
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
const cell = (page: Page, label: string) => page.locator(`[data-cell="${label}"]`);

test.describe("plan card", () => {
  for (const [label, state] of [["planned", "planned"], ["planning", "planning"], ["already", "already"], ["blocked", "blocked"], ["missing", "missing"], ["stale", "stale"], ["error", "error"], ["unavailable", "unavailable"], ["off", "off"]]) {
    test(`state ${label}`, async ({ page }) => {
      await open(page, `c=plan-card&state=${label}`);
      const card = cell(page, label).locator("alta-plan-card");
      await expect(card).toHaveAttribute("data-state", state);
      await expect(card).toHaveAttribute("role", "group");
      if (["planned", "already", "blocked", "stale"].includes(state)) {
        await expect(card.locator('[data-part="row"]')).toHaveCount(4);
        await expect(card.locator('[data-part="row"][data-done] [data-part="row-what"]')).toHaveText("already there");
        await expect(card).toHaveAttribute("aria-labelledby", /title/);
      }
      if (state === "planned") {
        await expect(card.locator('[data-part="chip"]')).toHaveText(["about 1 GB", "5 to 60 min"]);
        await expect(card.locator('[data-part="chip"][data-chip="size"]')).toHaveAttribute("aria-label", "Downloads about 1 GB");
        await expect(card.getByRole("button", { name: "Install" })).toBeVisible();
      }
      if (state === "planning") await expect(card).toHaveAttribute("aria-busy", "true");
      if (state === "blocked") await expect(card.getByRole("alert")).toContainText("12 GB");
      if (state === "missing") await expect(card.getByRole("button", { name: "Install it first" })).toBeVisible();
      if (state === "error") {
        await expect(card.getByRole("button", { name: "Try again" })).toBeVisible();
        // Why: the server's problems under the sentence, the first line of each, never a stack.
        const problems = card.getByRole("list", { name: "Why it could not be prepared" });
        await expect(problems.getByRole("listitem")).toHaveText(["args.path: must start with ~/ or /Volumes/", "openclaw config get failed: exit 1"]);
        await expect(card).not.toContainText("server/runs.mjs");
      }
      if (state === "stale") await expect(card.getByRole("button", { name: "Install" })).toHaveCount(0);
      // Turned off by the owner and "this version cannot" are two states with their own words.
      if (state === "off") await expect(card.locator('[data-part="off"]')).toHaveText("This action is turned off on this server. Its owner can turn it on.");
      if (state === "unavailable") await expect(card.locator('[data-part="unavailable"]')).toContainText("This version");
    });
  }

  test("details: a real disclosure, by keyboard", async ({ page }) => {
    await open(page, "c=plan-card&state=planned");
    const card = page.locator("alta-plan-card");
    const toggle = card.locator('[data-part="details-toggle"]');
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(card.locator('[data-part="details"]')).toBeHidden();
    const seen = await listen(page, "alta-details-toggle");
    // Install → the other way → Details: the order of the page.
    await card.getByRole("button", { name: "Install" }).focus();
    await page.keyboard.press("Tab");
    await expect(card.locator('[data-part="alternative"]')).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(toggle).toBeFocused();
    await page.keyboard.press("Enter");
    expect(await seen()).toEqual({ open: true });
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(card.locator('[data-part="command"]')).toHaveText("bash ~/.local/share/alta/install-alta-os.sh --base");
    await expect(card.locator('[data-part="command"]')).toHaveAttribute("tabindex", "0");
  });

  test("French, with tu", async ({ page }) => {
    await open(page, "c=plan-card&state=planned&lang=fr");
    const card = page.locator("alta-plan-card");
    await expect(card.locator('[data-part="title"]')).toHaveText("Prépare ton Mac");
    await expect(card.getByRole("button", { name: "Installer" })).toBeVisible();
    await expect(card.locator('[data-part="row"][data-done] [data-part="row-what"]')).toHaveText("déjà là");
  });
});

test.describe("agreement", () => {
  test("ready, invalid, agreeing, refused, declined", async ({ page }) => {
    await open(page, "c=agreement");
    const a = (l: string) => cell(page, l).locator("alta-agreement");
    await expect(a("ready")).toHaveAttribute("data-state", "ready");
    await expect(a("ready").locator('[data-part="action"]')).toHaveText("Install");
    await expect(a("invalid")).toHaveAttribute("data-state", "invalid");
    await expect(a("invalid").locator('[data-part="action"]')).toHaveAttribute("aria-disabled", "true");
    await expect(a("agreeing").locator('[data-part="action"]')).toHaveAttribute("aria-busy", "true");
    await expect(a("agreeing").locator('[data-part="action"]')).toHaveText("Starting…");
    await expect(a("refused").getByRole("alert")).toHaveText("This action was refused. Try again in a moment.");
    await expect(a("queued").locator('[data-part="note"]')).toHaveText("Waiting for “Install the voice” to end. This one then starts by itself.");
    await expect(a("declined").locator('[data-part="note"]')).toHaveText("Not now. It waits here for you.");
  });
  test("consent: nothing ticked, the list is read before the action", async ({ page }) => {
    await open(page, "c=agreement&state=consent");
    const a = page.locator("alta-agreement");
    await expect(a.locator('[data-part="ask"]')).toHaveCount(4);
    await expect(a.locator('[data-part="ask"][data-new]')).toHaveCount(1);
    await expect(page.locator('input[type="checkbox"]:checked')).toHaveCount(0);
    const agreed = await listen(page, "alta-agree");
    await a.getByRole("button", { name: "Approve and continue" }).click();
    expect(await agreed()).toEqual({ consent: true });
    await expect(a).toHaveAttribute("data-state", "agreed");
  });
});

test.describe("run progress", () => {
  test("states: a progressbar with its value when known, a failure as an alert", async ({ page }) => {
    await open(page, "c=run-progress");
    const r = (l: string) => cell(page, l).locator("alta-run-progress");
    await expect(r("running").getByRole("progressbar")).toHaveAttribute("aria-valuenow", "40");
    await expect(r("running").getByRole("progressbar")).toHaveAttribute("aria-valuetext", "Homebrew, git, Python and Node");   // the phase going
    await expect(r("running")).toHaveAttribute("data-progress", "known");
    await expect(r("running").getByRole("button", { name: "Stop: the install" })).toBeVisible();
    await expect(r("running-unknown")).toHaveAttribute("data-progress", "unknown");
    expect(await r("running-unknown").getByRole("progressbar").getAttribute("aria-valuenow")).toBeNull();
    await expect(r("waiting-dialog").getByRole("button", { name: "Show it" })).toBeVisible();
    await expect(r("job")).toHaveAttribute("data-job", "");
    await expect(r("proving")).toHaveAttribute("data-state", "proving");
    await expect(r("done").getByRole("button", { name: "Undo it" })).toBeVisible();
    await expect(r("failed").getByRole("alert")).toContainText("the download stopped");
    await expect(r("failed").locator('[data-part="fail-line"]')).toHaveCount(1);
    await expect(r("cancelled").getByRole("button", { name: "Try again" })).toBeVisible();
    await expect(r("lost")).toHaveAttribute("data-state", "lost");
  });
  test("the log is folded, then lists its lines with their marks", async ({ page }) => {
    await open(page, "c=run-progress&state=running");
    const r = page.locator("alta-run-progress");
    await expect(r.locator('[data-part="log"]')).toBeHidden();
    await r.getByRole("button", { name: "What happened" }).click();
    await expect(r.locator('[data-part="log-line"]')).toHaveCount(3);
    await expect(r.locator('[data-part="log-line"][data-mark="ok"]')).toHaveText("Homebrew is installed");
  });
});

test.describe("proof badge and condition", () => {
  test("a proof is said in words; check again is asked, cancelable", async ({ page }) => {
    await open(page, "c=proof-badge");
    await expect(cell(page, "pass").locator('[data-part="label"]')).toHaveText("Proven by the machine");
    await expect(cell(page, "word").locator('[data-part="label"]')).toHaveText("On your word");
    await expect(cell(page, "pass").locator("alta-proof-badge")).toHaveAttribute("data-role", "installed");
    await expect(cell(page, "pass").locator('[data-part="seal"]')).toHaveAttribute("aria-hidden", "true");
    const asked = await listen(page, "alta-check");
    await cell(page, "fail").getByRole("button", { name: "Check again" }).click();
    expect(await asked()).toEqual({ result: "fail" });
  });
  test("a condition is a word, never only a colour", async ({ page }) => {
    await open(page, "c=condition");
    const line = cell(page, "line · blocked").locator("alta-condition");
    await expect(line).toHaveAttribute("data-state", "blocked");
    await expect(line).toHaveAttribute("data-reason", "ResourcesShort");
    await expect(line.locator('[data-part="reason"]')).toHaveText("This machine is too small for it.");
    await expect(cell(page, "line · failed").locator("alta-condition")).toHaveAttribute("role", "status");
    await expect(cell(page, "line · running").locator("alta-condition")).not.toHaveAttribute("role", /.+/);
    const dot = cell(page, "dots").locator("alta-condition").first();
    await expect(dot).toHaveAttribute("aria-label", "OpenClaw: Ready");
    await expect(dot.locator('[data-part="word"]')).toHaveAttribute("data-sr", "");
  });
});

test.describe("one store, four components", () => {
  test("plan → agree → running → done → proven, by keyboard", async ({ page }) => {
    await open(page, "c=step&scenario=ok");
    const card = page.locator("alta-plan-card"), run = page.locator("alta-run-progress"), proof = page.locator("alta-proof-badge");
    await expect(card).toHaveAttribute("data-state", "planned");
    const install = card.getByRole("button", { name: "Install" });
    const agreed = await listen(page, "alta-agreed");
    await install.focus();
    await page.keyboard.press("Enter");
    // Said by the card's own button, though the card takes it out once the run begins.
    expect(await agreed()).toEqual({ runId: expect.any(String) });
    await expect(run).toHaveAttribute("data-state", "running");
    await expect(run.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "40", { timeout: 5000 });
    await expect(run).toHaveAttribute("data-state", "done", { timeout: 8000 });
    await expect(proof).toHaveAttribute("data-state", "pass");
    await expect(proof).toHaveAttribute("data-fresh", "");
    await expect(card).toHaveAttribute("data-going", "");
    await expect(card.getByRole("button", { name: "Install" })).toHaveCount(0);
  });
  test("→ failed with its FAIL lines, then try again starts it again by itself", async ({ page }) => {
    await open(page, "c=step&scenario=fail");
    const card = page.locator("alta-plan-card"), run = page.locator("alta-run-progress");
    await card.getByRole("button", { name: "Install" }).click();
    await expect(run).toHaveAttribute("data-state", "failed", { timeout: 6000 });
    await expect(run.locator('[data-part="fail-line"]')).toHaveText([
      "Homebrew could not install node: the download stopped. Check the network, then run this command again.",
      "Node is missing: OpenClaw cannot start without it.",
    ]);
    await expect(page.locator("alta-proof-badge")).toHaveAttribute("data-state", "unread");
    await run.getByRole("button", { name: "Try again" }).click();
    // The card says the same: no second press.
    await expect(run).toHaveAttribute("data-state", "running");
    await expect(card).toHaveAttribute("data-going", "");
  });
  test("busy: the action waits its turn, names the one it waits for, then starts by itself", async ({ page }) => {
    await open(page, "c=step&scenario=busy");
    await page.locator("alta-plan-card").getByRole("button", { name: "Install" }).click();
    await expect(page.locator('alta-agreement [data-part="note"]')).toHaveText("Waiting for “Install the voice” to end. This one then starts by itself.");
    await expect(page.locator("alta-agreement")).toHaveAttribute("data-state", "queued");
    // Its turn come, nothing is pressed again.
    await expect(page.locator("alta-run-progress")).toHaveAttribute("data-state", "done", { timeout: 15_000 });
  });
});

for (const theme of ["galaxy", "alta&scheme=dark"]) {
  test(`shots: the step's components, ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const only of ["plan-card", "run-progress"]) {
      await open(page, `page=kitchen&only=${only}&theme=${theme}&motion=off`);
      await expect(page).toHaveScreenshot(`step-${only}-${theme.replace(/&scheme=/, "-")}.png`, { fullPage: true, maxDiffPixelRatio: 0.01 });
    }
  });
}

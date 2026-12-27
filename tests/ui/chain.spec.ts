// The step chain and its small pieces in a browser: "Wake your Daemon" played from the first step to "complete" by
// keyboard only (the fake client plans, runs, signs in and proves each step), the chain's words for a screen reader,
// the guide's line, the unlock tags, the toast.
import { expect, test, type Page } from "@playwright/test";

const open = async (page: Page, q: string) => {
  await page.goto(`/?${q}&fonts=off`);
  await expect(page.locator("html[data-ready]")).toHaveCount(1);
};
const focused = (page: Page) => page.evaluate(() => {
  const a = document.activeElement as HTMLElement | null;
  return a && a !== document.body ? `${a.dataset.part ?? a.localName}:${(a.textContent ?? "").trim().slice(0, 30)}` : "";
});
const current = (page: Page) => page.locator('alta-step-chain [data-part="step"][aria-current="step"] [data-part="step-title"]');

for (const motion of ["on", "off"]) {
  test(`Wake your Daemon, by keyboard only, to "complete" (motion ${motion})`, async ({ page }) => {
    test.setTimeout(90_000);
    await open(page, `c=quest&motion=${motion}`);
    const said = page.locator('alta-step-chain > [role="status"]');
    // Tab into the chain: the film's "It is done".
    for (let i = 0; i < 20 && !(await focused(page)).startsWith("confirm"); i++) await page.keyboard.press("Tab");
    await expect(current(page)).toHaveText("Watch the film");
    await page.keyboard.press("Enter");
    await expect(said).toHaveText("Step 1 of 10 done: Watch the film.");
    // The chart's consent: what it asks for, then the yes, sent to the release.
    await expect(current(page)).toHaveText("Read what waking it asks for");
    await expect.poll(() => focused(page), { timeout: 8000 }).toBe("action:I agree");
    await page.keyboard.press("Enter");
    await expect(said).toHaveText("Step 2 of 10 done: Read what waking it asks for.", { timeout: 5000 });
    // Each setup: the focus waits on its primary action; Enter agrees; the run goes; the proof passes; the chain moves.
    for (const [title, n] of [["Prepare your Mac", 3], ["Bring in OpenClaw", 4]] as const) {
      await expect(current(page)).toHaveText(title);
      await expect.poll(() => focused(page), { timeout: 8000 }).toMatch(/^action:/);
      await page.keyboard.press("Enter");
      await expect(said).toHaveText(`Step ${n} of 10 done: ${title}.`, { timeout: 15_000 });
    }
    // The need: arrows and Enter; the provider goes to the release.
    await expect(current(page)).toHaveText("Choose its mind");
    await expect.poll(() => focused(page)).toMatch(/^choice:My Claude subscription/);
    await page.keyboard.press("Enter");
    await expect(said).toHaveText("Step 5 of 10 done: Choose its mind.", { timeout: 5000 });
    await expect(page.locator('[data-part="step"][data-step="need-mind"] [data-part="step-value"]')).toHaveText("My Claude subscription");
    // The sign-in: Sign in, the link takes the focus, Tab to the field, the code, Enter.
    await expect(current(page)).toHaveText("Sign in to Claude");
    await expect.poll(() => focused(page), { timeout: 8000 }).toBe("action:Sign in");
    await page.keyboard.press("Enter");
    await expect.poll(() => focused(page), { timeout: 8000 }).toBe("link:Open claude.ai");
    await page.keyboard.press("Tab");
    await expect.poll(() => focused(page)).toBe("code-field:");
    await page.keyboard.type("a-code-from-the-page");
    await page.keyboard.press("Enter");
    await expect(said).toHaveText("Step 6 of 10 done: Sign in to Claude.", { timeout: 15_000 });
    for (const [title, n] of [["Connect OpenClaw to the Claude subscription", 7], ["Finish setting up its mind", 8]] as const) {
      await expect(current(page)).toHaveText(title);
      await expect.poll(() => focused(page), { timeout: 8000 }).toMatch(/^action:/);
      await page.keyboard.press("Enter");
      await expect(said).toHaveText(`Step ${n} of 10 done: ${title}.`, { timeout: 15_000 });
    }
    // The name: a field, the focus on it; Enter sends it to the release.
    await expect(current(page)).toHaveText("Name your Daemon");
    await expect.poll(() => focused(page), { timeout: 8000 }).toBe("control:");
    await page.keyboard.type("Nova");
    await page.keyboard.press("Enter");
    await expect(said).toHaveText("Step 9 of 10 done: Name your Daemon.", { timeout: 8000 });
    // Then the name goes into the runtime's settings.
    await expect(current(page)).toHaveText("Give it this name");
    await expect.poll(() => focused(page), { timeout: 8000 }).toMatch(/^action:/);
    await page.keyboard.press("Enter");
    await expect(page.locator("alta-step-chain")).toHaveAttribute("data-state", "complete", { timeout: 15_000 });
    await expect(said).toHaveText("Every step is done.");
    await expect(page.locator('alta-unlock-tags')).toHaveAttribute("data-state", "unlocked");
    await expect(page.locator('alta-achievement-toast[data-kind="quest"]')).toHaveCount(1, { timeout: 30_000 });
    expect(await page.content()).not.toContain("a-code-from-the-page");
  });
}

test("Change: a done need reopens its choice; on a Ready release the new provider is a new revision, by plan then agreement", async ({ page }) => {
  await open(page, "page=kitchen&only=step-chain&state=complete");
  const cell = page.locator('[data-cell="complete"]');
  const step = cell.locator('[data-part="step"][data-step="need-mind"]');
  const change = step.locator('[data-part="change"]');
  await expect(change).toHaveText("Change");
  await expect(change).toHaveAttribute("aria-label", "Change: Choose its mind");
  // The consent and a part have none; a value has one.
  await expect(cell.locator('[data-part="step"][data-step="consent"] [data-part="change"]')).toHaveCount(0);
  await expect(cell.locator('[data-part="step"][data-step="part-base"] [data-part="change"]')).toHaveCount(0);
  await expect(cell.locator('[data-part="step"][data-step="value-name"] [data-part="change"]')).toHaveCount(1);
  await change.click();
  await expect(step).toHaveAttribute("data-open", "");
  await expect(change).toHaveAttribute("aria-expanded", "true");
  await step.locator('[data-part="choice"][data-choice="codex"]').click();
  // The chain is complete: its release is Ready (the fake client's plan is a new revision, not `inPlace`). The plan is
  // drawn under the choice; nothing is kept before the owner agrees.
  const revision = step.locator('[data-part="revision"]');
  await expect(revision).toBeVisible();
  await expect(revision.locator('[data-part="revision-title"]')).toHaveText("A new revision (2)");
  await expect(revision.locator('[data-part="revision-agree"]')).toBeFocused();
  await expect(step).toHaveAttribute("data-open", "");
  const sent = (path: string) => cell.locator("alta-step-chain").evaluate((c: any, p: string) => c.client.requests.filter((x: any) => x.path === p).map((x: any) => x.body), path);
  expect(await sent("/api/charts/change")).toEqual([]);
  await revision.locator('[data-part="revision-agree"]').click();
  await expect(step).not.toHaveAttribute("data-open", "");
  await expect(step.locator('[data-part="step-value"]')).toHaveText("My ChatGPT subscription (Codex)");
  expect(await sent("/api/charts/change/plan")).toEqual([{ id: "alta-os", need: "mind", provider: "codex" }]);
  expect(await sent("/api/charts/change")).toEqual([{ id: "alta-os", need: "mind", provider: "codex", revision: 1 }]);
  // A Ready release is never answered in place.
  expect(await sent("/api/charts/answer")).toEqual([]);
  // Another change, refused, then left: the choice shows the provider the release has, not the one it had at first.
  const picked = () => step.locator('[data-part="choice"][aria-checked="true"]').getAttribute("data-choice");
  await cell.locator("alta-step-chain").evaluate((c: any) => { c.client.chartChangePlan = () => Promise.reject(new Error("no network")); });
  await change.click();
  await expect.poll(picked).toBe("codex");
  const other = step.locator('[data-part="choice"][aria-checked="false"]:not([aria-disabled="true"])').first();
  await other.click();
  await expect(step.locator('[data-part="release-note"]')).toHaveAttribute("data-refused", "");
  expect(await picked()).toBe("codex");
});

test("a done value reopened to change it stays open when the page draws the quest from a read made before the answer", async ({ page }) => {
  await open(page, "c=quest&motion=off");
  // The page draws its own steps (a game): the name is answered, the page's own read of the machine comes later.
  await page.evaluate(() => {
    const chain = document.querySelector("alta-step-chain") as any;
    const steps = (done: boolean) => [
      { id: "who", title: "Your name", kind: "value", change: true, release: { chart: "alta-os", value: "display-name" }, inputs: [{ id: "display-name", kind: "text", label: "Name" }], done },
      { id: "after", title: "The team", kind: "value", choices: [{ id: "a", label: "A" }], done: false },
    ];
    (window as any).__draw = (done: boolean) => chain.show({ id: "late", title: "Late" }, steps(done));
    (window as any).__draw(false);
    chain.addEventListener("alta-step-change", (e: any) => { (window as any).__changed = e.detail.answer; });
  });
  const who = page.locator('alta-step-chain [data-part="step"][data-step="who"]'), field = who.locator("input");
  await field.fill("Alta Owner");
  await field.press("Enter");
  await expect(who).toHaveAttribute("data-state", "done");
  await who.locator('[data-part="change"]').click();
  await field.fill("Ada");
  await page.evaluate(() => (window as any).__draw(false));
  await page.evaluate(() => (window as any).__draw(true));
  await expect(field).toBeVisible();
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("Ada");
  await field.press("Enter");
  await expect.poll(() => page.evaluate(() => (window as any).__changed)).toBe("Ada");
  await expect(field).toBeHidden();
});

test("a done value reopened stays open when the word on its first answer comes after the page drew it done", async ({ page }) => {
  await open(page, "c=quest&motion=off");
  // The page reads the machine again before it hands the server's word over (a game): the step is drawn done first.
  await page.evaluate(() => {
    const chain = document.querySelector("alta-step-chain") as any, w = window as any;
    const steps = (done: boolean) => [
      { id: "who", title: "Your name", kind: "value", change: true, release: { chart: "alta-os", value: "display-name" }, inputs: [{ id: "display-name", kind: "text", label: "Name" }], done },
      { id: "after", title: "The team", kind: "value", choices: [{ id: "a", label: "A" }], done: false },
    ];
    w.__sent = [];
    chain.client = { chartAnswer: (a: any) => { w.__sent.push(a.answer); return new Promise(ok => { w.__word = () => ok({ ok: true }); }); } };
    w.__draw = (done: boolean) => chain.show({ id: "late", title: "Late" }, steps(done));
    w.__draw(false);
  });
  const who = page.locator('alta-step-chain [data-part="step"][data-step="who"]'), field = who.locator("input");
  await field.fill("Alta Owner");
  await field.press("Enter");
  await expect.poll(() => page.evaluate(() => (window as any).__sent)).toEqual(["Alta Owner"]);
  await page.evaluate(() => (window as any).__draw(true));
  await who.locator('[data-part="change"]').click();
  await field.fill("Ada");
  await page.evaluate(async () => { (window as any).__word(); await new Promise(r => setTimeout(r, 50)); });
  await expect(field).toBeVisible();
  await expect(field).toHaveValue("Ada");
  await field.press("Enter");
  await expect.poll(() => page.evaluate(() => (window as any).__sent)).toEqual(["Alta Owner", "Ada"]);
  await page.evaluate(() => (window as any).__word());
  await expect(field).toBeHidden();
});

test("the heads: done steps are buttons that unfold to read; Up and Down move between them", async ({ page }) => {
  await open(page, "page=kitchen&only=step-chain&state=choose its mind");
  const cell = page.locator('[data-cell="choose its mind"]');
  const heads = cell.locator('button[data-part="step-head"]');
  await expect(heads).toHaveCount(5); // four done, the current one
  await heads.first().focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  expect(await focused(page)).toMatch(/^step-head:Prepare your Mac/);
  await expect(heads.nth(2)).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.press("Enter");
  await expect(heads.nth(2)).toHaveAttribute("aria-expanded", "true");
  await expect(cell.locator('[data-part="step"][data-open]')).toHaveCount(2);
  await page.keyboard.press("End");
  expect(await focused(page)).toMatch(/^step-head:Choose its mind/);
  // The next steps are text, not buttons; the current one says so.
  await expect(cell.locator('[data-part="step"][aria-current="step"]')).toHaveCount(1);
  await expect(cell.locator('[data-part="step"][data-state="next"] button')).toHaveCount(0);
});

test("the focus moves to the step to do now, never from a field the person put it in meanwhile", async ({ page }) => {
  await open(page, "page=kitchen&only=step-chain");
  const chain = page.locator('[data-cell="prepare your Mac"] alta-step-chain');
  await expect(chain.locator('[data-part="step"][aria-current="step"] [data-part="action"]').first()).toBeVisible();
  // Nobody moves it: the focus goes to the current step's primary action.
  await chain.evaluate((c: any) => { c.querySelector('button[data-part="step-head"]').focus(); c.focusCurrent(); });
  await expect.poll(() => focused(page)).toMatch(/^action:/);
  // The person clicks a field before the chain gets there (a password being typed): the keys stay in the field.
  await chain.evaluate((c: any) => {
    const field = Object.assign(document.createElement("input"), { id: "typing-here" });
    document.body.append(field);
    c.querySelector('button[data-part="step-head"]').focus();
    c.focusCurrent();
    field.focus();
  });
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => document.activeElement?.id)).toBe("typing-here");
});

test("the guide's line: the whole sentence in the DOM at once, typed by a clip, said once", async ({ page }) => {
  await open(page, "c=quest");
  const line = page.locator('alta-narrator-line').first();
  await expect(line.locator('[data-part="text"]')).toHaveText("You can skip it");
  await expect(line).toHaveAttribute("data-state", "said", { timeout: 5000 });
  await open(page, "c=quest&motion=off");
  await expect(page.locator('alta-narrator-line').first()).toHaveAttribute("data-state", "said");
});

test('line="plain": the step\'s line is a sentence, no narrator\'s name, avatar or typing; back to the narrator without it', async ({ page }) => {
  await open(page, "page=kitchen&only=step-chain");
  const chain = page.locator('[data-cell="prepare your Mac"] alta-step-chain');
  const why = chain.locator('[data-part="step"][aria-current="step"] [data-part="step-why"]');
  await expect(why).toHaveJSProperty("localName", "alta-narrator-line");
  await expect(why.locator('[data-part="speaker"]')).toHaveCount(1);
  const line = (await why.locator('[data-part="text"]').textContent())!.trim();
  await chain.evaluate(n => n.setAttribute("line", "plain"));
  await expect(chain).toHaveAttribute("data-line", "plain");
  await expect(why).toHaveJSProperty("localName", "p");
  await expect(why).toHaveText(line);
  await expect(chain.locator("alta-narrator-line, [data-part='avatar'], [data-part='speaker']")).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
  await expect(chain).toHaveScreenshot("chain-plain-line.png", { maxDiffPixelRatio: 0.01 });
  await chain.evaluate(n => n.removeAttribute("line"));
  await expect(chain).not.toHaveAttribute("data-line", /.*/);
  await expect(why).toHaveJSProperty("localName", "alta-narrator-line");
});

test("unlock tags: locked said in words; the toast is a status with a close button, and never takes the focus", async ({ page }) => {
  await open(page, "page=kitchen&only=unlock-tags");
  const locked = page.locator('[data-cell="locked"] alta-unlock-tags');
  await expect(locked).toHaveAttribute("data-state", "locked");
  await expect(locked.getByRole("heading", { name: "Unlocks" })).toBeVisible();
  await expect(locked.locator('[data-part="tag"]').first()).toContainText("Quest, after this quest");
  await expect(page.locator('[data-cell="unlocked · max 2"] [data-part="more"]')).toHaveText("+1");
  await open(page, "page=kitchen&only=achievement-toast");
  const toast = page.locator('[data-cell="proof"] alta-achievement-toast');
  await expect(toast).toHaveAttribute("role", "status");
  await expect(toast).toHaveAttribute("data-state", /shown|entering/);
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  const closed = page.evaluate(() => new Promise(r => document.addEventListener("alta-toast-closed", e => r((e as CustomEvent).detail), { once: true })));
  await toast.getByRole("button", { name: "Close" }).click();
  expect(await closed).toEqual({ by: "person" });
  await expect(toast).toBeHidden();
});

for (const theme of ["galaxy", "alta&scheme=dark"]) {
  test(`shots: chain, guide, tags, toast, ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const only of ["step-chain", "narrator-line", "unlock-tags", "achievement-toast"]) {
      await open(page, `page=kitchen&only=${only}&theme=${theme}&motion=off`);
      // The chain's steps plan through the fake client: wait until no step is still planning.
      await expect(page.locator('[data-aui="plan-card"][data-state="planning"]')).toHaveCount(0);
      await expect(page).toHaveScreenshot(`chain-${only}-${theme.replace(/&scheme=/, "-")}.png`, { fullPage: true, maxDiffPixelRatio: 0.01 });
    }
  });
}

test("an answer reopened by Change keeps the focus: Enter never agrees to the plan of the next step", async ({ page }) => {
  await open(page, "c=quest&motion=off");
  await page.evaluate(() => {
    type Chain = HTMLElement & { client: Record<string, unknown>; clientOf: Record<string, (...a: unknown[]) => Promise<unknown>>; show(q: object, steps: object[]): void };
    const w = window as unknown as { sent: string[]; value?: string };
    w.sent = [];
    const chain = document.querySelector("alta-step-chain") as Chain, client = chain.clientOf;
    const draw = () => chain.show({ id: "q", title: "Q" }, [
      { id: "who", title: "Your name", kind: "value", change: true, release: { chart: "alta-os", value: "display-name" }, inputs: [{ id: "display-name", kind: "text", label: "Name" }], done: !!w.value, value: w.value, answer: w.value },
      { id: "team", title: "The team", kind: "part", run: { do: "setup.agents", args: {} }, done: false },
    ]);
    chain.client = { ...client,
      plan: async (t: unknown) => { await new Promise(r => setTimeout(r, 900)); return client.plan(t); },
      agree: async (...a: unknown[]) => { w.sent.push("agreed"); return client.agree(...a); },
      chartAnswer: async (a: { answer: string }) => { w.sent.push(a.answer); w.value = a.answer; draw(); return { ok: true }; } };
    draw();
  });
  const who = page.locator('alta-step-chain [data-step="who"]'), field = who.locator("input");
  await field.fill("Alta Owner");
  await field.press("Enter");
  await who.locator('[data-part="change"]').click();
  await expect(field).toBeFocused();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type("Ada Owner", { delay: 150 });
  await page.keyboard.press("Enter");
  await expect.poll(() => page.evaluate(() => (window as unknown as { sent: string[] }).sent)).toEqual(["Alta Owner", "Ada Owner"]);
});

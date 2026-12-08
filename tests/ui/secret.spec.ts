// The secret field in a browser (docs/ui/DESIGN.md §7, "Browser"): a password field the page cannot read, typed by a
// person, handed once to the client by the agreement, in the body of one POST to the page's own origin, and cleared;
// nothing of it in the DOM, the accessibility tree, the URL, the storages or the console. A client given another
// page address refuses to send it.
import { expect, test, type Page } from "@playwright/test";

const SECRET = "4839201:AAE-S3CR3T-marked-value";
/** The inside of a closed root, through the harness's test seam (a page has none). */
const inner = (page: Page, sel: string, fn: string) => page.locator(sel).first().evaluate((e, f) => {
  const root = (window as unknown as { __shadow(e: Element): ShadowRoot }).__shadow(e);
  return new Function("root", f)(root);
}, fn);
/** Types like a person: a click on the field, then keys. */
const type = async (page: Page, sel: string, text: string) => { await page.locator(sel).first().click(); await page.keyboard.type(text); };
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

test("the field: a password input, not remembered, not readable by the page", async ({ page }) => {
  await open(page, "c=secret-field&state=empty");
  const field = page.locator("alta-secret-field");
  // The page sees no input: the root is closed.
  expect(await page.evaluate(() => document.querySelectorAll("input").length)).toBe(0);
  expect(await field.evaluate(e => [e.shadowRoot, (e as unknown as { value?: unknown }).value])).toEqual([null, undefined]);
  // Inside (through the harness's seam): the attributes are there.
  const attrs = await inner(page, "alta-secret-field", `const i = root.querySelector("input"); return Object.fromEntries(["type","autocomplete","autocapitalize","spellcheck","data-1p-ignore","data-lpignore","name"].map(k => [k, i.getAttribute(k)]));`);
  expect(attrs).toEqual({ type: "password", autocomplete: "off", autocapitalize: "off", spellcheck: "false", "data-1p-ignore": "", "data-lpignore": "true", name: null });
  // The label is tied to the input inside the root.
  expect(await inner(page, "alta-secret-field", `return root.querySelector("input").labels[0].textContent;`)).toBe("Telegram bot token");
});

test("typed, nothing leaks; Enter is said, the value is not", async ({ page }) => {
  const logs: string[] = [];
  page.on("console", m => logs.push(m.text()));
  await open(page, "c=secret-field&state=empty");
  const events = page.evaluate(() => new Promise<unknown[]>(r => {
    const seen: unknown[] = [];
    for (const n of ["input", "change", "alta-secret-change", "alta-secret-enter"]) document.addEventListener(n, e => { seen.push([n, (e as CustomEvent).detail ?? null]); if (n === "alta-secret-enter") r(seen); });
  }));
  await type(page, "alta-secret-field", "abc");
  await page.keyboard.press("Enter");
  const seen = await events;
  expect(seen.filter(x => (x as string[])[0] === "input" || (x as string[])[0] === "change")).toEqual([]);
  expect(seen).toContainEqual(["alta-secret-change", { filled: true, lengthOk: true }]);
  expect(JSON.stringify(seen)).not.toContain("abc");
  await expect(page.locator("alta-secret-field")).toHaveAttribute("data-state", "filled");
  expect(await page.content()).not.toContain("abc");
  expect(JSON.stringify(await page.accessibility?.snapshot?.() ?? {})).not.toContain("abc");
  expect(logs.join("\n")).not.toContain("abc");
});

test("copy and cut are refused; show only while asked, and only when allowed", async ({ page }) => {
  await open(page, "c=secret-field");
  const filled = page.locator('[data-cell="filled"] alta-secret-field');
  await expect(filled).toHaveAttribute("data-state", "filled");
  const F = '[data-cell="filled"] alta-secret-field';
  expect(await inner(page, F, `const i = root.querySelector("input"); const e = new ClipboardEvent("copy", { cancelable: true, bubbles: true }); i.dispatchEvent(e); const c = new ClipboardEvent("cut", { cancelable: true, bubbles: true }); i.dispatchEvent(c); return [e.defaultPrevented, c.defaultPrevented];`)).toEqual([true, true]);
  expect(await inner(page, '[data-cell="empty"] alta-secret-field', `return root.querySelector("button").hidden;`)).toBe(true);
  expect(await inner(page, F, `const b = root.querySelector("button"); b.dispatchEvent(new PointerEvent("pointerdown")); return root.querySelector("input").type;`)).toBe("text");
  expect(await inner(page, F, `const b = root.querySelector("button"); b.dispatchEvent(new PointerEvent("pointerup")); return root.querySelector("input").type;`)).toBe("password");
});

test("handed once to the client, in the body of one POST to the same origin, then cleared", async ({ page }) => {
  const posts: string[] = [];
  page.on("request", r => { if (r.postData()) posts.push(r.postData()!); if (r.url().includes(SECRET)) posts.push(`URL ${r.url()}`); });
  await open(page, "c=secret-step");
  const agree = page.locator('alta-agreement [data-part="action"]');
  await expect(page.locator("alta-agreement")).toHaveAttribute("data-state", "invalid");
  await expect(agree).toHaveText("Fill in Telegram bot token first");
  await type(page, "alta-secret-field", SECRET);
  await expect(page.locator("alta-agreement")).toHaveAttribute("data-state", "ready");
  await expect(agree).toHaveText("Turn on");
  await agree.click();
  await expect(page.locator("alta-run-progress")).toHaveAttribute("data-state", /running|proving|done/);
  // The fake client saw it exactly once, in the body of POST /api/runs/run.
  const reqs = await page.evaluate(() => (window as unknown as { __client: { requests: { method: string; path: string; body?: unknown }[] } }).__client.requests);
  const carrying = reqs.filter(r => JSON.stringify(r).includes("S3CR3T"));
  expect(carrying).toEqual([{ method: "POST", path: "/api/runs/run", body: { planId: "plan-openclaw.channel-1", agree: true, executor: "openclaw.channel", secrets: { telegram_token: SECRET } } }]);
  // Cleared, and said so; nowhere else.
  await expect(page.locator("alta-secret-field")).toHaveAttribute("data-state", "sent");
  expect(await inner(page, "alta-secret-field", `return [root.querySelector(".done").textContent, root.querySelector("input").value.length];`)).toEqual(["Sent. Nothing is kept here.", 0]);
  expect(await page.content()).not.toContain("S3CR3T");
  expect(page.url()).not.toContain("S3CR3T");
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }))).not.toContain("S3CR3T");
  expect(posts.join("\n")).not.toContain("S3CR3T");
  const state = await page.evaluate(() => JSON.stringify((window as unknown as { __store: { get(): unknown } }).__store.get()));
  expect(state).not.toContain("S3CR3T");
});

test("left empty, the tool's own window stays a way: it runs without the field", async ({ page }) => {
  await open(page, "c=secret-step&terminal");
  await expect(page.locator("alta-agreement")).toHaveAttribute("data-state", "invalid");
  await expect(page.locator('alta-agreement [data-part="action"]')).toHaveAttribute("aria-disabled", "true");
  await page.locator('alta-agreement [data-part="alternative"]').click();
  await expect(page.locator("alta-run-progress")).toHaveAttribute("data-state", /running|proving|done/);
  const reqs = await page.evaluate(() => (window as unknown as { __client: { requests: { method: string; path: string; body?: Record<string, unknown> }[] } }).__client.requests);
  const run = reqs.find(r => r.path === "/api/runs/run");
  expect(run?.body).toMatchObject({ way: "terminal" });
  expect(run?.body).not.toHaveProperty("secrets");
});

test("removed, the field forgets; a client for another page refuses to send", async ({ page }) => {
  await open(page, "c=secret-step&page-url=http://192.168.1.5/");
  await type(page, "alta-secret-field", SECRET);
  await page.locator('alta-agreement [data-part="action"]').click();
  await expect(page.locator("alta-agreement")).toHaveAttribute("data-state", "refused");
  const reqs = await page.evaluate(() => (window as unknown as { __client: { requests: unknown[] } }).__client.requests);
  expect(JSON.stringify(reqs)).not.toContain("S3CR3T");
  // The field was not emptied by a send (nothing left); removing it empties it.
  const field = page.locator("alta-secret-field");
  expect(await field.evaluate(e => (e as unknown as { filled: boolean }).filled)).toBe(true);
  expect(await field.evaluate(e => { const p = e.parentElement!; e.remove(); const f = (e as unknown as { filled: boolean }).filled; p.prepend(e); return f; })).toBe(false);
});

test.describe("forms", () => {
  test("choices: a radio group, one tab stop, arrows, the greyed one read and never picked", async ({ page }) => {
    await open(page, "c=choice-group&state=idle · 8 GB Mac");
    const g = page.locator("alta-choice-group");
    await expect(page.getByRole("radiogroup", { name: "Choose its mind" })).toBeVisible();
    const radios = page.getByRole("radio");
    await expect(radios).toHaveCount(3);
    await expect(radios.first()).toContainText("Recommended");
    const local = page.locator('[data-choice="local"]');
    await expect(local).toHaveAttribute("data-state", "off");
    await expect(local).toHaveAttribute("data-off", "resources");
    await expect(local).toHaveAttribute("data-short", "memory");
    await expect(local).toHaveAttribute("aria-disabled", "true");
    await expect(local).toHaveAccessibleDescription("Needs 16 GB of memory (this machine: 8 GB).");
    await radios.first().focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator('[data-choice="codex"]')).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(local).toBeFocused();
    const off = await listen(page, "alta-choice-off");
    await page.keyboard.press("Space");
    expect(await off()).toEqual({ id: "local", reason: "resources" });
    await expect(g).toHaveAttribute("data-state", "idle");
    const picked = await listen(page, "alta-picked");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("Enter");
    expect(await picked()).toEqual({ id: "codex" });
    await expect(g).toHaveAttribute("value", "codex");
    await expect(page.locator('[data-choice="codex"]')).toHaveAttribute("aria-checked", "true");
  });

  test("many: boxes, the greyed one never ticked, one button from Not now to Add", async ({ page }) => {
    await open(page, "c=choice-many&state=none · 8 GB Mac");
    const g = page.locator("alta-choice-group");
    await expect(page.getByRole("group", { name: "Add more now?" })).toBeVisible();
    const boxes = page.getByRole("checkbox");
    await expect(boxes).toHaveCount(3);
    const voice = page.locator('[data-choice="voice"]');
    await expect(voice).toHaveAttribute("data-state", "off");
    await expect(voice).toHaveAccessibleDescription("Needs 16 GB of memory (this machine: 8 GB).");
    const go = g.locator('[data-part="continue"]');
    await expect(go).toHaveText("Not now");
    const off = await listen(page, "alta-choice-off");
    await voice.focus();
    await page.keyboard.press("Space");
    expect(await off()).toEqual({ id: "voice", reason: "resources" });
    await expect(voice).toHaveAttribute("aria-checked", "false");
    // Ticking one and another, then one off again: the list in the choices' order.
    await page.locator('[data-choice="import"]').click();
    await page.locator('[data-choice="notes"]').focus();
    await page.keyboard.press("Space");
    await expect(page.locator('[data-choice="notes"]')).toHaveAttribute("aria-checked", "true");
    await expect(g).toHaveAttribute("data-state", "picked");
    await expect(go).toHaveText("Add");
    const picked = await listen(page, "alta-picked");
    await go.click();
    expect(await picked()).toEqual({ ids: ["notes", "import"] });
    await page.locator('[data-choice="notes"]').click();
    await page.locator('[data-choice="import"]').click();
    await expect(go).toHaveText("Not now");
    const none = await listen(page, "alta-picked");
    await go.click();
    expect(await none()).toEqual({ ids: [] });
  });

  test("values: errors after leaving a field, focus on the first on submit, the count said", async ({ page }) => {
    await open(page, "c=values-form&state=pristine");
    const form = page.locator("alta-values-form");
    const name = page.getByLabel("Its name");
    await name.fill("A");
    await expect(form.locator('[data-part="error"]:visible')).toHaveCount(0);
    await name.blur();
    await expect(page.getByText("At least 2 characters.")).toBeVisible();
    await expect(name).toHaveAttribute("aria-invalid", "true");
    await page.getByLabel("Port", { exact: true }).fill("80");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(name).toBeFocused();
    await expect(form.getByRole("status")).toHaveText("2 fields to fix.");
    await expect(page.getByLabel("Port", { exact: true })).toHaveValue("80");
    const sent = await listen(page, "alta-values-submit");
    await name.fill("Ada");
    await page.getByLabel("Port", { exact: true }).fill("18789");
    await page.getByRole("button", { name: "Continue" }).click();
    expect(await sent()).toEqual({ values: { name: "Ada", folder: "~/Daemon", port: 18789, start: true } });
  });

  test("values: a credential typed in a plain field is refused there and never emitted", async ({ page }) => {
    await open(page, "c=values-form&state=pristine");
    const changes: unknown[] = [];
    await page.exposeFunction("__seen", (d: unknown) => changes.push(d));
    await page.evaluate(() => document.addEventListener("alta-values-change", e => (window as unknown as { __seen(d: unknown): void }).__seen((e as CustomEvent).detail)));
    await page.getByLabel("Its name").fill("sk-abc123456789");
    await page.getByLabel("Its name").blur();
    await expect(page.getByText("This looks like a password or a key. It does not go in this field.")).toBeVisible();
    expect(JSON.stringify(changes)).not.toContain("sk-abc");
  });
});

for (const theme of ["galaxy", "alta&scheme=light"]) {
  test(`shots: secret, choices, form, ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const only of ["choice-group", "values-form"]) {
      await open(page, `page=kitchen&only=${only}&theme=${theme}&motion=off`);
      await expect(page).toHaveScreenshot(`forms-${only}-${theme.replace(/&scheme=/, "-")}.png`, { fullPage: true, maxDiffPixelRatio: 0.01 });
    }
  });
}

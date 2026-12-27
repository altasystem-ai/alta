// The setup on a Mac where Claude Code is already signed in: the account is shown, really asked to answer, then kept or
// changed, never used silently (Mac mini, 2026-12-20: an old sign-in with a payment past due stopped the install with no
// reason). Its own server and home, next to the blank Mac's of setup.spec.ts, whose built page it serves.
import { expect, test, type Page } from "@playwright/test";
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sandbox, setupServerEnv } from "../../playwright.config";
import { SERVERS } from "../e2e/fixtures";

const port = SERVERS.setup.port - 1, base = `http://127.0.0.1:${port}`, token = "e2e-account-token";
const setup = (page: Page) => page.locator("alta-setup");
const part = (page: Page, p: string) => setup(page).locator(`[data-part="${p}"]`);
const title = (page: Page) => setup(page).locator('h2[data-part="title"]');
let home = "", server: ChildProcess;
const file = (f: string) => join(home, f);
const logins = () => (existsSync(file("calls.jsonl")) ? readFileSync(file("calls.jsonl"), "utf8") : "").split("\n").filter(l => l.includes('"claude"') && l.includes('"login"')).length;

test.beforeEach(async () => {
  home = mkdtempSync(join(tmpdir(), "world-e2e-account-"));
  const env = { ...sandbox(home), ...setupServerEnv(home, ["codex"]), ALTA_TOKEN: token };
  writeFileSync(file(".fake-claude-login"), "signed in\n");
  server = spawn("node", ["server/server.mjs", "--port", String(port), "--allow-ask", "--allow-install", "--allow-setup", "--allow-flows", "--ui", join(process.env.ALTA_E2E_SETUP_HOME!, "ui")], { env: { ...process.env, ...env }, stdio: "ignore" });
  await expect.poll(() => fetch(`${base}/index.html`).then(r => r.ok, () => false), { timeout: 30_000 }).toBe(true);
});
test.afterEach(async () => {
  const gone = new Promise(r => server.once("exit", r));
  server.kill(); await gone;
  rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

/** To the screen that follows the choice of Claude. */
async function chooseClaude(page: Page) {
  await page.goto(`${base}/?t=${token}#setup`);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await part(page, "next").click();
  await expect(title(page)).toHaveText("Which AI should it think with?");
  await part(page, "next").click();
}

/** From the key of the memory to the last screen before the install. */
async function toInstall(page: Page) {
  await expect(title(page)).toHaveText("Connect OpenAI", { timeout: 30_000 });
  await setup(page).locator("alta-secret-field").evaluate(e => (e as HTMLElement).focus());
  await page.keyboard.type("sk-fake-good-0123456789abcdef");
  await setup(page).getByRole("button", { name: "Validate" }).click();
  await expect(title(page)).toHaveText("Time for introductions", { timeout: 30_000 });
  await part(page, "field-input").nth(1).fill("Camille");
  await part(page, "next").click();
  await expect(part(page, "install")).toHaveText("Install", { timeout: 30_000 });
}
/** A sign-in going on the server that no page shows. */
async function login() {
  const post = (path: string, body: object) => fetch(`${base}${path}`, { method: "POST", headers: { "Content-Type": "application/json", "X-Alta-Token": token, Origin: base }, body: JSON.stringify(body) }).then(r => r.json());
  const before = logins(), { planId } = await post("/api/runs/plan", { executor: "signin.cli", args: { tool: "claude", flow: "link-code", hosts: "claude.ai,claude.com" } });
  void post("/api/runs/run", { planId, executor: "signin.cli", agree: true });
  await expect.poll(logins, { timeout: 30_000 }).toBe(before + 1);
}

test("an account that answers: shown, then kept; opened again, it is not asked twice", async ({ page }) => {
  await chooseClaude(page);
  await expect(title(page)).toHaveText("Claude is already connected", { timeout: 30_000 });
  await expect(part(page, "lead")).toHaveText("Account: fake@example.invalid");
  await expect(part(page, "after")).toContainText("It answers.");
  await part(page, "keep").click();
  await expect(title(page)).toHaveText("Choose its memory", { timeout: 30_000 });
  expect(logins()).toBe(0);
  await page.reload();
  await expect(title(page)).toHaveText("Choose its memory", { timeout: 30_000 });
});

test("an account there before its program: read once the program is installed, not asked again", async ({ page }) => {
  rmSync(file("bin/claude"));
  await chooseClaude(page);
  await expect(title(page)).toHaveText("Claude is already connected", { timeout: 60_000 });
  await expect(part(page, "after")).toContainText("It answers.");
  await part(page, "keep").click();
  await expect(title(page)).toHaveText("Choose its memory", { timeout: 30_000 });
  expect(logins()).toBe(0);
});

test("a sign-in left open by a page loaded again does not stop the install", async ({ page }) => {
  test.setTimeout(120_000);
  await chooseClaude(page);
  await expect(title(page)).toHaveText("Claude is already connected", { timeout: 30_000 });
  // Another account asked for, then the page loaded again: the server still waits for that sign-in.
  await part(page, "other").click();
  await expect.poll(logins, { timeout: 30_000 }).toBe(1);
  await page.reload();
  await expect(title(page)).toHaveText("Choose its memory", { timeout: 30_000 });
  await part(page, "next").click();
  await expect(title(page)).toHaveText("Claude is already connected", { timeout: 30_000 });
  await part(page, "keep").click();
  await toInstall(page);
  // Left open once more, from the last screen before the install.
  await login();
  await part(page, "install").click();
  await expect(setup(page).locator('[data-row="openclaw"] [data-part="row-state"]')).toHaveText("Installed", { timeout: 60_000 });
  await expect(part(page, "trouble")).toHaveCount(0);
});

test("an account that is refused: the reason is said, another one is connected, then tried too", async ({ page }) => {
  writeFileSync(file(".fake-claude-refused"), "");
  await chooseClaude(page);
  await expect(title(page)).toHaveText("Claude does not answer", { timeout: 30_000 });
  await expect(part(page, "trouble-why")).toContainText("a payment is past due");
  await expect(part(page, "keep")).toHaveCount(0);
  await part(page, "try").click();
  await expect(title(page)).toHaveText("Claude does not answer", { timeout: 30_000 });

  await part(page, "other").click();
  await expect(title(page)).toHaveText("Sign in to Claude");
  await expect(setup(page).locator("alta-signin")).toHaveAttribute("data-state", "waiting", { timeout: 30_000 });
  rmSync(file(".fake-claude-refused"));
  await setup(page).locator("alta-secret-field").evaluate(e => (e as HTMLElement).focus());
  await page.keyboard.type("good-code#fake-state");
  await setup(page).getByRole("button", { name: "Validate" }).click();
  await expect(title(page)).toHaveText("Choose its memory", { timeout: 30_000 });
  expect(logins()).toBe(1);
});

test("refused during the install: the reason, no try by itself, and another account from there", async ({ page }) => {
  test.setTimeout(120_000);
  await chooseClaude(page);
  await part(page, "keep").click();
  await part(page, "next").click();
  await toInstall(page);
  writeFileSync(file(".fake-claude-refused"), "");
  await expect(part(page, "install")).toHaveText("Install", { timeout: 30_000 });
  await part(page, "install").click();
  await expect(part(page, "trouble-why")).toContainText("claude.ai/settings/billing", { timeout: 60_000 });
  await expect(part(page, "trouble-text")).toContainText("once this is settled");
  await part(page, "other").click();
  await expect(setup(page).locator("alta-signin")).toHaveAttribute("data-state", "waiting", { timeout: 30_000 });
  rmSync(file(".fake-claude-refused"));
  await setup(page).locator("alta-secret-field").evaluate(e => (e as HTMLElement).focus());
  await page.keyboard.type("good-code#fake-state");
  await setup(page).getByRole("button", { name: "Validate" }).click();
  await expect(setup(page).locator('[data-row="openclaw"] [data-part="row-state"]')).toHaveText("Installed", { timeout: 60_000 });
  await expect(part(page, "trouble")).toHaveCount(0);
});

test("a step the server is already doing when the page asks for it: read again and followed, never shown as a stop", async ({ page }) => {
  test.setTimeout(120_000);
  await chooseClaude(page);
  await part(page, "keep").click();
  await part(page, "next").click();
  await toInstall(page);
  // The first agreement of the install meets the run the server started by itself (seen on a virtual Mac, 2026-12-22).
  let refused = 0;
  await page.route("**/api/runs/run", r => (refused++ ? r.continue() : r.fulfill({ status: 409, json: { error: "a run is already going", run: "the-server-s-own" } })));
  const stops: string[] = [];
  await page.exposeFunction("stopped", (t: string) => stops.push(t));
  await setup(page).evaluate(e => new MutationObserver(() => {
    const t = /.*the install stopped\n.*/.exec((e as HTMLElement).innerText)?.[0];
    if (t) (window as any).stopped(t);
  }).observe(e, { subtree: true, childList: true, characterData: true }));
  await part(page, "install").click();
  await expect(setup(page).locator('[data-row="openclaw"] [data-part="row-state"]')).toHaveText("Installed", { timeout: 60_000 });
  expect(refused).toBeGreaterThan(1);
  expect(stops).toEqual([]);
});

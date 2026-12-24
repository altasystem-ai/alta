// The AI of this Mac chosen in the setup of Alta OS (RFC 0067): the install waits for its download, says how far it is on
// the line of that AI, and does not announce it again for afterwards. Its own server and home, the fakes: nothing is downloaded.
import { expect, test, type Page } from "@playwright/test";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sandbox, setupServerEnv } from "../../playwright.config";
import { SERVERS } from "../e2e/fixtures";

const port = SERVERS.setup.port - 4, base = `http://127.0.0.1:${port}`, token = "e2e-local-mind-token";
const setup = (page: Page) => page.locator("alta-setup");
const part = (page: Page, p: string) => setup(page).locator(`[data-part="${p}"]`);
const title = (page: Page) => setup(page).locator('h2[data-part="title"]');
const row = (page: Page, id: string) => setup(page).locator(`[data-row="${id}"]`);
const percent = async (page: Page) => Number(/\d+/.exec(await part(page, "percent").innerText())![0]);
let home = "", server: ChildProcess;

test.beforeEach(async () => {
  home = mkdtempSync(join(tmpdir(), "world-e2e-local-"));
  // Only the agent's part is slowed: its download is what this looks at.
  writeFileSync(join(home, ".fake-alta-step.json"), JSON.stringify({ slow: "mind", lineMs: 2500 }));
  const env = { ...sandbox(home), ...setupServerEnv(home, []), ALTA_HOST_MACHINE: "cpu:8,memory:16Gi,disk:100Gi,gpu:1", ALTA_TOKEN: token };
  server = spawn("node", ["server/server.mjs", "--port", String(port), "--allow-ask", "--allow-install", "--allow-setup", "--allow-flows", "--ui", join(process.env.ALTA_E2E_SETUP_HOME!, "ui")], { env: { ...process.env, ...env }, stdio: "ignore" });
  await expect.poll(() => fetch(`${base}/index.html`).then(r => r.ok, () => false), { timeout: 30_000 }).toBe(true);
});
test.afterEach(async () => {
  const gone = new Promise(r => server.once("exit", r));
  server.kill(); await gone;
  rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

test("the download of the agent's AI: on its own line, with how far it is, and nothing left to download afterwards", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto(`${base}/?t=${token}#setup`);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  for (let i = 0; i < 8 && (await title(page).textContent()) !== "Ready to install"; i++) {
    const was = await title(page).textContent();
    if (was === "Which AI should it think with?") await setup(page).locator('[data-choice="local"]').click();
    if (was === "Choose its memory") await setup(page).locator('[data-choice="ollama"]').click();
    if (was === "Time for introductions") await part(page, "field-input").nth(1).fill("Camille");
    await part(page, "next").click();
    await expect(title(page)).not.toHaveText(was!, { timeout: 30_000 });
  }
  await expect(title(page)).toHaveText("Ready to install");
  await expect(row(page, "local")).toBeVisible();
  await expect(row(page, "upkeep")).toContainText("The memory's upkeep");
  await expect(row(page, "upkeep")).not.toContainText("qwen3");
  await part(page, "install").click();

  const doing = row(page, "local").locator('[data-part="row-why"]');
  await expect(doing).toContainText("Downloading the AI", { timeout: 60_000 });
  await expect(row(page, "local")).toHaveAttribute("data-state", "now");
  const before = await percent(page);
  await expect(doing).toHaveText(/^Downloading the AI · [4-7]\d\s%$/, { timeout: 15_000 });
  await page.screenshot({ path: test.info().outputPath("downloading.png"), animations: "disabled" });
  await expect(doing).toHaveText(/^Downloading the AI · [89]\d\s%$/, { timeout: 15_000 });
  // The bar of the whole install moves with it.
  expect(await percent(page)).toBeGreaterThan(before + 8);
  await expect(row(page, "upkeep")).not.toContainText("qwen3");
  await expect(row(page, "local")).toHaveAttribute("data-state", "done", { timeout: 60_000 });
  await expect(row(page, "openclaw")).toHaveAttribute("data-state", "done", { timeout: 60_000 });
});

// The install downloads before its turn (`ahead`, RFC 0071): once the agent answers, the voice model comes down beside the
// line being installed, each with its own bar; the page closed and opened again follows it; its own line then finds it.
// Its own server and home, the fakes: nothing is downloaded.
import { expect, test, type Page } from "@playwright/test";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sandbox, setupServerEnv } from "../../playwright.config";
import { SERVERS } from "../e2e/fixtures";

const port = SERVERS.setup.port - 6, base = `http://127.0.0.1:${port}`, token = "e2e-ahead-token";
const setup = (page: Page) => page.locator("alta-setup");
const part = (page: Page, p: string) => setup(page).locator(`[data-part="${p}"]`);
const title = (page: Page) => setup(page).locator('h2[data-part="title"]');
const row = (page: Page, id: string) => setup(page).locator(`[data-row="${id}"]`);
let home = "", server: ChildProcess;

test.beforeEach(async () => {
  home = mkdtempSync(join(tmpdir(), "world-e2e-ahead-"));
  const env = { ...sandbox(home), ...setupServerEnv(home, []), ALTA_HOST_MACHINE: "cpu:8,memory:16Gi,disk:100Gi,gpu:1", ALTA_TOKEN: token, FAKE_ZSH_LINE_MS: "5000" };
  server = spawn("node", ["server/server.mjs", "--port", String(port), "--allow-ask", "--allow-install", "--allow-setup", "--allow-flows", "--ui", join(process.env.ALTA_E2E_SETUP_HOME!, "ui")], { env: { ...process.env, ...env }, stdio: "ignore" });
  await expect.poll(() => fetch(`${base}/index.html`).then(r => r.ok, () => false), { timeout: 30_000 }).toBe(true);
});
test.afterEach(async () => {
  const gone = new Promise(r => server.once("exit", r));
  server.kill(); await gone;
  rmSync(home, { recursive: true, force: true, maxRetries: 20, retryDelay: 200 });   // the install may still be writing
});

test("the voice model comes down while the tools are installed, each line with its bar", async ({ page }) => {
  test.setTimeout(180_000);
  writeFileSync(join(home, ".fake-alta-step.json"), JSON.stringify({ slow: "tools", lineMs: 3000 }));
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
  await part(page, "install").click();

  const voice = row(page, "voice");
  await expect(voice).toHaveAttribute("data-state", "ahead", { timeout: 60_000 });
  await expect(row(page, "local")).toHaveAttribute("data-state", "done");
  await expect(voice.locator('[data-part="row-why"]')).toHaveText(/^Downloading · [3-9]\d\s%$/, { timeout: 15_000 });
  await expect(voice.locator('[data-part="row-fill"]')).toHaveAttribute("style", /width: [3-9]\d%/);
  await expect(row(page, "packages")).toHaveAttribute("data-state", "now");
  await page.screenshot({ path: test.info().outputPath("ahead.png"), animations: "disabled" });

  // The page opened again: the same download, followed.
  await page.reload();
  await expect(voice).toHaveAttribute("data-state", "ahead", { timeout: 30_000 });
  await expect(voice.locator('[data-part="row-why"]')).toHaveText(/^Downloading · [3-9]\d\s%$/, { timeout: 15_000 });
  await expect(voice).toHaveAttribute("data-state", "done", { timeout: 90_000 });
  const runs = readFileSync(join(home, "calls.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l) as { bin: string }).filter(c => c.bin === "zsh");
  expect(runs).toHaveLength(1);
});

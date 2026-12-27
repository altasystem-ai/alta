// The ranking of the memory's search beside OpenAI (RFC 0066), in the setup of Alta OS on a small Mac: a switch under the
// choice, off at the start; on, its key is asked right after OpenAI's; a refused key never blocks the way. Then the same
// choice in Settings › This Mac, once installed. Its own server and home, the fakes: nothing is sent to anyone.
import { expect, test, type Page } from "@playwright/test";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sandbox, setupServerEnv } from "../../playwright.config";
import { SERVERS } from "../e2e/fixtures";

const port = SERVERS.setup.port - 4, base = `http://127.0.0.1:${port}`, token = "e2e-ranking-token";
const setup = (page: Page) => page.locator("alta-setup");
const part = (page: Page, p: string) => setup(page).locator(`[data-part="${p}"]`);
const title = (page: Page) => setup(page).locator('h2[data-part="title"]');
const shot = (page: Page, name: string) => page.screenshot({ path: test.info().outputPath(`${name}.png`), animations: "disabled" });
const NAMES = "Time for introductions", READY = "Ready to install";
let home = "", server: ChildProcess;
const answers = () => JSON.parse(readFileSync(join(home, ".config/alta/onboarding.json"), "utf8"));
const post = async (path: string, body: unknown) => { const r = await fetch(`${base}${path}`, { method: "POST", headers: { "X-Alta-Token": token, Origin: base, "Content-Type": "application/json" }, body: JSON.stringify(body) }); expect(r.status, JSON.stringify(body)).toBe(200); };
const calls = () => readFileSync(join(home, "calls.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l) as { bin: string; argv: string[] });
const keysSet = () => calls().filter(c => c.bin === "alta-memory-key" && c.argv[0] === "set").map(c => c.argv[1]);

test.beforeEach(async () => {
  home = mkdtempSync(join(tmpdir(), "world-e2e-ranking-"));
  // Claude Code is there and signed in: the walk starts at the memory.
  writeFileSync(join(home, ".fake-claude-login"), "");
  const env = { ...sandbox(home), ...setupServerEnv(home, []), ALTA_TOKEN: token };
  server = spawn("node", ["server/server.mjs", "--port", String(port), "--allow-ask", "--allow-install", "--allow-setup", "--allow-flows", "--ui", join(process.env.ALTA_E2E_SETUP_HOME!, "ui")], { env: { ...process.env, ...env }, stdio: "ignore" });
  await expect.poll(() => fetch(`${base}/index.html`).then(r => r.ok, () => false), { timeout: 30_000 }).toBe(true);
});
test.afterEach(async () => {
  const gone = new Promise(r => server.once("exit", r));
  server.kill(); await gone;
  rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

async function toMemory(page: Page) {
  await page.goto(`${base}/?t=${token}#setup`);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  for (let i = 0; i < 6 && (await title(page).textContent()) !== "Choose its memory"; i++) {
    const was = await title(page).textContent();
    await part(page, "next").or(part(page, "keep")).first().click();
    await expect(title(page)).not.toHaveText(was!, { timeout: 30_000 });
  }
  await expect(title(page)).toHaveText("Choose its memory");
}
const ranking = (page: Page) => setup(page).getByRole("switch", { name: "Improve the ranking with Voyage AI" });
async function key(page: Page, who: string, value: string) {
  await expect(title(page)).toHaveText(`Connect ${who}`, { timeout: 30_000 });
  await setup(page).locator("alta-secret-field").evaluate(e => (e as HTMLElement).focus());
  await page.keyboard.type(value);
  await setup(page).getByRole("button", { name: "Validate" }).click();
}

test("OpenAI with the ranking: the switch under OpenAI only, then two keys, said on the card and in the plan", async ({ page }) => {
  await toMemory(page);
  await expect(ranking(page)).toHaveAttribute("aria-checked", "false");
  await shot(page, "1-off");
  for (const other of ["Voyage AI"]) {
    await setup(page).getByRole("radio", { name: new RegExp(other) }).click();
    await expect(ranking(page)).toHaveCount(0);
    await setup(page).getByRole("radio", { name: /OpenAI/ }).click();
  }
  await ranking(page).click();
  await expect(ranking(page)).toHaveAttribute("aria-checked", "true");
  await shot(page, "2-on");
  await part(page, "next").click();
  await key(page, "OpenAI", "sk-fake-good-0123456789abcdef");
  await expect(title(page)).toHaveText("Connect Voyage AI", { timeout: 30_000 });
  await expect(part(page, "without")).toHaveText("Continue without it");
  await shot(page, "3-key");
  await key(page, "Voyage AI", "pa-fake-good-0123456789abcdef");
  await expect(title(page)).toHaveText(NAMES, { timeout: 30_000 });
  await expect(part(page, "card")).toContainText("ranking by Voyage AI");
  await part(page, "field-input").nth(1).fill("Camille");
  await part(page, "next").click();
  await expect(title(page)).toHaveText(READY);
  await shot(page, "4-ready");
  expect(keysSet()).toEqual(["openai", "voyage"]);
  expect(answers()).toMatchObject({ embeddings: "openai", rerank: "voyage" });
  expect(readFileSync(join(home, "calls.jsonl"), "utf8")).not.toMatch(/(sk|pa)-fake-good/);
});

test("OpenAI alone: no key of Voyage AI is asked, nothing says it", async ({ page }) => {
  await toMemory(page);
  await part(page, "next").click();
  await key(page, "OpenAI", "sk-fake-good-0123456789abcdef");
  await expect(title(page)).toHaveText(NAMES, { timeout: 30_000 });
  await expect(part(page, "card")).not.toContainText("Voyage");
  expect(keysSet()).toEqual(["openai"]);
  expect(answers()).toMatchObject({ embeddings: "openai", rerank: "none" });
});

test("a refused Voyage AI key: said, and the setup goes on without the ranking", async ({ page }) => {
  await toMemory(page);
  await ranking(page).click();
  await part(page, "next").click();
  await key(page, "OpenAI", "sk-fake-good-0123456789abcdef");
  await expect(title(page)).toHaveText("Connect Voyage AI", { timeout: 30_000 });
  writeFileSync(join(home, ".fake-key-refused"), "");
  await key(page, "Voyage AI", "pa-fake-wrong-0123456789abcdef");
  await expect(title(page)).toHaveText("Voyage AI refuses this key", { timeout: 30_000 });
  await shot(page, "5-refused");
  rmSync(join(home, ".fake-key-refused"));
  await part(page, "without").click();
  await expect(title(page)).toHaveText(NAMES, { timeout: 30_000 });
  await expect(part(page, "card")).not.toContainText("Voyage");
  expect(answers()).toMatchObject({ embeddings: "openai", rerank: "none" });
});

test("Settings › This Mac: the ranking turned on, then off, the memory never indexed again", async ({ page }) => {
  await post("/api/charts/consent", { id: "alta-os" });
  for (const [need, provider] of [["mind", "claude"], ["channel", "inbox"], ["embeddings", "openai"]]) await post("/api/charts/answer", { id: "alta-os", need, provider });
  for (const [value, answer] of Object.entries({ name: "Nova", slug: "nova", "display-name": "Camille", language: "English", timezone: "Europe/Paris" })) await post("/api/charts/answer", { id: "alta-os", value, answer });
  const dir = join(home, ".local/state/alta/steps");
  mkdirSync(dir, { recursive: true });
  for (const p of ["base", "machine", "mind", "tools", "memory", "agents", "map", "modules", "upkeep"]) writeFileSync(join(dir, `${p}.json`), JSON.stringify({ part: p, status: "ok", at: new Date().toISOString(), engine: "fake", summary: {}, inputs: p === "mind" ? { model: "claude" } : p === "memory" ? { embeddings: "openai", rerank: "none", database: "own" } : p === "agents" ? { channel: "none" } : {} }));
  mkdirSync(join(home, ".gbrain"), { recursive: true });
  writeFileSync(join(home, ".gbrain/config.json"), JSON.stringify({ openai_api_key: "sk-fake-good-0123456789abcdef", "search.reranker.enabled": "false" }));
  await page.goto(`${base}/?t=${token}#system/machine`);
  const row = page.locator('[data-kind="rerank"]').first();
  await expect(row).toBeVisible({ timeout: 30_000 });
  await shot(page, "6-machine");
  // On: what it sends is said, then its key; the memory's own part follows by itself.
  await row.getByRole("button").click();
  const drawer = page.getByRole("dialog", { name: "Change who ranks what the memory finds" }), steps = drawer.locator('[data-part="change-steps"]');
  await drawer.locator('[data-provider="voyage-rerank"] input').click();
  await expect(drawer.locator('[data-line="data"] b')).toHaveText("Each search and the excerpts to rank go to Voyage AI");
  await expect(drawer.locator('[data-line="signin"]')).toBeVisible();
  await shot(page, "7-change");
  await drawer.locator('[data-act="agree"]').click();
  await expect(steps.locator("alta-secret-field")).toBeVisible({ timeout: 30_000 });
  await shot(page, "8-key");
  await steps.locator("alta-secret-field").evaluate(e => (e as HTMLElement).focus());
  await page.keyboard.type("pa-fake-good-");
  // The page reads the machine again while the key is typed (it does every 20 seconds): the field keeps the focus.
  const read = page.waitForResponse(r => new URL(r.url()).pathname === "/api/system");
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await (await read).finished();
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  await expect(steps.locator("alta-secret-field")).toBeFocused();
  await page.keyboard.type("0123456789abcdef");
  await steps.getByRole("button", { name: "Validate" }).click();
  await expect(steps).toHaveAttribute("data-state", "done", { timeout: 30_000 });
  await shot(page, "10-done");
  const setting = () => JSON.parse(readFileSync(join(home, ".gbrain/config.json"), "utf8"));
  expect(setting()).toMatchObject({ "search.reranker.enabled": "true", voyage_api_key: "pa-fake-good-0123456789abcdef" });
  await drawer.getByRole("button", { name: "Close" }).last().click();

  // Off: one agreement, and it is off; the key stays, so that on again asks for none.
  await expect(row).toContainText("Voyage AI ranking", { timeout: 30_000 });
  await row.getByRole("button").click();
  await drawer.locator('[data-provider="memory-order"] input').click();
  await expect(drawer.locator('[data-line="data"] b')).toHaveText("No search is sent to be ranked");
  await shot(page, "11-off");
  await drawer.locator('[data-act="agree"]').click();
  await expect(steps).toHaveAttribute("data-state", "done", { timeout: 30_000 });
  expect(setting()).toMatchObject({ "search.reranker.enabled": "false", voyage_api_key: "pa-fake-good-0123456789abcdef" });
  await drawer.getByRole("button", { name: "Close" }).last().click();
  await row.getByRole("button").click();
  await drawer.locator('[data-provider="voyage-rerank"] input').click();
  await expect(drawer.locator('[data-line="data"]')).toBeVisible();
  await shot(page, "12-again");
  await expect(drawer.locator('[data-line="signin"]')).toHaveCount(0);
});

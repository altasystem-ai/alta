// The setup with Hermes chosen, on a blank Mac played by the fakes: the same questions as with OpenClaw, a model of this
// Mac greyed with its reason, no line for the team nor the voice, then an install that asks for nothing, until a
// conversation held in the app. OpenClaw is not on that Mac. Hermes is only announced for now: the server
// is run from a copy where it can be chosen. Its own server and home. ALTA_SHOTS=<dir> keeps a picture of each stop.
import { expect, test, type Page } from "@playwright/test";
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sandbox, setupServerEnv } from "../../playwright.config";
import { SERVERS } from "../e2e/fixtures";
import { hermesOpen } from "../helpers/hermes-open";

const port = SERVERS.setup.port - 4, base = `http://127.0.0.1:${port}`, token = "e2e-hermes-token";
const SHOTS = process.env.ALTA_SHOTS, FAKES = join(process.cwd(), "tests", "fakes", "hermes");
const setup = (page: Page) => page.locator("alta-setup");
const part = (page: Page, p: string) => setup(page).locator(`[data-part="${p}"]`);
const title = (page: Page) => setup(page).locator('h2[data-part="title"]');
const row = (page: Page, id: string) => setup(page).locator(`[data-row="${id}"]`);
let home = "", server: ChildProcess;
const file = (f: string) => join(home, f);
const calls = () => readFileSync(file("calls.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l) as { bin: string; argv: string[] });

test.beforeAll(async () => {
  home = mkdtempSync(join(tmpdir(), "world-e2e-hermes-"));
  if (SHOTS) mkdirSync(SHOTS, { recursive: true });
  // Memory enough for a model of this Mac: it is greyed because of Hermes, not of the machine.
  const env = { ...sandbox(home), ...setupServerEnv(home, ["codex", "claude", "openclaw"]), ALTA_OPENCLAW: file("bin/openclaw"), ALTA_HOST_MACHINE: "cpu:12,memory:64Gi,disk:500Gi,gpu:1", ALTA_TOKEN: token, ALTA_HERMES: join(FAKES, "hermes"), ALTA_HERMES_INSTALLER: join(FAKES, "install"), FAKE_HERMES_REPLY: "It answers." };
  server = spawn("node", [join(hermesOpen(file("app")), "server/server.mjs"), "--port", String(port), "--allow-ask", "--allow-install", "--allow-setup", "--allow-flows", "--ui", join(process.env.ALTA_E2E_SETUP_HOME!, "ui")], { env: { ...process.env, ...env }, stdio: "ignore" });
  await expect.poll(() => fetch(`${base}/index.html`).then(r => r.ok, () => false), { timeout: 30_000 }).toBe(true);
});
test.afterAll(async () => {
  const gone = new Promise(r => server.once("exit", r));
  server.kill(); await gone;
  rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

test("Hermes chosen: the questions, an install that asks nothing, a conversation in the app", async ({ page }) => {
  test.setTimeout(240_000);
  let n = 0;
  /** The screen in English, then in French: a language switched changes no answer. */
  const shot = async (name: string) => {
    if (!SHOTS) return;
    const at = `${String(++n).padStart(2, "0")}-${name}`;
    await page.waitForTimeout(300); await page.screenshot({ path: join(SHOTS, `${at}.png`) });
    await page.getByRole("button", { name: "FR", exact: true }).click(); await page.waitForTimeout(300); await page.screenshot({ path: join(SHOTS, `${at}-fr.png`) });
    await page.getByRole("button", { name: "EN", exact: true }).click();
  };
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));
  await page.goto(`${base}/?t=${token}#setup`);
  await shot("welcome");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(title(page)).toHaveText("Which agent should run on this Mac?");
  // With OpenClaw, a model of this Mac may be picked.
  await part(page, "next").click();
  await expect(title(page)).toHaveText("Which AI should it think with?");
  await expect(setup(page).getByRole("radio", { name: /On this Mac/ })).toBeEnabled();
  await setup(page).getByRole("radio", { name: /On this Mac/ }).click();
  await part(page, "back").click();
  await setup(page).getByRole("radio", { name: /Hermes/ }).click();
  await shot("agent");
  await part(page, "next").click();

  // With Hermes, it is greyed with its reason, and the answer given before no longer counts.
  await expect(title(page)).toHaveText("Which AI should it think with?");
  await expect(setup(page).getByRole("radio", { name: /On this Mac/ })).toBeDisabled();
  await expect(part(page, "drawer")).toContainText(/Hermes/);
  await expect(setup(page).getByRole("radio", { name: /Claude/ })).toBeChecked();
  await shot("mind");
  await part(page, "next").click();
  await expect(setup(page).locator("alta-signin")).toHaveAttribute("data-state", "waiting", { timeout: 30_000 });
  await setup(page).locator("alta-secret-field").evaluate(e => (e as HTMLElement).focus());
  await page.keyboard.type("good-code#fake-state");
  await setup(page).getByRole("button", { name: "Validate" }).click();
  await expect(title(page)).toHaveText("Choose its memory", { timeout: 30_000 });
  await shot("memory");
  await part(page, "next").click();
  await expect(title(page)).toHaveText("Time for introductions", { timeout: 30_000 });
  await part(page, "field-input").nth(0).fill("Iris");
  await part(page, "field-input").nth(1).fill("Camille");
  await part(page, "next").click();

  await expect(title(page)).toHaveText("Ready to install");
  await expect(part(page, "install")).toHaveText("Install", { timeout: 30_000 });
  await expect(part(page, "card-kind")).toHaveText("Hermes");
  await expect(row(page, "hermes")).toBeVisible();
  for (const id of ["openclaw", "team", "voice"]) await expect(row(page, id)).toHaveCount(0);
  await shot("ready");

  const asked: string[] = [], stops: string[] = [];
  await page.exposeFunction("asked", (k: string) => asked.push(k));
  await page.exposeFunction("stopped", (t: string) => stops.push(t));
  await setup(page).evaluate(e => {
    e.addEventListener("alta-setup-need", x => (window as any).asked((x as CustomEvent).detail.kind));
    new MutationObserver(() => { const t = /.*the install stopped\n.*/.exec((e as HTMLElement).innerText)?.[0]; if (t) (window as any).stopped(t); }).observe(e, { subtree: true, childList: true, characterData: true });
  });
  await part(page, "install").click();
  await expect(row(page, "hermes").locator('[data-part="row-state"]')).toHaveText("Installed", { timeout: 90_000 });
  await shot("installing");
  await expect(page.getByText("Iris is ready")).toBeVisible({ timeout: 90_000 });
  await expect(setup(page)).toHaveAttribute("data-state", "done", { timeout: 60_000 });
  await shot("done");
  expect(asked).toEqual([]);
  expect(stops).toEqual([]);

  // Hermes was installed, its gateway started, and the agent has its name; no part of OpenClaw was played.
  const ran = calls();
  expect(ran.filter(c => c.bin === "hermes-install")).toHaveLength(1);
  expect(existsSync(file(".hermes/gateway_state.json"))).toBe(true);
  expect(ran.filter(c => c.bin === "alta-step" && c.argv[1] === "apply").map(c => c.argv[0])).toEqual(expect.arrayContaining(["machine", "tools", "memory", "agents", "map"]));
  // The part modules is played for the flows engine alone (its own chart), never as a part of Alta OS.
  expect(ran.filter(c => c.bin === "alta-step" && c.argv[0] === "modules" && c.argv[1] === "apply" && !c.argv.includes("--with"))).toEqual([]);

  await expect(page.locator(`.ready-cards [data-card="telegram"]`)).toContainText("Connect Telegram");
  await expect(page.locator(`.ready-cards [data-card="telegram"]`)).not.toContainText("WhatsApp");
  // It is talked to in the app.
  await page.getByRole("button", { name: "Say hello to Iris" }).click();
  await expect(page).toHaveURL(/#sessions\/new\?space=default$/);
  await shot("new-session");
  await page.locator("#sessions textarea").fill("Hello.");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#sessions\/(?!new)/, { timeout: 30_000 });
  await shot("session");
  // System offers only what Hermes does: Telegram, no model of this Mac, no transcription.
  // The setup's page stays there, hidden, while it goes on in the background: only the page shown is read.
  const shown = page.locator("main:not([hidden])");
  await page.goto(`${base}/#system/channels`);
  await expect(shown).toContainText("Telegram", { timeout: 30_000 });
  await shot("channels");
  for (const x of ["WhatsApp", "Slack", "Discord"]) await expect(shown).not.toContainText(x);
  await page.goto(`${base}/#system/machine`);
  await expect(shown).toContainText("Alta OS 0.", { timeout: 30_000 });
  await shot("machine");
  for (const x of ["A model on this machine", "Local transcription"]) await expect(shown).not.toContainText(x);
  expect(errors).toEqual([]);
});

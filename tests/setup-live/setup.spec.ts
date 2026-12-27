// The setup of Alta OS as a person does it the first time, its own page over the real server, on a blank Mac played by
// the fakes: the questions; Claude Code downloaded and the sign-in right after the AI is chosen; a key right after the
// memory; the app closed and opened again before the install, with every answer kept; then one install that asks for
// nothing more, until the last page.
import { expect, test, type Page } from "@playwright/test";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { SERVERS } from "../e2e/fixtures";

// A request still answered through a route when a test ends is no failure of the file.
test.afterEach(({ page }) => page.unrouteAll({ behavior: "ignoreErrors" }));

const open = (page: Page) => page.goto(`/?t=${SERVERS.setup.token}#setup`);
const setup = (page: Page) => page.locator("alta-setup");
const part = (page: Page, p: string) => setup(page).locator(`[data-part="${p}"]`);
/** The title of the screen (`alta-signin`, inside it, has its own). */
const title = (page: Page) => setup(page).locator('h2[data-part="title"]');
const calls = () => readFileSync(join(process.env.ALTA_E2E_SETUP_HOME!, "calls.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l) as { bin: string; argv: string[] });

test("a blank Mac: the questions with their sign-ins, opened again, then an install that asks nothing", async ({ page }) => {
  test.setTimeout(300_000);
  await open(page);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(title(page)).toHaveText("Which agent should run on this Mac?");
  // Announced, not open yet: seen, never picked.
  for (const x of [/Hermes/, /NanoClaw/, /ZeroClaw/]) await expect(setup(page).getByRole("radio", { name: x })).toBeDisabled();
  await part(page, "next").click();

  // Claude: what comes next (its program, its size, the sign-in) is said on the choice, before Continue, which agrees to it.
  await expect(title(page)).toHaveText("Which AI should it think with?");
  for (const x of ["through Claude Code", "About 400 MB to download", "The sign-in comes next"]) await expect(part(page, "drawer")).toContainText(x);
  await part(page, "next").click();
  await expect(title(page)).toHaveText("Sign in to Claude");
  await expect(setup(page).locator("alta-signin")).toHaveAttribute("data-state", "waiting", { timeout: 30_000 });
  await expect(setup(page).getByRole("link", { name: /Open claude\.ai/ })).toHaveAttribute("href", /^https:\/\/claude\.ai\/oauth\//);

  // Back: another AI may be chosen; Continue comes back to the sign-in, its program now there.
  await part(page, "back").click();
  await expect(title(page)).toHaveText("Which AI should it think with?");
  await part(page, "next").click();
  await expect(setup(page).locator("alta-signin")).toHaveAttribute("data-state", "waiting", { timeout: 30_000 });
  await setup(page).locator("alta-secret-field").evaluate(e => (e as HTMLElement).focus());
  await page.keyboard.type("good-code#fake-state");
  await setup(page).getByRole("button", { name: "Validate" }).click();

  // The memory, online on a small Mac: its key right after.
  await expect(title(page)).toHaveText("Choose its memory", { timeout: 30_000 });
  await part(page, "next").click();
  await expect(title(page)).toHaveText("Connect OpenAI", { timeout: 30_000 });
  await setup(page).locator("alta-secret-field").evaluate(e => (e as HTMLElement).focus());
  await page.keyboard.type("sk-fake-good-0123456789abcdef");
  await setup(page).getByRole("button", { name: "Validate" }).click();

  await expect(title(page)).toHaveText("Time for introductions", { timeout: 30_000 });
  await part(page, "field-input").nth(1).fill("Camille");
  await part(page, "next").click();
  await expect(title(page)).toHaveText("Ready to install");
  await expect(part(page, "install")).toHaveText("Install", { timeout: 30_000 });

  // The app opened again: every answer is kept, both accounts are connected, only the Mac's password may be asked.
  await open(page);
  await page.reload();
  await expect(title(page)).toHaveText("Ready to install", { timeout: 30_000 });
  await expect(part(page, "card-name")).toHaveText("Nova");
  await expect(part(page, "card-kind")).toHaveText("OpenClaw");
  for (const id of ["claude", "openai-key"]) await expect(setup(page).locator(`[data-row="${id}"] [data-part="row-state"]`)).toHaveText("Connected");
  await expect(setup(page).locator('[data-row="openclaw"]')).toBeVisible();
  await expect(part(page, "asked")).not.toContainText("sign-in");

  // One agreement, then nothing to do: no sign-in, no question, until the end.
  const asked: string[] = [];
  await page.exposeFunction("asked", (k: string) => asked.push(k));
  await setup(page).evaluate(e => e.addEventListener("alta-setup-need", x => (window as any).asked((x as CustomEvent).detail.kind)));
  // Nor a stop that a new try settles by itself: on a blank Mac every step goes through at once.
  const stops: string[] = [];
  await page.exposeFunction("stopped", (t: string) => stops.push(t));
  await setup(page).evaluate(e => new MutationObserver(() => {
    const t = /.*the install stopped\n.*/.exec((e as HTMLElement).innerText)?.[0];
    if (t) (window as any).stopped(t);
  }).observe(e, { subtree: true, childList: true, characterData: true }));
  // OpenClaw, still busy with the sign-in just made and proven, says nothing of it the next two times it is read: the
  // sign-in is read again, not made again.
  let proven = false, silent = 2;
  await page.route("**/api/game*", async r => {
    // The server may close an idle connection just as it is used again (ECONNRESET): the reading is asked again.
    const res = await r.fetch({ maxRetries: 3 }), body = await res.json(), fresh = r.request().url().includes("fresh=1");
    const minds = Object.keys(body.checks ?? {}).filter(k => k.includes('"model"') && k.includes('"primary":true'));
    const pass = minds.some(k => body.checks[k].status === "pass");
    if (proven && pass && silent > 0) {
      for (const k of minds) body.checks[k] = { status: "unverifiable", detail: "openclaw models status did not answer" };
      if (fresh) silent--;
    } else if (pass && fresh) proven = true;
    await r.fulfill({ response: res, json: body });
  });
  const binds: string[] = [];
  page.on("request", r => { if (r.url().endsWith("/api/runs/run") && r.postDataJSON()?.executor === "runtime.bind") binds.push(r.url()); });
  await part(page, "install").click();
  // The app stays on the install until everything it needs is there (RFC 0051): Setup alone in the menu, whatever the address.
  await expect(setup(page).locator('[data-row="team"]')).toHaveAttribute("data-state", "now", { timeout: 90_000 });
  await expect(page.getByText("Nova is ready")).toHaveCount(0);
  await page.goto(page.url().replace(/#.*/, "#charts"));
  await expect(title(page)).toHaveText("Installing");
  await expect(page.locator(".nav-item")).toHaveCount(1);
  // Opened again as after a quit, nothing kept by the page: it goes on without being agreed to twice.
  await page.evaluate(() => localStorage.clear());
  await open(page);
  await page.reload();
  await expect(title(page)).toHaveText("Installing", { timeout: 30_000 });
  // What it saw of the network is kept with it: the minutes left start from there.
  const network = async () => {
    const save = await (await page.request.get(`${SERVERS.setup.base}/api/save`, { headers: { "X-Alta-Token": SERVERS.setup.token } })).text();
    return /"answers\.network\.[a-z0-9-]+":\s*"([^"]*)"/.exec(save)?.[1];
  };
  await expect.poll(network).toMatch(/^\d+ \d+/);
  // The last download, slow from here: the app opens, and says everywhere how far it is.
  await expect(setup(page).locator('[data-row="voice"]')).toHaveAttribute("data-state", "now", { timeout: 120_000 });
  const slow = join(process.env.ALTA_E2E_SETUP_HOME!, ".fake-alta-step.json");
  writeFileSync(slow, JSON.stringify({ lineMs: 8000, slow: "upkeep" }));
  await expect(page.getByText("Nova is ready")).toBeVisible({ timeout: 60_000 });
  await expect(page.locator(".ready-rest")).toContainText("A last download goes on in the background");
  const behind = page.locator('[data-part="nav-behind"]');
  await expect(behind).toContainText("Downloading");
  await expect(behind.locator(".nav-count")).toHaveText(/^\d+%$/, { timeout: 40_000 });
  await page.goto(page.url().replace(/#.*/, "#system"));
  await expect(page.locator('section[aria-labelledby="system-behind"]')).toContainText(/Downloading the memory's model.*\d+%/);
  // The app opened again meanwhile: still said, and its page is one click away.
  await page.reload();
  await expect(page.locator('section[aria-labelledby="system-behind"]')).toBeVisible({ timeout: 30_000 });
  await behind.getByRole("link").click();
  await expect(setup(page).locator('[data-row="upkeep-online"]')).toHaveAttribute("data-state", "now");
  rmSync(slow);
  await expect(page.getByText("Nova is ready")).toBeVisible({ timeout: 60_000 });
  await expect(setup(page)).toHaveAttribute("data-state", "done", { timeout: 60_000 });
  await expect(behind).toHaveCount(0);
  await expect.poll(network).toBe("");
  await expect(page.locator(".ready-rest")).toHaveCount(0);
  await expect(page.locator('.nav-item[href="#automations"]')).toBeVisible();
  expect(asked).toEqual([]);
  expect(stops).toEqual([]);

  // Every button of the last page does what it says.
  const card = (id: string) => page.locator(`.ready-cards [data-card="${id}"]`);
  await page.getByRole("button", { name: "Say hello to Nova" }).click();
  await expect(page.getByRole("button", { name: "Opening…" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Say hello to Nova" })).toBeEnabled({ timeout: 30_000 });
  await expect(page.getByText("The conversation did not open")).toHaveCount(0);
  // The phone card opens Settings › Channels: the channels add up, so it moves no agent (RFC 0040).
  let changes = 0;
  await page.route("**/api/charts/change/plan", async r => { changes++; await r.continue(); });
  await expect(card("telegram")).toContainText("Connect Telegram, WhatsApp, Slack or Discord");
  await card("telegram").click();
  await expect(page).toHaveURL(/#system\/channels$/);
  expect(changes).toBe(0);
  await page.unroute("**/api/charts/change/plan");

  const ran = calls();
  expect(silent).toBe(0);
  expect(binds).toHaveLength(1);
  // Opened again during it, the page followed the last download: started once.
  expect(ran.filter(c => c.bin === "alta-step" && c.argv[0] === "upkeep" && c.argv[1] === "apply")).toHaveLength(1);
  // Downloaded once, from its maker; signed in to once the code was right; the key only ever on standard input.
  expect(ran.filter(c => c.bin === "curl").map(c => c.argv.at(-1))).toEqual(["https://claude.ai/install.sh"]);
  expect(ran.filter(c => c.bin === "alta-memory-key" && c.argv[0] === "set").map(c => c.argv)).toEqual([["set", "openai"]]);
  expect(JSON.stringify(ran)).not.toContain("sk-fake-good");
});

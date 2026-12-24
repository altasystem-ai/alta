// The setup of Alta OS as a person does it the first time, its own page over the real server, on a blank Mac played by
// the fakes: the questions; Claude Code downloaded and the sign-in right after the AI is chosen; a key right after the
// memory; the app closed and opened again before the install, with every answer kept; then one install that asks for
// nothing more, until the last page.
import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SERVERS } from "../e2e/fixtures";

const open = (page: Page) => page.goto(`/?t=${SERVERS.setup.token}#setup`);
const setup = (page: Page) => page.locator("alta-setup");
const part = (page: Page, p: string) => setup(page).locator(`[data-part="${p}"]`);
/** The title of the screen (`alta-signin`, inside it, has its own). */
const title = (page: Page) => setup(page).locator('h2[data-part="title"]');
const calls = () => readFileSync(join(process.env.ALTA_E2E_SETUP_HOME!, "calls.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l) as { bin: string; argv: string[] });

test("a blank Mac: the questions with their sign-ins, opened again, then an install that asks nothing", async ({ page }) => {
  test.setTimeout(180_000);
  await open(page);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(title(page)).toHaveText("Which agent should run on this Mac?");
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
    const res = await r.fetch(), body = await res.json(), fresh = r.request().url().includes("fresh=1");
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
  // The agent opens as soon as it answers, the rest still going on behind (RFC 0051): its conversation too.
  await expect(page.getByText("Nova is ready")).toBeVisible({ timeout: 90_000 });
  await expect(setup(page)).toHaveAttribute("data-state", "install");
  await expect(page.locator(".ready-rest")).toContainText(/The rest is being installed: \d+ of \d+/);
  await page.getByRole("button", { name: "Say hello to Nova" }).click();
  await expect(page.getByRole("button", { name: "Say hello to Nova" })).toBeEnabled({ timeout: 30_000 });
  await expect(page.getByText("The conversation did not open")).toHaveCount(0);
  // The install can be looked at, and left again.
  await page.getByRole("button", { name: "See the install" }).click();
  await expect(setup(page).locator('[data-row="memory-online"]')).toBeVisible();
  await page.getByRole("button", { name: "Back to Nova" }).click();
  // Another page, then the app closed and opened again: the install goes on without being agreed to twice.
  await page.goto(page.url().replace(/#.*/, "#charts"));
  await expect(setup(page)).toBeHidden();
  await expect(setup(page)).toHaveAttribute("data-state", "install");
  await page.goto(page.url().replace(/#.*/, "#setup"));
  await page.reload();
  await expect(page.getByText("Nova is ready")).toBeVisible({ timeout: 60_000 });
  await expect(setup(page)).toHaveAttribute("data-state", "done", { timeout: 150_000 });
  await expect(page.locator(".ready-rest")).toHaveCount(0);
  expect(asked).toEqual([]);
  expect(stops).toEqual([]);

  // Every button of the last page does what it says.
  const card = (id: string) => page.locator(`.ready-cards [data-card="${id}"]`);
  await page.getByRole("button", { name: "Say hello to Nova" }).click();
  await expect(page.getByRole("button", { name: "Opening…" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Say hello to Nova" })).toBeEnabled({ timeout: 30_000 });
  await expect(page.getByText("The conversation did not open")).toHaveCount(0);
  // The phone card opens System › Channels: the channels add up, so it moves no agent (RFC 0040).
  let changes = 0;
  await page.route("**/api/charts/change/plan", async r => { changes++; await r.continue(); });
  await expect(card("telegram")).toContainText("Connect Telegram, WhatsApp, Slack or Discord");
  await card("telegram").click();
  await expect(page).toHaveURL(/#system\/channels$/);
  expect(changes).toBe(0);
  await page.unroute("**/api/charts/change/plan");
  for (const [id, hash] of [["mac", "system"], ["apps", "charts"]] as const) {
    await page.goto(page.url().replace(/#.*/, "#setup"));
    await card(id).click();
    await expect(page).toHaveURL(new RegExp(`#${hash}$`));
  }

  const ran = calls();
  expect(silent).toBe(0);
  expect(binds).toHaveLength(1);
  // Downloaded once, from its maker; signed in to once the code was right; the key only ever on standard input.
  expect(ran.filter(c => c.bin === "curl").map(c => c.argv.at(-1))).toEqual(["https://claude.ai/install.sh"]);
  expect(ran.filter(c => c.bin === "alta-memory-key" && c.argv[0] === "set").map(c => c.argv)).toEqual([["set", "openai"]]);
  expect(JSON.stringify(ran)).not.toContain("sk-fake-good");
});

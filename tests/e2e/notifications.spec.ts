// The alert modes in Alta OS's own page (desktop/src/alerts/, alta-alerts-0.1). On the demo server: the mode in the menu,
// the page, why each message alerted or not, what waits on Home, in English and French, and every change refused by the demo server as it answers.
// On a server of its own (a temporary home, the sandbox, the fakes): the page alone reads the modes, a mode composed, its
// words and an exact rule, the week, all written in the owner's file; what the server refuses is said.
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { SERVERS, speak } from "./fixtures";

const ROOT = process.cwd(), FAKES = join(ROOT, "tests", "fakes");
const demo = (hash: string) => `${SERVERS.demo.base}/?t=${SERVERS.demo.token}${hash}`;
const errorsOf = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error" && !/the server responded with a status of 4\d\d/.test(m.text())) errors.push(m.text()); });
  return errors;
};

test.describe("on the demo machine", () => {
  test("the mode in the menu, the page, the messages and why, what waits on Home", async ({ page }) => {
    const errors = errorsOf(page);
    await page.goto(demo("#home"));
    const row = page.locator('[data-part="mode"]');
    await expect(row.locator(".ws-name")).toHaveText("Deep focus");
    await expect(page.locator('[data-part="brief"] .home-row')).toHaveCount(3);
    await expect(page.locator('[data-part="brief"] .home-row').first()).toContainText("Choose the headline of the ad");   // the doubtful one first
    await page.locator('[data-part="brief"] .home-all').click();
    await expect(page).toHaveURL(/#system\/notifications\/messages$/);
    const paid = page.locator(".nm-item", { hasText: "Online payment no longer answers" });
    await expect(paid.locator(".nm-why")).toHaveText("Judged among what matters in this mode.");
    await paid.locator("button").click();
    await expect(page.getByText("turned off")).toBeVisible();   // the demo server's answer

    await expect(page.locator('[data-group="asked"]')).toContainText("With Sam. Alerts at 10:51 if it is not settled.");
    await page.goto(demo("#system/notifications/mode/offline"));
    const before = page.locator('[data-part="before"]');
    await before.locator("[data-add]").click();
    await before.locator("select").first().selectOption({ label: "Ada" });
    await expect(before.locator("select").last()).toHaveValue("15");
    await before.locator("[data-add]").click();   // then a person: where they are asked, and what may be passed on
    await before.locator('[data-step="1"] select').first().selectOption({ label: "Sam" });
    await expect(before.locator(".nm-person select")).toHaveValue("-1001234567890");
    await expect(before.locator(".nm-person textarea")).toHaveValue("The shop's orders, payments and suppliers.");
    await before.locator('[data-step="1"] button').click();
    await expect(before.locator(".nm-person")).toHaveCount(0);

    await page.goto(demo("#system/notifications"));
    await expect(page.locator('[data-part="now"] h2')).toHaveText("Deep focus");
    await expect(page.locator(".nm-card")).toHaveCount(4);
    await page.locator('[data-part="now"] .sys-primary').click();   // opens the list of the menu
    await expect(row.locator(".nm-opt")).toHaveCount(4);
    await row.locator(".sys-primary").click();
    await expect(row.locator("[role=alert]")).toContainText("turned off");
    await page.keyboard.press("Escape");
    await expect(row.locator(".nm-pop")).toHaveCount(0);
    await speak(page, "fr");
    await expect(page.locator("h1")).toHaveText("Notifications");
    await expect(page.locator('[data-part="now"]')).toContainText("Prochain brief : 12:00.");
    expect(errors).toEqual([]);
  });
});

test.describe("on a machine of its own", () => {
  const TOKEN = "e2e-notifications-token";
  let server: ChildProcess | undefined, home = "", base = "";
  const file = () => JSON.parse(readFileSync(join(home, ".config/alta/alerts.json"), "utf8"));
  test.beforeAll(async () => {
    home = mkdtempSync(join(tmpdir(), "world-e2e-notifications-"));
    mkdirSync(join(home, ".config/alta"), { recursive: true });
    mkdirSync(join(home, ".local/state/alta"), { recursive: true });
    writeFileSync(join(home, ".config/alta/system.toml"), 'target = "m-e2e02"\n');
    writeFileSync(join(home, ".local/state/alta/setup.json"), JSON.stringify({ doneAt: "2026-01-01T00:00:00.000Z" }));
    const env = {
      ...process.env, ALTA_USER_HOME: home, ALTA_SANDBOX: "1", XDG_CONFIG_HOME: join(home, ".config"), ALTA_TOKEN: TOKEN,
      ALTA_BIN_PATH: join(FAKES, "bin"), ALTA_OPENCLAW: join(FAKES, "openclaw", "openclaw"), FAKE_LOG: join(home, "calls.jsonl"),
      ALTA_HOST_OS: "macos", ALTA_HOST_ARCH: "arm64", ALTA_EVENTS_HOME: join(home, "events"), INNGEST_BASE_URL: "http://127.0.0.1:9",
    };
    server = spawn(process.execPath, [join(ROOT, "server/server.mjs"), "--port", "0"], { env, stdio: ["ignore", "pipe", "pipe"] });
    base = await new Promise<string>((ok, ko) => {
      let out = "";
      const t = setTimeout(() => ko(new Error(`the server did not start: ${out}`)), 20_000);
      const read = (c: Buffer) => { out += c; const m = /Alta server on 127\.0\.0\.1:(\d+)/.exec(out); if (m) { clearTimeout(t); ok(`http://127.0.0.1:${m[1]}`); } };
      server!.stdout!.on("data", read); server!.stderr!.on("data", read);
    });
  });
  test.afterAll(async () => {
    if (server && server.exitCode === null) { const gone = new Promise(ok => server!.once("exit", ok)); server.kill(); await gone; }
    rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  });

  test("a mode composed, the week, a mode chosen by hand", async ({ page }) => {
    const errors = errorsOf(page);
    await page.goto(`${base}/?t=${TOKEN}#system/notifications/new`);
    const form = page.locator('[data-part="mode-form"]');
    await form.locator("input").first().fill("Studio");
    await form.locator("textarea").fill("A customer can no longer pay.");
    await form.getByRole("button", { name: "Add a rule" }).click();
    await form.locator(".nm-new-rule input").last().fill("bank");
    await form.locator(".nm-new-rule button").last().click();
    await expect(form.locator(".nm-rule")).toContainText("bank");
    await expect(form.locator('[data-part="before"]')).toHaveCount(0);   // this server may ask no agent (no --allow-ask)
    await form.locator("button[type=submit]").click();
    await expect(page).toHaveURL(/#system\/notifications$/);
    await expect(page.locator('.nm-card[data-mode="studio"]')).toContainText("A customer can no longer pay.");
    expect(file().modes.at(-1)).toEqual({ id: "studio", title: "Studio", briefs: ["08:00"], interrupt: { words: "A customer can no longer pay.", always: [{ contains: "bank" }] } });

    await page.goto(`${base}/?t=${TOKEN}#system/notifications/week`);
    const week = page.locator('[data-part="week-form"]');
    await week.locator('.nm-chip[data-add]').first().click();
    await week.locator('[data-part="slot"] select').selectOption("studio");
    await week.locator("button[type=submit]").click();
    await expect(page).toHaveURL(/#system\/notifications$/);
    expect(file().week).toEqual([{ days: [1, 2, 3, 4, 5], from: "08:00", to: "18:00", mode: "studio" }]);

    await page.locator('[data-part="mode"] .ws-button').click();
    await page.locator('.nm-opt input[value="offline"]').check();
    await page.locator(".nm-pop .sys-primary").click();
    await expect(page.locator('[data-part="mode"] .ws-name')).toHaveText("Offline");
    expect(file().now).toEqual({ mode: "offline" });
    // The page follows at once, without another reading.
    await expect(page.locator('[data-part="now"] h2')).toHaveText("Offline");
    expect(errors).toEqual([]);
  });

  test("what the server refuses is said, and nothing is written", async ({ page }) => {
    await page.goto(`${base}/?t=${TOKEN}#system/notifications/mode/offline`);
    const form = page.locator('[data-part="mode-form"]');
    await form.locator(".nm-chip[aria-label]").first().click();
    const before = JSON.stringify(file());
    await form.locator("button[type=submit]").click();
    await expect(form.locator("[role=alert]")).toBeVisible();
    expect(JSON.stringify(file())).toBe(before);
  });
});

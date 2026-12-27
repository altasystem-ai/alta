// The Mac app of Alta OS (desktop/shell/main.cjs) with the fake programs and a temporary home: the window loads Alta
// OS's page from the app's own server, the token leaves the address, the Apps page lists the apps, Alta World's page
// opens in its frame (same origin) and plays, nothing outside the origin loads, a crashed page is loaded again, and
// quitting leaves no process.
// ALTA_SHELL_APP=<path to the built .app> runs the same test on the built app (npm run dist).
import { _electron as electron, expect, test } from "@playwright/test";
import { existsSync, mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const ROOT = process.cwd();
const FAKES = join(ROOT, "tests", "fakes");
const BUILT = process.env.ALTA_SHELL_APP;

const alive = (pid: number) => { try { process.kill(pid, 0); return true; } catch { return false; } };

test("the app opens Alta OS, shows Alta World in its frame, locks both to its origin and leaves no process", async () => {
  test.setTimeout(120_000);
  const home = mkdtempSync(join(tmpdir(), "world-shell-e2e-"));
  const env = {
    ...process.env, ALTA_USER_HOME: home, ALTA_SANDBOX: "1", ALTA_HOST_OS: "macos", ALTA_HOST_ARCH: "arm64", XDG_CONFIG_HOME: join(home, ".config"), ALTA_BIN_PATH: join(FAKES, "bin"), ALTA_FAKES_DIR: FAKES,
    ALTA_OPENCLAW: join(FAKES, "openclaw", "openclaw"), FAKE_LOG: join(home, "calls.jsonl"), ALTA_SHELL_HIDDEN: "1",
    ALTA_NODE_DIR: dirname(process.execPath),
  } as Record<string, string>;
  const app = await electron.launch(BUILT
    ? { executablePath: join(BUILT, "Contents", "MacOS", readdirSync(join(BUILT, "Contents", "MacOS"))[0]), args: ["--demo"], env }
    : { args: [join(ROOT, "desktop", "shell", "main.cjs"), "--demo"], env, cwd: ROOT });
  const page = await app.firstWindow();
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));

  // Alta OS's page, from 127.0.0.1 on a port the system picked; the token is gone from the address; the demo machine is
  // set up (its document says so): Home first, Setup no longer in the menu
  await expect(page.locator(".brand-name")).toHaveText("Alta OS", { timeout: 30_000 });
  const url = new URL(page.url());
  expect(url.hostname).toBe("127.0.0.1");
  expect(url.searchParams.get("t")).toBeNull();
  await expect(page.locator("#home h1")).toBeVisible();
  await expect(page.locator('a.nav-item[href="#setup"]')).toHaveCount(0);

  // Settings opens the Apps page: Alta World is coming, Alta Company too, with how to add an app
  await page.locator('a.nav-item[href="#system"]').click();
  await page.locator('.part-tabs a[href="#apps"]').click();
  await expect(page.locator('#apps .apps-card-soon[data-app="alta.world"]')).toBeVisible();
  await expect(page.locator('#apps .apps-card-soon[data-app="alta.company"]')).toBeVisible();
  await expect(page.locator("#apps .how-cmd")).toHaveCount(2);
  // its page opens in a frame of the same origin, with the token, and the game runs; its name heads it, with the way back to the apps
  await page.evaluate(() => { location.hash = "#app/alta.world"; });
  const frame = page.frameLocator(".app-frame iframe");
  const src = new URL(await page.locator(".app-frame iframe").getAttribute("src") ?? "", url.origin);
  expect([src.origin, src.pathname]).toEqual([url.origin, "/apps/alta.world/"]);
  // a first start plays the universe's trailer: the player skips it
  await expect.poll(async () => {
    const f = page.frames().find(x => x.url().includes("/apps/alta.world/"));
    if (!f) return false;
    if (await f.evaluate(() => !!(window as any).__world?.eval).catch(() => false)) return true;
    const skip = frame.locator("#cutSkip");
    if (await skip.isVisible()) await skip.click({ timeout: 1500 }).catch(() => {});
    const go = frame.locator(".cutRecap button.primary");
    if (await go.isVisible()) await go.click({ timeout: 1500 }).catch(() => {});
    return false;
  }, { timeout: 30_000 }).toBe(true);
  await expect(page.locator(".part-name")).toHaveText("Alta World");
  await expect(page.locator('.part-tabs a[href="#apps"]')).toBeVisible();

  // nothing outside the origin: a request is cancelled, a navigation does not happen (last: Playwright then waits
  // for a navigation that never comes)
  expect(await page.evaluate(() => fetch("https://example.com/").then(() => "loaded", () => "blocked"))).toBe("blocked");
  await page.evaluate(() => { location.href = "https://example.com/"; });
  await page.waitForTimeout(500);
  expect(new URL(page.url()).origin).toBe(url.origin);

  // the server's log is in the home's Logs folder, without the token
  const logs = join(home, "Library", "Logs", "Alta OS");
  const file = join(logs, readdirSync(logs).find(f => f.startsWith("server-"))!);
  const log = readFileSync(file, "utf8");
  const pid = Number(/server pid (\d+)/.exec(log)![1]);
  expect(alive(pid)).toBe(true);
  expect(log).not.toMatch(/[?&]t=/);
  if (BUILT) {
    expect(log).toContain("--allow-setup");
    expect(log).toContain("Alta OS: ~/alta_system/alta-os (copied)");
    expect(existsSync(join(home, "alta_system", "alta-os", "engine", "install-alta-os.sh"))).toBe(true);
  }

  // the page's process dies (a crash, macOS killing it): the window loads Alta OS again instead of staying black
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].webContents.forcefullyCrashRenderer());
  // (Playwright's page stays "crashed": read the window's page from the main process)
  await expect.poll(() => app.evaluate(async ({ BrowserWindow }) => {
    const w = BrowserWindow.getAllWindows()[0];
    if (!w || w.webContents.isCrashed()) return "";
    return w.webContents.executeJavaScript('document.querySelector(".brand-name")?.textContent ?? ""').catch(() => "");
  }), { timeout: 30_000 }).toBe("Alta OS");
  await expect.poll(() => readFileSync(file, "utf8")).toMatch(/the page's process is gone \(crashed/);

  // quitting stops the server: no process left
  const appPid = app.process().pid!;
  await app.close();
  await expect.poll(() => alive(pid), { timeout: 8000 }).toBe(false);
  expect(alive(appPid)).toBe(false);
  expect(readFileSync(file, "utf8")).toMatch(/quit\n$/);
  expect(errors).toEqual([]);
});

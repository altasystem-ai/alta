// The Mac app (shell/main.cjs) with the fake programs and a temporary home: the window loads the game from the app's
// own server, the token leaves the address, nothing outside the game's origin loads, the guide plays, and quitting
// leaves no process. WORLD_SHELL_APP=<path to the built .app> runs the same test on the built app (npm run dist).
import { _electron as electron, expect, test } from "@playwright/test";
import { existsSync, mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { playGuide } from "./fixtures";

const ROOT = process.cwd();
const FAKES = join(ROOT, "tests", "fakes");
const BUILT = process.env.WORLD_SHELL_APP;

const alive = (pid: number) => { try { process.kill(pid, 0); return true; } catch { return false; } };

test("the app opens the game, locks it to its origin, plays the guide and leaves no process", async () => {
  test.setTimeout(120_000);
  const home = mkdtempSync(join(tmpdir(), "world-shell-e2e-"));
  const env = {
    ...process.env, WORLD_HOME: home, WORLD_SANDBOX: "1", WORLD_HOST_OS: "macos", WORLD_HOST_ARCH: "arm64", XDG_CONFIG_HOME: join(home, ".config"), WORLD_BIN_PATH: join(FAKES, "bin"), WORLD_FAKES_DIR: FAKES,
    WORLD_OPENCLAW: join(FAKES, "openclaw", "openclaw"), FAKE_LOG: join(home, "calls.jsonl"), WORLD_SHELL_HIDDEN: "1",
    WORLD_NODE_DIR: dirname(process.execPath),
  } as Record<string, string>;
  const app = await electron.launch(BUILT
    ? { executablePath: join(BUILT, "Contents", "MacOS", readdirSync(join(BUILT, "Contents", "MacOS"))[0]), args: ["--demo"], env }
    : { args: [join(ROOT, "shell", "main.cjs"), "--demo"], env, cwd: ROOT });
  const page = await app.firstWindow();
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));
  // a first start plays the universe's trailer: the player skips it
  await expect.poll(async () => {
    if (await page.evaluate(() => !!(window as any).__world?.eval)) return true;
    const skip = page.locator("#cutSkip");
    if (await skip.isVisible()) await skip.click({ timeout: 1500 }).catch(() => {});
    const go = page.locator(".cutRecap button.primary");
    if (await go.isVisible()) await go.click({ timeout: 1500 }).catch(() => {});
    return false;
  }, { timeout: 30_000 }).toBe(true);

  // the game, from 127.0.0.1 on a port the system picked; the token is gone from the address
  const url = new URL(page.url());
  expect(url.hostname).toBe("127.0.0.1");
  expect(url.searchParams.get("t")).toBeNull();
  expect(await page.title()).toBeTruthy();

  // the guide plays to its end in the app's window
  // (it stops at the sign-in of the mind: the fakes do not sign in, a player does)
  const played = await playGuide(page, "Nova", 80);
  expect(played.beats.length).toBeGreaterThanOrEqual(5);

  // nothing outside the origin: a request is cancelled, a navigation does not happen (last: Playwright then waits
  // for a navigation that never comes)
  expect(await page.evaluate(() => fetch("https://example.com/").then(() => "loaded", () => "blocked"))).toBe("blocked");
  await page.evaluate(() => { location.href = "https://example.com/"; });
  await page.waitForTimeout(500);
  expect(new URL(page.url()).origin).toBe(url.origin);

  // the server's log is in the home's Logs folder, without the token
  const logs = join(home, "Library", "Logs", "Alta World");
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

  // quitting stops the server: no process left
  const appPid = app.process().pid!;
  await app.close();
  await expect.poll(() => alive(pid), { timeout: 8000 }).toBe(false);
  expect(alive(appPid)).toBe(false);
  expect(readFileSync(file, "utf8")).toMatch(/quit\n$/);
  expect(errors).toEqual([]);
});

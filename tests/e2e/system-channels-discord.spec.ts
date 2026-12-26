// Settings › Channels › Discord, from the token to a channel per agent, on a server of its own (a temporary home, the
// fakes, the sandbox) and a fake Discord (tests/fakes/discord). Three things to do: create the application, paste its
// token, add the bot. The same on a real OpenClaw: scripts/ci/live-discord.mjs.
import { spawn, type ChildProcess } from "node:child_process";
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { fakeDiscord } from "../fakes/discord/server.mjs";
import { SERVERS } from "./fixtures";

const ROOT = process.cwd(), FAKES = join(ROOT, "tests", "fakes");
const PORT = SERVERS.demo.port + 9, BASE = `http://127.0.0.1:${PORT}`, TOKEN = "e2e-discord-token";
const BOT_TOKEN = ["FAKE" + "e".repeat(20), "e2efak", "n".repeat(30)].join(".");
let server: ChildProcess | undefined, home = "", discord: Awaited<ReturnType<typeof fakeDiscord>>;

test.beforeAll(async () => {
  home = mkdtempSync(join(tmpdir(), "alta-e2e-discord-"));
  discord = await fakeDiscord({ token: BOT_TOKEN });
  // A login keychain of its own.
  const kept = join(home, "keychain.txt"), security = join(home, "security");
  writeFileSync(security, `#!/bin/sh\nif [ "$1" = "-i" ]; then sed -n 's/.*-w "\\(.*\\)"$/\\1/p' > "${kept}"; else cat "${kept}" 2>/dev/null; fi\n`);
  chmodSync(security, 0o755);
  server = spawn(process.execPath, [join(ROOT, "server/server.mjs"), "--port", String(PORT), "--allow-install", "--allow-setup"], {
    env: {
      ...process.env, ALTA_USER_HOME: home, ALTA_SANDBOX: "1", XDG_CONFIG_HOME: join(home, ".config"), ALTA_TOKEN: TOKEN, ALTA_APP_DIRS: join(home, "Applications"),
      ALTA_BIN_PATH: join(FAKES, "bin"), ALTA_OPENCLAW: join(FAKES, "openclaw", "openclaw"), FAKE_LOG: join(home, "calls.jsonl"),
      ALTA_DISCORD_API: discord.base, ALTA_PLATFORM_SECURITY: security,
      ALTA_HOST_OS: "macos", ALTA_HOST_ARCH: "arm64", ALTA_HOST_MACHINE: "cpu:8,memory:24Gi,disk:200Gi,gpu:1",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  await new Promise<void>((ok, ko) => {
    let out = "";
    const t = setTimeout(() => ko(new Error(`the server did not start: ${out}`)), 20_000);
    const on = (c: Buffer) => { out += c; if (/Alta server on 127\.0\.0\.1:\d+/.test(out)) { clearTimeout(t); ok(); } };
    server!.stdout!.on("data", on); server!.stderr!.on("data", on);
  });
});
test.afterAll(async () => {
  if (server && server.exitCode === null) { const gone = new Promise(ok => server!.once("exit", ok)); server.kill(); await gone; }
  await discord?.close();
  rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

test("the token pasted, the bot added: every agent has its channel, with no code and nothing else to press", async ({ page, context }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));
  await context.route(/discord\.com/, r => r.fulfill({ contentType: "text/html", body: "<title>Discord</title>" }));
  await page.goto(`${BASE}/?t=${TOKEN}#system/channels/provider/discord`);
  await expect(page.locator("#system h1")).toHaveText("Connect Discord");
  await expect(page.locator(".channels-steps > li")).toHaveCount(3);
  await expect(page.getByRole("link", { name: "Open Discord's Developer Portal" })).toHaveAttribute("href", "https://discord.com/developers/applications");
  const token = page.locator(".channels-steps > li[data-step='token']");
  await token.locator("alta-secret-field").click();
  await page.keyboard.type(BOT_TOKEN);
  await token.locator('alta-agreement [data-part="action"]').first().click();
  // The settings of the bot are made by the run; the button carries the invitation of this very bot.
  const add = page.locator('[data-act="add-bot"]');
  await expect(add).toBeVisible({ timeout: 40_000 });
  expect(discord.state.app.flags & (1 << 19)).toBeTruthy();
  await expect(page.locator("alta-values-form")).toHaveCount(0);
  const invite = await add.getAttribute("href");
  expect(invite).toContain(`client_id=${discord.state.app.id}`);
  await add.click();
  const guild = discord.join(invite!);
  // Seen by itself, then the channels follow.
  await expect(page.locator('[data-part="rooms-ok"]')).toBeVisible({ timeout: 40_000 });
  await expect(page.locator('[data-part="done"]')).toContainText("Discord is connected: every agent answers there.");
  const rooms = discord.state.channels.filter((c: { guild_id?: string; type: number; name?: string }) => c.guild_id === guild.id && c.type === 0 && c.name !== "general");
  expect(rooms.length).toBeGreaterThan(0);
  expect(await page.content()).not.toContain(BOT_TOKEN);
  expect(errors).toEqual([]);
});

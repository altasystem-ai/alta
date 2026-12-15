// System › Channels › Telegram, from Alta OS's own page. On the demo server: the page of channels leads to Telegram's
// own page. On a server of its own (a temporary home, the fakes, the sandbox, the capability install):
// a workspace whose lead talks on the local inbox; the Telegram flow moves it to Telegram in three steps, the bot's
// guide in between: the workspace gets its Telegram group and says it talks there, the lead's channel need is bound to
// Telegram and goes to that group, and its install plays the bot's token card then the agent's topic in the group.
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { SERVERS } from "./fixtures";

const ROOT = process.cwd();
const FAKES = join(ROOT, "tests", "fakes");

const errorsOf = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error" && !/the server responded with a status of 4\d\d/.test(m.text())) errors.push(m.text()); });
  return errors;
};

test.describe("on the demo machine", () => {
  test("the page of channels leads to Telegram's own page", async ({ page }) => {
    const errors = errorsOf(page);
    await page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}#system/channels`);
    const open = page.locator('.system-connection-pages a[data-connection="provider/telegram"]');
    await expect(open).toHaveAttribute("href", "#system/channels/provider/telegram");
    // The row itself opens the same page.
    await page.locator('alta-connection-list [data-part="row"][data-id="provider/telegram"] [data-part="row-name"]').click();
    await expect(page).toHaveURL(/#system\/channels\/provider\/telegram$/);
    await expect(page.locator("#system h1")).toHaveText("Connect Telegram");
    await page.goBack();
    await open.click();
    await expect(page.locator("#system h1")).toHaveText("Connect Telegram");
    expect(errors).toEqual([]);
  });
  test("a bot bound by the setup but not signed in is not said connected: its token card stays", async ({ page }) => {
    const errors = errorsOf(page);
    let signedIn = false;
    await page.route("**/api/system", async route => {
      const doc = await (await route.fetch()).json();
      const c = doc.connections.find((x: { id: string }) => x.id === "provider/telegram");
      c.status = "connected"; c.usedBy = c.usedBy?.length ? c.usedBy : ["machine/alta-os"];
      if (!signedIn) doc.todo.push({ chart: "alta-os", space: "machine", step: "signin-need-telegram", title: { en: "Connect the Telegram bot.", fr: "Connecter le bot Telegram." }, why: "SigninMissing", needs: "person", connection: "provider/telegram" });
      await route.fulfill({ json: doc });
    });
    const step2 = async () => {
      await page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}#system/channels/provider/telegram`);
      await page.getByRole("button", { name: "Continue" }).click();
      await expect(page.getByText("Make the group, with Topics on")).toBeVisible();
    };
    await step2();
    await expect(page.getByText("The bot is already connected on this machine")).toHaveCount(0);
    signedIn = true;
    await step2();
    await expect(page.getByText("The bot is already connected on this machine")).toBeVisible();
    expect(errors).toEqual([]);
  });
  test("WhatsApp, Slack and Discord each have a page: Slack's guide carries the app's manifest", async ({ page }) => {
    const errors = errorsOf(page);
    await page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}#system/channels`);
    for (const [id, title] of [["whatsapp", "WhatsApp"], ["slack", "Slack"], ["discord", "Discord"]]) {
      await expect(page.locator(`.system-connection-pages a[data-connection="provider/${id}"]`)).toHaveText(`Set up ${title}`);
    }
    await page.locator('.system-connection-pages a[data-connection="provider/slack"]').click();
    await expect(page.locator("#system h1")).toHaveText("Connect Slack");
    expect(errors).toEqual([]);
  });
});

test.describe("on a server of its own", () => {
  test.describe.configure({ mode: "serial" });
  const PORT = Number(process.env.ALTA_E2E_CHANNELS_PORT ?? SERVERS.demo.port + 7);
  const BASE = `http://127.0.0.1:${PORT}`;
  const TOKEN = "e2e-channels-token";
  const H = { "X-Alta-Token": TOKEN, Origin: BASE, "Content-Type": "application/json" };
  const post = async (path: string, body: unknown) => { const r = await fetch(BASE + path, { method: "POST", headers: H, body: JSON.stringify(body) }); return { status: r.status, body: await r.json() as Record<string, unknown> }; };
  let server: ChildProcess | undefined;
  let home = "";
  const read = (f: string) => JSON.parse(readFileSync(join(home, f), "utf8"));

  test.beforeAll(async () => {
    home = mkdtempSync(join(tmpdir(), "world-e2e-channels-"));
    server = spawn(process.execPath, [join(ROOT, "server/server.mjs"), "--port", String(PORT), "--allow-install", "--allow-setup"], {
      env: {
        ...process.env, ALTA_USER_HOME: home, ALTA_SANDBOX: "1", XDG_CONFIG_HOME: join(home, ".config"), ALTA_TOKEN: TOKEN, ALTA_APP_DIRS: join(home, "Applications"),
        ALTA_BIN_PATH: join(FAKES, "bin"), ALTA_OPENCLAW: join(FAKES, "openclaw", "openclaw"), FAKE_LOG: join(home, "calls.jsonl"),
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
    // The machine's own charts, as a machine that went through its setup has them; a workspace and its lead on the inbox.
    expect((await post("/api/spaces", { id: "atelier", title: "Atelier" })).status).toBe(201);
    expect((await post("/api/charts/install", { id: "alta-os", values: { name: "Nova", slug: "nova", "display-name": "Maya", language: "en", timezone: "Europe/Paris" } })).status).toBe(200);
    expect((await post("/api/charts/install", { id: "flows-inngest" })).status).toBe(200);
    expect((await post("/api/charts/consent", { id: "team-lead", space: "atelier" })).status).toBe(200);
    expect((await post("/api/charts/answer", { id: "team-lead", space: "atelier", need: "channel", provider: "inbox" })).status).toBe(200);
  });
  test.afterAll(async () => {
    if (server && server.exitCode === null) { const gone = new Promise(ok => server!.once("exit", ok)); server.kill(); await gone; }
    rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  });

  test("moves the workspace's lead to Telegram: its group, its token card, its topic", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = errorsOf(page);
    await page.goto(`${BASE}/?t=${TOKEN}#system/channels/provider/telegram/atelier`);
    await expect(page.locator("#system h1")).toHaveText("Connect Telegram");
    // Step 1: the workspace's agents that talk on a channel, the machine's own charts left out.
    const agents = page.locator(".channels-steps > li[data-step='1'] label[data-chart]");
    await expect(agents).toHaveCount(1, { timeout: 15_000 });
    await expect(agents.first()).toHaveAttribute("data-chart", "team-lead");
    await expect(agents.first()).toContainText("Ada");
    await page.getByRole("button", { name: "Continue" }).click();
    // Step 2: the bot made with BotFather, the group with Topics on, the /start; the token is typed in a card later.
    const how = page.locator(".channels-howto > li");
    await expect(how).toHaveCount(5);
    await expect(page.getByRole("link", { name: "Open @BotFather" })).toHaveAttribute("href", "https://t.me/BotFather");
    await page.getByRole("button", { name: "Connect these agents" }).click();
    // Step 3: the lead's install, with the bot's connection then its topic in the group.
    const journey = page.locator("alta-journey");
    await expect(journey).toContainText("Give Ada a topic in the Telegram group", { timeout: 20_000 });
    // Only what Telegram adds: the bot's connection and the topic, not the rest of the install.
    await expect(journey).toContainText("Connect the Telegram bot");
    await expect(journey).not.toContainText("Create the agent director");
    await expect(journey).not.toContainText("The mind it thinks with");
    const space = read(".config/alta/spaces.json").spaces.find((s: { id: string }) => s.id === "atelier");
    expect(space).toMatchObject({ talk: [{ id: "telegram", provider: "telegram", for: "all" }], channels: [{ provider: "telegram", uses: ["talk"] }] });
    expect(read(".local/state/alta/spaces/atelier/charts/team-lead/release.json")).toMatchObject({ bindings: { channel: "telegram" }, talk: { channel: "telegram" } });
    expect(errors).toEqual([]);
  });

  test("moves the lead to Slack: the app's guide, then the card that takes its two tokens", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = errorsOf(page);
    await page.goto(`${BASE}/?t=${TOKEN}#system/channels/provider/slack/atelier`);
    await expect(page.locator("#system h1")).toHaveText("Connect Slack");
    const agents = page.locator(".channels-steps > li[data-step='1'] label[data-chart]");
    await expect(agents).toHaveCount(1, { timeout: 15_000 });
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.locator(".channels-howto > li")).toHaveCount(5);
    await expect(page.getByRole("link", { name: "Open api.slack.com/apps" })).toHaveAttribute("href", "https://api.slack.com/apps/new");
    await page.locator(".channels-copy summary").click();
    await expect(page.locator(".channels-copy pre")).toContainText('"socket_mode_enabled": true');
    await page.getByRole("button", { name: "Move these agents to Slack" }).click();
    const journey = page.locator("alta-journey");
    await expect(journey).toContainText("Connect the Slack app: its bot token and its app-level token.", { timeout: 20_000 });
    const space = read(".config/alta/spaces.json").spaces.find((s: { id: string }) => s.id === "atelier");
    expect(space.channels).toEqual(expect.arrayContaining([{ provider: "slack", uses: ["talk"] }]));
    expect(read(".local/state/alta/spaces/atelier/charts/team-lead/release.json")).toMatchObject({ bindings: { channel: "slack" } });
    expect(errors).toEqual([]);
  });
});

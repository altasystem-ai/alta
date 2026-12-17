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
    // One button per row, none above the list: "Manage" for a channel in place, "Connect" for one that is not.
    const open = page.locator('alta-connection-list [data-part="row"][data-id="provider/telegram"] [data-part="row-action"]');
    await expect(open).toHaveText("Manage");
    await expect(page.locator(".system-connection-pages")).toHaveCount(0);
    // The row itself opens the same page.
    await page.locator('alta-connection-list [data-part="row"][data-id="provider/telegram"] [data-part="row-name"]').click();
    await expect(page).toHaveURL(/#system\/channels\/provider\/telegram$/);
    // A connection that holds opens on what is connected, never on its steps played again.
    await expect(page.locator("#system h1")).toHaveText("Telegram");
    await expect(page.locator(".channels-steps")).toHaveCount(0);
    await page.goBack();
    await open.click();
    await expect(page.locator("#system h1")).toHaveText("Telegram");
    await expect(page.locator('[data-part="connected"] [data-space]').first()).toBeVisible({ timeout: 15_000 });
    // The steps are one button away, for other agents.
    await page.getByRole("button", { name: "Connect other agents" }).click();
    await expect(page.locator("#system h1")).toHaveText("Connect Telegram");
    await expect(page.locator(".channels-steps > li[data-step='1'][data-state='now']")).toBeVisible();
    expect(errors).toEqual([]);
  });
  test("the bot is said connected from the machine itself, not from the document: until then its token card stays", async ({ page }) => {
    const errors = errorsOf(page);
    // The document says the connection is bound (the setup bound it); only the card's plan, read on the machine
    // (`already`: the runtime holds the bot's account), says whether its token is in.
    let signedIn = false;
    await page.route("**/api/system", async route => {
      const doc = await (await route.fetch()).json();
      const c = doc.connections.find((x: { id: string }) => x.id === "provider/telegram");
      c.status = "connected"; c.usedBy = c.usedBy?.length ? c.usedBy : ["machine/alta-os"];
      await route.fulfill({ json: doc });
    });
    // The demo server plans nothing: the card's plan is the machine's answer, as a server that may install gives it.
    let n = 0;
    await page.route("**/api/runs/plan", route => route.fulfill({ json: {
      planId: `p${++n}`, executor: "channel.connect",
      card: { title: { en: "Connect the Telegram bot", fr: "Brancher le bot Telegram" }, items: [{ name: { en: "The bot's token", fr: "Le jeton du bot" }, what: { en: "kept locked on this Mac", fr: "gardé sous clé sur ce Mac" } }], ...(signedIn ? { already: true } : {}) },
    } }));
    const step2 = async () => {
      await page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}#system/channels/provider/telegram`);
      await page.getByRole("button", { name: "Connect other agents" }).click();
      await page.getByRole("button", { name: "Continue" }).click();
      await expect(page.locator(".channels-steps > li[data-step='2'][data-state='now']")).toBeVisible();
    };
    await step2();
    // One thing at a time: the bot's guide alone, then the token's card alone; the group comes after.
    await expect(page.getByText("Copy the token BotFather answers with")).toBeVisible();
    await expect(page.getByText("Make the group, with Topics on")).toHaveCount(0);
    await expect(page.locator(".channels-connect")).toHaveCount(0);
    await page.getByRole("button", { name: "The token is copied" }).click();
    await expect(page.locator(".channels-connect alta-plan-card")).toContainText("Connect the Telegram bot");
    await expect(page.getByText("Copy the token BotFather answers with")).toHaveCount(0);
    await expect(page.getByText("The bot is connected on this machine")).toHaveCount(0);
    signedIn = true;
    await step2();
    await expect(page.getByText("The bot is connected on this machine: only the group remains.")).toBeVisible();
    await expect(page.getByText("Copy the token BotFather answers with")).toHaveCount(0);
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("Make the group, with Topics on")).toBeVisible();
    expect(errors).toEqual([]);
  });
  test("WhatsApp, Slack and Discord each have a page: Slack's guide carries the app's manifest", async ({ page }) => {
    const errors = errorsOf(page);
    await page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}#system/channels`);
    for (const [id, title] of [["whatsapp", "WhatsApp"], ["slack", "Slack"], ["discord", "Discord"]]) {
      const b = page.locator(`alta-connection-list [data-part="row"][data-id="provider/${id}"] [data-part="row-action"]`);
      await expect(b).toHaveText("Connect");
      await expect(b).toHaveAttribute("aria-label", `Connect: ${title}`);
    }
    await page.locator('alta-connection-list [data-part="row"][data-id="provider/slack"] [data-part="row-action"]').click();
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
        // WhatsApp's QR login: each wait takes 2 s, the phone scans on the third (two QR codes shown, the second renewed).
        FAKE_OPENCLAW_WA_WAIT_MS: "2000", FAKE_OPENCLAW_WA_SCAN: "3",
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
    // Step 2: the bot made with BotFather, its own card (the token typed there), then the group with Topics on, the /start.
    const how = page.locator(".channels-howto > li");
    await expect(how).toHaveCount(3);
    await expect(page.getByRole("link", { name: "Open @BotFather" })).toHaveAttribute("href", "https://t.me/BotFather");
    // No agent moves before the bot is connected: its button comes only with the group's step, and leaving now changes nothing.
    const move = page.getByRole("button", { name: "Connect these agents" });
    await expect(move).toHaveCount(0);
    await page.getByRole("button", { name: "The token is copied" }).click();
    expect(read(".local/state/alta/spaces/atelier/charts/team-lead/release.json")).toMatchObject({ bindings: { channel: "inbox" } });
    const card = page.locator(".channels-connect");
    // The token goes in the card's secret field (a password input in a closed root), sent with the agreement only.
    await expect(card.locator("alta-plan-card")).toContainText("Connect the Telegram bot");
    await card.locator("alta-secret-field").click();
    await page.keyboard.type("123456789:S3CR3T-e2e-never-kept_0123456789abcdef");
    await card.locator('alta-agreement [data-part="action"]').first().click();
    // Connected: the page goes on by itself to the group's step, the only thing then shown.
    await expect(page.getByText("The bot is connected on this machine.")).toBeVisible({ timeout: 30_000 });
    await expect(how).toHaveCount(2);
    await expect(page.locator(".channels-connect")).toHaveCount(0);
    await move.click();
    // Step 3: the lead's install, with the bot's connection (already in place) then its topic in the group.
    const journey = page.locator("alta-journey");
    await expect(journey).toContainText("Give Ada a topic in the Telegram group", { timeout: 20_000 });
    // Only what Telegram adds: the bot's connection and the topic, not the rest of the install.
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
    // The lead talks on Telegram since the test above: it is not ticked for the owner, the page says where it is today
    // and that an agent talks on one channel.
    await expect(agents.first().locator("input")).not.toBeChecked();
    await expect(agents.first()).toContainText("today on Telegram");
    await expect(page.locator('[data-part="one-channel"]')).toContainText("leaves the channel it is on today");
    await expect(page.getByRole("button", { name: "Continue" })).toBeDisabled();
    await agents.first().locator("input").check();
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.locator(".channels-howto > li")).toHaveCount(4);
    await expect(page.getByRole("link", { name: "Open api.slack.com/apps" })).toHaveAttribute("href", "https://api.slack.com/apps/new");
    await page.locator(".channels-copy summary").click();
    await expect(page.locator(".channels-copy pre")).toContainText('"socket_mode_enabled": true');
    // The app's card takes its two tokens; no agent moves before it is connected.
    const move = page.getByRole("button", { name: "Move these agents to Slack" });
    await expect(move).toHaveCount(0);
    await page.getByRole("button", { name: "The two tokens are copied" }).click();
    const card = page.locator(".channels-connect");
    const fields = card.locator("alta-secret-field");
    await expect(fields).toHaveCount(2);
    await fields.nth(0).click();
    await page.keyboard.type(["xoxb", "fake", "x".repeat(24)].join("-"));
    await fields.nth(1).click();
    await page.keyboard.type(["xapp", "fake", "y".repeat(40)].join("-"));
    await card.locator('alta-agreement [data-part="action"]').first().click();
    await expect(page.getByText("Slack is connected on this machine")).toBeVisible({ timeout: 30_000 });
    // Before the move, what it takes away is said: the agent leaves Telegram.
    await expect(page.locator('[data-part="leaves"]')).toContainText("no longer on their channel of today: Ada (Telegram)");
    await move.click();
    const journey = page.locator("alta-journey");
    // Only what Slack adds to the install: its connection, already in place, then the pairing code.
    await expect(journey).toContainText("Connect the Slack app: its bot token and its app-level token.", { timeout: 20_000 });
    await expect(journey).not.toContainText("The mind it thinks with");
    const space = read(".config/alta/spaces.json").spaces.find((s: { id: string }) => s.id === "atelier");
    expect(space.channels).toEqual(expect.arrayContaining([{ provider: "slack", uses: ["talk"] }]));
    expect(read(".local/state/alta/spaces/atelier/charts/team-lead/release.json")).toMatchObject({ bindings: { channel: "slack" } });
    expect(errors).toEqual([]);
  });

  test("links WhatsApp from the page: the QR code shows as an image in the card and renews, no Terminal", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = errorsOf(page);
    await page.goto(`${BASE}/?t=${TOKEN}#system/channels/provider/whatsapp/atelier`);
    await expect(page.locator("#system h1")).toHaveText("Connect WhatsApp");
    await expect(page.locator(".channels-steps > li[data-step='1'] label[data-chart]")).toHaveCount(1, { timeout: 15_000 });
    await page.locator(".channels-steps > li[data-step='1'] label[data-chart] input").check();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Show the QR code" }).click();
    const card = page.locator(".channels-connect");
    await expect(card.locator("alta-plan-card")).toContainText("Link WhatsApp");
    await expect(card.locator("alta-secret-field")).toHaveCount(0);
    await card.locator('alta-agreement [data-part="action"]').first().click();
    const img = card.locator('alta-run-progress [data-part="scan-img"]');
    await expect(img).toBeVisible({ timeout: 20_000 });
    await expect(img).toHaveAttribute("src", /^data:image\/png;base64,/);
    await expect(img).toHaveAttribute("alt", "QR code to link WhatsApp");
    await expect(card.locator('[data-part="scan-lead"]')).toHaveText("Scan this code with WhatsApp on the phone.");
    const first = await img.getAttribute("src");
    await expect.poll(() => img.getAttribute("src"), { timeout: 15_000 }).not.toBe(first);
    await expect(page.getByText("WhatsApp is connected on this machine")).toBeVisible({ timeout: 30_000 });
    const argv = readFileSync(join(home, "calls.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l)).filter(c => c.bin === "openclaw").map(c => c.argv);
    expect(argv.some((a: string[]) => a[0] === "channels" && a[1] === "login")).toBe(false);
    expect(argv.filter((a: string[]) => a[2] === "web.login.wait").length).toBeGreaterThanOrEqual(2);
    expect(errors).toEqual([]);
  });
});


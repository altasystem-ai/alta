// Settings › Channels (RFC 0040), from Alta OS's own page. On the demo server: the page of channels leads to each
// channel's own page; a connected channel opens on what is connected and on the machine's default channel. On a server
// of its own (a temporary home, the fakes, the sandbox, the capability install): connecting Telegram, then Slack, then
// WhatsApp moves no agent (the channels add up, the workspace's lead keeps its binding), and the default channel
// changes through the plan of the machine's defaults.
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { SERVERS } from "./fixtures";
import { createTelegram } from "../fakes/telegram/bot-api.mjs";
import { IDS, startSlack, TOKENS } from "../fakes/slack/slack.mjs";

const ROOT = process.cwd();
const FAKES = join(ROOT, "tests", "fakes");

const errorsOf = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error" && !/the server responded with a status of 4\d\d/.test(m.text())) errors.push(m.text()); });
  return errors;
};

test.describe("on the demo machine", () => {
  test("the page of channels leads to Telegram's own page: what is connected, the default channel, no agent to pick", async ({ page }) => {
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
    await expect(page.locator("#system .lead")).toContainText("Every agent answers there");
    await expect(page.locator('[data-part="connected"] [data-part="default"]')).toBeVisible();
    // The steps are one button away; none picks agents.
    await page.getByRole("button", { name: "Connect again" }).click();
    await expect(page.locator("#system h1")).toHaveText("Connect Telegram");
    await expect(page.locator(".channels-steps > li[data-step='how'][data-state='now']")).toBeVisible();
    await expect(page.locator("label[data-chart]")).toHaveCount(0);
    expect(errors).toEqual([]);
  });
  test("the bot is said connected from the machine itself, not from the document: until then its token card stays", async ({ page }) => {
    const errors = errorsOf(page);
    // The document says the connection is bound (the setup bound it); only the card's plan, read on the machine
    // (`already`: the runtime holds the bot's account), says whether its token is in.
    let signedIn = false, holds = true;
    // The page reads the document again after the pairing step and on each visit: a read still going when the test
    // moves on, or ends, belongs to a page that is gone, and is let go.
    await page.route("**/api/system", async route => {
      let doc;
      try { doc = await (await route.fetch()).json(); } catch { return; }
      const c = doc.connections.find((x: { id: string }) => x.id === "provider/telegram");
      c.status = "connected"; c.usedBy = c.usedBy?.length ? c.usedBy : ["machine/alta-os"];
      if (!holds) c.health = "progressing";
      await route.fulfill({ json: doc }).catch(() => {});
    });
    // The demo server plans nothing: the card's plan is the machine's answer, as a server that may install gives it.
    let n = 0;
    await page.route("**/api/runs/plan", route => route.fulfill({ json: {
      planId: `p${++n}`, executor: "channel.connect",
      card: { title: { en: "Connect the Telegram bot", fr: "Brancher le bot Telegram" }, items: [{ name: { en: "The bot's token", fr: "Le jeton du bot" }, what: { en: "kept locked on this Mac", fr: "gardé sous clé sur ce Mac" } }], ...(signedIn ? { already: true } : {}) },
    } }));
    const open = async () => {
      await page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}#system/channels/provider/telegram`);
      await page.getByRole("button", { name: "Connect again" }).click();
      await expect(page.locator(".channels-steps > li[data-step='how'][data-state='now']")).toBeVisible();
    };
    await open();
    // One thing at a time: the bot's guide alone, then the token's card alone; the pairing comes after.
    await expect(page.getByText("Copy the token BotFather answers with")).toBeVisible();
    await expect(page.getByText("Write to the bot in Telegram")).toHaveCount(0);
    await expect(page.locator(".channels-connect")).toHaveCount(0);
    await page.getByRole("button", { name: "The token is copied" }).click();
    await expect(page.locator(".channels-connect alta-plan-card")).toContainText("Connect the Telegram bot");
    await expect(page.getByText("Copy the token BotFather answers with")).toHaveCount(0);
    signedIn = true;
    // "Connect again" on a bot that already answers: the owner came for a new token, so its steps stay open and its
    // card waits for it (its plan says `already`, which moves nothing).
    await open();
    await page.waitForTimeout(3000);
    await expect(page.getByText("Telegram is already connected on this machine.")).toHaveCount(0);
    await page.getByRole("button", { name: "The token is copied" }).click();
    await expect(page.locator(".channels-connect alta-plan-card")).toContainText("Connect the Telegram bot");
    await page.waitForTimeout(3000);
    await expect(page.locator(".channels-steps > li[data-step='card'][data-state='now']")).toBeVisible();
    // Opened on its steps (the document does not say it holds yet: still progressing) on a bot that already answers:
    // straight to its pairing.
    holds = false;
    await page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}#system/channels`);
    await page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}#system/channels/provider/telegram`);
    await expect(page.locator(".channels-steps > li[data-step='pair'][data-state='now']")).toBeVisible();
    await expect(page.getByText("Write to the bot in Telegram")).toBeVisible();
    // Said paired with nobody paired (the machine cannot plan where to send its own messages): the code is still asked.
    let paired = false;
    await page.route("**/api/runs/plan", route => (!paired && route.request().postDataJSON()?.executor === "runtime.bind"
      ? route.fulfill({ status: 400, json: { error: "nobody is paired on Telegram yet: pair first, then this step can run" } }) : route.fallback()));
    await page.getByRole("button", { name: "Already paired on this machine" }).click();
    await expect(page.locator('[data-part="nobody-paired"]')).toContainText("No phone is paired with Telegram");
    await expect(page.locator(".channels-steps > li[data-step='pair'][data-state='now']")).toBeVisible();
    paired = true;
    // Paired before: the page ends on what is connected, with the default channel.
    await page.getByRole("button", { name: "Already paired on this machine" }).click();
    await expect(page.locator('[data-part="done"]')).toContainText("Telegram is connected: every agent answers there.");
    await page.unrouteAll({ behavior: "wait" });
    expect(errors).toEqual([]);
  });
  test("from a connected channel's page to another's by its address: what one holds is never said of the other", async ({ page }) => {
    await page.goto("/#system/channels/provider/telegram");
    await expect(page.locator('[data-channel="telegram"] [data-part="connected"]')).toBeVisible();
    for (const [id, title] of [["slack", "Slack"], ["discord", "Discord"], ["whatsapp", "WhatsApp"]]) {
      await page.evaluate(h => { location.hash = h; }, `#system/channels/provider/${id}`);
      await expect(page.locator("#system h1")).toHaveText(`Connect ${title}`);
      await expect(page.locator(`[data-channel="${id}"] [data-part="connected"]`)).toHaveCount(0);
      await page.evaluate(() => { location.hash = "#system/channels/provider/telegram"; });
      await expect(page.locator('[data-channel="telegram"] [data-part="connected"]')).toBeVisible();
    }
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
    await expect(page.locator("label[data-chart]")).toHaveCount(0);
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
  let slack: Awaited<ReturnType<typeof startSlack>> | undefined;
  const read = (f: string) => JSON.parse(readFileSync(join(home, f), "utf8"));

  const BOT = "123456789:S3CR3T-e2e-never-kept_0123456789abcdef";
  let telegram: Awaited<ReturnType<typeof createTelegram>>;

  test.beforeAll(async () => {
    home = mkdtempSync(join(tmpdir(), "world-e2e-channels-"));
    telegram = await createTelegram({ token: BOT });
    slack = await startSlack({ colleague: true });
    server = spawn(process.execPath, [join(ROOT, "server/server.mjs"), "--port", String(PORT), "--allow-install", "--allow-setup"], {
      env: {
        ...process.env, ALTA_USER_HOME: home, ALTA_SANDBOX: "1", XDG_CONFIG_HOME: join(home, ".config"), ALTA_TOKEN: TOKEN, ALTA_APP_DIRS: join(home, "Applications"),
        ALTA_BIN_PATH: join(FAKES, "bin"), ALTA_OPENCLAW: join(FAKES, "openclaw", "openclaw"), FAKE_LOG: join(home, "calls.jsonl"),
        ALTA_HOST_OS: "macos", ALTA_HOST_ARCH: "arm64", ALTA_HOST_MACHINE: "cpu:8,memory:24Gi,disk:200Gi,gpu:1",
        // WhatsApp's QR login: each wait takes 2 s, the phone scans on the third (two QR codes shown, the second renewed).
        ALTA_WA_GROUP_PAUSE_MS: "0", FAKE_OPENCLAW_WA_WAIT_MS: "2000", FAKE_OPENCLAW_WA_SCAN: "3",
        // The pairing code the Telegram bot answered the owner with.
        FAKE_OPENCLAW_PAIRING: "telegram:ABCD2345:8734062810",
        // Telegram itself (its Bot API, and what a person does in the app), and the keychain that keeps the bot's token.
        ALTA_TELEGRAM_API: telegram.url, ALTA_PLATFORM_SECURITY: join(FAKES, "platform", "security"),
        // The simulated Slack.
        ALTA_SLACK_API: slack.base,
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
    telegram?.close();
    if (server && server.exitCode === null) { const gone = new Promise(ok => server!.once("exit", ok)); server.kill(); await gone; }
    await slack?.stop();
    rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  });

  test("connects Telegram for the machine: its bot, its pairing code; no agent moves", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = errorsOf(page);
    await page.goto(`${BASE}/?t=${TOKEN}#system/channels/provider/telegram`);
    await expect(page.locator("#system h1")).toHaveText("Connect Telegram");
    // Step 1: the bot made with BotFather. No agent to pick: the channels add up.
    await expect(page.locator("label[data-chart]")).toHaveCount(0);
    const how = page.locator(".channels-howto > li");
    await expect(how).toHaveCount(3);
    await expect(page.getByRole("link", { name: "Open @BotFather" })).toHaveAttribute("href", "https://t.me/BotFather");
    await page.getByRole("button", { name: "The token is copied" }).click();
    const card = page.locator(".channels-connect");
    // The token goes in the card's secret field (a password input in a closed root), sent with the agreement only.
    await expect(card.locator("alta-plan-card")).toContainText("Connect the Telegram bot");
    await card.locator("alta-secret-field").click();
    await page.keyboard.type(BOT);
    await card.locator('alta-agreement [data-part="action"]').first().click();
    // Connected: the page goes on by itself to the pairing, the only thing then shown.
    await expect(page.locator(".channels-steps > li[data-step='pair'][data-state='now']")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("Telegram is connected on this machine.")).toBeVisible();
    await expect(how).toHaveCount(1);
    await expect(page.getByText("Write to the bot in Telegram")).toBeVisible();
    // Left there: the list says the bot is connected and what is left, never "Not connected"; its button goes on.
    const row = page.locator('alta-connection-list [data-part="row"][data-id="provider/telegram"]');
    await page.goto(`${BASE}/?t=${TOKEN}#system/channels`);
    await expect(row).toContainText("Bot connected, phone to pair", { timeout: 15_000 });
    if (process.env.ALTA_E2E_SHOTS) await page.locator("#system").screenshot({ path: join(process.env.ALTA_E2E_SHOTS, "telegram-0-to-pair.png") });
    await expect(row.locator('[data-part="row-action"]')).toHaveText("Resume");
    await row.locator('[data-part="row-action"]').click();
    await expect(page.locator(".channels-steps > li[data-step='pair'][data-state='now']")).toBeVisible({ timeout: 15_000 });
    // The pairing code the bot answered with, typed in the card of channel.pair-approve.
    const pair = page.locator(".channels-steps > li[data-step='pair'] .channels-connect");
    await pair.locator("alta-values-form input").fill("ABCD2345");
    await expect(pair.locator("alta-plan-card")).toContainText("Let the Telegram messages in", { timeout: 20_000 });
    await pair.locator('alta-agreement [data-part="action"]').first().click();
    await expect(page.locator('[data-part="done"]')).toContainText("Telegram is connected: every agent answers there.", { timeout: 30_000 });
    // The group is the next step, offered right there, with staying in direct messages as a choice of the same rank.
    await expect(page.locator('[data-part="group"] [data-act="make-group"]')).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('[data-part="group"] [data-act="stay-direct"]')).toBeVisible();
    // The machine's document says so within seconds (its own sign-ins read at once after the run), not after every
    // other proof is read again: the page of channels lists Telegram as connected.
    const status = async () => { const r = await fetch(`${BASE}/api/system`, { headers: H }); const d = await r.json() as { connections?: { id: string; status: string }[] }; return d.connections?.find(c => c.id === "provider/telegram")?.status; };
    await expect.poll(status, { timeout: 8_000 }).toBe("connected");
    await page.goto(`${BASE}/?t=${TOKEN}#system/channels`);
    await expect(page.locator('alta-connection-list [data-part="row"][data-id="provider/telegram"]')).not.toContainText("Not connected");
    // Its page then opens on what is connected, though no agent uses it yet (no health in the document): no pairing
    // asked again.
    await page.goto(`${BASE}/?t=${TOKEN}#system/channels/provider/telegram`);
    await expect(page.locator('[data-part="connected"]')).toBeVisible();
    await page.waitForTimeout(4000);
    await expect(page.locator(".channels-steps")).toHaveCount(0);
    // "Connect again" is for new tokens: its steps stay open, the card waits for them, nothing goes on to the pairing.
    await page.locator('[data-act="add"]').click();
    await page.waitForTimeout(4000);
    await expect(page.getByRole("button", { name: "The token is copied" })).toBeVisible();
    await page.getByRole("button", { name: "The token is copied" }).click();
    await expect(page.locator(".channels-connect alta-secret-field")).toBeVisible();
    await page.waitForTimeout(4000);
    await expect(page.locator(".channels-steps > li[data-step='card'][data-state='now']")).toBeVisible();
    await expect(page.locator(".channels-connect alta-secret-field")).toBeVisible();
    // Nothing of an agent changed: the lead keeps its binding, the workspace says nothing of Telegram.
    expect(read(".local/state/alta/spaces/atelier/charts/team-lead/release.json")).toMatchObject({ bindings: { channel: "inbox" } });
    const space = read(".config/alta/spaces.json").spaces.find((s: { id: string }) => s.id === "atelier");
    expect(space.talk).toBeUndefined();
    expect(space.channels).toBeUndefined();
    expect(errors).toEqual([]);
  });

  // Asked for again each time it went missing: this test is part of every release (RELEASE-PROCESS.md). It plays the group
  // as its owner does, on a bot connected before, and fails when one of the steps is gone.
  test("a bot connected before: the group, one step at a time, then one topic per agent and General to the main agent", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = errorsOf(page);
    const shot = async (name: string) => { if (process.env.ALTA_E2E_SHOTS) await page.locator("#system").screenshot({ path: join(process.env.ALTA_E2E_SHOTS, `${name}.png`) }); };
    const at = `${BASE}/?t=${TOKEN}#system/channels/provider/telegram`;
    await page.goto(at);
    const group = page.locator('[data-part="group"]');
    await expect(group).toContainText("Each agent gets its own topic", { timeout: 15_000 });
    await expect(group).toContainText("only sees the groups it is added to");
    await expect(page.locator("#system")).not.toContainText(/mention/i);
    await shot("telegram-1-offer");
    // Staying in direct messages is kept, and the group stays one press away.
    await group.locator('[data-act="stay-direct"]').click();
    await expect(group).toContainText("The agents answer in the direct conversation with the bot.");
    await shot("telegram-1b-direct");
    await group.locator('[data-act="make-group"]').click();
    const now = group.locator('[data-part="todo-item"][data-state="now"]');
    // 1. The group, 2. the bot in it: the links open Telegram where the thing is done.
    await expect(now).toHaveAttribute("data-id", "group", { timeout: 15_000 });
    await expect(group.locator('[data-part="todo-item"]')).toHaveCount(4);
    await expect(now.getByRole("link")).toHaveAttribute("href", "tg://new/group");
    await shot("telegram-2-group");
    await now.locator('[data-part="todo-next"]').click();
    await expect(now).toHaveAttribute("data-id", "bot");
    await expect(now.getByRole("link")).toHaveAttribute("href", "https://t.me/alta_test_bot?startgroup=alta&admin=manage_topics");
    await shot("telegram-3-bot");
    // Nothing waits on the server meanwhile: another action goes at once.
    const other = await post("/api/runs/plan", { executor: "channel.connect", args: { channel: "telegram" } });
    expect(other.status).toBe(200);
    expect((await (await fetch(`${BASE}/api/runs`, { headers: H })).json() as { active?: unknown[] }).active ?? []).toEqual([]);
    // Each thing done in Telegram ticks its step by itself.
    let chat = telegram.person.newGroup("Maison");
    await expect(now).toHaveAttribute("data-id", "topics", { timeout: 20_000 });
    await shot("telegram-4-topics");
    chat = telegram.person.topics(chat);
    await expect(now).toHaveAttribute("data-id", "admin", { timeout: 20_000 });
    await shot("telegram-5-admin");
    telegram.person.admin(chat, { can_manage_topics: false });
    await expect(now).toContainText("without the right “Manage topics”", { timeout: 20_000 });
    await shot("telegram-5b-right-missing");
    // 5. The last one done: the topics are made with no other press.
    telegram.person.admin(chat);
    await expect(group).toHaveAttribute("data-view", "ready", { timeout: 40_000 });
    await expect(group.locator('[data-part="topics"] > li').first()).toHaveText("General");
    await expect(group.locator('[data-part="topics"] > li')).toHaveCount(1 + Object.keys(telegram.state.chats[chat].topics).length);
    await shot("telegram-6-ready");
    const cfg = read(".fake-openclaw-config.json");
    expect(cfg[`channels.telegram.groups.${chat}.topics.1.agentId`]).toBe("main");
    for (const t of Object.keys(telegram.state.chats[chat].topics)) expect(cfg[`channels.telegram.groups.${chat}.topics.${t}.agentId`]).toMatch(/^[a-z]/);
    expect(cfg["channels.telegram.enabled"]).not.toBe(false);
    // Opened again: the group is there, nothing is asked again.
    await page.goto(`${BASE}/?t=${TOKEN}#system/channels`);
    await page.goto(at);
    await expect(page.locator('[data-part="group"][data-view="ready"]')).toBeVisible({ timeout: 15_000 });
    expect(errors).toEqual([]);
  });

  test("connects Slack beside Telegram: its app made from a link, its two tokens checked as they are pasted, the person chosen, a private channel per agent; nothing taken off Telegram", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = errorsOf(page);
    await page.goto(`${BASE}/?t=${TOKEN}#system/channels/provider/slack`);
    await expect(page.locator("#system h1")).toHaveText("Connect Slack");
    await expect(page.locator("label[data-chart]")).toHaveCount(0);
    // One screen, one action. The app: Slack's own form, already filled.
    const at = (step: string) => page.locator(`[data-slack-step="${step}"]`);
    const create = new URL((await page.getByRole("link", { name: "Create the Slack app" }).getAttribute("href"))!);
    expect(JSON.parse(create.searchParams.get("manifest_json")!)).toMatchObject({ display_information: { name: "Alta" }, settings: { socket_mode_enabled: true } });
    await page.getByRole("button", { name: "The app is created" }).click();
    // The app-level token alone; the bot's pasted there is said, and nothing moves.
    const fields = at("app").locator("alta-secret-field");
    await expect(at("app").locator("alta-secret-field:visible")).toHaveCount(1);
    const paste = async (n: number, value: string) => {
      await page.locator(".slack-card alta-secret-field").nth(n).click();
      await page.keyboard.press("ControlOrMeta+A");
      await page.keyboard.insertText(value);
    };
    await expect(fields).toHaveCount(2);
    await paste(0, TOKENS.bot);
    await expect(page.locator('.slack-said[data-tone="bad"]')).toContainText("This is the bot token");
    // The right one, accepted by Slack: the next screen by itself, its link on this very app.
    await paste(0, TOKENS.app);
    await expect(at("bot")).toBeVisible();
    await expect(page.locator('.slack-said[data-token="app_token"]')).toContainText("App-level token accepted.");
    await expect(page.getByRole("link", { name: "Install the app in Slack" })).toHaveAttribute("href", `https://api.slack.com/apps/${IDS.app}/install-on-team`);
    await expect(page.locator(".slack-card alta-plan-card")).toBeHidden();
    await paste(1, TOKENS.bot);
    await expect(page.locator('.slack-said[data-token="token"]')).toContainText("workspace Atelier");
    // The plan refused as too old: the tokens left their fields with the agreement, so both are asked again.
    await page.route("**/api/runs/run", r => r.fulfill({ status: 410, contentType: "application/json", body: JSON.stringify({ error: "expired" }) }), { times: 1 });
    // Slack does not say who made the app: a name is pressed, and the connection starts with it.
    const persons = page.locator('[data-part="who"] [data-person]');
    await expect(persons).toHaveText(["Maya", "Sam"]);
    await persons.first().click();
    await expect(page.locator(".slack-card alta-secret-field:visible")).toHaveCount(2, { timeout: 15_000 });
    await paste(0, TOKENS.app);
    await paste(1, TOKENS.bot);
    // Accepted again, the person known already: it starts by itself, then makes the channels.
    const done = page.locator('[data-part="slack-talk"][data-view="ready"]');
    await expect(done).toBeVisible({ timeout: 60_000 });
    await expect(done.locator('[data-part="rooms"] li').first()).toHaveText("#alta-main");
    await expect(page.getByRole("link", { name: "Open Alta in Slack" })).toHaveAttribute("href", `https://slack.com/app_redirect?app=${IDS.app}&team=${IDS.team}`);
    expect(slack!.rooms.length).toBe(await done.locator('[data-part="rooms"] li').count());
    for (const x of slack!.rooms) expect(x.members).toEqual([IDS.botUser, IDS.user]);
    expect(slack!.posted).toEqual([]);
    // Telegram stays connected: OpenClaw's config was never told to take it out.
    const argv = readFileSync(join(home, "calls.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l)).filter(c => c.bin === "openclaw").map(c => c.argv);
    expect(argv.some((a: string[]) => a[0] === "config" && a[1] === "unset" && a[2] === "channels.telegram")).toBe(false);
    expect(read(".local/state/alta/spaces/atelier/charts/team-lead/release.json")).toMatchObject({ bindings: { channel: "inbox" } });
    expect(errors).toEqual([]);
  });

  test("the default channel changes through the plan of the machine's defaults, kept by the default workspace", async () => {
    const plan = await post("/api/system/binding/plan", { kind: "channel", provider: "slack" });
    expect(plan.status).toBe(200);
    expect(plan.body).toMatchObject({ kind: "channel", provider: "slack" });
    expect((await post("/api/system/binding/plan", { kind: "channel", provider: "toString" })).status).toBe(400);
    const revisions = Object.fromEntries((plan.body.follow as { instance: string; revision: number }[]).map(f => [f.instance, f.revision]));
    const done = await post("/api/system/binding", { kind: "channel", provider: "slack", revisions });
    expect(done.status).toBe(200);
    // Slack has no word of the engine's: the default workspace keeps it, the answers file is left as it was.
    const def = read(".config/alta/spaces.json").spaces.find((s: { id: string }) => s.id === "default");
    expect(def.bindings).toMatchObject({ channel: "slack" });
  });

  test("links WhatsApp from the page: the QR code shows as an image in the card and renews, no Terminal", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = errorsOf(page);
    await page.goto(`${BASE}/?t=${TOKEN}#system/channels/provider/whatsapp`);
    await expect(page.locator("#system h1")).toHaveText("Connect WhatsApp");
    // Access to the messages is a choice of its own, off until it is ticked, with the same QR code.
    const access = page.getByRole("checkbox", { name: "Give access to the messages" });
    await expect(access).not.toBeChecked();
    await access.check();
    await page.getByRole("button", { name: "Show the QR code" }).click();
    const card = page.locator(".channels-connect");
    await expect(card.locator("alta-secret-field")).toHaveCount(0);
    // One press is the agreement: nothing else to press before the QR code.
    const img = page.locator('[data-part="wa-qr"] img');
    await expect(img).toBeVisible({ timeout: 20_000 });
    await expect(img).toHaveAttribute("src", /^data:image\/png;base64,/);
    await expect(img).toHaveAttribute("alt", "QR code to link WhatsApp");
    await expect(page.locator('[data-part="wa-private"]')).toContainText("The contacts and the groups get no answer and no code");
    const first = await img.getAttribute("src");
    await expect.poll(() => img.getAttribute("src"), { timeout: 15_000 }).not.toBe(first);
    await expect(page.locator('[data-part="done"]')).toContainText("nobody else can write to it", { timeout: 30_000 });
    await expect(page.locator('[data-part="wa-next"]')).toContainText("The main agent answers in that chat");
    const argv = readFileSync(join(home, "calls.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l)).filter(c => c.bin === "openclaw").map(c => c.argv);
    expect(argv.some((a: string[]) => a[0] === "channels" && a[1] === "login")).toBe(false);
    // Closed to the contacts and the groups before the first QR code was asked.
    const closed = argv.findIndex((a: string[]) => a[0] === "config" && a[1] === "set" && a[3]?.includes("channels.whatsapp.dmPolicy"));
    expect(closed).toBeGreaterThan(-1);
    expect(closed).toBeLessThan(argv.findIndex((a: string[]) => a[2] === "web.login.start"));
    expect(argv.filter((a: string[]) => a[2] === "web.login.wait").length).toBeGreaterThanOrEqual(2);

    // One group per agent: the agents to choose, one button, and the groups are there.
    const groups = page.locator('[data-part="wa-groups"]');
    await expect(groups).toContainText("Nothing to do on the phone", { timeout: 20_000 });
    await expect(groups.getByRole("checkbox").first()).toBeDisabled();   // the main agent's
    const others = groups.locator("input:not(:disabled)");
    for (let n = await others.count() - 1; n > 0; n--) await others.nth(n).uncheck();
    await groups.getByRole("button", { name: "Create the groups" }).click();
    await expect(groups).toHaveAttribute("data-view", "ready", { timeout: 30_000 });
    await expect(groups.locator(".wa-row")).toHaveCount(2);
    const conf = read(".fake-openclaw-config.json");
    expect(conf["channels.whatsapp.groupPolicy"]).toBe("allowlist");
    expect(Object.keys(conf["channels.whatsapp.groups"])).toHaveLength(2);
    await expect(groups.getByRole("button", { name: "Add a group" })).toBeVisible();

    // The access given with the scan, and its way out: what was copied is deleted.
    const messages = page.locator('[data-part="wa-messages"]');
    await expect(messages).toHaveAttribute("data-on", "true");
    await expect(messages).toContainText("WhatsApp has no read-only link");
    expect(read(".openclaw/alta/whatsapp-read.json").on).toBe(true);
    await messages.getByRole("button", { name: "Stop access and delete the copied messages" }).click();
    await messages.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(messages.getByRole("button", { name: "Give access" })).toBeVisible({ timeout: 20_000 });
    expect(read(".openclaw/alta/whatsapp-read.json").on).toBe(false);
    expect(existsSync(join(home, ".openclaw/alta/whatsapp"))).toBe(false);
    expect(errors).toEqual([]);
  });
  test("WhatsApp that stopped after an outage: the list and its page say so, and no code is scanned again", async ({ page }) => {
    const errors = errorsOf(page);
    await page.route("**/api/system", async route => {
      let d;
      try { d = await (await route.fetch()).json(); } catch { return; }
      const c = d.connections.find((x: { id: string }) => x.id === "provider/whatsapp");
      Object.assign(c, { health: "degraded", reason: "ProofFails" });
      await route.fulfill({ json: d }).catch(() => {});
    });
    await page.goto(`${BASE}/?t=${TOKEN}#system/channels`);
    await expect(page.locator('alta-connection-list [data-part="row"][data-id="provider/whatsapp"] [data-health="degraded"]')).toBeVisible({ timeout: 15_000 });
    if (process.env.ALTA_E2E_SHOTS) await page.locator("#system").screenshot({ path: join(process.env.ALTA_E2E_SHOTS, "whatsapp-stopped-list.png") });
    await page.goto(`${BASE}/?t=${TOKEN}#system/channels/provider/whatsapp`);
    await expect(page.locator('[data-part="stopped"]')).toContainText("starts it again if it stopped");
    await expect(page.locator(".channels-steps")).toHaveCount(0);
    if (process.env.ALTA_E2E_SHOTS) await page.locator("#system").screenshot({ path: join(process.env.ALTA_E2E_SHOTS, "whatsapp-stopped.png") });
    await page.unrouteAll({ behavior: "wait" });
    expect(errors).toEqual([]);
  });
});

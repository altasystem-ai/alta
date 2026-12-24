// System › Channels (RFC 0040), from Alta OS's own page. On the demo server: the page of channels leads to each
// channel's own page; a connected channel opens on what is connected and on the machine's default channel. On a server
// of its own (a temporary home, the fakes, the sandbox, the capability install): connecting Telegram, then Slack, then
// WhatsApp moves no agent (the channels add up, the workspace's lead keeps its binding), and the default channel
// changes through the plan of the machine's defaults.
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
    await expect(page.locator('[data-part="adds-up"]')).toContainText("takes no agent off another channel");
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
    // Paired before: the page ends on what is connected, with the default channel.
    await page.getByRole("button", { name: "Already paired on this machine" }).click();
    await expect(page.locator('[data-part="done"]')).toContainText("Telegram is connected: every agent answers there.");
    await page.unrouteAll({ behavior: "wait" });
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
        // The pairing code the Telegram bot answered the owner with.
        FAKE_OPENCLAW_PAIRING: "telegram:ABCD2345",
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
    await page.keyboard.type("123456789:S3CR3T-e2e-never-kept_0123456789abcdef");
    await card.locator('alta-agreement [data-part="action"]').first().click();
    // Connected: the page goes on by itself to the pairing, the only thing then shown.
    await expect(page.locator(".channels-steps > li[data-step='pair'][data-state='now']")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("Telegram is connected on this machine.")).toBeVisible();
    await expect(how).toHaveCount(1);
    await expect(page.getByText("Write to the bot in Telegram")).toBeVisible();
    // The pairing code the bot answered with, typed in the card of channel.pair-approve.
    const pair = page.locator(".channels-steps > li[data-step='pair'] .channels-connect");
    await pair.locator("alta-values-form input").fill("ABCD2345");
    await expect(pair.locator("alta-plan-card")).toContainText("Let the Telegram messages in", { timeout: 20_000 });
    await pair.locator('alta-agreement [data-part="action"]').first().click();
    await expect(page.locator('[data-part="done"]')).toContainText("Telegram is connected: every agent answers there.", { timeout: 30_000 });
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

  test("connects Slack beside Telegram: the app's guide, the card that takes its two tokens; nothing taken off Telegram", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = errorsOf(page);
    await page.goto(`${BASE}/?t=${TOKEN}#system/channels/provider/slack`);
    await expect(page.locator("#system h1")).toHaveText("Connect Slack");
    await expect(page.locator("label[data-chart]")).toHaveCount(0);
    await expect(page.locator(".channels-howto > li")).toHaveCount(4);
    await expect(page.getByRole("link", { name: "Open api.slack.com/apps" })).toHaveAttribute("href", "https://api.slack.com/apps/new");
    await page.locator(".channels-copy summary").click();
    await expect(page.locator(".channels-copy pre")).toContainText('"socket_mode_enabled": true');
    await page.getByRole("button", { name: "The two tokens are copied" }).click();
    const card = page.locator(".channels-connect");
    const fields = card.locator("alta-secret-field");
    await expect(fields).toHaveCount(2);
    // Each field says where its token is found; the App Credentials are said not to be used.
    await expect(page.locator('[data-part="card-lead"]')).toContainText("App Credentials");
    await expect(fields.nth(0)).toHaveAttribute("hint", /OAuth & Permissions.*Bot User OAuth Token.*Install to Workspace/);
    await expect(fields.nth(1)).toHaveAttribute("hint", /App-Level Tokens.*connections:write.*Socket Mode/);
    await fields.nth(0).click();
    await page.keyboard.type(["xoxb", "fake", "x".repeat(24)].join("-"));
    await fields.nth(1).click();
    await page.keyboard.type(["xapp", "fake", "y".repeat(40)].join("-"));
    await card.locator('alta-agreement [data-part="action"]').first().click();
    await expect(page.getByText("Slack is connected on this machine")).toBeVisible({ timeout: 30_000 });
    await expect(page.locator(".channels-steps > li[data-step='pair'][data-state='now']")).toBeVisible();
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
    // Nobody is paired on WhatsApp: the automatic messages cannot go there, so the page does not offer it.
    await expect(page.locator('[data-act="make-default"]')).toHaveCount(0);
    const argv = readFileSync(join(home, "calls.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l)).filter(c => c.bin === "openclaw").map(c => c.argv);
    expect(argv.some((a: string[]) => a[0] === "channels" && a[1] === "login")).toBe(false);
    // Closed to the contacts and the groups before the first QR code was asked.
    const closed = argv.findIndex((a: string[]) => a[0] === "config" && a[1] === "set" && a[3]?.includes("channels.whatsapp.dmPolicy"));
    expect(closed).toBeGreaterThan(-1);
    expect(closed).toBeLessThan(argv.findIndex((a: string[]) => a[2] === "web.login.start"));
    expect(argv.filter((a: string[]) => a[2] === "web.login.wait").length).toBeGreaterThanOrEqual(2);
    expect(errors).toEqual([]);
  });
});


// Every way through the install of Briefs, walked as a person who sees it for the first time (2026-12-24: with Telegram
// picked for the audio, the next screen still proposed "No audio brief", already chosen). Each path says the screens it
// expects, in order; on every screen the same rules hold: a title said once, an answer already chosen, no question the
// answers before have settled. ALTA_SHOTS=<dir> keeps a picture of each screen (docs, a review).
import { expect, test, type Page } from "@playwright/test";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { sandbox, setupServerEnv } from "../../playwright.config";
import { SERVERS } from "../e2e/fixtures";

const port = SERVERS.setup.port - 3, base = `http://127.0.0.1:${port}`, token = "e2e-briefs-walk-token";
const SHOTS = process.env.ALTA_SHOTS;
let home = "", server: ChildProcess;
const setup = (page: Page) => page.locator("alta-setup");
const part = (page: Page, p: string) => setup(page).locator(`[data-part="${p}"]`);
const title = (page: Page) => setup(page).locator('h2[data-part="title"]');

interface Mac { remarkable?: boolean; telegram?: boolean; voice?: boolean; /** Its account connected, or its module not installed. */ google?: "connected" | "missing" }
const file = (path: string, text: string) => { const f = join(home, path); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, text); };
/** A Mac with Alta OS already there, and what the path says is connected on it. */
async function mac(m: Mac) {
  home = mkdtempSync(join(tmpdir(), "world-e2e-briefs-walk-"));
  const env = { ...sandbox(home), ...setupServerEnv(home, []), ALTA_TOKEN: token, ALTA_HOST_MACHINE: "cpu:8,memory:24Gi,disk:200Gi,gpu:1" };
  if (m.remarkable) file("Library/Application Support/rmapi/rmapi.conf", "devicetoken: fake\nuser: old@example.invalid\n");
  if (m.telegram) {
    spawnSync("node", ["tests/fakes/bin/openclaw", "channels", "add", "--channel", "telegram", "--token", "fake"], { env: { ...process.env, ...env } });
    file(".local/state/alta/paired.json", JSON.stringify({ telegram: { who: "1", at: new Date().toISOString() } }));
  }
  if (m.google === "missing") rmSync(join(home, "bin", "alta-google"));
  if (m.google === "connected") file(".fake-google.json", JSON.stringify({ email: "camille@example.com", services: { gmail: true, calendar: true } }));
  if (m.voice) for (const x of ["Base", "CustomVoice"]) file(`.local/share/alta/models/tts/Qwen3-TTS-12Hz-0.6B-${x}-8bit/.revision`, "fake\n");
  server = spawn("node", ["server/server.mjs", "--port", String(port), "--allow-ask", "--allow-install", "--allow-setup", "--allow-flows", "--ui", join(process.env.ALTA_E2E_SETUP_HOME!, "ui")], { env: { ...process.env, ...env }, stdio: "ignore" });
  await expect.poll(() => fetch(`${base}/index.html`).then(r => r.ok, () => false), { timeout: 30_000 }).toBe(true);
  const post = async (path: string, body: unknown) => expect((await fetch(`${base}${path}`, { method: "POST", headers: { "X-Alta-Token": token, Origin: base, "Content-Type": "application/json" }, body: JSON.stringify(body) })).status, JSON.stringify(body)).toBe(200);
  await post("/api/charts/consent", { id: "alta-os" });
  for (const [need, provider] of [["mind", "claude"], ["channel", "inbox"], ["embeddings", "ollama"]]) await post("/api/charts/answer", { id: "alta-os", need, provider });
  for (const [value, answer] of Object.entries({ name: "Nova", slug: "nova", "display-name": "Camille", language: "English", timezone: "Europe/Paris" })) await post("/api/charts/answer", { id: "alta-os", value, answer });
  for (const p of ["base", "machine", "mind", "memory", "agents", "map", "modules"]) file(`.local/state/alta/steps/${p}.json`, JSON.stringify({ part: p, status: "ok", at: new Date().toISOString(), engine: "fake", summary: {}, inputs: p === "mind" ? { model: "claude" } : {} }));
  file("system-map.json", JSON.stringify({ installs: [] }));
  file(".fake-alta-step.json", JSON.stringify({ map: join(home, "system-map.json") }));
}
test.afterEach(async () => {
  const gone = new Promise(r => server.once("exit", r));
  server.kill(); await gone;
  rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

/** One screen: its title, what is done on it, what must and must not be read on it. */
interface Screen { title: string | RegExp; /** The answer given, before the screen is read. */ choose?: (page: Page) => Promise<void>; /** What leaves the screen. */ do?: (page: Page) => Promise<void>; has?: (string | RegExp)[]; not?: (string | RegExp)[] }
const pick = (name: string | RegExp) => async (page: Page) => { await setup(page).getByRole("radio", { name }).first().click(); };
const next = (page: Page) => part(page, "next").click();

async function walk(page: Page, name: string, screens: Screen[]) {
  for (const [i, s] of screens.entries()) {
    await expect(title(page)).toHaveText(s.title, { timeout: 30_000 });
    await expect(part(page, "next").or(part(page, "install")).or(part(page, "drawer")).first()).toBeVisible();
    const drawer = part(page, "drawer"), said = (await title(page).textContent())!.replace(/\u00a0/g, " ");
    // The title is said once: no label repeats it.
    const visible = await drawer.evaluate(d => [...d.querySelectorAll<HTMLElement>("label, h3, legend, p, span")].filter(n => n.offsetWidth > 1 && !n.closest("[data-part=title]")).map(n => n.innerText.trim()));
    expect(visible, "the title is said twice").not.toContain(said);
    // A question of choices has its answer already chosen, before anything is touched.
    if (await drawer.getByRole("radio").count()) await expect(drawer.getByRole("radio", { checked: true })).toHaveCount(1);
    await s.choose?.(page);
    await expect(drawer).not.toContainText(/Right after this choice|HH:MM/);
    for (const x of s.has ?? []) await expect(drawer).toContainText(x);
    for (const x of s.not ?? []) await expect(drawer).not.toContainText(x);
    if (SHOTS) { mkdirSync(join(SHOTS, name), { recursive: true }); await page.waitForTimeout(400); const n = String(i + 1).padStart(2, "0"); await page.screenshot({ path: join(SHOTS, name, `${n}.png`) });
      // The same screen in French, then back: a language switched changes no answer.
      await page.getByRole("button", { name: "FR", exact: true }).click(); await page.waitForTimeout(300); await page.screenshot({ path: join(SHOTS, name, `${n}-fr.png`) }); await page.getByRole("button", { name: "EN", exact: true }).click(); await expect(title(page)).toHaveText(s.title); }
    await s.do?.(page);
  }
}
const open = (page: Page) => page.goto(`${base}/?t=${token}#charts/briefing/add`);

const WRITTEN = "Where should the written brief arrive?", WHEN = "When should the briefs arrive?", AUDIO = "An audio brief too?", VOICE = "Which voice reads it?", READY = "Ready to install";
const written = (name: RegExp): Screen => ({ title: WRITTEN, choose: pick(name), do: next });
const when: Screen = { title: WHEN, has: ["The morning brief", "A brief in the evening too", "The evening brief"], choose: async p => {
  await expect(setup(p).getByRole("group", { name: "The morning brief" }).getByLabel("Hour")).toHaveValue("07");
  await expect(setup(p).getByRole("group", { name: "The evening brief" }).getByLabel("Hour")).toHaveValue("21");
}, do: next };
const FOLDER = "In which folder should the briefs go?";
const folder: Screen = { title: FOLDER, has: ["/Journal", "/Books"], not: ["/trash", "/Alta"], choose: async p => {
  await expect(part(p, "drawer").locator("input")).toHaveValue("/Briefs");
  await setup(p).getByRole("button", { name: "/Journal", exact: true }).click(); await expect(part(p, "drawer").locator("input")).toHaveValue("/Journal");
}, do: next };
const audio = (name: string): Screen => ({ title: AUDIO, choose: pick(name), do: next });
const voice = (name: string, more: Partial<Screen> = {}): Screen => ({ title: VOICE, not: ["No audio brief"], has: ["A voice on this Mac", "OpenAI", "ElevenLabs"], ...more, choose: async p => {
  await expect(setup(p).getByRole("radio", { checked: true })).toHaveAccessibleName(/A voice on this Mac/);
  await pick(name)(p);
}, do: next });
/** What a person types in the field of a secret (its box is closed to the page), then the action. */
const type = async (p: Page, value: string) => { await setup(p).locator("alta-secret-field").evaluate(e => (e as HTMLElement).focus()); await p.keyboard.type(value); };
const secret = async (p: Page, value: string) => {
  await type(p, value);
  await setup(p).locator('alta-agreement [data-part="action"]').click();
};

test.describe("Briefs, every way through its install", () => {
  test.setTimeout(90_000);
  test.use({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: SHOTS ? 2 : 1 });

  test("reMarkable connected, no audio", async ({ page }) => {
    await mac({ remarkable: true }); await open(page);
    await walk(page, "1-remarkable-no-audio", [written(/reMarkable/), folder, when, audio("No audio brief"), { title: READY, has: ["old@example.invalid", "Connected", "/Journal", "The morning brief: 07:00", "The evening brief: 21:30", "No audio brief"], not: ["voice"] }]);
  });
  test("iPad, no audio, no evening brief", async ({ page }) => {
    await mac({}); await open(page);
    await walk(page, "2-ipad-no-evening", [written(/iPad/), { title: FOLDER, not: ["/Journal"], do: next },
      { title: WHEN, choose: async p => { await setup(p).getByRole("switch", { name: "A brief in the evening too" }).click(); await expect(part(p, "drawer")).not.toContainText("The evening brief"); await setup(p).getByRole("group", { name: "The morning brief" }).getByLabel("Hour").selectOption("06"); }, do: next },
      audio("No audio brief"), { title: READY, has: ["iPad", "The morning brief: 06:00", "A brief in the evening too: No"], not: ["reMarkable", "voice", "The evening brief"] }]);
  });
  test("reMarkable not connected", async ({ page }) => {
    await mac({}); await open(page);
    await walk(page, "3-remarkable-to-connect", [written(/reMarkable/), { title: /reMarkable/, do: async p => { await type(p, "abcdefgh"); await setup(p).getByRole("button", { name: "Validate" }).click(); } },
      folder, when, audio("No audio brief"), { title: READY, has: ["Connected"] }]);
  });
  test("audio on Telegram connected, a voice of this Mac already downloaded", async ({ page }) => {
    await mac({ remarkable: true, telegram: true, voice: true }); await open(page);
    await walk(page, "4-telegram-connected-voice-here", [written(/reMarkable/), folder, when, audio("Telegram"), voice("A voice on this Mac", { has: ["Already on this Mac"], not: ["No audio brief", "GB to download"] }), { title: READY, has: ["Telegram"] }]);
  });
  test("audio on Telegram not connected, a voice to download", async ({ page }) => {
    await mac({ remarkable: true }); await open(page);
    await walk(page, "5-telegram-to-connect", [written(/reMarkable/), folder, when, audio("Telegram"),
      // The steps of the channel's own page (Settings › Channels): the bot, its token, then the phone.
      { title: "Connect Telegram", has: ["BotFather"], not: ["Details", "a few seconds"], do: async p => { await part(p, "channel-play").locator("[data-act=have-token]").click(); } },
      { title: "Connect Telegram", not: ["Details", "a few seconds"], do: async p => {
        file(".fake-openclaw-pairing.json", JSON.stringify({ telegram: [{ id: "4242", code: "ABCD1234" }] }));
        await secret(p, "123456789:AAfakefakefakefakefakefakefakefakefake");
        await expect(part(p, "channel-play").locator('[data-step="pair"][data-state="now"]')).toBeVisible({ timeout: 30_000 });
      } },
      { title: "Connect Telegram", has: ["code"], do: async p => { await part(p, "channel-play").locator("input").fill("ABCD1234"); await setup(p).locator('alta-agreement [data-part="action"]').click(); } },
      voice("A voice on this Mac", { has: ["About 4 GB to download"] }), { title: READY, has: ["Telegram"], not: ["Connect Telegram"] }]);
  });
  for (const [n, who, at] of [["6", "OpenAI", "~/.gbrain/config.json"], ["7", "ElevenLabs", "~/.config/alta/voice/elevenlabs.key"]] as const) test(`the voice of ${who}, a key refused then the right one`, async ({ page }) => {
    await mac({ remarkable: true, telegram: true }); await open(page);
    file(".fake-key-refused", "");
    await walk(page, `${n}-voice-${who.toLowerCase()}`, [written(/reMarkable/), folder, when, audio("Telegram"), voice(who, { has: [/About 4 GB to download/, who] }),
      { title: new RegExp(`^Sign in to ${who}`), do: async p => { await expect(setup(p).locator("alta-secret-field")).toHaveAttribute("hint", new RegExp(at.replace(/\./g, "\\."))); await secret(p, "fake-key-of-the-tests-0001"); } },
      { title: `${who} refuses this key`, do: async p => { rmSync(join(home, ".fake-key-refused")); await setup(p).getByRole("button", { name: "Paste another key" }).click(); } },
      { title: new RegExp(`^Sign in to ${who}`), do: async p => { await secret(p, "fake-key-of-the-tests-0002"); } },
      { title: READY, has: ["Telegram", who] }]);
  });
  const google = "Connect the Google account that sends the mail";
  // Asked once, reading and sending together, whether its module is there or not.
  for (const [n, missing] of [["9-email", false], ["11-email-no-module", true]] as const) test(`by email${missing ? ", the Google module not installed yet" : ""}`, async ({ page }) => {
    await mac(missing ? { google: "missing" } : {}); await open(page);
    await walk(page, n, [{ ...written(/Email/), has: ["Kindle", "Soon"] },
      { title: google, not: ["optional", "workflow"], do: async p => {
        await expect(part(p, "drawer").getByRole("button", { name: "Connect", exact: true })).toBeVisible();
        if (!missing) { await part(p, "drawer").locator("input").fill("camille@example.com"); await setup(p).getByRole("button", { name: "Connect", exact: true }).click(); return; }
        await expect(part(p, "drawer")).toContainText("Its program is installed first");
        await setup(p).getByRole("button", { name: "Connect", exact: true }).click();
        await part(p, "drawer").locator("input").fill("camille@example.com", { timeout: 20_000 }); await setup(p).getByRole("button", { name: "Connect", exact: true }).click();
      } },
      { title: "Which address should receive the documents?", choose: async p => { await part(p, "drawer").locator("input").fill("camille@example.com"); }, do: next },
      when, audio("No audio brief"), { title: READY, has: ["Email", "camille@example.com"], not: ["reMarkable", "folder"] }]);
  });
  test("by email, the Google account connected already", async ({ page }) => {
    await mac({ google: "connected" }); await open(page);
    await walk(page, "12-email-account-there", [written(/Email/),
      { title: google, do: async p => { await expect(part(p, "drawer").locator("input")).toHaveCount(0); await setup(p).getByRole("button", { name: "Connect", exact: true }).click(); } },
      { title: "Which address should receive the documents?" }]);
  });
  test("an answer changed from the list before the install", async ({ page }) => {
    await mac({ remarkable: true, telegram: true, voice: true }); await open(page);
    await walk(page, "10-change-from-the-list", [written(/reMarkable/), folder, when, audio("No audio brief"),
      { title: READY, has: ["/Journal"], do: async p => { await setup(p).getByRole("button", { name: `Change · ${WHEN}` }).click(); } },
      { title: WHEN, choose: async p => { await setup(p).getByRole("group", { name: "The morning brief" }).getByLabel("Hour").selectOption("08"); }, do: next },
      { title: READY, has: ["The morning brief: 08:00"], do: async p => { await setup(p).getByRole("button", { name: `Change · ${AUDIO}` }).click(); } },
      // The new answer brings a question: it is asked, then the list again.
      audio("Telegram"), voice("A voice on this Mac"), { title: READY, has: ["Telegram", "A voice on this Mac", "The morning brief: 08:00"] }]);
  });
  test("back, then another answer: the voice is no longer asked", async ({ page }) => {
    await mac({ remarkable: true, telegram: true }); await open(page);
    await walk(page, "8-back-and-change", [written(/reMarkable/), folder, when, audio("Telegram"), { title: VOICE, do: async p => { await part(p, "back").click(); } }, audio("No audio brief"),
      { title: READY, not: ["Telegram", "voice"], do: async p => { await part(p, "back").click(); } }, { title: AUDIO }]);
  });
});

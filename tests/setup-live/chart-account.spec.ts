// Adding a chart on a Mac where an account it needs is already connected: the account is shown, then kept or changed,
// never used silently (2026-12-21: Brief was added over a reMarkable paired weeks before, and said nothing of it). Both
// ways to add a chart: the drawer of the catalog, and the chart's own install. Its own server and home.
import { expect, test, type Page } from "@playwright/test";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { sandbox, setupServerEnv } from "../../playwright.config";
import { SERVERS } from "../e2e/fixtures";

const port = SERVERS.setup.port - 2, base = `http://127.0.0.1:${port}`, token = "e2e-chart-account-token";
const setup = (page: Page) => page.locator("alta-setup");
const part = (page: Page, p: string) => setup(page).locator(`[data-part="${p}"]`);
const title = (page: Page) => setup(page).locator('h2[data-part="title"]');
let home = "", server: ChildProcess;
const conf = () => join(home, "Library/Application Support/rmapi/rmapi.conf");

test.beforeEach(async () => {
  home = mkdtempSync(join(tmpdir(), "world-e2e-chart-account-"));
  const env = { ...sandbox(home), ...setupServerEnv(home, []), ALTA_TOKEN: token, ALTA_HOST_MACHINE: "cpu:8,memory:24Gi,disk:200Gi,gpu:1" };
  mkdirSync(dirname(conf()), { recursive: true });
  writeFileSync(conf(), "devicetoken: fake\nuser: old@example.invalid\n");
  server = spawn("node", ["server/server.mjs", "--port", String(port), "--allow-ask", "--allow-install", "--allow-setup", "--allow-flows", "--ui", join(process.env.ALTA_E2E_SETUP_HOME!, "ui")], { env: { ...process.env, ...env }, stdio: "ignore" });
  await expect.poll(() => fetch(`${base}/index.html`).then(r => r.ok, () => false), { timeout: 30_000 }).toBe(true);
  // Alta OS is there already: only the chart is added.
  const post = async (path: string, body: unknown) => expect((await fetch(`${base}${path}`, { method: "POST", headers: { "X-Alta-Token": token, Origin: base, "Content-Type": "application/json" }, body: JSON.stringify(body) })).status, JSON.stringify(body)).toBe(200);
  await post("/api/charts/consent", { id: "alta-os" });
  for (const [need, provider] of [["mind", "claude"], ["channel", "inbox"], ["embeddings", "ollama"]]) await post("/api/charts/answer", { id: "alta-os", need, provider });
  for (const [value, answer] of Object.entries({ name: "Nova", slug: "nova", "display-name": "Camille", language: "English", timezone: "Europe/Paris" })) await post("/api/charts/answer", { id: "alta-os", value, answer });
});
test.afterEach(async () => {
  const gone = new Promise(r => server.once("exit", r));
  server.kill(); await gone;
  rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

/** The parts of Alta OS already installed, as the engine marks them. */
function parts() {
  const dir = join(home, ".local/state/alta/steps");
  mkdirSync(dir, { recursive: true });
  for (const part of ["base", "machine", "mind", "memory", "agents", "map", "modules"]) writeFileSync(join(dir, `${part}.json`), JSON.stringify({ part, status: "ok", at: new Date().toISOString(), engine: "fake", summary: {}, inputs: part === "mind" ? { model: "claude" } : {} }));
}
/** To the screen that follows "Where to receive the written brief". */
async function chooseTablet(page: Page) {
  await page.goto(`${base}/?t=${token}#charts/briefing/add`);
  await expect(title(page)).toHaveText("Where to receive the written brief", { timeout: 30_000 });
  await part(page, "next").click();
}
/** The questions after the tablet: the times, then the audio brief, and to the screen that sums up. */
async function answerRest(page: Page, audio?: { channel: string; voice: string }, held = false) {
  await expect(title(page)).toHaveText("At what time", { timeout: 30_000 });
  const morning = setup(page).getByLabel("The time of the morning brief");
  await expect(morning).toHaveAttribute("type", "time");
  await expect(setup(page).getByLabel("The time of the evening brief")).toHaveValue("21:30");
  await morning.fill("06:45");
  await part(page, "next").click();
  // An account not confirmed before is shown as soon as a question is answered.
  if (held) {
    await expect(title(page)).toHaveText("reMarkable is already connected", { timeout: 30_000 });
    await part(page, "keep").click();
  }
  // The voice is asked for an audio brief only.
  for (const [asked, pick] of [["Where to receive an audio brief too", audio?.channel], ...(audio ? [["The voice of the audio brief", audio.voice]] : [])] as [string, string | undefined][]) {
    await expect(title(page)).toHaveText(asked, { timeout: 30_000 });
    await setup(page).getByRole("radio", { name: pick ?? "No audio brief" }).first().click();
    await part(page, "next").click();
  }
  await expect(title(page)).toHaveText("Ready to install", { timeout: 30_000 });
}
/** The one-time code of another account, typed in the sign-in. */
async function pairAnother(page: Page, root: string) {
  await expect(page.locator(`${root} alta-signin`)).toHaveAttribute("data-state", "waiting", { timeout: 30_000 });
  await page.locator(`${root} alta-secret-field`).evaluate(e => (e as HTMLElement).focus());
  await page.keyboard.type("abcdefgh");
  await page.locator(root).getByRole("button", { name: "Validate" }).click();
}

test("the drawer: the reMarkable already paired is shown right after its question, then kept", async ({ page }) => {
  await chooseTablet(page);
  await expect(title(page)).toHaveText("reMarkable is already connected", { timeout: 30_000 });
  await expect(part(page, "lead")).toHaveText("Account: old@example.invalid");
  await expect(part(page, "after")).toContainText("It answers.");
  // A slow machine: the account kept stays in front until the next screen, never the screen that connects one.
  await page.route("**/api/game*", async r => { await new Promise(x => setTimeout(x, 1500)); await r.continue(); });
  await part(page, "keep").click();
  await expect(part(page, "keep")).toHaveAttribute("aria-disabled", "true");
  await expect(title(page)).toHaveText("reMarkable is already connected");
  await answerRest(page);
  expect(readFileSync(conf(), "utf8")).toContain("old@example.invalid");
});

test("the drawer opened again: a kept account is not asked twice, one only answered around is", async ({ page }) => {
  await chooseTablet(page);
  await expect(title(page)).toHaveText("reMarkable is already connected", { timeout: 30_000 });
  // Left before a word on the account: the question is answered, the account is not confirmed. The same state as a
  // chart removed then added again, whose answers are kept (seen on a real Mac, 2026-12-21).
  await page.reload();
  await answerRest(page, undefined, true);
  await page.reload();
  await expect(title(page)).toHaveText("Ready to install", { timeout: 30_000 });
});

test("the drawer: another reMarkable takes its place", async ({ page }) => {
  await chooseTablet(page);
  await expect(title(page)).toHaveText("reMarkable is already connected", { timeout: 30_000 });
  await part(page, "other").click();
  await pairAnother(page, "alta-setup");
  await answerRest(page);
  expect(readFileSync(conf(), "utf8")).toContain("abcdefgh@example.invalid");
});

/** The tablets as the machine's document lists them. */
const sources = async () => ((await (await fetch(`${base}/api/system`, { headers: { "X-Alta-Token": token, Origin: base } })).json()).connections as { chart?: string; kind: string; status: string; usedBy: string[] }[])
  .filter(c => c.kind === "source" && (c.chart === "remarkable" || c.chart === "ipad")).map(c => [c.chart, c.status, c.usedBy.join()]).sort();
for (const [target, choice, none] of [["remarkable", /reMarkable/, "ipad"], ["ipad", /iPad/, "remarkable"]] as const)
  test(`the drawer to its end: Briefs brings the ${target}, and Sources lists it as used by it`, async ({ page }) => {
    test.setTimeout(90_000);
    parts();
    // The engine's fake puts each module installed on the machine's map, as the real one. The other tablet's module is
    // there already, left by an earlier install: nothing to do in its chart, and still not the one picked.
    writeFileSync(join(home, "system-map.json"), JSON.stringify({ installs: [{ module: none, state: "running" }] }));
    writeFileSync(join(home, ".fake-alta-step.json"), JSON.stringify({ map: join(home, "system-map.json") }));
    await page.goto(`${base}/?t=${token}#charts/briefing/add`);
    await expect(title(page)).toHaveText("Where to receive the written brief", { timeout: 30_000 });
    await setup(page).getByRole("radio", { name: choice }).first().click();
    await part(page, "next").click();
    if (target === "remarkable") await part(page, "keep").click({ timeout: 30_000 });
    await answerRest(page);
    await part(page, "install").click();
    await expect(page.locator("#charts")).toHaveAttribute("data-phase", "done", { timeout: 60_000 });
    await page.waitForTimeout(2500);   // the page reads the machine again after the end
    expect(await sources()).toEqual([[target, "connected", "machine/briefing"], [none, "available", ""]].sort());
    await page.goto(`${base}/?t=${token}#system/sources`);
    await expect(page.locator(`[data-part="row"][data-id="chart/${target}"]`)).toHaveAttribute("data-status", "connected", { timeout: 30_000 });
  });

test("an audio brief on Telegram: the screen that sums up says the bot and the phone will be asked", async ({ page }) => {
  await chooseTablet(page);
  await part(page, "keep").click({ timeout: 30_000 });
  await answerRest(page, { channel: "Telegram", voice: "A voice on this Mac" });
  for (const x of ["Local voice", "Connect Telegram", "Link the phone to the Telegram bot"]) await expect(setup(page)).toContainText(x);
  await expect(setup(page)).not.toContainText("Connect WhatsApp");
});

/** What the server's own page of the chart would post: outside the drawer, the consent is the agreement. */
const post = async (path: string, body: unknown) => expect((await fetch(`${base}${path}`, { method: "POST", headers: { "X-Alta-Token": token, Origin: base, "Content-Type": "application/json" }, body: JSON.stringify(body) })).status, JSON.stringify(body)).toBe(200);

test("an add left before its confirmation: nothing is added, and the answers are kept for the next time", async ({ page }) => {
  test.setTimeout(90_000);
  parts();
  writeFileSync(join(home, "system-map.json"), JSON.stringify({ installs: [] }));
  writeFileSync(join(home, ".fake-alta-step.json"), JSON.stringify({ map: join(home, "system-map.json") }));
  const added = async () => {
    const get = async (p: string) => (await fetch(`${base}${p}`, { headers: { "X-Alta-Token": token, Origin: base } })).json();
    const doc = await get("/api/system"), list = (await get("/api/charts")).charts as { id: string; installed?: string }[];
    return [...(doc.releases as { chart: string }[]).map(r => r.chart), ...list.filter(c => c.installed).map(c => c.id)].filter(x => x === "briefing" || x === "remarkable");
  };
  await chooseTablet(page);
  await part(page, "keep").click({ timeout: 30_000 });
  await answerRest(page);
  expect(await added()).toEqual([]);
  // Closed on the last screen, then opened again: back there, with the answers given.
  await page.goto("about:blank");
  await page.goto(`${base}/?t=${token}#charts/briefing`);
  await expect(page.locator('.system-todo-row[data-chart="briefing"]')).toHaveCount(0);
  await page.goto("about:blank");
  await page.goto(`${base}/?t=${token}#charts/briefing/add`);
  await expect(title(page)).toHaveText("Ready to install", { timeout: 30_000 });
  await part(page, "install").click();
  await expect(page.locator("#charts")).toHaveAttribute("data-phase", "done", { timeout: 60_000 });
  expect(new Set(await added())).toEqual(new Set(["briefing", "remarkable"]));
  const kept = JSON.parse(readFileSync(join(home, ".local/state/alta/charts/briefing/release.json"), "utf8"));
  expect(kept).toMatchObject({ revision: 1, reason: "install", values: { "delivery-target": "remarkable", "morning-time": "06:45", "audio-channel": "none" } });
  expect(existsSync(join(home, ".local/state/alta/charts/briefing/adding.json"))).toBe(false);
});

test("an install left on the way: Resume on its page brings the reMarkable before the part that needs it", async ({ page }) => {
  test.setTimeout(90_000);
  parts();
  writeFileSync(join(home, "system-map.json"), JSON.stringify({ installs: [] }));
  writeFileSync(join(home, ".fake-alta-step.json"), JSON.stringify({ map: join(home, "system-map.json") }));
  await post("/api/charts/consent", { id: "briefing" });
  await post("/api/charts/answer", { id: "briefing", value: "delivery-target", answer: "remarkable" });
  const row = page.locator('.system-todo-row[data-chart="briefing"][data-step="part-install"]');
  await expect(async () => { await page.goto("about:blank"); await page.goto(`${base}/?t=${token}#charts/briefing`); await expect(row).toBeVisible({ timeout: 3000 }); }).toPass({ timeout: 45_000 });
  await row.getByRole("link").click();
  const list = page.locator('alta-journey > [data-part="list"]'), step = (id: string) => list.locator(`[data-step="${id}"]`);
  await expect(step("part-install").last()).toBeVisible({ timeout: 30_000 });
  await expect(step("signin-remarkable")).toBeVisible();
  // Every step in its turn, to the last one: the agreement, the account kept, the plan of each part.
  const go = page.locator("alta-journey").getByRole("button", { name: /^(I agree|Keep this account|Install)$/ }).filter({ visible: true });
  await expect(async () => {
    if (await go.count()) await go.first().click({ timeout: 1000 }).catch(() => {});
    expect(await step("part-install").last().getAttribute("data-state")).toBe("done");
  }).toPass({ timeout: 60_000, intervals: [500] });
});

test("a setting changed: the chart says its state at once, with no guard round", async ({ page }) => {
  test.setTimeout(90_000);
  parts();
  writeFileSync(join(home, "system-map.json"), JSON.stringify({ installs: [] }));
  writeFileSync(join(home, ".fake-alta-step.json"), JSON.stringify({ map: join(home, "system-map.json") }));
  // The part the install applied, as the machine's document says it (the fake runtime holds no skill of the chart).
  const brief = async () => {
    const r = ((await (await fetch(`${base}/api/system`, { headers: { "X-Alta-Token": token, Origin: base } })).json()).releases as { chart: string; revision: number; objects: { id: string; sync?: string; health: string }[] }[]).find(x => x.chart === "briefing");
    return `${r?.revision} ${r?.objects.find(o => o.id.endsWith("/proof/part/install"))?.health}`;
  };
  await page.goto(`${base}/?t=${token}#charts/briefing/add`);
  await expect(title(page)).toHaveText("Where to receive the written brief", { timeout: 30_000 });
  await part(page, "next").click();
  await part(page, "keep").click({ timeout: 30_000 });
  await answerRest(page);
  await part(page, "install").click({ timeout: 30_000 });
  await expect(page.locator("#charts")).toHaveAttribute("data-phase", "done", { timeout: 60_000 });
  await expect.poll(brief, { timeout: 10_000 }).toBe("1 healthy");
  await page.goto(`${base}/?t=${token}#charts/briefing/change/section-weather`);
  await page.getByRole("radio", { name: "Off" }).click({ timeout: 30_000 });
  // The page opens before the parts are read: it asks again, and does not stay on "Unknown".
  let early = 0;
  await page.route("**/api/system", async r => {
    if (early++ > 1) return r.continue();
    const res = await r.fetch(), doc = await res.json();
    for (const x of doc.releases) if (x.chart === "briefing") { x.sync = "unknown"; x.health = "unknown"; }
    return r.fulfill({ response: res, json: doc });
  });
  await page.getByRole("button", { name: "Save" }).click();
  const state = page.locator('alta-chart-detail [data-part="state"]');
  await expect(state).toHaveText("Unknown", { timeout: 15_000 });
  await expect(state).not.toHaveText("Unknown", { timeout: 15_000 });
  await expect.poll(brief, { timeout: 10_000 }).toBe("2 healthy");
});

test("a setting changed: nothing else is asked, neither a value left out nor the account kept", async ({ page }) => {
  test.setTimeout(90_000);
  parts();
  writeFileSync(join(home, "system-map.json"), JSON.stringify({ installs: [] }));
  writeFileSync(join(home, ".fake-alta-step.json"), JSON.stringify({ map: join(home, "system-map.json") }));
  await chooseTablet(page);
  await part(page, "keep").click({ timeout: 30_000 });
  await answerRest(page);
  await part(page, "install").click({ timeout: 30_000 });
  await expect(page.locator("#charts")).toHaveAttribute("data-phase", "done", { timeout: 60_000 });
  // An add ended by Resume never asked its optional value: the release holds no answer to it (a virtual Mac, 2026-12-22).
  const dir = join(home, ".local/state/alta/charts/briefing");
  for (const f of readdirSync(dir, { recursive: true }) as string[]) if (/release.*\.json$|\d+\.json$/.test(f)) {
    const r = JSON.parse(readFileSync(join(dir, f), "utf8"));
    if (r.values) { delete r.values["sunrise-node"]; writeFileSync(join(dir, f), JSON.stringify(r)); }
  }
  await page.goto(`${base}/?t=${token}#charts/briefing/change/journal-folder`);
  await page.locator(".charts-value-field").fill("/Alta-test");
  await page.getByRole("button", { name: "Save" }).click();
  // Only the plan of what the change touches, when there is one; then its page.
  const journey = page.locator("alta-journey"), asked: string[] = [];
  await expect(async () => {
    for (const p of ["held-title", "values"]) if (await journey.locator(`[data-part="${p}"]`).filter({ visible: true }).count()) asked.push(p);
    const go = journey.getByRole("button", { name: /^(I agree|Install)$/ }).filter({ visible: true });
    if (await go.count()) await go.first().click({ timeout: 1000 }).catch(() => {});
    expect([asked, new URL(page.url()).hash]).toEqual([[], "#charts/briefing"]);
  }).toPass({ timeout: 40_000, intervals: [300] });
});

test("the drawer: none paired, it is connected as before", async ({ page }) => {
  rmSync(conf());
  await chooseTablet(page);
  await pairAnother(page, "alta-setup");
  await answerRest(page);
});

test("the drawer: Google already connected, with no question before it, is shown first, then another one is connected", async ({ page }) => {
  spawnSync("node", ["tests/fakes/bin/alta-google", "connect", "--email", "old@example.invalid"], { env: { ...process.env, ALTA_USER_HOME: home } });
  parts();
  await page.goto(`${base}/?t=${token}#charts/google/add`);
  await expect(title(page)).toHaveText("Ready to install", { timeout: 30_000 });
  await expect(part(page, "asked")).toContainText("Google");
  await part(page, "install").click();
  await expect(title(page)).toHaveText("Google is already connected", { timeout: 30_000 });
  await expect(part(page, "lead")).toHaveText("Account: old@example.invalid");
  await part(page, "other").click();
  await expect(title(page)).toHaveText("Connect the Google account");
  await setup(page).getByRole("textbox").fill("new@example.com");
  await part(page, "signin-play").locator('[data-part="action"]').click();
  await expect.poll(() => readFileSync(join(home, ".fake-google.json"), "utf8"), { timeout: 30_000 }).toContain("new@example.com");
  await expect(title(page)).toHaveText(/Installing/, { timeout: 30_000 });
  await expect(part(page, "keep")).toHaveCount(0);
});

test("the list of steps: the account is shown there too, kept, or changed", async ({ page }) => {
  test.setTimeout(60_000);
  const post = (path: string, body: unknown) => fetch(`${base}${path}`, { method: "POST", headers: { "X-Alta-Token": token, Origin: base, "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(r => r.status);
  parts();
  expect(await post("/api/charts/consent", { id: "remarkable" })).toBe(200);
  await page.goto(`${base}/?t=${token}#setup/remarkable`);
  const step = page.locator('alta-journey > [data-part="list"] > [data-step="signin-remarkable"]'), held = page.locator('alta-journey [data-part="held"]');
  await expect(held.locator('[data-part="held-title"]')).toHaveText("reMarkable is already connected", { timeout: 30_000 });
  await expect(held.locator('[data-part="held-account"]')).toHaveText("Account: old@example.invalid");
  await expect(step).toHaveAttribute("data-state", "current");
  await held.locator('[data-part="held-keep"]').click();
  await expect(step).toHaveAttribute("data-state", "done", { timeout: 15_000 });
  await expect(held).toHaveCount(0);

  // Opened again before the end: shown again, and changed this time.
  await page.reload();
  await held.locator('[data-part="held-other"]').click({ timeout: 30_000 });
  await page.locator("alta-journey alta-signin").getByRole("button", { name: "Sign in", exact: true }).click();
  await pairAnother(page, "alta-journey");
  await expect(step).toHaveAttribute("data-state", "done", { timeout: 30_000 });
  expect(readFileSync(conf(), "utf8")).toContain("abcdefgh@example.invalid");
});

test("the list of steps: a tablet paired before its program is there is shown once the program is installed", async ({ page }) => {
  test.setTimeout(60_000);
  const post = (path: string, body: unknown) => fetch(`${base}${path}`, { method: "POST", headers: { "X-Alta-Token": token, Origin: base, "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(r => r.status);
  parts();
  const program = join(home, "bin", "rmapi"), kept = readlinkSync(program);
  rmSync(program);
  // The maker's download, answered here: its program is there when the run ends.
  await page.route("**/api/runs/plan", r => (r.request().postDataJSON().executor === "pkg.install"
    ? r.fulfill({ json: { planId: "install-rmapi", executor: "pkg.install", card: { summary: "Install rmapi" } } }) : r.continue()));
  await page.route("**/api/runs/run", r => {
    if (r.request().postDataJSON().planId !== "install-rmapi") return r.continue();
    symlinkSync(kept, program);
    return r.fulfill({ json: { id: "install-rmapi", executor: "pkg.install", state: "ok", result: { ok: true } } });
  });
  expect(await post("/api/charts/consent", { id: "remarkable" })).toBe(200);
  await page.goto(`${base}/?t=${token}#setup/remarkable`);
  const list = page.locator("alta-journey"), held = list.locator('[data-part="held"]');
  await list.locator('[data-part="install-first"]').click({ timeout: 30_000 });
  await list.getByRole("button", { name: "Install", exact: true }).click();
  await expect(held.locator('[data-part="held-title"]')).toHaveText("reMarkable is already connected", { timeout: 30_000 });
  await expect(held.locator('[data-part="held-account"]')).toHaveText("Account: old@example.invalid");
  await expect(list.locator("alta-signin")).toHaveCount(0);
  await held.locator('[data-part="held-keep"]').click();
  await expect(list.locator('[data-part="list"] > [data-step="signin-remarkable"]')).toHaveAttribute("data-state", "done", { timeout: 15_000 });
});

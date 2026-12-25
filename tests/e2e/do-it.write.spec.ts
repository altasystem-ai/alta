// "Do it", played as a player does on the write server (capabilities on, fake programs, the test bench quests of
// tests/fixtures/do-it/lab.quests.json added by playwright.config.ts, one step each): the step in the quest panel
// (<alta-quest-rail>), the form of every input kind with its problems said in words, the plan card, the run followed
// live, Stop, Undo, "Install it first", the proof that ticks the step by itself, the one click of an executor that
// changes nothing, a step only the player can do, and a secret field whose value goes with the agreement to the
// program's standard input only.
import type { Page, Request } from "@playwright/test";
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { api, expect, openGame, openInRail, railNow, readCalls, resetSave, stepState, test, W } from "./fixtures";

// A request still answered through a route when a test ends is no failure of the file.
test.afterEach(({ page }) => page.unrouteAll({ behavior: "ignoreErrors" }));

/** A refused request (400) is a console error of the browser: expected where a test provokes one. */
const HOME = process.env.ALTA_E2E_WRITE_HOME!;
const real = (errors: string[]) => errors.filter(e => !/Failed to load resource: the server responded with a status of 400/.test(e));

/** The test bench quest of one step, opened in the quest panel: its step is the step to do now. */
async function open(page: Page, request: any, step: string, lang: "en" | "fr" = "en") {
  await resetSave(request, "write");
  await api(request, "write", "POST", "/api/save", { v: 2, lang, introSeen: true, onb: { at: "done", done: true } });
  const errors = await openGame(page, "write");
  await openInRail(page, `core.lab-${step}`);
  await expect(railNow(page)).toHaveAttribute("data-step", step);
  return errors;
}
/** The fake OpenClaw of the write server forgets the Telegram bot again (its config and its secret store). */
function forgetTelegram(home = HOME) {
  const cfg = join(home, ".fake-openclaw-config.json"), sec = join(home, ".fake-openclaw-secrets.json");
  if (existsSync(cfg)) writeFileSync(cfg, JSON.stringify({ ...JSON.parse(readFileSync(cfg, "utf8")), "channels.telegram.botToken": null, "channels.telegram.enabled": null }));
  if (existsSync(sec)) { const s = JSON.parse(readFileSync(sec, "utf8")); delete s.TELEGRAM_BOT_TOKEN; writeFileSync(sec, JSON.stringify(s)); }
  const ch = join(home, ".fake-openclaw-channels.json");
  if (existsSync(ch)) { const s = JSON.parse(readFileSync(ch, "utf8")); delete s.telegram; writeFileSync(ch, JSON.stringify(s)); }
}
/** The Ollama a memory installed by an earlier file left in this home (tests/fakes/lib/memory.mjs): out of the way here, where Ollama is what is installed. */
const OLLAMA = join(HOME, ".local/bin/ollama"), ASIDE = `${OLLAMA}.aside`;
const field = (page: Page, id: string) => cur(page).locator('[data-part="field"]').filter({ has: page.locator(`[id$="-${id}"], [aria-labelledby$="-${id}-l"]`) });
const plan = (page: Page) => cur(page).locator('alta-plan-card[data-part="plan"]');
const agree = (page: Page) => plan(page).locator('alta-agreement [data-part="action"]');
const progress = (page: Page) => cur(page).locator('alta-run-progress[data-part="progress"]');
/** The lab quest's one step, in the quest panel (the step to do now, then done). */
const cur = (page: Page) => page.locator('#rail [data-part="step"]').first();
/** A choice of the form settles after a short pause (the group's own "pick"). */
const settle = (page: Page) => page.waitForTimeout(400);

test.describe.configure({ mode: "serial" });
test.beforeAll(() => { if (existsSync(OLLAMA)) renameSync(OLLAMA, ASIDE); });
test.afterAll(() => { if (existsSync(ASIDE)) renameSync(ASIDE, OLLAMA); });

test("a form of every kind: problems in words, the card, the run live, then the proof ticks the step by itself", async ({ page, request }) => {
  test.setTimeout(60_000);
  const errors = await open(page, request, "set-up");
  // One field per kind, prefilled from its default; nothing planned before the form is right.
  await expect(field(page, "name").locator("input")).toHaveAttribute("type", "text");
  await expect(field(page, "email").locator("input")).toHaveAttribute("type", "email");
  await expect(field(page, "folder").locator("input")).toHaveValue("~/Documents");
  await expect(field(page, "count").locator("input")).toHaveValue("2");
  await expect(field(page, "start").locator("input[role=switch]")).not.toBeChecked();
  await expect(field(page, "pkg").locator("[role=radio]")).toHaveCount(2);
  // Before the plan: nothing planned, and the step's one button (the agreement's) keeps its name; what to fill is its description.
  await expect(plan(page)).toHaveAttribute("data-state", "idle");
  await expect(agree(page)).toHaveAttribute("aria-description", "Fill in the fields first");

  // One button only, the agreement's: the form has none; Enter in a field sends it.
  await expect(cur(page).locator('[data-part="values"] [data-part="submit"]')).toHaveCount(0);
  await expect(cur(page).locator('button[data-part="action"]')).toHaveCount(1);
  const submit = { click: () => field(page, "name").locator("input").press("Enter") };
  await submit.click();
  await expect(field(page, "name").locator('[data-part="error"]')).toHaveText("This is required.");
  await expect(field(page, "email").locator('[data-part="error"]')).toHaveText("This is required.");
  await expect(field(page, "pkg").locator('[data-part="error"]')).toHaveText("This is required.");
  await expect(field(page, "name").locator("input")).toBeFocused();

  await field(page, "name").locator("input").fill("Nova!");
  await field(page, "email").locator("input").fill("nova-at-example");
  await field(page, "folder").locator("input").fill("/etc");
  await field(page, "count").locator("input").fill("9");
  await submit.click();
  await expect(field(page, "name").locator('[data-part="error"]')).not.toHaveText("");
  await expect(field(page, "email").locator('[data-part="error"]')).not.toHaveText("");
  await expect(field(page, "folder").locator('[data-part="error"]')).not.toHaveText("");
  await expect(field(page, "count").locator('[data-part="error"]')).toContainText("5");
  // A value is never repeated in a problem.
  expect((await cur(page).locator('[data-part="error"]').allInnerTexts()).join(" ")).not.toContain("nova-at-example");
  await expect(plan(page)).toHaveAttribute("data-state", "idle");
  // The one button, pressed while a field is wrong: the problems again, the focus on the first.
  await agree(page).click({ force: true });
  await expect(field(page, "name").locator("input")).toBeFocused();

  await field(page, "name").locator("input").fill("Nova");
  await field(page, "email").locator("input").fill("nova@example.com");
  await field(page, "folder").locator("input").fill("~/Documents/nova");
  await field(page, "count").locator("input").fill("3");
  await field(page, "start").locator("input").check();
  await field(page, "pkg").locator('[data-choice="ollama"]').click();
  await expect(field(page, "pkg").locator('[data-choice="ollama"]')).toHaveAttribute("aria-checked", "true");
  await settle(page);
  // Right values: the plan comes by itself, a moment after the last change.

  // The card: what will happen, what it changes, how to go back, the exact command under Details.
  const card = plan(page);
  await expect(card).toHaveAttribute("data-state", "planned");
  await expect(card.locator('[data-part="title"]')).toHaveText("Install Ollama");
  await expect(card.locator('[data-part="row"]')).toHaveCount(1);
  await expect(card.locator('[data-part="row"]')).toContainText("runs models on this machine");
  await expect(card.locator('[data-part="details"]')).toBeHidden();
  await card.locator('[data-part="details-toggle"]').click();
  await expect(card.locator('[data-part="command"]')).toHaveText("brew install --formula ollama");
  await expect(card.locator('[data-part="undo"]')).toContainText("brew uninstall --formula ollama");
  // A change after the card: the card is made again by itself, before the player can agree to it.
  await field(page, "count").locator("input").fill("4");
  await expect(card).toHaveAttribute("data-state", "stale");
  await expect(card).toHaveAttribute("data-state", "planned");
  await expect(agree(page)).toHaveText("Install");

  await agree(page).click();
  // Live: a bar, the activity in words, Stop, the raw log folded.
  const live = progress(page);
  await expect(live.locator('[data-part="bar"][role=progressbar]')).toBeVisible();
  await expect(live.locator('[data-part="stop"]')).toBeVisible();
  await expect(live.locator('[data-part="line"]')).not.toHaveText("");
  await expect(live.locator('[data-part="log"]')).toBeHidden();
  // Done: the step checks its proof by itself (bin ollama) and ticks.
  await expect.poll(() => stepState(page, "set-up"), { timeout: 20_000 }).toBe("done");
  await expect(page.locator('#rail [data-part="step"][data-step="set-up"]')).toHaveAttribute("data-state", "done");

  // The values with `saves` are kept as answers; the argument went to Homebrew from the table only.
  const answers = await W(page, "w.save.answers");
  expect(answers).toMatchObject({ "answers.lab.name": "Nova", "answers.lab.email": "nova@example.com", "answers.lab.folder": "~/Documents/nova", "answers.lab.count": "4", "answers.lab.start": "true" });
  expect(readCalls().some(c => c.bin === "brew" && c.argv.join(" ") === "install --formula ollama")).toBe(true);
  expect(real(errors)).toEqual([]);
});

test("Install it first: the missing program's own card, then the step's card again, then the proof", async ({ page, request }) => {
  test.setTimeout(60_000);
  const errors = await open(page, request, "codex");
  const card = plan(page);
  await expect(card).toHaveAttribute("data-state", "missing");
  await expect(card.locator('[data-part="missing"]')).toContainText("codex is not installed");
  await expect(agree(page)).toHaveCount(0);
  await card.locator('[data-part="install-first"]').click();

  await expect(card.locator('[data-part="title"]')).toHaveText("Install Codex");
  await expect(agree(page)).toHaveText("Install");
  await cur(page).screenshot({ path: "test-results/install-first-card.png" });
  await agree(page).click();
  // Back to the sign-in's own card, planned again now that Codex is there.
  await expect(card.locator('[data-part="note"]')).toHaveText("Installed. Here is the rest:", { timeout: 15_000 });
  await expect(card.locator('[data-part="title"]')).toHaveText("Sign in to ChatGPT");
  await expect(card.locator('[data-part="missing"]')).toHaveCount(0);
  await agree(page).click();
  // Codex signs in by a device code: its link and its code show in the page, the step ticks by itself.
  await expect(progress(page).locator('[data-part="live"] [data-part="code"]')).toHaveText("ABCD-12345");
  await expect(progress(page).locator('[data-part="live"] [data-part="link"]')).toHaveAttribute("href", "https://auth.openai.com/codex/device");
  await expect.poll(() => stepState(page, "codex"), { timeout: 20_000 }).toBe("done");

  const calls = readCalls();
  expect(calls.some(c => c.bin === "curl" && c.argv.at(-1) === "https://chatgpt.com/codex/install.sh")).toBe(true);
  expect(calls.some(c => c.bin === "codex" && c.argv.join(" ") === "login --device-auth")).toBe(true);
  expect(real(errors)).toEqual([]);
});

test("Stop ends the run, said plainly; the step does not tick", async ({ page, request }) => {
  const errors = await open(page, request, "slow");
  await agree(page).click();
  // Homebrew has started (its first line is in the log), then the player stops it.
  await progress(page).locator('[data-part="log-toggle"]').click();
  await expect(progress(page).locator('[data-part="log"]')).toContainText("Fetching downloads for: ffmpeg");
  await progress(page).locator('[data-part="stop"]').click();
  await expect(progress(page)).toHaveAttribute("data-state", "cancelled", { timeout: 10_000 });
  await expect(progress(page).locator('[data-part="line"]')).not.toHaveText("");
  await expect(progress(page).locator('[data-part="retry"]')).toBeVisible();
  expect(await stepState(page, "slow")).not.toBe("done");
  expect(readCalls().some(c => c.bin === "brew" && c.argv.join(" ") === "install --formula ffmpeg")).toBe(true);
  expect(real(errors)).toEqual([]);
});

test("A failure says why in the program's own words: too little disk for the base, the installer's FAIL line", async ({ page, request }) => {
  writeFileSync(join(HOME, ".fake-install-alta-os-disk"), "");
  try {
    const errors = await open(page, request, "base");
    await expect(agree(page)).toBeEnabled({ timeout: 15_000 });
    await agree(page).click();
    const fail = progress(page).locator('[data-part="fail"]');
    await expect(fail.locator('[data-part="fail-line"]')).toHaveText(["Only 17 GB free on the disk, 20 GB needed. Free some space, then run this command again."], { timeout: 40_000 });
    await expect(fail).not.toContainText("\u001b");
    await expect(progress(page).locator('[data-part="retry"]')).toBeVisible();
    expect(real(errors)).toEqual([]);
  } finally { rmSync(join(HOME, ".fake-install-alta-os-disk"), { force: true }); }
});

test("macOS's password dialog: a banner says it waits in its own window, then goes", async ({ page, request }) => {
  // The fake dialog (tests/fakes/bin/osascript, run by the real server/exec/askpass.sh) takes 6 s, like a player typing.
  writeFileSync(join(HOME, ".fake-osascript.json"), JSON.stringify({ delayMs: 6000 }));
  try {
    const errors = await open(page, request, "base");
    await expect(page.locator("#sysWait")).toHaveCount(0);
    await expect(agree(page)).toBeEnabled({ timeout: 15_000 });
    await agree(page).click();
    const banner = page.locator("#sysWait");
    await expect(banner).toBeVisible({ timeout: 10_000 });
    await expect(banner).toContainText("macOS is asking for your Mac password in its own window. Type it there: the game never sees it.");
    // In a browser (no Mac app to step aside), it says where to look instead of a button.
    await expect(banner).toContainText("look for the window named Alta");
    await expect(banner.locator(".sysWaitShow")).toHaveCount(0);
    const w = await api(request, "write", "GET", "/api/runs/waiting");
    expect(w.body).toMatchObject({ waiting: { what: "password", executor: "setup.base" }, app: false });
    expect((await api(request, "write", "POST", "/api/runs/waiting/show", {})).body).toEqual({ shown: false });
    await page.screenshot({ path: "test-results/sysdialog-banner.png" });
    // The dialog answered: the banner goes, the install goes on.
    await expect(banner).toHaveCount(0, { timeout: 15_000 });
    expect((await api(request, "write", "GET", "/api/runs/waiting")).body.waiting).toBeNull();
    const dlg = readCalls().filter(c => c.bin === "osascript").at(-1) as any;
    expect(dlg).toMatchObject({ marked: true, dialog: true, cancel: false });
    expect(JSON.stringify(readCalls())).not.toContain("fake-mac-password");
    expect(real(errors)).toEqual([]);
  } finally { rmSync(join(HOME, ".fake-osascript.json"), { force: true }); }
});

test("in the Mac app the banner has 'Show that window', which asks the app to step aside (in French)", async ({ page, request }) => {
  // The app is the server's parent only in the built app: its answer is shaped here as the server gives it there.
  let waits = true, shown = 0;
  await page.route("**/api/runs/waiting", route => route.fulfill({ json: { waiting: waits ? { what: "password", executor: "setup.base", since: "2026-12-05T10:00:00Z" } : null, app: true } }));
  await page.route("**/api/runs/waiting/show", route => { shown++; return route.fulfill({ json: { shown: true } }); });
  const errors = await open(page, request, "base", "fr");
  const banner = page.locator("#sysWait");
  await expect(banner).toContainText("macOS te demande le mot de passe de ton Mac dans sa propre fenêtre. Tape-le là : le jeu ne le voit jamais.", { timeout: 10_000 });
  await expect(banner).not.toContainText("Commande-Tab");
  await page.screenshot({ path: "test-results/sysdialog-banner-app.png" });
  await banner.locator(".sysWaitShow").click();
  await expect.poll(() => shown).toBe(1);
  await expect(banner.locator(".sysWaitShow")).toBeEnabled();
  waits = false;
  await expect(banner).toHaveCount(0, { timeout: 10_000 });
  expect(real(errors)).toEqual([]);
});

test("the base install fails after the run answered: the failure, in the installer's own words", async ({ page, request }) => {
  test.setTimeout(60_000);
  const conf = join(HOME, ".fake-install-alta-os.json");
  writeFileSync(conf, JSON.stringify({ delayMs: 4000, fail: "late" }));
  try {
    await page.setViewportSize({ width: 1400, height: 840 });
    const errors = await open(page, request, "base");
    await expect(agree(page)).toBeEnabled({ timeout: 15_000 });
    await agree(page).click();
    // The run answered, the install goes on in the background (a job): said so.
    await expect(progress(page)).toHaveAttribute("data-job", "", { timeout: 20_000 });
    const fail = progress(page).locator('[data-part="fail"]');
    await expect(fail).toContainText("Homebrew could not install node", { timeout: 20_000 });
    await expect(progress(page).locator('[data-part="retry"]')).toBeVisible();
    await page.screenshot({ path: "test-results/base-install-failed.png" });
    expect(real(errors)).toEqual([]);
  } finally { rmSync(conf, { force: true }); }
});

test("the base install goes on in the background: no button while it runs, green as soon as it ends", async ({ page, request }) => {
  test.setTimeout(90_000);
  const proof = join(HOME, ".fake-brew", "bin", "alta-lab-base"), conf = join(HOME, ".fake-install-alta-os.json");
  // Run after the failure above: once found, the server keeps the proof's path (lib/bins.mjs).
  rmSync(proof, { force: true });
  // The fake install answers the run, then goes on 15 s and only then puts the step's proof in place.
  writeFileSync(conf, JSON.stringify({ delayMs: 15000, proof: "alta-lab-base" }));
  try {
    await page.setViewportSize({ width: 1400, height: 840 });
    const errors = await open(page, request, "base");
    await expect(agree(page)).toBeEnabled({ timeout: 15_000 });
    await agree(page).click();
    await expect(progress(page)).toHaveAttribute("data-job", "", { timeout: 20_000 });
    // Never a silent wait: the phase going, that it goes on in the background, and how long it has been going.
    await expect(progress(page).locator('[data-part="line"]')).toHaveText(/^[^.]+\. It goes on in the background\. You can keep going: this checks itself when it ends\.$/);
    await expect(progress(page).locator('[data-part="elapsed"]')).toHaveText(/\d+ s$/);
    // While it runs: no "do it again", no retry, no undo; Stop only.
    await expect(cur(page).locator('[data-part="retry"]:visible, [data-part="undo"]:visible')).toHaveCount(0);
    expect(existsSync(proof)).toBe(false);
    await page.screenshot({ path: "test-results/base-install-running.png" });
    // It ends: the step checks itself at once and goes green.
    await expect.poll(() => stepState(page, "base"), { timeout: 30_000 }).toBe("done");
    expect(real(errors)).toEqual([]);
  } finally { rmSync(conf, { force: true }); }
});

test("Undo, when the game can: the button after the run, then it is back as it was", async ({ page, request }) => {
  // No executor of this build undoes by itself yet (openclaw.config-set comes later): the engine's answer is shaped
  // here as it gives it for an executor with undo "auto", and the proof is held back so the card stays.
  await page.route("**/api/game*", async route => {
    const res = await route.fetch(); const body = await res.json();
    for (const k of Object.keys(body.checks ?? {})) if (k.includes("ffmpeg")) body.checks[k] = { status: "fail", detail: "held back by the test" };
    await route.fulfill({ response: res, json: body });
  });
  let undoAsked = 0;
  await page.route("**/api/runs/undo", async route => { undoAsked++; await route.fulfill({ json: { id: "undo-run", executor: "pkg.install", state: "running", log: [] } }); });
  await page.route("**/api/runs/*", async route => {
    const url = route.request().url();
    if (url.endsWith("/undo-run")) return route.fulfill({ json: { id: "undo-run", executor: "pkg.install", state: "ok", log: [{ at: "", msg: "put back" }], result: { ok: true }, undoOf: "x" } });
    if (route.request().method() !== "GET" || /\/api\/runs\/(plan|run|undo|cancel|direct|waiting)$/.test(url)) return route.fallback();
    const res = await route.fetch(); const body = await res.json();
    if (body.state === "ok") body.undo = { how: "auto", available: true };
    await route.fulfill({ response: res, json: body });
  });
  const errors = await open(page, request, "slow");
  await agree(page).click();
  const undo = progress(page).locator('[data-part="undo"]');
  await expect(undo).toBeVisible({ timeout: 15_000 });
  await undo.click();
  await expect(progress(page)).toHaveAttribute("data-state", "undone", { timeout: 10_000 });
  await expect(undo).toHaveCount(0);
  expect(undoAsked).toBe(1);
  expect(real(errors)).toEqual([]);
});

test("a step only the player can do: with a proof no 'I did it' (one click opens the setting); without one, 'I did it'", async ({ page, request }) => {
  const errors = await open(page, request, "allow-mic");
  const mic = cur(page);
  await expect(mic.locator('[data-part="tick"], [data-part="declare"]')).toHaveCount(0);
  await expect(mic.locator('[data-part="wait"]')).toContainText("I see it by myself");
  await expect(mic.locator('[data-part="one-click"]')).toHaveText("Open the setting");
  await mic.locator('[data-part="one-click"]').click();
  await expect(mic.locator('[data-part="said"]')).toHaveText("Opened Privacy & Security › Speech Recognition");
  // No card: an executor that changes nothing is one click.
  await expect(mic.locator("alta-plan-card")).toHaveCount(0);
  expect(readCalls().some(c => c.bin === "open" && c.argv.join(" ") === "x-apple.systempreferences:com.apple.preference.security?Privacy_SpeechRecognition")).toBe(true);

  await page.keyboard.press("Escape");
  await openInRail(page, "core.lab-say-hello");
  const hello = cur(page);
  await expect(hello.locator('[data-part="tick"]')).toHaveText("I did it");
  await hello.locator('[data-part="tick"]').click();
  await expect.poll(() => stepState(page, "say-hello")).toBe("declared");
  expect(real(errors)).toEqual([]);
});

test("a secret: a password field, sent once with the agreement, to the program's standard input only; the step proves itself (in French)", async ({ page, request }) => {
  test.setTimeout(60_000);
  const bodies: { url: string; body: string }[] = [];
  const answers: Promise<string>[] = [];
  page.on("request", (r: Request) => { if (r.url().includes("/api/")) bodies.push({ url: r.url(), body: r.postData() ?? "" }); });
  page.on("response", r => { if (r.url().includes("/api/")) answers.push(r.text().catch(() => "")); });
  const errors = await open(page, request, "token", "fr");
  // The secret field (<alta-secret-field>: a password input in a closed root, tested in tests/ui/secret.spec.ts):
  // the page cannot read it; it starts empty.
  const secret = cur(page).locator("alta-secret-field");
  await expect(secret).toHaveAttribute("data-state", "empty");
  expect(await page.locator('#rail input[type="password"]').count()).toBe(0);
  // The card is planned without it: a secret never goes in a plan. The agreement waits for it.
  await expect(plan(page)).toContainText("Brancher le bot Telegram");
  await expect(agree(page)).toHaveAttribute("aria-disabled", "true");
  const value = "123456789:S3CR3T-e2e-never-kept_0123456789abcdef";
  const n = readCalls().length;
  await secret.click();
  await page.keyboard.type(value);
  await expect(secret).toHaveAttribute("data-state", "filled");
  await expect(agree(page)).not.toHaveAttribute("aria-disabled", "true");
  await agree(page).click();
  // The token reached the fake openclaw on its standard input, never in an argv; the step proves itself.
  await expect.poll(() => readCalls().slice(n).find(c => c.argv[0] === "secrets")?.stdinBytes, { timeout: 10_000 }).toBe(value.length);
  await expect.poll(() => stepState(page, "token"), { timeout: 20_000 }).toBe("done");
  expect(JSON.stringify(readCalls())).not.toContain("S3CR3T");
  // Sent once, in the body of the agreement only; never in a plan, a URL, an answer of the server, the page or the save.
  const withIt = bodies.filter(b => b.body.includes(value) || b.url.includes(value));
  expect(withIt.map(b => new URL(b.url).pathname)).toEqual(["/api/runs/run"]);
  expect(JSON.parse(withIt[0].body).secrets).toEqual({ token: value });
  expect((await Promise.all(answers)).some(t => t.includes("S3CR3T"))).toBe(false);
  expect(await page.content()).not.toContain("S3CR3T");
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }))).not.toContain("S3CR3T");
  expect(JSON.stringify((await api(request, "write", "GET", "/api/save")).body)).not.toContain("S3CR3T");
  expect(real(errors)).toEqual([]);
  forgetTelegram();
  await resetSave(request, "write");
});

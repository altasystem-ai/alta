// The first launch on a blank machine, played in the guide as the owner would on the write server (capabilities on,
// fake programs in a temporary home): the machine, OpenClaw, the mind and its sign-in, the name, then the home (memory,
// team, map, modules), in the quest panel. Every step shows its plan card and the agreement, then proves itself: the
// player never ticks anything. Then the first quests after the prologue (voice, mail, Telegram) reach their cards and
// prove themselves with the fakes. Screenshots go to test-results/ (and to $WORLD_E2E_SHOTS when set).
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Locator, Page } from "@playwright/test";
import { answerChart, api, expect, forgetRelease, freshChecks, nowStep, openGame, openInRail, proven, railStep, readCalls, resetSave, showRun, stepState, test, pick } from "./fixtures";

const HOME = process.env.WORLD_E2E_WRITE_HOME!;
const SHOTS = process.env.WORLD_E2E_SHOTS;
async function shot(page: Page, name: string) {
  await page.screenshot({ path: `test-results/${name}.png` });
  if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${name}.png`) }); }
}

/** A blank machine for the fakes: no part applied, no sign-in, no name, no channel, no Google account, no release of
 * alta-os (no consent, no answer). */
function blankMachine() {
  rmSync(join(HOME, ".local/state/alta/steps"), { recursive: true, force: true });
  forgetRelease();
  for (const f of [".fake-alta.json", ".fake-openclaw-agents.json", ".fake-claude-login", ".fake-openclaw-models.json", ".fake-openclaw-config.json",
    ".fake-openclaw-channels.json", ".fake-openclaw-pairing.json", ".fake-openclaw-permissions.json", ".fake-openclaw-secrets.json"]) rmSync(join(HOME, f), { force: true });
}

/** A step of the quest panel, once it is the step to do now. */
const now = nowStep;
/** The step's form (`fill`, then sent), its plan card, the agreement, `then`; then the step proves itself. */
async function doIt(page: Page, id: string, fill?: (step: Locator) => Promise<void>, shotName?: string, then?: (step: Locator) => Promise<void>) {
  const s = now(page, id);
  await expect(s, id).toBeVisible({ timeout: 20_000 });
  await expect(s.locator('[data-part="game-body"]'), `${id}: no "I did it"`).toHaveCount(0);
  if (fill) await fill(s); // the plan comes by itself once the fields are right
  const card = s.locator("alta-plan-card").first();
  if (!then) await expect(card, id).toHaveAttribute("data-state", "planned", { timeout: 15_000 });
  if (shotName) await shot(page, shotName);
  await s.locator('alta-agreement [data-part="action"]').first().click();
  if (then) await then(s);
  await proven(page, id, 40_000);
}
/** A value step of the chart: typed, sent with Enter, kept in the release; the step proves itself. */
async function answer(page: Page, id: string, text: string, shotName?: string) {
  const s = now(page, id);
  await expect(s, id).toBeVisible({ timeout: 20_000 });
  await s.locator("input").first().fill(text);
  if (shotName) await shot(page, shotName);
  await s.locator("input").first().press("Enter");
  await proven(page, id, 20_000);
}
/** The release of alta-os on the write server (its answers), or null. */
const release = () => { try { return JSON.parse(readFileSync(join(HOME, ".local/state/alta/charts/alta-os/release.json"), "utf8")); } catch { return null; } };
/** A field of the step's form, by its input's id. */
const field = (s: Locator, id: string) => s.locator(`[data-part="values"] [data-part="field"]:has([id$="-${id}"])`);

/** The fake engine's switches, read at each call (tests/fakes/bin/alta-step): slower lines, a part that fails. */
const engineSwitch = (o: { lineMs?: number; fail?: string; map?: string } | null) => {
  const f = join(HOME, ".fake-alta-step.json");
  if (o) writeFileSync(f, JSON.stringify(o)); else rmSync(f, { force: true });
};

/** Continue to the next beat (the first click may only finish the narrator's line). */
async function next(page: Page) {
  const at = await page.locator("#gStep").textContent();
  const go = page.locator("#gBtns .btn.primary");
  await expect(go).toBeEnabled({ timeout: 20_000 });
  for (let i = 0; i < 12 && (await page.locator("#gStep").textContent()) === at; i++) {
    // The quest's closing scene may play first: skip it, read its recap, go on.
    if (await page.locator("#cut").isVisible()) {
      if (await page.locator("#cutSkip").isVisible()) await page.locator("#cutSkip").click({ timeout: 1500 }).catch(() => {});
      const recap = page.locator(".cutRecap button.primary");
      if (await recap.isVisible()) await recap.click({ timeout: 1500 }).catch(() => {});
    } else if (await go.count() && await go.isEnabled()) await go.click({ timeout: 1500 }).catch(() => {});
    await page.waitForTimeout(400);
  }
  await expect(page.locator("#gStep")).not.toHaveText(at ?? "");
}

test.describe.configure({ mode: "serial" });

test("a blank machine, played in the guide: machine, OpenClaw, mind, sign-in, name, memory, team, map, modules", async ({ page, request }) => {
  test.setTimeout(240_000);
  blankMachine();
  await resetSave(request, "write");
  const before = readCalls().length;
  await api(request, "write", "POST", "/api/save", { v: 2, lang: "en", introSeen: true, onb: { at: "wake" }, seen: { "trailer:space": true } });
  await freshChecks(request); // the machine as it is now, not the checks of the spec before
  const errors = await openGame(page, "write", "nointro&guide");

  // The film was seen; the consent of alta-os is the first thing to do: one yes for what the chart asks for.
  await proven(page, "film", 20_000);
  await expect(now(page, "consent")).toBeVisible({ timeout: 20_000 });
  await now(page, "consent").locator('[data-part="action"]').click();
  // The base of the Mac is there (the fakes have Python): the machine is the next thing to do.
  await proven(page, "part-base", 20_000);
  // The machine, slowly: its card lists what it installs; the run is one bar that says the run's line in words,
  // patched in place at each poll (the same nodes), its raw log folded.
  engineSwitch({ lineMs: 400 });
  const machine = now(page, "part-machine");
  await expect(machine).toBeVisible({ timeout: 20_000 });
  const mcard = machine.locator("alta-plan-card");
  await expect(mcard.locator('[data-part="row"]')).toHaveCount(5, { timeout: 15_000 });
  await expect(mcard.locator('[data-part="row"]').first()).toContainText("Command line tools");
  // How long it takes is on the card itself (its brief line, beside the action).
  await expect(mcard).toContainText("5 to 15 min");
  // The part's verb.
  await expect(machine.locator('alta-agreement [data-part="action"]')).toHaveText("Install");
  await shot(page, "guide-1-machine-card");
  await machine.locator('alta-agreement [data-part="action"]').click();
  // The panel closes while it runs (a chip keeps it in sight): the chip opens it again.
  await showRun(page);
  const progress = machine.locator("alta-run-progress");
  const bar = progress.locator('[data-part="bar"]');
  await expect(bar).toHaveAttribute("aria-valuetext", /\S/, { timeout: 10_000 });
  await progress.evaluate(n => { (n as any).__kept = 1; (n.querySelector('[data-part="bar"]') as any).__kept = 1; });
  const first = await bar.getAttribute("aria-valuetext");
  // Polls later the line moved on: the same nodes, the log still folded.
  await expect(bar).not.toHaveAttribute("aria-valuetext", first ?? "", { timeout: 10_000 });
  expect(await progress.evaluate(n => [(n as any).__kept, (n.querySelector('[data-part="bar"]') as any).__kept, n.isConnected])).toEqual([1, 1, true]);
  await expect(progress.locator('[data-part="log-toggle"]')).toHaveAttribute("aria-expanded", "false");
  expect(await bar.getAttribute("aria-valuetext")).not.toMatch(/^(OK|DIFF|WARN|FAIL)\s/);
  await proven(page, "part-machine", 40_000);
  engineSwitch(null);
  // The mind first, right after the machine: the Daemon has no name yet.
  const mind = now(page, "need-mind");
  await expect(mind).toBeVisible();
  await expect(page.locator("#gWho")).toHaveText("The Daemon");
  await shot(page, "guide-2-mind-choice");
  await pick(mind, "claude");
  // The sign-in in the player's own browser: the page shows Claude's link, the player pastes back its code.
  await doIt(page, "signin-need-claude", undefined, undefined, async s => {
    const signin = s.locator("alta-signin");
    await expect(signin.locator('[data-part="link"]')).toBeVisible({ timeout: 15_000 });
    await signin.locator('alta-secret-field[data-part="code-field"]').click();
    await page.keyboard.type("good-code#fake-state");
    await signin.locator('[data-part="submit"]').click();
  });
  await doIt(page, "part-bind-need-mind");
  await doIt(page, "part-mind", undefined, "guide-3-mind-card");
  // Then, able to think, it asks for its name: a value of the chart, kept in its release; then the main agent takes it.
  const name = now(page, "value-name");
  await expect(name).toBeVisible({ timeout: 20_000 });
  await answer(page, "value-name", "Nova", "guide-4-name-card");
  await doIt(page, "part-main");
  // The narrator is its name from now on. The name went to OpenClaw's config (not IDENTITY.md, which the fakes do not
  // make), and the identity check sees it there.
  await expect(page.locator("#gWho")).toHaveText("Nova");
  expect(existsSync(join(HOME, ".openclaw/workspace/IDENTITY.md"))).toBe(false);
  await shot(page, "guide-5-named");
  await next(page);

  // The home: one card per part, in the engine's order.
  await expect.poll(() => page.evaluate(() => (window as any).__world.rail), { timeout: 20_000 }).toBe("core.settle");
  await doIt(page, "part-memory");
  // The channel: the local inbox (the game page shows it), nothing to install.
  const channel = now(page, "need-channel");
  await expect(channel).toBeVisible({ timeout: 20_000 });
  await pick(channel, "inbox");
  // The owner's short name, a value of the chart: one kept for Alta itself is refused by its pattern, before anything
  // runs, and nothing is kept.
  const slugStep = now(page, "value-slug");
  await expect(slugStep).toBeVisible({ timeout: 20_000 });
  const slug = slugStep.locator("input").first();
  await slug.fill("alta");
  await slug.press("Enter");
  await expect(slugStep.locator('[data-part="error"]').first()).toBeVisible();
  await expect(now(page, "value-slug")).toBeVisible();
  await shot(page, "guide-6-agents-kept-name");
  await answer(page, "value-slug", "nova");
  // The team, once with a part that fails: the card says what blocked in words, not "run the command yourself".
  engineSwitch({ fail: "agents" });
  const agents = now(page, "part-agents");
  await expect(agents).toBeVisible({ timeout: 20_000 });
  await expect(agents.locator("alta-plan-card")).toHaveAttribute("data-state", "planned", { timeout: 15_000 });
  await agents.locator('alta-agreement [data-part="action"]').click();
  const aprog = agents.locator("alta-run-progress");
  await expect(aprog).toHaveAttribute("data-state", "failed", { timeout: 20_000 });
  // One sentence (the program's own words stay folded with its log), never a raw mark.
  const fail = aprog.locator('[data-part="fail"]');
  await expect(fail).toBeVisible();
  await expect(fail).not.toHaveText(/^(OK|FAIL)\s/);
  await expect(aprog.getByText("run the command yourself")).toHaveCount(0);
  // The narrator says why, in one sentence.
  await expect(page.locator("#gSay")).toHaveAttribute("data-full", /It stopped here:.*failed \(FAKE_ALTA_STEP_FAIL\)/, { timeout: 10_000 });
  await expect(aprog.locator('[data-part="retry"]')).toBeVisible();
  await shot(page, "guide-6-agents-failed");
  const failLine = await page.locator("#gSay").getAttribute("data-full");
  engineSwitch(null);
  await aprog.locator('[data-part="retry"]').click();
  // Tried again: the failure leaves the narrator's bubble.
  await expect(page.locator("#gSay")).not.toHaveAttribute("data-full", failLine ?? "");
  // The answer is kept in the release.
  expect(release()?.values?.slug).toBe("nova");
  await shot(page, "guide-6-agents-card");
  const again = agents.locator('alta-agreement [data-part="action"]');
  if (await again.isVisible().catch(() => false)) await again.click();
  await proven(page, "part-agents", 40_000);
  await doIt(page, "part-map");
  await doIt(page, "part-modules");
  // The owner's own words for the agents, values of the chart; then Ready proves itself.
  // The owner's name: the narrator asks for it in its own words, then says the name given, and the new one once it is
  // changed from the step's Change button (the release's answer, never a stale one).
  await expect(now(page, "value-display-name")).toBeVisible({ timeout: 20_000 });
  await expect(page.locator("#gSay")).toHaveAttribute("data-full", "My team writes documents for you. What name should it put on them?");
  await answer(page, "value-display-name", "Nova Owner");
  await expect(page.locator("#gSay")).toHaveAttribute("data-full", "Thank you, Nova Owner. Which language should my team speak with you?", { timeout: 10_000 });
  const rail = page.locator("#rail");
  if (await rail.getAttribute("data-view") !== "chain") await rail.locator('[data-part="all-steps"]').click();
  const shown = railStep(page, "value-display-name");
  await shown.locator('[data-part="change"]').click();
  await shown.locator("input").first().fill("Ada Owner");
  await shown.locator("input").first().press("Enter");
  await expect.poll(() => release()?.values?.["display-name"], { timeout: 10_000 }).toBe("Ada Owner");
  await expect(page.locator("#gSay")).toHaveAttribute("data-full", "Thank you, Ada Owner. Which language should my team speak with you?", { timeout: 10_000 });
  await answer(page, "value-language", "English");
  await expect(page.locator("#gSay")).toHaveAttribute("data-full", "And your time zone, Ada Owner, so your morning brief comes at the right hour.", { timeout: 10_000 });
  await answer(page, "value-timezone", "Europe/Paris");
  await expect.poll(() => page.evaluate(() => (window as any).__world.eval.views.find((v: any) => v.quest.uid === (window as any).__world.rail)?.status)).toBe("done");
  await shot(page, "guide-7-home-done");
  await next(page);
  // The tour of the team: the quest panel shows its quest.
  await expect.poll(() => page.evaluate(() => (window as any).__world.rail)).toBe("core.team");

  // What ran: the engine part by part, in order (the main agent is named by its own executor, not a part); the owner's short name went in the answers file, never in argv.
  const steps = readCalls().slice(before).filter(c => c.bin === "alta-step" && c.argv[1] === "apply").map(c => c.argv[0]);
  expect(steps).toEqual(["machine", "mind", "memory", "agents", "agents", "map", "modules"]);
  const agentsCall = readCalls().slice(before).find(c => c.bin === "alta-step" && c.argv[0] === "agents" && c.argv[1] === "apply")!;
  expect(agentsCall.argv).not.toContain("nova");
  expect(readCalls().slice(before).some(c => c.bin === "openclaw" && c.argv.join(" ") === "agents set-identity --agent main --name Nova --json")).toBe(true);
  expect(errors).toEqual([]);
});

/** Opens a quest in the quest panel (after the prologue). */
async function journal(page: Page, request: any, uid: string, save: Record<string, unknown> = {}) {
  await resetSave(request, "write");
  await api(request, "write", "POST", "/api/save", { v: 2, lang: "fr", introSeen: true, onb: { at: "done", done: true },
    // The prologue played on this machine (first test): the film seen (the mind and the owner's short name are in the
    // release of alta-os).
    seen: { "trailer:space": true }, ...save });
  await freshChecks(request); // the machine as it is now, not the checks of the spec before
  const errors = await openGame(page, "write");
  await openInRail(page, uid);
  return errors;
}
const jstep = (page: Page, id: string) => railStep(page, id);
/** The step to do now in the quest panel: its form, the agreement; then the step proves itself. */
async function jDoIt(page: Page, id: string, fill?: (s: Locator) => Promise<void>) {
  const s = now(page, id);
  await expect(s, id).toBeVisible({ timeout: 20_000 });
  if (fill) await fill(s); // the plan comes by itself once the fields are right
  await expect(s.locator("alta-plan-card").first(), id).toHaveAttribute("data-state", "planned", { timeout: 15_000 });
  await s.locator('alta-agreement [data-part="action"]').first().click();
  await expect.poll(() => stepState(page, id), { message: `${id} proves itself`, timeout: 40_000 }).toBe("done");
}

test("the voice quests: core.hear installs the chart local-transcription (consent, the model), core.voice: the settings to open, the player's own yes proves itself", async ({ page, request }) => {
  test.setTimeout(150_000);
  // The machine of the first test, before its voice: no audio models set in OpenClaw yet, no voice model.
  rmSync(join(HOME, ".fake-openclaw-config.json"), { force: true });
  const model = join(HOME, ".local/share/alta/models/whisper/ggml-large-v3-turbo-q5_0.bin");
  rmSync(model, { force: true });
  writeFileSync(join(HOME, ".fake-openclaw-permissions.json"), JSON.stringify([])); // the microphone not allowed yet
  // The system map of this machine, as the map part leaves it; the fake modules part adds its module to it.
  const map = join(HOME, ".local/share/galaxy/system-map.json");
  mkdirSync(join(HOME, ".local/share/galaxy"), { recursive: true });
  writeFileSync(map, JSON.stringify({ schema: "alta.map/1", installs: [] }) + "\n");
  engineSwitch({ map });
  const errors = await journal(page, request, "core.hear");
  // The chart's consent first (its release is written), then its first part: the voice model.
  await expect(now(page, "consent")).toBeVisible({ timeout: 20_000 });
  await now(page, "consent").locator('[data-part="action"]').click();
  await expect.poll(() => stepState(page, "consent"), { timeout: 20_000 }).toBe("done");
  const s = now(page, "part-model");
  await expect(s).toBeVisible({ timeout: 20_000 });
  await expect(s.locator("alta-plan-card").first()).toHaveAttribute("data-state", "planned", { timeout: 15_000 });
  await s.locator('alta-agreement [data-part="action"]').first().click();
  // The engine's modules part ran for this module and fetched the model; the part's proof (the module running on the
  // system map) is read by the server once the run ends: the release's condition says Ready. (This test server shows
  // the demo world, whose map the step reads: the step itself stays to prove there.)
  const cond = () => { try { return JSON.parse(readFileSync(join(HOME, ".local/state/alta/charts/local-transcription/release.json"), "utf8")).conditions?.["part-model"]?.state; } catch { return undefined; } };
  await expect.poll(cond, { message: "the part's proof passes", timeout: 40_000 }).toBe("Ready");
  expect(existsSync(model)).toBe(true);
  const calls = readCalls();
  expect(calls.some(c => c.bin === "alta-step" && c.argv.join(" ").includes("modules apply") && c.argv.join(" ").includes("local-transcription"))).toBe(true);
  await shot(page, "voice-transcription-card");
  await openInRail(page, "core.voice");
  // Only the player can say yes in macOS's window: the game opens Talk mode in one click (macOS then asks for the
  // microphone and speech recognition), then looks.
  const talk = now(page, "open-talk-mode");
  await expect(talk).toBeVisible({ timeout: 15_000 });
  await expect(talk.locator('[data-part="declare"]')).toHaveCount(0);
  await talk.locator('[data-part="one-click"]').click();
  await expect(talk.locator('[data-part="said"]')).toBeVisible();
  writeFileSync(join(HOME, ".fake-openclaw-permissions.json"), JSON.stringify(["microphone", "speechRecognition"]));
  // Proven by the permissions, never ticked by hand.
  await expect.poll(() => stepState(page, "allow-the-microphone"), { timeout: 20_000 }).toBe("done");
  await expect.poll(() => stepState(page, "open-talk-mode")).toBe("done");
  // "Say hello": the card holds a recorder; the agreement waits for a recording.
  const hello = now(page, "say-hello-to");
  await expect(hello.locator('[data-part="capture"]')).toBeVisible({ timeout: 15_000 });
  await expect(hello.locator('alta-agreement [data-part="action"]')).toBeDisabled();
  await shot(page, "voice-hello-card");
  // The voice note stays the player's word: no proof can see it yet, and nothing to run.
  await expect(jstep(page, "send-a-voice")).toHaveAttribute("data-kind", "proof");
  expect(errors).toEqual([]);
});

test("the mail quest: the Google address in the card, then the account and its scopes prove themselves", async ({ page, request }) => {
  test.setTimeout(90_000);
  rmSync(join(HOME, ".fake-google.json"), { force: true });
  const errors = await journal(page, request, "core.mail");
  await jDoIt(page, "connect-your-google", async s => { await field(s, "email").locator("input").fill("nova@example.com"); });
  await expect.poll(() => stepState(page, "allow-gmail-read"), { timeout: 20_000 }).toBe("done");
  await expect.poll(() => stepState(page, "allow-calendar"), { timeout: 20_000 }).toBe("done");
  // The question to the Daemon: sent from the step, its answer proves it.
  const ask = now(page, "ask-what-s");
  await expect(ask.locator('[data-part="ask"]')).toBeVisible({ timeout: 15_000 });
  await expect(ask.locator('[data-part="declare"]')).toHaveCount(0);
  await shot(page, "mail-ask");
  await ask.locator('[data-part="ask"] [data-part="send"]').click();
  await expect.poll(() => stepState(page, "ask-what-s"), { timeout: 30_000 }).toBe("done");
  // The address never comes back to the page, and is never in a program's argv but the connector's own.
  expect(await page.content()).not.toContain("nova@example.com");
  expect(errors).toEqual([]);
});

test("the Telegram quest: the bot token way, the pairing code, then the channel proves itself", async ({ page, request }) => {
  test.setTimeout(90_000);
  for (const f of [".fake-openclaw-channels.json", ".fake-openclaw-pairing.json"]) rmSync(join(HOME, f), { force: true });
  // The team came first (core.settle): its short name is the release's, a value the third step reuses, never typed again.
  // (The first test kept them in the release, now Ready: a release only when this test runs alone.)
  if (!release()?.values?.slug) await answerChart(request, { needs: { mind: "claude" }, values: { slug: "nova" } });
  const errors = await journal(page, request, "core.telegram");
  // The player already wrote to the bot from their phone: a pairing request waits with its code.
  writeFileSync(join(HOME, ".fake-openclaw-pairing.json"), JSON.stringify({ telegram: [{ code: "ABCD1234" }] }));
  const bot = now(page, "create-your-bot");
  await expect(bot).toBeVisible({ timeout: 15_000 });
  await expect(bot.locator('[data-part="declare"]')).toHaveCount(0);
  // The token field is a password field (<alta-secret-field>); empty, OpenClaw asks for it in a Terminal window instead.
  await expect(bot.locator("alta-secret-field")).toHaveAttribute("data-state", "empty");
  // The step's title says what it does: the card's own title is only for screen readers.
  await expect(bot.locator("alta-plan-card")).toHaveAttribute("data-state", "planned", { timeout: 15_000 });
  await expect(bot.locator('alta-plan-card [data-part="title"]')).toHaveAttribute("data-sr", "");
  await shot(page, "telegram-bot-card");
  // Empty, the action names the field to fill; the Terminal way stays open.
  await expect(bot.locator('alta-agreement [data-part="action"]')).toHaveAttribute("aria-disabled", "true");
  await bot.locator('alta-agreement [data-part="alternative"]').click();
  await expect(bot.locator("alta-run-progress")).toHaveAttribute("data-state", /waiting|running|done|proving/, { timeout: 20_000 });
  await expect.poll(() => readCalls().some(c => c.bin === "openclaw" && c.argv.join(" ") === "channels add --channel telegram"), { timeout: 10_000 }).toBe(true);
  // The player types the token in OpenClaw's own window (the fake Terminal cannot type): the account appears.
  writeFileSync(join(HOME, ".fake-openclaw-channels.json"), JSON.stringify({ telegram: ["default"] }));
  await expect.poll(() => stepState(page, "create-your-bot"), { timeout: 40_000 }).toBe("done");
  // The pairing code from the bot, typed in the card; the proof: no request waits any more.
  await jDoIt(page, "send-it-a", async s => { await field(s, "code").locator("input").fill("ABCD1234"); });
  expect(readCalls().some(c => c.bin === "openclaw" && c.argv.join(" ") === "pairing approve telegram ABCD1234")).toBe(true);
  // The group: no field to fill, neither its id nor the token again (the game finds the group from the hello).
  const group = now(page, "each-agent-says");
  await expect(group).toBeVisible({ timeout: 15_000 });
  await expect(group.locator("alta-values-form input")).toHaveCount(0);
  expect(errors).toEqual([]);
});

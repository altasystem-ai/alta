// The Daemon's mind changed after the prologue, the way a player does it on the write server (capabilities on, fake
// programs in a temporary home). "Wake your Daemon" is played in the guide with a local model; the prologue ends; then
// Configure shows the mind (the local model, the model OpenClaw thinks with) and its "Change". "Change" opens the
// quest's own choice again in the quest panel: nothing runs or is written before an agreement. The Claude subscription is
// picked, the sign-in done in the page (the fake `claude`), OpenClaw connected, the rest of the mind set up again
// (its action reads the choice), and every proof turns green: the quest is done again, without a second reward, the
// name untouched. In English and in French; then on a hosted world (no Terminal, its own steps). In the quest panel,
// the done choice opens again from its head (a button), to pick another. Screenshots: test-results/ (and $WORLD_E2E_SHOTS).
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Locator, Page } from "@playwright/test";
import { api, expect, freshChecks, openGame, railStep, readCalls, resetSave, stepState, test } from "./fixtures";

const HOME = process.env.WORLD_E2E_WRITE_HOME!;
const SHOTS = process.env.WORLD_E2E_SHOTS;
async function shot(page: Page, name: string) {
  await page.screenshot({ path: `test-results/${name}.png` });
  if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${name}.png`) }); }
}
const DESK = { width: 1400, height: 840 }, PHONE = { width: 390, height: 844 };

/** A blank machine for the fakes: no part applied, no sign-in, no name, no model. */
function blankMachine() {
  rmSync(join(HOME, ".local/state/alta/steps"), { recursive: true, force: true });
  for (const f of [".fake-alta.json", ".fake-openclaw-agents.json", ".fake-claude-login", ".fake-claude-login-skip", ".fake-codex-login",
    ".fake-openclaw-models.json", ".fake-openclaw-config.json", ".fake-alta-step.json"]) rmSync(join(HOME, f), { force: true });
}

const TXT = {
  en: { local: "A local, private model", claude: "My Claude subscription", change: "Change", mind: "Mind", again: "Quest complete again",
    thinksLocal: "OpenClaw thinks with ollama/qwen3:4b", signedIn: "Signed in to Claude Code", thinksClaude: "OpenClaw thinks with anthropic/claude-opus-5-5" },
  fr: { local: "Un modèle local, privé", claude: "Mon abonnement Claude", change: "Changer", mind: "Esprit", again: "Quête de nouveau accomplie",
    thinksLocal: "OpenClaw pense avec ollama/qwen3:4b", signedIn: "Connecté à Claude Code", thinksClaude: "OpenClaw pense avec anthropic/claude-opus-5-5" },
} as const;

/** The step to do now in the quest panel: `fill` (a form), the agreement, `then` (a sign-in), the proof. */
async function doIt(page: Page, id: string, o: { fill?: (s: Locator) => Promise<void>; then?: (s: Locator) => Promise<void> } = {}) {
  const s = railStep(page, id);
  await expect(s, id).toHaveAttribute("aria-current", "step", { timeout: 20_000 });
  if (o.fill) await o.fill(s);
  const agree = s.locator('alta-agreement [data-part="action"]').first();
  await expect(agree, id).toBeVisible({ timeout: 15_000 });
  await expect(s.locator("alta-agreement").first(), id).not.toHaveAttribute("data-state", /planning|idle/, { timeout: 15_000 });
  await agree.click();
  if (o.then) await o.then(s);
  await expect(railStep(page, id), `${id} proves itself`).toHaveAttribute("data-state", "done", { timeout: 40_000 });
}
/** The name, in the step's form: typed, sent; its plan comes. */
const named = async (s: Locator) => {
  await s.locator('[data-part="values"] input[data-part="control"]').fill("Nova");
  await s.locator('[data-part="values"] [data-part="submit"]').click();
};
/** The code of the fake `claude`, pasted in the sign-in's field (a password field in a closed root). */
const pasteCode = async (page: Page, s: Locator) => {
  const signin = s.locator("alta-signin");
  await expect(signin.locator('[data-part="link"]')).toBeVisible({ timeout: 15_000 });
  await signin.locator('alta-secret-field[data-part="code-field"]').click();
  await page.keyboard.type("good-code#fake-state");
  await signin.locator('[data-part="submit"]').click();
};
const wakeStatus = (page: Page) => page.evaluate(() => (window as any).__world.eval.views.find((v: any) => v.quest.uid === "core.wake").status);

/** "Wake your Daemon" in the guide, with a local model; then the prologue ends (as after its last beat). */
async function wakeWithLocal(page: Page, request: any, lang: "en" | "fr") {
  blankMachine();
  await resetSave(request, "write");
  await api(request, "write", "POST", "/api/save", { v: 2, lang, introSeen: true, onb: { at: "wake" }, seen: { "trailer:space": true } });
  await freshChecks(request);
  await page.setViewportSize(DESK);
  const errors = await openGame(page, "write", "nointro&guide");
  await doIt(page, "machine");
  await railStep(page, "mind").locator('[data-part="choice"][data-choice="local"]').click();
  await doIt(page, "local-model");
  // The local model's run applied the whole mind part: "Finish setting up its mind" may already be proven.
  await expect(railStep(page, "name").or(railStep(page, "mind-ready")).and(page.locator('[aria-current="step"]'))).toBeVisible({ timeout: 20_000 });
  if (await railStep(page, "mind-ready").getAttribute("aria-current") === "step") await doIt(page, "mind-ready");
  await doIt(page, "name", { fill: named });
  await expect.poll(() => wakeStatus(page), { timeout: 20_000 }).toBe("done");
  expect(errors).toEqual([]);
  // The prologue's end: its last beat played (the home and the tour are played in guide-install.write.spec.ts).
  await page.goto("about:blank");
  const save = (await api(request, "write", "GET", "/api/save")).body;
  await api(request, "write", "POST", "/api/save", { ...save, onb: { at: "done", done: true } });
}

for (const lang of ["en", "fr"] as const) {
  test(`${lang}: local model in the prologue, then Configure → ${TXT[lang].mind} → Claude subscription, signed in in the page, proofs green`, async ({ page, request }) => {
    test.setTimeout(240_000);
    const t = TXT[lang];
    await wakeWithLocal(page, request, lang);
    const errors = await openGame(page, "write");
    // The prologue's history is written: the quest done once, its reward kept.
    await expect.poll(async () => (await api(request, "write", "GET", "/api/save")).body?.log?.["core.wake"]?.n, { timeout: 15_000 }).toBe(1);
    const xp0 = await page.evaluate(() => (window as any).__world.eval.xp);
    const wakeXp = (await api(request, "write", "GET", "/api/save")).body.log["core.wake"].xp;

    // Configure: the mind, its proof, "Change".
    await page.keyboard.press("o");
    const card = page.locator("#window #mindCard");
    await expect(card.locator(".k")).toHaveText(t.mind);
    await expect(card.locator(".cfgMindVal")).toHaveText(t.local);
    await expect(card.locator(".cfgMindProof")).toHaveText(t.thinksLocal, { timeout: 20_000 });
    await expect(card.locator(".cfgMindChange")).toHaveText(t.change);
    await page.waitForTimeout(300);
    await shot(page, `mind-${lang}-1-configure-local`);

    // "Change": the quest's choice in the quest panel, the three minds (greyed by the machine when it is too small).
    const before = readCalls().length;
    await card.locator(".cfgMindChange").click();
    await expect(page.locator("#window")).toBeHidden();
    await expect.poll(() => page.evaluate(() => (window as any).__world.rail)).toBe("core.wake");
    const mind = railStep(page, "mind");
    await expect(mind).toHaveAttribute("aria-current", "step");
    await expect(mind.locator('[data-part="choice"]')).toHaveCount(3);
    await expect(mind.locator('[data-part="choice"][data-choice="local"]')).not.toHaveAttribute("data-state", "off");
    await shot(page, `mind-${lang}-2-choice`);
    // Nothing ran, nothing is written on the machine; the save only forgot the answer.
    expect(readCalls().slice(before)).toEqual([]);
    await expect.poll(async () => (await api(request, "write", "GET", "/api/save")).body?.answers?.["answers.wake.mind"]).toBeUndefined();
    await mind.locator('[data-part="choice"][data-choice="claude"]').click();

    // The sign-in, in this page: the agreement, Claude's link and the code field.
    await doIt(page, "signin-claude", {
      then: async s => {
        await expect(s.locator('alta-signin [data-part="link"]')).toBeVisible({ timeout: 15_000 });
        await shot(page, `mind-${lang}-3-signin`);
        await pasteCode(page, s);
      },
    });
    await doIt(page, "connect-claude");
    // Its action reads the choice: the rest of the mind is set up again, for Claude, after its own agreement.
    const ready = railStep(page, "mind-ready");
    await expect(ready).toHaveAttribute("aria-current", "step", { timeout: 20_000 });
    await expect(ready.locator("alta-plan-card")).toHaveAttribute("data-state", "planned", { timeout: 15_000 });
    await shot(page, `mind-${lang}-4-mind-card`);
    await doIt(page, "mind-ready");

    // Done again: the banner says so without a reward, the XP and the history are those of the first time.
    await expect(page.locator(".fx-quest small")).toHaveText(t.again, { timeout: 20_000 });
    await expect(page.locator(".fx-quest span")).toHaveText("");
    await expect.poll(() => wakeStatus(page)).toBe("done");
    expect(await page.evaluate(() => (window as any).__world.eval.xp)).toBe(xp0);
    const log = (await api(request, "write", "GET", "/api/save")).body.log["core.wake"];
    expect(log).toMatchObject({ n: 1, xp: wakeXp });
    // The name was not asked again, nor written again.
    expect(await stepState(page, "name")).toBe("done");
    const calls = readCalls().slice(before);
    expect(calls.some(c => c.bin === "openclaw" && c.argv[0] === "agents" && c.argv[1] === "set-identity")).toBe(false);
    expect(calls.filter(c => c.bin === "alta-step" && c.argv[1] === "apply").map(c => c.argv.slice(0, 1).concat(c.argv.includes("claude") ? ["claude"] : []))).toEqual([["mind", "claude"]]);
    expect(JSON.stringify(calls)).not.toContain("good-code");

    // In the quest panel, the done choice opens again from its head (a button, reachable with the keyboard): the
    // three minds, Claude picked, another one to pick.
    const head = mind.locator('[data-part="step-head"]');
    await expect(head).toHaveAttribute("aria-expanded", "false");
    await head.focus();
    await expect(head).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(mind.locator('[data-part="choice"][data-choice="claude"]')).toHaveAttribute("aria-checked", "true");
    await shot(page, `mind-${lang}-5-quest-done`);

    // Configure: the new mind and its proofs.
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press("o");
    await expect(page.locator("#window #mindCard .cfgMindVal")).toHaveText(t.claude, { timeout: 10_000 });
    await expect(page.locator("#window #mindCard .cfgMindProof")).toHaveText(`${t.signedIn} · ${t.thinksClaude}`, { timeout: 20_000 });
    await shot(page, `mind-${lang}-6-configure-claude`);
    if (lang === "fr") {
      await page.setViewportSize(PHONE);
      await page.waitForTimeout(600);
      await shot(page, `mind-${lang}-6-configure-claude-phone`);
      await page.setViewportSize(DESK);
    }
    expect(errors).toEqual([]);
  });
}

test("back from Claude to the local model: the mind part moves OpenClaw's default model, the proof turns green", async ({ page, request }) => {
  test.setTimeout(120_000);
  // A Mac after its prologue with Claude: signed in, OpenClaw thinking with Claude, the Daemon named.
  blankMachine();
  const steps = join(HOME, ".local/state/alta/steps");
  mkdirSync(steps, { recursive: true });
  for (const p of ["machine", "mind"]) writeFileSync(join(steps, `${p}.json`), JSON.stringify({ part: p, status: "ok", at: new Date().toISOString(), engine: "fake", summary: {} }));
  writeFileSync(join(HOME, ".fake-openclaw-agents.json"), JSON.stringify({ main: "Nova" }));
  writeFileSync(join(HOME, ".fake-claude-login"), "");
  writeFileSync(join(HOME, ".fake-openclaw-models.json"), JSON.stringify({ defaultModel: "anthropic/claude-opus-5-5", resolvedDefault: "anthropic/claude-opus-5-5",
    auth: { runtimeAuthRoutes: [{ provider: "anthropic", runtime: "claude-cli", authProvider: "claude-cli", status: "indeterminate" }], providersWithOAuth: [] } }));
  await resetSave(request, "write");
  await api(request, "write", "POST", "/api/save", { v: 2, lang: "en", introSeen: true, onb: { at: "done", done: true }, seen: { "trailer:space": true },
    answers: { "answers.wake.mind": "claude", "answers.wake.name": "Nova" } });
  await freshChecks(request);
  await page.setViewportSize(DESK);
  const errors = await openGame(page, "write");
  await expect.poll(async () => (await api(request, "write", "GET", "/api/save")).body?.log?.["core.wake"]?.n, { timeout: 15_000 }).toBe(1);
  await page.keyboard.press("o");
  const card = page.locator("#window #mindCard");
  await expect(card.locator(".cfgMindVal")).toHaveText(TXT.en.claude);
  await card.locator(".cfgMindChange").click();
  await railStep(page, "mind").locator('[data-part="choice"][data-choice="local"]').click();
  await doIt(page, "local-model");
  // OpenClaw thinks with the local model now; the rest of the mind runs again for it.
  await doIt(page, "mind-ready");
  await expect.poll(() => wakeStatus(page), { timeout: 20_000 }).toBe("done");
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press("o");
  await expect(page.locator("#window #mindCard .cfgMindVal")).toHaveText(TXT.en.local);
  await expect(page.locator("#window #mindCard .cfgMindProof")).toHaveText(TXT.en.thinksLocal, { timeout: 20_000 });
  await shot(page, "mind-back-local-configure");
  expect(errors).toEqual([]);
});

test("hosted: Configure → Mind → Claude subscription, signed in in the page, the proof green", async ({ page, request }) => {
  test.setTimeout(120_000);
  // A hosted world after its prologue: the local model, the Daemon named.
  blankMachine();
  const steps = join(HOME, ".local/state/alta/steps");
  mkdirSync(steps, { recursive: true });
  for (const p of ["machine", "mind"]) writeFileSync(join(steps, `${p}.json`), JSON.stringify({ part: p, status: "ok", at: new Date().toISOString(), engine: "fake", summary: {} }));
  writeFileSync(join(HOME, ".fake-openclaw-agents.json"), JSON.stringify({ main: "Nova" }));
  writeFileSync(join(HOME, ".fake-openclaw-models.json"), JSON.stringify({ defaultModel: "ollama/qwen3:4b", resolvedDefault: "ollama/qwen3:4b", auth: { runtimeAuthRoutes: [], providersWithOAuth: [] } }));
  await resetSave(request, "write");
  await api(request, "write", "POST", "/api/save", { v: 2, lang: "en", introSeen: true, onb: { at: "done", done: true }, seen: { "trailer:space": true },
    answers: { "answers.wake.mind": "local", "answers.wake.name": "Nova" } });
  await freshChecks(request);
  await page.setViewportSize(DESK);
  const errors = await openGame(page, "write", "nointro&host=hosted-paid");
  await expect.poll(async () => (await api(request, "write", "GET", "/api/save")).body?.log?.["core.wake"]?.n, { timeout: 15_000 }).toBe(1);

  await page.keyboard.press("o");
  const card = page.locator("#window #mindCard");
  await expect(card.locator(".cfgMindVal")).toHaveText(TXT.en.local);
  await expect(card.locator(".cfgMindProof")).toHaveText(TXT.en.thinksLocal, { timeout: 20_000 });
  await shot(page, "mind-hosted-1-configure-local");
  await card.locator(".cfgMindChange").click();
  const mind = railStep(page, "mind");
  await expect(mind).toHaveAttribute("aria-current", "step");
  await mind.locator('[data-part="choice"][data-choice="claude"]').click();
  // Hosted: no Terminal on this machine, the page is the only way.
  await expect(railStep(page, "signin-claude").locator("alta-signin")).toHaveAttribute("data-kind", "link-code", { timeout: 15_000 });
  await expect(railStep(page, "signin-claude").locator('[data-part="kind"]')).toHaveCount(0);
  await doIt(page, "signin-claude", {
    then: async s => {
      await expect(s.locator('alta-signin [data-part="alternative"]')).toHaveCount(0);
      await pasteCode(page, s);
    },
  });
  // The steps of this Mac only (connect OpenClaw, the rest of the mind) are not played on a hosted world.
  await expect.poll(() => wakeStatus(page), { timeout: 20_000 }).toBe("done");
  await expect(railStep(page, "connect-claude").or(railStep(page, "mind-ready"))).toHaveCount(0);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press("o");
  await expect(page.locator("#window #mindCard .cfgMindVal")).toHaveText(TXT.en.claude);
  await expect(page.locator("#window #mindCard .cfgMindProof")).toHaveText(TXT.en.signedIn);
  await shot(page, "mind-hosted-2-configure-claude");
  expect(errors).toEqual([]);
  blankMachine();
});

test.afterAll(() => blankMachine());

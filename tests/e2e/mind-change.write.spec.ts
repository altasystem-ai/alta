// The Daemon's mind changed after the prologue, the way a player does it on the write server (capabilities on, fake
// programs in a temporary home). "Wake your Daemon" is played in the guide with a local model; the prologue ends; then
// Configure shows the mind (the local model, the model OpenClaw thinks with) and its "Change". "Change" opens the
// quest's own choice again in the quest panel: nothing runs or is written before an agreement. The Claude subscription is
// picked, the sign-in done in the page (the fake `claude`), OpenClaw connected, the rest of the mind set up again
// (its action reads the choice), and every proof turns green: the quest is done again, without a second reward, the
// name untouched. In English and in French; then Claude → local → Claude (each change binds the new mind into
// OpenClaw, its proof names the mind, and the part mind names it in its inputs, so the bind and the part mind are to
// do again, then done; the fake OpenClaw's model and the part's marker follow); then on a hosted machine (no Terminal). The choice is the need `mind` of alta-os, kept in its release. In the quest panel, the done choice opens again from its Change button, to pick another. Screenshots: test-results/ (and $ALTA_E2E_SHOTS).
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Locator, Page } from "@playwright/test";
import { answerChart, api, expect, forgetRelease, freshChecks, nowStep, openGame, proven, railStep, readCalls, resetSave, stepState, test, pick } from "./fixtures";

const HOME = process.env.ALTA_E2E_WRITE_HOME!;
const SHOTS = process.env.ALTA_E2E_SHOTS;
async function shot(page: Page, name: string) {
  await page.screenshot({ path: `test-results/${name}.png` });
  if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${name}.png`) }); }
}
const DESK = { width: 1400, height: 840 }, PHONE = { width: 390, height: 844 };

/** A blank machine for the fakes: no part applied, no sign-in, no name, no model, no release of alta-os. */
function blankMachine() {
  rmSync(join(HOME, ".local/state/alta/steps"), { recursive: true, force: true });
  forgetRelease();
  for (const f of [".fake-alta.json", ".fake-openclaw-agents.json", ".fake-claude-login", ".fake-claude-login-skip", ".fake-codex-login",
    ".fake-openclaw-models.json", ".fake-openclaw-config.json", ".fake-alta-step.json"]) rmSync(join(HOME, f), { force: true });
}

const TXT = {
  en: { local: "A local, private model", claude: "My Claude subscription", change: "Change", mind: "Mind", again: "Quest complete again",
    signedIn: "Signed in to Claude Code", thinksClaude: "OpenClaw thinks with anthropic/claude-opus-5-5", thinksLocal: "OpenClaw thinks with ollama/qwen3:8b" },
  fr: { local: "Un modèle local, privé", claude: "Mon abonnement Claude", change: "Changer", mind: "Esprit", again: "Quête de nouveau accomplie",
    signedIn: "Connecté à Claude Code", thinksClaude: "OpenClaw pense avec anthropic/claude-opus-5-5", thinksLocal: "OpenClaw pense avec ollama/qwen3:8b" },
} as const;

/** The step to do now in the quest panel: `fill` (a form), the agreement, `then` (a sign-in), the proof. */
async function doIt(page: Page, id: string, o: { fill?: (s: Locator) => Promise<void>; then?: (s: Locator) => Promise<void> } = {}) {
  const s = nowStep(page, id);
  await expect(s, id).toBeVisible({ timeout: 20_000 });
  if (o.fill) await o.fill(s);
  const agree = s.locator('alta-agreement [data-part="action"]').first();
  await expect(agree, id).toBeVisible({ timeout: 15_000 });
  await expect(s.locator("alta-agreement").first(), id).not.toHaveAttribute("data-state", /planning|idle/, { timeout: 15_000 });
  await agree.click();
  if (o.then) await o.then(s);
  await proven(page, id);
}
/** The release of alta-os on the write server (its answers), or null. */
const release = () => { try { return JSON.parse(readFileSync(join(HOME, ".local/state/alta/charts/alta-os/release.json"), "utf8")); } catch { return null; } };
/** The id of the step to do now in the quest panel. */
const current = (page: Page) => page.locator('#rail [data-part="brief"][data-step], #rail [data-part="step"][aria-current="step"]').first().getAttribute("data-step", { timeout: 20_000 });
/** The code of the fake `claude`, pasted in the sign-in's field (a password field in a closed root). */
const pasteCode = async (page: Page, s: Locator) => {
  const signin = s.locator("alta-signin");
  await expect(signin.locator('[data-part="link"]')).toBeVisible({ timeout: 15_000 });
  await signin.locator('alta-secret-field[data-part="code-field"]').click();
  await page.keyboard.type("good-code#fake-state");
  await signin.locator('[data-part="submit"]').click();
};
/** Plays the steps of the wake quest still to do, as they come (the sign-in with the fake's code, the name typed). */
async function playOn(page: Page) {
  for (let i = 0; i < 8 && await wakeStatus(page) !== "done"; i++) {
    const id = (await current(page))!;
    if (id === "value-name") {
      const name = nowStep(page, id);
      await name.locator("input").first().fill("Nova");
      await name.locator("input").first().press("Enter");
      await proven(page, id);
    } else await doIt(page, id, id.startsWith("signin-") ? { then: s => pasteCode(page, s) } : {});
  }
  await expect.poll(() => wakeStatus(page), { timeout: 20_000 }).toBe("done");
}
const wakeStatus = (page: Page) => page.evaluate(() => (window as any).__world.eval.views.find((v: any) => v.quest.uid === "core.wake").status);

/** "Wake your Daemon" in the guide, with a local model; then the prologue ends (as after its last beat). */
async function wakeWithLocal(page: Page, request: any, lang: "en" | "fr") {
  blankMachine();
  await resetSave(request, "write");
  await api(request, "write", "POST", "/api/save", { v: 2, lang, introSeen: true, onb: { at: "wake" }, seen: { "trailer:space": true } });
  await freshChecks(request);
  await page.setViewportSize(DESK);
  const errors = await openGame(page, "write", "nointro&guide");
  // The consent, the machine, the local model and what follows from it (the part mind), the name, the main agent.
  await nowStep(page, "consent").locator('[data-part="action"]').click({ timeout: 20_000 });
  await doIt(page, "part-machine");
  await expect(nowStep(page, "need-mind")).toBeVisible({ timeout: 20_000 });
  await pick(nowStep(page, "need-mind"), "local");
  await proven(page, "need-mind");
  await playOn(page);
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
    // The local model is bound into OpenClaw like any mind (the need's bind): the model it thinks with, under it.
    await expect(card.locator(".cfgMindProof")).toHaveText(t.thinksLocal, { timeout: 20_000 });
    await expect(card.locator(".cfgMindChange")).toHaveText(t.change);
    await page.waitForTimeout(300);
    await shot(page, `mind-${lang}-1-configure-local`);

    // "Change": the quest's choice in the quest panel, the three minds (greyed by the machine when it is too small).
    const before = readCalls().length;
    await card.locator(".cfgMindChange").click();
    await expect(page.locator("#window")).toBeHidden();
    await expect.poll(() => page.evaluate(() => (window as any).__world.rail)).toBe("core.wake");
    const mind = railStep(page, "need-mind");
    await expect(mind.locator('[data-part="choice"]')).toHaveCount(3);
    await expect(mind.locator('[data-part="choice"][data-choice="local"]')).not.toHaveAttribute("data-state", "off");
    await shot(page, `mind-${lang}-2-choice`);
    // Nothing ran, nothing is written on the machine; the release still has the local model until another is picked.
    expect(readCalls().slice(before)).toEqual([]);
    expect(release()?.bindings?.mind ?? release()?.picked?.mind).toBe("local");
    await pick(mind, "claude");

    // The sign-in, in this page: the agreement, Claude's link and the code field.
    await doIt(page, "signin-need-claude", {
      then: async s => {
        await expect(s.locator('alta-signin [data-part="link"]')).toBeVisible({ timeout: 15_000 });
        await shot(page, `mind-${lang}-3-signin`);
        await pasteCode(page, s);
      },
    });
    // Then OpenClaw thinks with Claude (the need's bind), each step after its own agreement.
    await expect(nowStep(page, "part-bind-need-mind").locator("alta-plan-card")).toHaveAttribute("data-state", "planned", { timeout: 15_000 });
    await shot(page, `mind-${lang}-4-mind-card`);
    await playOn(page);

    // Done again: the banner says so without a reward, the XP and the history are those of the first time.
    await expect(page.locator(".fx-quest small")).toHaveText(t.again, { timeout: 20_000 });
    await expect(page.locator(".fx-quest span")).toHaveText("");
    await expect.poll(() => wakeStatus(page)).toBe("done");
    expect(await page.evaluate(() => (window as any).__world.eval.xp)).toBe(xp0);
    const log = (await api(request, "write", "GET", "/api/save")).body.log["core.wake"];
    expect(log).toMatchObject({ n: 1, xp: wakeXp });
    // The name was not asked again, nor written again.
    expect(await stepState(page, "value-name")).toBe("done");
    const calls = readCalls().slice(before);
    expect(calls.some(c => c.bin === "openclaw" && c.argv[0] === "agents" && c.argv[1] === "set-identity")).toBe(false);
    // Nothing of the engine ran again but the mind (for Claude), if it did.
    for (const a of calls.filter(c => c.bin === "alta-step" && c.argv[1] === "apply")) expect(a.argv[0]).toBe("mind");
    expect(JSON.stringify(calls)).not.toContain("good-code");

    // In the quest panel, the done choice opens again from its Change button (reachable with the keyboard): the
    // three minds, Claude picked, another one to pick.
    const change = mind.locator('[data-part="change"]');
    await change.focus();
    await expect(change).toBeFocused();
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

/** OpenClaw's default model in the fake (what `openclaw models status` answers), or null. */
const ocModel = () => { try { return JSON.parse(readFileSync(join(HOME, ".fake-openclaw-models.json"), "utf8")).resolvedDefault ?? null; } catch { return null; } };
/** The steps that follow from the mind: its bind into OpenClaw and the part mind. */
const MIND_STEPS = ["part-bind-need-mind", "part-mind"] as const;
/** What the engine's marker of the part mind says it was applied with. */
const mindInputs = () => { try { return JSON.parse(readFileSync(join(HOME, ".local/state/alta/steps/mind.json"), "utf8")).inputs ?? null; } catch { return null; } };

test("Claude → local → Claude: each change binds the new mind, OpenClaw's model follows, the steps are to do then done", async ({ page, request }) => {
  test.setTimeout(180_000);
  // A Mac after its prologue with Claude: signed in, OpenClaw thinking with Claude, the Daemon named, the part mind
  // applied (its marker): before, that marker alone proved the part, whatever the mind.
  blankMachine();
  const steps = join(HOME, ".local/state/alta/steps");
  mkdirSync(steps, { recursive: true });
  // The engine's markers keep what each part was applied with: the part mind with the model claude.
  for (const [p, inputs] of [["machine", {}], ["mind", { model: "claude" }]] as const) writeFileSync(join(steps, `${p}.json`), JSON.stringify({ part: p, status: "ok", at: new Date().toISOString(), engine: "fake", summary: {}, inputs }));
  writeFileSync(join(HOME, ".fake-openclaw-agents.json"), JSON.stringify({ main: "Nova" }));
  writeFileSync(join(HOME, ".fake-claude-login"), "");
  writeFileSync(join(HOME, ".fake-openclaw-models.json"), JSON.stringify({ defaultModel: "anthropic/claude-opus-5-5", resolvedDefault: "anthropic/claude-opus-5-5",
    auth: { runtimeAuthRoutes: [{ provider: "anthropic", runtime: "claude-cli", authProvider: "claude-cli", status: "indeterminate" }], providersWithOAuth: [] } }));
  await resetSave(request, "write");
  await answerChart(request, { needs: { mind: "claude" }, values: { name: "Nova" } });
  await api(request, "write", "POST", "/api/save", { v: 2, lang: "en", introSeen: true, onb: { at: "done", done: true }, seen: { "trailer:space": true } });
  await freshChecks(request);
  await page.setViewportSize(DESK);
  const errors = await openGame(page, "write");
  await expect.poll(async () => (await api(request, "write", "GET", "/api/save")).body?.log?.["core.wake"]?.n, { timeout: 15_000 }).toBe(1);

  /** Configure → Mind → Change → `to`: the release keeps it, the steps of the mind are to do, then played. */
  const change = async (to: "local" | "claude", from: string) => {
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press("o");
    const card = page.locator("#window #mindCard");
    await expect(card.locator(".cfgMindVal")).toHaveText(from);
    await card.locator(".cfgMindChange").click();
    await expect.poll(() => page.evaluate(() => (window as any).__world.rail)).toBe("core.wake");
    await pick(railStep(page, "need-mind"), to);
    await expect.poll(() => release()?.bindings?.mind, { timeout: 10_000 }).toBe(to);
    await proven(page, "need-mind");
    // No step is "already proven" by the mind before: the bind and the part mind are to do again.
    for (const id of MIND_STEPS) await expect.poll(() => stepState(page, id), { timeout: 20_000, message: id }).not.toBe("done");
    expect(await wakeStatus(page)).not.toBe("done");
    await shot(page, `mind-switch-${to}-to-do`);
    await playOn(page);
    for (const id of MIND_STEPS) await expect.poll(() => stepState(page, id), { timeout: 20_000, message: id }).toBe("done");
    // The part mind ran again, with the new mind: its marker keeps it.
    expect(mindInputs()).toEqual({ model: to });
  };

  // Claude → local: OpenClaw thinks with the model on this machine.
  await change("local", TXT.en.claude);
  expect(ocModel()).toBe("ollama/qwen3:8b");
  expect(readCalls().some(c => c.bin === "openclaw" && c.argv.join(" ") === "models set ollama/qwen3:8b")).toBe(true);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press("o");
  await expect(page.locator("#window #mindCard .cfgMindVal")).toHaveText(TXT.en.local, { timeout: 10_000 });
  await expect(page.locator("#window #mindCard .cfgMindProof")).toHaveText(TXT.en.thinksLocal, { timeout: 20_000 });
  await shot(page, "mind-switch-local-configure");
  await page.keyboard.press("Escape");

  // local → Claude: already signed in, so only the bind; OpenClaw thinks with Claude again.
  await change("claude", TXT.en.local);
  expect(ocModel()).toBe("anthropic/claude-opus-5-5");
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press("o");
  await expect(page.locator("#window #mindCard .cfgMindVal")).toHaveText(TXT.en.claude, { timeout: 10_000 });
  await expect(page.locator("#window #mindCard .cfgMindProof")).toHaveText(`${TXT.en.signedIn} · ${TXT.en.thinksClaude}`, { timeout: 20_000 });
  await shot(page, "mind-switch-claude-configure");
  expect(errors).toEqual([]);
});

test("hosted: Configure → Mind → Claude subscription, signed in in the page, the proof green", async ({ page, request }) => {
  test.setTimeout(120_000);
  // A hosted machine after its prologue: the local model, the Daemon named.
  blankMachine();
  const steps = join(HOME, ".local/state/alta/steps");
  mkdirSync(steps, { recursive: true });
  for (const [p, inputs] of [["machine", {}], ["mind", { model: "local" }]] as const) writeFileSync(join(steps, `${p}.json`), JSON.stringify({ part: p, status: "ok", at: new Date().toISOString(), engine: "fake", summary: {}, inputs }));
  writeFileSync(join(HOME, ".fake-openclaw-agents.json"), JSON.stringify({ main: "Nova" }));
  writeFileSync(join(HOME, ".fake-openclaw-models.json"), JSON.stringify({ defaultModel: "ollama/qwen3:4b", resolvedDefault: "ollama/qwen3:4b", auth: { runtimeAuthRoutes: [], providersWithOAuth: [] } }));
  await resetSave(request, "write");
  await answerChart(request, { needs: { mind: "local" }, values: { name: "Nova" } });
  await api(request, "write", "POST", "/api/save", { v: 2, lang: "en", introSeen: true, onb: { at: "done", done: true }, seen: { "trailer:space": true } });
  await freshChecks(request);
  await page.setViewportSize(DESK);
  const errors = await openGame(page, "write", "nointro&host=hosted-paid");
  await expect.poll(async () => (await api(request, "write", "GET", "/api/save")).body?.log?.["core.wake"]?.n, { timeout: 15_000 }).toBe(1);

  await page.keyboard.press("o");
  const card = page.locator("#window #mindCard");
  await expect(card.locator(".cfgMindVal")).toHaveText(TXT.en.local);
  // Its bind is proven by the model OpenClaw thinks with.
  await expect(card.locator(".cfgMindProof")).toHaveText("OpenClaw thinks with ollama/qwen3:4b", { timeout: 20_000 });
  await shot(page, "mind-hosted-1-configure-local");
  await card.locator(".cfgMindChange").click();
  const mind = railStep(page, "need-mind");
  await pick(mind, "claude");
  // Hosted: no Terminal on this machine, the page is the only way.
  await expect(railStep(page, "signin-need-claude").locator("alta-signin")).toHaveAttribute("data-kind", "link-code", { timeout: 15_000 });
  await expect(railStep(page, "signin-need-claude").locator('[data-part="kind"]')).toHaveCount(0);
  await doIt(page, "signin-need-claude", {
    then: async s => {
      await expect(s.locator('alta-signin [data-part="alternative"]')).toHaveCount(0);
      await pasteCode(page, s);
    },
  });
  // Signed in. (Connecting OpenClaw to it runs on the hosted machine's own server: this test server is a Mac shown as
  // hosted, so that step says it cannot be done here.)
  await expect(railStep(page, "part-bind-need-mind").locator('[data-part="locked-reason"]')).toBeVisible({ timeout: 20_000 });
  await expect.poll(() => stepState(page, "signin-need-claude"), { timeout: 15_000 }).toBe("done");
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press("o");
  await expect(page.locator("#window #mindCard .cfgMindVal")).toHaveText(TXT.en.claude);
  await expect(page.locator("#window #mindCard .cfgMindProof")).toContainText(TXT.en.signedIn);
  await shot(page, "mind-hosted-2-configure-claude");
  expect(errors).toEqual([]);
  blankMachine();
});

test.afterAll(() => blankMachine());

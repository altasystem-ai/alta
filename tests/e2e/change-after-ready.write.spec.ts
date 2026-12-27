// The mind changed after Alta OS is Ready, the way a player does it on the write server (capabilities on, fake
// programs in a temporary home): Claude → a local model → Claude. Each change is a new revision: picking another
// provider in the need step shows the plan of that revision under it (the steps that run again), and nothing is
// written before "Agree to this revision" ("Keep" writes nothing). Once agreed, the revision is current, the record
// of the one before is kept as it is, the bind into OpenClaw and the part mind are to do again, run with the new
// mind's word (`alta-step mind apply --model …`, the engine's marker keeps it), and the need step shows "Change"
// again. Nothing real is touched: the fakes' home only.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { answerChart, api, expect, forgetRelease, freshChecks, openGame, pick, proven, railStep, readCalls, resetSave, stepState, test, nameMain } from "./fixtures";
import { memoryThere } from "../fakes/lib/memory.mjs";

const HOME = process.env.ALTA_E2E_WRITE_HOME!;
const STEPS = join(HOME, ".local/state/alta/steps");
const CHART = join(HOME, ".local/state/alta/charts/alta-os");
const release = () => { try { return JSON.parse(readFileSync(join(CHART, "release.json"), "utf8")); } catch { return null; } };
const record = (n: number) => readFileSync(join(CHART, "releases", `${n}.json`), "utf8");
/** What the engine's marker of the part mind says it was applied with. */
const mindInputs = () => { try { return JSON.parse(readFileSync(join(STEPS, "mind.json"), "utf8")).inputs ?? null; } catch { return null; } };
const mindApplies = () => readCalls().filter(c => c.bin === "alta-step" && c.argv[0] === "mind" && c.argv[1] === "apply");
const MIND_STEPS = ["part-bind-need-mind", "part-mind"] as const;

const FAKES = [".fake-alta.json", ".fake-openclaw-agents.json", ".openclaw/workspace/IDENTITY.md", ".fake-claude-login", ".fake-openclaw-models.json", ".fake-openclaw-config.json",
  ".fake-alta-step.json", ".fake-openclaw-channels.json", ".fake-openclaw-pairing.json"];
/** The write server is shared by the specs that follow: nothing of this home stays (the release, the markers). */
function clean() {
  rmSync(STEPS, { recursive: true, force: true });
  forgetRelease();
  for (const f of FAKES) rmSync(join(HOME, f), { force: true });
}

/** A Mac where Alta OS is installed and works with Claude: every part applied, signed in, OpenClaw thinking with Claude. */
function homeReady() {
  clean();
  mkdirSync(STEPS, { recursive: true });
  const marks: [string, Record<string, string>][] = [["machine", {}], ["mind", { model: "claude" }], ["tools", {}], ["memory", {}], ["agents", { channel: "none" }], ["map", {}], ["modules", {}]];
  for (const [p, inputs] of marks) writeFileSync(join(STEPS, `${p}.json`), JSON.stringify({ part: p, status: "ok", at: new Date().toISOString(), engine: "fake", summary: {}, inputs }));
  memoryThere(HOME, { embeddings: "ollama" });   // what the marker says is there
  writeFileSync(join(HOME, ".fake-alta.json"), JSON.stringify({ model: "claude", slug: "nova", telegram: "skip" }));
  nameMain(HOME, "Nova");
  writeFileSync(join(HOME, ".fake-claude-login"), "");
  writeFileSync(join(HOME, ".fake-openclaw-models.json"), JSON.stringify({ defaultModel: "anthropic/claude-opus-5-5", resolvedDefault: "anthropic/claude-opus-5-5",
    auth: { runtimeAuthRoutes: [{ provider: "anthropic", runtime: "claude-cli", authProvider: "claude-cli", status: "indeterminate" }], providersWithOAuth: [] } }));
}

/** A step of the quest panel to do: its card's agreement, then its proof. */
async function agreeTo(page: Page, id: string) {
  const s = railStep(page, id);
  const agree = s.locator('alta-agreement [data-part="action"]').first();
  await expect(agree, id).toBeVisible({ timeout: 20_000 });
  await expect(s.locator("alta-agreement").first(), id).not.toHaveAttribute("data-state", /planning|idle/, { timeout: 15_000 });
  await agree.click();
  await proven(page, id);
}

/** The need step's Change, then `to`: the plan of the new revision, nothing written until the agreement. */
async function change(page: Page, to: "local" | "claude", o: { keep?: boolean } = {}) {
  const was = release();
  const calls = readCalls().length;
  // Configure → Mind → Change: the quest panel, the need step reopened with its choices.
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press("o");
  await page.locator("#window #mindCard .cfgMindChange").click();
  await expect.poll(() => page.evaluate(() => (window as any).__world.rail)).toBe("core.wake");
  const step = railStep(page, "need-mind");
  await expect(step.locator('[data-part="choice"]')).toHaveCount(3);
  await pick(step, to);
  const plan = step.locator('[data-part="revision"]');
  await expect(plan).toBeVisible({ timeout: 15_000 });
  await expect(plan.locator('[data-part="revision-title"]')).toHaveText(`A new revision (${was.revision + 1})`);
  // The bind into OpenClaw and the part mind run again: their proofs name the mind. Claude brings its sign-in (new:
  // already signed in here, its proof passes at once) and a service that sends the prompts out of the machine.
  const steps = to === "claude" ? ["Connect the Claude subscription. (new)", "Connect OpenClaw to the Claude subscription", "The mind (LLM)"]
    : ["Connect OpenClaw to a model on this machine", "The mind (LLM)"];
  await expect(plan.locator('[data-part="revision-step"]')).toHaveText(steps);
  await expect(plan.locator('[data-part="revision-service"]')).toHaveCount(to === "claude" ? 1 : 0);
  // Nothing written, nothing run: the release is the same, byte for byte.
  expect(release()).toEqual(was);
  // (The game reads its proofs meanwhile: read-only calls; nothing applies or sets a model.)
  expect(readCalls().slice(calls).filter(c => c.argv.includes("apply") || c.argv.join(" ").startsWith("models set"))).toEqual([]);
  if (o.keep) {
    await plan.locator('[data-part="revision-keep"]').click();
    await expect(plan).toBeHidden();
    expect(release()).toEqual(was);
    return;
  }
  const before = record(was.revision);
  const applies = mindApplies().length;
  await plan.locator('[data-part="revision-agree"]').click();
  await expect.poll(() => release()?.revision, { timeout: 10_000 }).toBe(was.revision + 1);
  expect(release()).toMatchObject({ reason: "change", bindings: { mind: to }, values: was.values });
  // The record of the revision before is kept as it is.
  expect(record(was.revision)).toBe(before);
  // The steps that follow from the mind are to do again, each played after its own card.
  for (const id of MIND_STEPS) await expect.poll(() => stepState(page, id), { timeout: 20_000, message: id }).not.toBe("done");
  for (const id of MIND_STEPS) await agreeTo(page, id);
  // The part mind ran once, with the new mind's word; its marker keeps it.
  const runs = mindApplies().slice(applies);
  expect(runs.length).toBe(1);
  expect(runs[0].argv.join(" ")).toContain(`--model ${to}`);
  expect(mindInputs()).toEqual({ model: to });
  // Done: "Change" is there again.
  await proven(page, "need-mind");
  await expect(step.locator('[data-part="change"]')).toBeVisible({ timeout: 20_000 });
}

test.afterEach(() => clean());

test("after Ready: Claude → local → Claude, each a new revision by plan then agreement; the mind runs again with the new word", async ({ page, request }) => {
  test.setTimeout(180_000);
  homeReady();
  await resetSave(request, "write");
  await answerChart(request, { needs: { mind: "claude", channel: "inbox" }, values: { name: "Nova", slug: "nova", language: "English", timezone: "Europe/Paris", "display-name": "Nova Owner" } });
  await api(request, "write", "POST", "/api/save", { v: 2, lang: "en", introSeen: true, onb: { at: "done", done: true }, seen: { "trailer:space": true } });
  // Ready: an answer is no longer rewritten in place.
  expect((await api(request, "write", "POST", "/api/charts/answer", { id: "alta-os", need: "mind", provider: "local" })).status).toBe(409);
  await freshChecks(request);
  await page.setViewportSize({ width: 1400, height: 840 });
  const errors = await openGame(page, "write");
  await expect.poll(async () => (await api(request, "write", "GET", "/api/save")).body?.log?.["core.wake"]?.n, { timeout: 15_000 }).toBe(1);
  // "Keep" writes nothing.
  await change(page, "local", { keep: true });
  expect(release()).toMatchObject({ revision: 1, bindings: { mind: "claude" } });
  await change(page, "local");
  await change(page, "claude");
  expect(release()).toMatchObject({ revision: 3, bindings: { mind: "claude" } });
  expect(errors).toEqual([]);
});

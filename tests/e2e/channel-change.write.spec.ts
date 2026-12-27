// The channel changed during "Build its home", the way a player does it on the write server (capabilities on, fake
// programs in a temporary home): the local inbox → Telegram → the local inbox. The part agents is applied
// with the channel (its argument `channel: "need:channel"`), and its proof names it (`part { id: "agents", inputs: {
// channel: "need:channel" } }`): each change makes the part agents to do again, its run passes the new channel to the
// engine, and the engine's marker keeps it, so the step is done again. Nothing real is touched: the fakes' home only.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { answerChart, api, expect, forgetRelease, freshChecks, openGame, openInRail, pick, proven, railStep, readCalls, resetSave, stepState, test, nameMain } from "./fixtures";
import { memoryThere } from "../fakes/lib/memory.mjs";

const HOME = process.env.ALTA_E2E_WRITE_HOME!;
const STEPS = join(HOME, ".local/state/alta/steps");
const release = () => { try { return JSON.parse(readFileSync(join(HOME, ".local/state/alta/charts/alta-os/release.json"), "utf8")); } catch { return null; } };
/** What the engine's marker of the part agents says it was applied with. */
const agentsInputs = () => { try { return JSON.parse(readFileSync(join(STEPS, "agents.json"), "utf8")).inputs ?? null; } catch { return null; } };
const agentsApplies = () => readCalls().filter(c => c.bin === "alta-step" && c.argv[0] === "agents" && c.argv[1] === "apply");

const FAKES = [".fake-alta.json", ".fake-openclaw-agents.json", ".openclaw/workspace/IDENTITY.md", ".fake-claude-login", ".fake-openclaw-models.json", ".fake-openclaw-config.json",
  ".fake-alta-step.json", ".fake-openclaw-channels.json", ".fake-openclaw-pairing.json"];
/** The write server is shared by the specs that follow: nothing of this home stays (Telegram connected, the markers). */
function clean() {
  rmSync(STEPS, { recursive: true, force: true });
  rmSync(join(HOME, ".local/state/alta/paired.json"), { force: true });
  forgetRelease();
  for (const f of FAKES) rmSync(join(HOME, f), { force: true });
}

/** A Mac after "Wake your Daemon" and the part agents applied with the local inbox (the engine's `none`). */
function homeBuilt() {
  clean();
  mkdirSync(STEPS, { recursive: true });
  const marks: [string, Record<string, string>][] = [["machine", {}], ["mind", { model: "claude" }], ["tools", {}], ["memory", { embeddings: "ollama", rerank: "none", database: "own" }], ["agents", { channel: "none" }]];
  for (const [p, inputs] of marks) writeFileSync(join(STEPS, `${p}.json`), JSON.stringify({ part: p, status: "ok", at: new Date().toISOString(), engine: "fake", summary: {}, inputs }));
  memoryThere(HOME, { embeddings: "ollama" });   // what the marker says is there
  writeFileSync(join(HOME, ".fake-alta.json"), JSON.stringify({ model: "claude", slug: "nova", telegram: "skip" }));
  nameMain(HOME, "Nova");
  writeFileSync(join(HOME, ".fake-claude-login"), "");
  writeFileSync(join(HOME, ".fake-openclaw-models.json"), JSON.stringify({ defaultModel: "anthropic/claude-opus-5-5", resolvedDefault: "anthropic/claude-opus-5-5",
    auth: { runtimeAuthRoutes: [{ provider: "anthropic", runtime: "claude-cli", authProvider: "claude-cli", status: "indeterminate" }], providersWithOAuth: [] } }));
  // Telegram is already connected and paired in OpenClaw: its own steps prove themselves, only the part agents runs.
  writeFileSync(join(HOME, ".fake-openclaw-channels.json"), JSON.stringify({ telegram: ["default"] }));
  // …through Alta, which kept who was paired (RFC 0041).
  writeFileSync(join(HOME, ".local/state/alta/paired.json"), JSON.stringify({ telegram: { who: "4242", at: new Date().toISOString() } }));
}

/** In the quest panel: the channel's Change, then `to`; the part agents is to do, then agreed and proven again. */
async function change(page: Page, to: "telegram" | "inbox") {
  const step = railStep(page, "need-channel");
  await step.locator('[data-part="change"]').click();
  await pick(step, to);
  // Ready: the answer changes by a new revision, agreed to first.
  await step.locator('[data-part="revision-agree"]').click({ timeout: 15_000 });
  await expect.poll(() => release()?.bindings?.channel, { timeout: 10_000 }).toBe(to);
  // The part agents was applied with the other channel: it is to do again (its marker still says ok).
  await expect.poll(() => stepState(page, "part-agents"), { timeout: 20_000 }).not.toBe("done");
  const before = agentsApplies().length;
  const agents = railStep(page, "part-agents");
  const agree = agents.locator('alta-agreement [data-part="action"]').first();
  await expect(agree).toBeVisible({ timeout: 20_000 });
  await expect(agents.locator("alta-agreement").first()).not.toHaveAttribute("data-state", /planning|idle/, { timeout: 15_000 });
  await agree.click();
  await proven(page, "part-agents");
  const word = to === "inbox" ? "none" : "telegram";
  const calls = agentsApplies().slice(before);
  expect(calls.length).toBe(1);
  expect(calls[0].argv.join(" ")).toContain(`--channel ${word}`);
  expect(agentsInputs()).toEqual({ channel: word });
}

test.afterEach(() => clean());

test("the local inbox → Telegram → the local inbox: the part agents runs again each time, with the new channel", async ({ page, request }) => {
  test.setTimeout(180_000);
  homeBuilt();
  await resetSave(request, "write");
  await answerChart(request, { needs: { mind: "claude", channel: "inbox" }, values: { name: "Nova", slug: "nova", "display-name": "Nova Owner" } });
  await api(request, "write", "POST", "/api/save", { v: 2, lang: "en", introSeen: true, onb: { at: "done", done: true }, seen: { "trailer:space": true } });
  await freshChecks(request);
  await page.setViewportSize({ width: 1400, height: 840 });
  const errors = await openGame(page, "write");
  await openInRail(page, "core.settle");
  // Applied with the local inbox, bound to it: the part is done.
  await proven(page, "part-agents");
  await change(page, "telegram");
  await change(page, "inbox");
  expect(errors).toEqual([]);
});

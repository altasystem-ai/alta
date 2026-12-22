// A machine that already has a Postgres (RFC 0015), played in the quest panel on the write server (fake programs in a
// temporary home): the need `database` asks which one to use; the Postgres already there asks for a password, typed
// once in a secret field and sent to `alta-database set` on its standard input; then the part memory is applied with
// the owner's word (`--database existing`). Nothing of this home stays.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Request } from "@playwright/test";
import { answerChart, api, expect, forgetRelease, freshChecks, nowStep, openGame, openInRail, pick, proven, railStep, readCalls, resetSave, stepState, test } from "./fixtures";

const HOME = process.env.ALTA_E2E_WRITE_HOME!;
const STEPS = join(HOME, ".local/state/alta/steps");
const release = () => { try { return JSON.parse(readFileSync(join(HOME, ".local/state/alta/charts/alta-os/release.json"), "utf8")); } catch { return null; } };
const memoryInputs = () => { try { return JSON.parse(readFileSync(join(STEPS, "memory.json"), "utf8")).inputs ?? null; } catch { return null; } };
const FAKES = [".fake-alta.json", ".fake-openclaw-agents.json", ".fake-claude-login", ".fake-openclaw-models.json", ".fake-host-found.json", ".fake-database.json"];
const PASSWORD = "pg-e2e-Never_kept.0123456789";

function clean() {
  rmSync(STEPS, { recursive: true, force: true });
  forgetRelease();
  for (const f of FAKES) rmSync(join(HOME, f), { force: true });
}

/** A Mac after "Wake your Daemon" and its tools (machine, mind and tools applied), with a Postgres of the owner's that asks for a password. */
function homeWithPostgres() {
  clean();
  mkdirSync(STEPS, { recursive: true });
  for (const [p, inputs] of [["machine", {}], ["mind", { model: "claude" }], ["tools", {}]] as const)
    writeFileSync(join(STEPS, `${p}.json`), JSON.stringify({ part: p, status: "ok", at: new Date().toISOString(), engine: "fake", summary: {}, inputs }));
  writeFileSync(join(HOME, ".fake-alta.json"), JSON.stringify({ model: "claude" }));
  writeFileSync(join(HOME, ".fake-openclaw-agents.json"), JSON.stringify({ main: "Nova" }));
  writeFileSync(join(HOME, ".fake-claude-login"), "");
  writeFileSync(join(HOME, ".fake-openclaw-models.json"), JSON.stringify({ defaultModel: "anthropic/claude-opus-5-5", resolvedDefault: "anthropic/claude-opus-5-5",
    auth: { runtimeAuthRoutes: [{ provider: "anthropic", runtime: "claude-cli", authProvider: "claude-cli", status: "indeterminate" }], providersWithOAuth: [] } }));
  writeFileSync(join(HOME, ".fake-host-found.json"), JSON.stringify({ found: ["postgres"], facts: { postgres: { port: 5432, version: "18", by: "Homebrew" } } }));
  writeFileSync(join(HOME, ".fake-database.json"), JSON.stringify({ provider: "existing", answers: true, access: false, password: PASSWORD, databases: [], features: ["vector"] }));
}

test.afterEach(() => clean());
test("a Postgres already on the machine: the question, its password in a secret field, the memory applied with it", async ({ page, request }) => {
  test.setTimeout(180_000);
  homeWithPostgres();
  await resetSave(request, "write");
  await answerChart(request, { needs: { mind: "claude" }, values: { name: "Nova" } });
  await api(request, "write", "POST", "/api/save", { v: 2, lang: "en", introSeen: true, onb: { at: "done", done: true }, seen: { "trailer:space": true } });
  await freshChecks(request);
  const bodies: string[] = [];
  page.on("request", (r: Request) => { if (r.url().includes("/api/")) bodies.push(r.url() + " " + (r.postData() ?? "")); });
  await page.setViewportSize({ width: 1400, height: 900 });
  const errors = await openGame(page, "write");
  await openInRail(page, "core.settle");

  // The question: both, Alta's own first; nothing is bound before the owner answers.
  const need = nowStep(page, "need-database");
  await expect(need).toBeVisible({ timeout: 20_000 });
  await expect(need.locator('[data-part="choice"]')).toHaveCount(2);
  await expect(need.locator('[data-part="choice"]').first()).toHaveAttribute("data-choice", "postgres-own");
  await expect(need.locator('[data-choice="postgres-existing"]')).toContainText("PostgreSQL 18, installed with Homebrew, on port 5432");
  expect(release()?.bindings?.database).toBeUndefined();
  await page.screenshot({ path: "test-results/database-1-question.png" });
  await pick(need, "postgres-existing");
  await expect.poll(() => release()?.bindings?.database, { timeout: 10_000 }).toBe("postgres-existing");

  // Its password: a secret field, sent once to the program's standard input, never in an argv, a URL or an answer.
  const signin = nowStep(page, "signin-need-postgres");
  await expect(signin).toBeVisible({ timeout: 20_000 });
  const secret = signin.locator("alta-secret-field").first();
  await expect(secret).toBeVisible({ timeout: 20_000 });
  expect(await page.locator('#rail input[type="password"]').count()).toBe(0);
  await page.screenshot({ path: "test-results/database-2-password.png" });
  const n = readCalls().length;
  await expect(signin).toContainText("Type your Postgres password below");
  await secret.click();
  await page.keyboard.type(PASSWORD);
  await expect(secret).toHaveAttribute("data-state", "filled");
  await signin.locator('alta-agreement [data-part="action"]').first().click();
  await proven(page, "signin-need-postgres");
  const set = readCalls().slice(n).find(c => c.bin === "alta-database" && c.argv[0] === "set");
  expect(set?.argv).toEqual(["set"]);
  expect(readCalls().some(c => c.argv.join(" ").includes(PASSWORD))).toBe(false);
  expect(bodies.some(b => b.split(" ")[0].includes(PASSWORD))).toBe(false);

  // The memory, with the owner's word.
  const memory = nowStep(page, "part-memory");
  await expect(memory).toBeVisible({ timeout: 20_000 });
  await expect(memory.locator("alta-plan-card").first()).toHaveAttribute("data-state", "planned", { timeout: 15_000 });
  await page.screenshot({ path: "test-results/database-3-memory.png" });
  writeFileSync(join(HOME, ".fake-database.json"), JSON.stringify({ provider: "existing", answers: true, access: true, password: PASSWORD, databases: ["gbrain"], features: ["vector"] }));
  await memory.locator('alta-agreement [data-part="action"]').first().click();
  await proven(page, "part-memory");
  const apply = readCalls().filter(c => c.bin === "alta-step" && c.argv[0] === "memory" && c.argv[1] === "apply").at(-1);
  expect(apply?.argv.join(" ")).toContain("--database existing");
  expect(memoryInputs()).toMatchObject({ database: "existing" });
  expect(await stepState(page, "need-database")).toBe("done");
  expect(railStep(page, "need-database")).toBeDefined();
  expect(errors).toEqual([]);
});

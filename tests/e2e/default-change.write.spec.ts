// The machine's default mind changed from System › Accounts, on a server of its own (capability install, the fakes in
// a temporary home, nothing of the developer's read): Alta OS Ready with Claude (each part's marker) and the morning
// brief agreed to, not Ready yet. "Add an account", then "Use" on a provider for thinking, opens the drawer: the
// providers this Mac can take, Claude marked current, then what changes (the two agents that follow, what leaves the machine, Claude
// kept). Picking the model on this machine says nothing leaves it; the one agreement writes the owner's
// answer, gives Alta OS a new revision and rewrites the brief's answer; the drawer says it, and the page then reads
// "A model on this machine" on Machine. In French, the same drawer in its words. Screenshots: test-results/ (and $ALTA_E2E_SHOTS).
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";

const ROOT = process.cwd(), FAKES = join(ROOT, "tests", "fakes");

const SHOTS = process.env.ALTA_E2E_SHOTS;
async function shot(page: Page, name: string) {
  await page.screenshot({ path: `test-results/${name}.png` });
  if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${name}.png`) }); }
}

// A sandboxed server, as tests/helpers/server.ts starts one: a temporary home, the fakes only, a Mac whatever runs it.
const HOME = mkdtempSync(join(tmpdir(), "world-e2e-default-"));
const env = {
  ALTA_USER_HOME: HOME, ALTA_SANDBOX: "1", ALTA_BIN_PATH: join(FAKES, "bin"), ALTA_OPENCLAW: join(FAKES, "openclaw", "openclaw"),
  FAKE_LOG: join(HOME, "calls.jsonl"), ALTA_TOKEN: "e2e-default-token", ALTA_HOST_MACHINE: "cpu:8,memory:16Gi,disk:100Gi,gpu:1",
  ALTA_HOST_OS: "macos", ALTA_HOST_ARCH: "arm64", XDG_CONFIG_HOME: join(HOME, ".config"), ALTA_CHARTS: join(ROOT, "examples/chart-agent"),
};
let srv: { base: string; proc: ChildProcess } | undefined;
/** Starts the server on a port the system picks and waits for the line that names it. */
async function launch(args: string[]) {
  const proc = spawn(process.execPath, [join(ROOT, "server/server.mjs"), "--port", "0", ...args], { env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
  let out = "";
  const port = await new Promise<number | undefined>(resolve => {
    const t = setTimeout(() => resolve(undefined), 10_000);
    const read = (c: Buffer) => { out += c; const m = /Alta server on 127\.0\.0\.1:(\d+)/.exec(out); if (m) { clearTimeout(t); resolve(Number(m[1])); } };
    proc.stdout!.on("data", read); proc.stderr!.on("data", read);
    proc.on("exit", () => { clearTimeout(t); resolve(undefined); });
  });
  if (port === undefined) { proc.kill(); throw new Error(`server did not start: ${out}`); }
  return { base: `http://127.0.0.1:${port}`, proc };
}
const post = async (path: string, body: unknown) => {
  const r = await fetch(srv!.base + path, { method: "POST", headers: { "X-Alta-Token": "e2e-default-token", Origin: srv!.base, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { status: r.status, body: await r.json() as any };
};
const release = (id: string) => JSON.parse(readFileSync(join(HOME, ".local/state/alta/charts", id, "release.json"), "utf8"));
const answers = () => JSON.parse(readFileSync(join(HOME, ".config/alta/onboarding.json"), "utf8"));

test.beforeAll(async () => {
  srv = await launch(["--allow-install", "--allow-setup"]);
  expect((await post("/api/charts/consent", { id: "alta-os" })).status).toBe(200);
  for (const [need, provider] of [["mind", "claude"], ["channel", "inbox"], ["embeddings", "ollama"]]) { const r = await post("/api/charts/answer", { id: "alta-os", need, provider }); expect(r, JSON.stringify(r.body)).toMatchObject({ status: 200 }); }
  for (const [value, answer] of Object.entries({ name: "Nova", slug: "nova", "display-name": "Nova Owner", language: "English", timezone: "Europe/Paris" })) {
    expect((await post("/api/charts/answer", { id: "alta-os", value, answer })).status).toBe(200);
  }
  const steps = join(HOME, ".local/state/alta/steps");
  mkdirSync(steps, { recursive: true });
  for (const [part, inputs] of [["machine", {}], ["mind", { model: "claude" }], ["tools", {}], ["memory", {}], ["agents", { channel: "none" }]] as const) {
    writeFileSync(join(steps, `${part}.json`), JSON.stringify({ part, status: "ok", at: new Date().toISOString(), engine: "fake", summary: {}, inputs }));
  }
  expect((await post("/api/charts/consent", { id: "morning-brief" })).status).toBe(200);
});
test.afterAll(() => srv?.proc.kill());

const errorsOf = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error" && !/status of 4\d\d/.test(m.text())) errors.push(m.text()); });
  return errors;
};

test("System › Accounts: the default mind changed for every agent that follows it, in one agreement", async ({ page }) => {
  test.setTimeout(90_000);
  const errors = errorsOf(page);
  await page.goto(`${srv!.base}/?t=e2e-default-token#system/accounts`);
  const addAccount = page.getByRole("button", { name: /^(Add an account|Ajouter un compte)$/ });
  await expect(addAccount).toBeVisible({ timeout: 20_000 });

  // French first: the drawer in its words, nothing changed.
  await page.getByRole("button", { name: "FR", exact: true }).click();
  await addAccount.click();
  await page.getByRole("dialog", { name: "Ajouter un compte" }).getByRole("button", { name: /^Utiliser ChatGPT pour/ }).click();
  const drawer = page.getByRole("dialog", { name: "Changer ce avec quoi les agents pensent" });
  await expect(drawer.locator('.sys-choice[data-provider="claude"] .sys-tag')).toHaveText("Actuel");
  await drawer.locator('.sys-choice[data-provider="local"]').click();
  await expect(drawer.locator('[data-line="data"] b')).toHaveText("Rien ne quitte cette machine");
  await expect(drawer.getByRole("button", { name: "Passer à Un modèle sur cette machine" })).toBeEnabled();
  await shot(page, "default-change-fr-1-plan");
  await drawer.getByRole("button", { name: "Fermer" }).click();
  await expect(drawer).toHaveCount(0);
  expect(answers().model).not.toBe("local");

  // English: the plan, then the agreement.
  await page.getByRole("button", { name: "EN", exact: true }).click();
  await addAccount.click();
  await page.getByRole("dialog", { name: "Add an account" }).getByRole("button", { name: "Use ChatGPT for thinking" }).click();
  const d = page.getByRole("dialog", { name: "Change what the agents think with" });
  await expect(d.locator(".sys-drawer-lead")).toContainText("Today: Claude");
  await d.locator('.sys-choice[data-provider="local"]').click();
  await expect(d.locator('[data-line="follow"] b')).toHaveText("2 agents think with A model on this machine");
  await expect(d.locator('[data-line="data"] b')).toHaveText("Nothing leaves this machine");
  await expect(d.locator('[data-line="stays"] b')).toHaveText("Claude is kept");
  await shot(page, "default-change-en-1-plan");
  await d.getByRole("button", { name: "Change to A model on this machine" }).click();
  await expect(d.locator(".sys-done > .sys-done-head")).toHaveText("2 agents now use A model on this machine.", { timeout: 20_000 });
  // The page reads the document again; the drawer keeps saying what was done.
  await page.waitForTimeout(1500);
  await expect(d.locator(".sys-done > .sys-done-head")).toBeVisible();
  await shot(page, "default-change-en-2-done");

  // Written: the owner's answer, Alta OS's new revision, the brief's answer rewritten (not Ready yet).
  expect(answers().model).toBe("local");
  expect(release("alta-os")).toMatchObject({ revision: 2, bindings: { mind: "local" } });
  expect(release("morning-brief")).toMatchObject({ revision: 1, bindings: { mind: "local" } });

  await d.getByRole("button", { name: "Close" }).click();
  // A model on this machine is no account: the default is now said on Machine, with its Change.
  await page.goto(`${srv!.base}/?t=e2e-default-token#system/machine`);
  await expect(page.locator('.sys-which .system-kv-row[data-kind="mind"] dd').first()).toHaveText(/^A model on this machine/, { timeout: 30_000 });
  expect(errors).toEqual([]);
});

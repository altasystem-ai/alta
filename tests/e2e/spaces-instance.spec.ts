// The page of one instance, in Alta OS's own page. On the demo server: what waits from it, what it wrote by kind, its
// threads with the other agents; the page opened alone (no server: the UI library's demo) shows the instance's settings. On a server of
// its own (a temporary home, the fakes): a thread stopped from that page, the space's threads paused then resumed.
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { SERVERS } from "./fixtures";

const ROOT = process.cwd();
const FAKES = join(ROOT, "tests", "fakes");

const errorsOf = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error" && !/the server responded with a status of 4\d\d/.test(m.text())) errors.push(m.text()); });
  return errors;
};
const demo = (hash: string) => `${SERVERS.demo.base}/?t=${SERVERS.demo.token}#${hash}`;

test.describe("on the demo machine", () => {
  test("the page of an instance: what waits from it, what it wrote by kind, its threads", async ({ page }) => {
    const errors = errorsOf(page);
    await page.goto(demo("spaces/bakery/agents/marketing-machine"));
    await expect(page.locator('[data-part="role"]')).toHaveText("Member of the workspace");
    await expect(page.locator('[data-part="agents"]')).toHaveText("Agents: Iris");
    const waits = page.locator('[data-part="waits"] [data-decision]');
    await expect(waits).toHaveCount(2);
    await expect(waits.nth(0).locator("a")).toHaveAttribute("href", `#spaces/bakery/decisions/${encodeURIComponent("step:wk51-bakery-seo:choose")}`);
    const docs = page.locator('[data-part="documents"]');
    await expect(docs.locator('[data-kind="marketing-machine.article"] .instance-kind')).toHaveText("Article");
    await expect(docs.locator('[data-document="d-20261214-k3p9qa"] a')).toHaveAttribute("href", "#spaces/bakery/knowledge/d-20261214-k3p9qa");
    const threads = page.locator('[data-part="threads"] [data-thread]');
    await expect(threads).toHaveCount(2);
    await expect(threads.nth(0)).toHaveAttribute("data-thread", "th-p7w2n5c8r4ze");
    // The threads are told here, and nowhere else: no page of their own to open.
    await expect(page.locator('a[href*="/threads"]')).toHaveCount(0);

    await page.goto(demo("spaces/bakery/agents/team-lead"));
    await expect(page.locator('[data-part="role"]')).toHaveText("Lead of the workspace");
    await expect(page.locator('[data-part="waits"]')).toContainText("Nothing waits from this agent.");
    await expect(page.locator('[data-part="documents"] [data-document]')).toHaveCount(2);
    await expect(page.locator('[data-part="documents"] [data-kind]').first()).toHaveAttribute("data-kind", "team-lead.decision-note");

    await page.goto(demo("spaces/bakery/agents/nothing-here"));
    await expect(page.locator('[data-part="missing"]')).toHaveText("The workspace bakery has no instance of nothing-here.");
    expect(errors).toEqual([]);
  });

  test("the page opened alone: the example's instance with its title and its settings", async ({ page }) => {
    const errors = errorsOf(page);
    await page.goto(`${SERVERS.demo.base}/#spaces/bakery/agents/marketing-machine`);
    await expect(page.locator('[data-part="title"]')).not.toHaveText("marketing-machine");
    await expect(page.locator('[data-part="settings"] [data-setting]').first()).toBeVisible();
    await expect(page.locator('[data-part="threads"] [data-thread]')).toHaveCount(2);
    expect(errors).toEqual([]);
  });
});

test.describe("on a machine of its own", () => {
  let server: ChildProcess | undefined;
  let home = "";
  const PORT = Number(process.env.ALTA_E2E_THREADS_PORT ?? SERVERS.demo.port + 22);
  const BASE = `http://127.0.0.1:${PORT}`;
  const TOKEN = "e2e-threads-token";
  const SPACE = "atelier";
  const ID = "th-e2e0threads1";
  const dir = () => join(home, ".local/share/alta/spaces", SPACE, "threads", ID);

  test.beforeAll(async () => {
    home = mkdtempSync(join(tmpdir(), "world-e2e-threads-"));
    server = spawn(process.execPath, [join(ROOT, "server/server.mjs"), "--port", String(PORT), "--allow-install"], {
      env: {
        ...process.env, ALTA_USER_HOME: home, ALTA_SANDBOX: "1", XDG_CONFIG_HOME: join(home, ".config"), ALTA_TOKEN: TOKEN,
        ALTA_BIN_PATH: join(FAKES, "bin"), ALTA_OPENCLAW: join(FAKES, "openclaw", "openclaw"), FAKE_LOG: join(home, "calls.jsonl"),
        ALTA_HOST_OS: "macos", ALTA_HOST_ARCH: "arm64", ALTA_HOST_MACHINE: "cpu:8,memory:16Gi,disk:100Gi,gpu:1",
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    await new Promise<void>((ok, ko) => {
      let out = "";
      const t = setTimeout(() => ko(new Error(`the server did not start: ${out}`)), 20_000);
      const read = (c: Buffer) => { out += c; if (/Alta server on 127\.0\.0\.1:\d+/.test(out)) { clearTimeout(t); ok(); } };
      server!.stdout!.on("data", read); server!.stderr!.on("data", read);
    });
    // The space, added by its route (the machine's document is written then), and a thread as the engine keeps it
    // (alta-thread-0.1 §5): waiting for the receiver's turn.
    const r = await fetch(`${BASE}/api/spaces`, { method: "POST", headers: { "X-Alta-Token": TOKEN, Origin: BASE, "Content-Type": "application/json" }, body: JSON.stringify({ id: SPACE, title: "Atelier" }) });
    expect(r.status).toBe(201);
    mkdirSync(join(dir(), "turns"), { recursive: true });
    const now = new Date().toISOString();
    writeFileSync(join(dir(), "thread.json"), JSON.stringify({
      schema: "alta.thread/0.1", id: ID, space: SPACE, kind: "ask", subject: "Which page is slow",
      from: { chart: "team-lead", agent: "director" }, to: { chart: "marketing-machine", agent: "marketer" }, depth: 0,
      state: "waiting", waiting: "to", limits: { turns: 6, timeout: "30m" }, turns: [{ n: 1, by: "from", at: now, chars: 46 }], opened: now,
    }));
    writeFileSync(join(dir(), "turns/1.md"), "Which page is slow? <img src=x onerror=alert(1)>");
  });
  // The server gone first: it still writes in its home as it stops.
  test.afterAll(async () => {
    if (server && server.exitCode === null) { const gone = new Promise(ok => server!.once("exit", ok)); server.kill(); await gone; }
    rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  });

  test("the page of an agent: a thread that waits is stopped, the threads paused, told while paused, then resumed", async ({ page }) => {
    test.setTimeout(60_000);
    const errors = errorsOf(page);
    const paused = () => JSON.parse(readFileSync(join(home, ".local/state/alta/spaces", SPACE, "threads.json"), "utf8")).paused as boolean;
    // The space with two agents, as the machine's document names them (nothing is installed on this machine).
    const like = JSON.parse(readFileSync(join(ROOT, "content/demo/system.demo.json"), "utf8")).releases.find((r: any) => r.chart === "marketing-machine" && r.space === "bakery");
    await page.route("**/api/system", async route => {
      const doc = await (await route.fetch()).json();
      const nothing = { space: SPACE, objects: [], sync: "unknown", health: "unknown" };
      doc.releases.push({ ...like, ...nothing }, { ...like, ...nothing, chart: "alone" });
      Object.assign(doc.spaces.find((x: any) => x.id === SPACE), { sync: "unknown", health: "unknown" });
      await route.fulfill({ json: doc });
    });
    await page.goto(`${BASE}/?t=${TOKEN}#spaces/${SPACE}/agents/marketing-machine`);
    const threads = page.locator('[data-part="threads"]');
    await threads.locator(`[data-thread="${ID}"] [data-part="stop"]`).click();
    await expect(threads.locator(".spaces-state")).toHaveText("Stopped", { timeout: 10_000 });
    await expect(threads.locator('[data-part="stop"]')).toHaveCount(0);
    expect(JSON.parse(readFileSync(join(dir(), "thread.json"), "utf8"))).toMatchObject({ state: "closed", result: { state: "stopped" } });
    await threads.locator('[data-part="pause"]').click();
    await expect(threads.locator('[data-part="threads-state"]')).toHaveText("The threads of the workspace are paused.", { timeout: 10_000 });
    expect(paused()).toBe(true);

    // An agent with no thread: nothing to show, but the pause is told, and ends from here.
    await page.goto(`${BASE}/?t=${TOKEN}#spaces/${SPACE}/agents/alone`);
    await expect(threads.locator("[data-thread]")).toHaveCount(0);
    await threads.locator('[data-part="resume"]').click();
    await expect(threads).toHaveCount(0, { timeout: 10_000 });
    expect(paused()).toBe(false);
    expect(errors).toEqual([]);
  });
});

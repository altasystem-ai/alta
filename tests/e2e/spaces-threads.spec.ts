// The tab Threads of a space and the page of one instance, in Alta OS's own page. On the demo server: the threads of
// the example space (waiting first, then closed; who to whom, the state, the turns against the limit), one thread
// open with its turns as text and its result linked to its document, a stop refused by the server in its own words;
// the page of each instance (what waits from it, what it wrote by kind, its threads); the page opened alone (no
// server: the UI library's demo) shows the instance's settings. On a server of its own (a temporary home, the fakes,
// the sandbox, the capability install to add the space, none to move threads): a thread the engine kept is listed, opened, stopped from the page, and
// the space's threads paused then resumed.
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
  test("the threads of the space: waiting first, then closed, with who, the state, the turns", async ({ page }) => {
    const errors = errorsOf(page);
    await page.goto(demo("spaces/bakery/threads"));
    await expect(page.locator('[data-part="counts"]')).toContainText("1 waiting");
    const groups = page.locator(".threads-group");
    await expect(groups).toHaveCount(2);
    await expect(groups.nth(0)).toHaveAttribute("data-group", "waiting");
    await expect(groups.nth(1)).toHaveAttribute("data-group", "closed");
    const open = page.locator('tr[data-thread="th-p7w2n5c8r4ze"]');
    await expect(open.locator('[data-part="between"]')).toHaveText("Iris to Ada");
    await expect(open.locator('[data-part="state"]')).toHaveText("Turn of Ada");
    await expect(open.locator('[data-part="turns"]')).toHaveText("1 of 6");
    const closed = page.locator('tr[data-thread="th-k3v9q2m7x1pa"]');
    await expect(closed.locator('[data-part="between"]')).toHaveText("Ada to Iris");
    await expect(closed.locator('[data-part="state"]')).toHaveText("Done");
    await expect(closed.locator('[data-part="turns"]')).toHaveText("4 of 6");
    await expect(closed.locator(".threads-kind")).toHaveText("Task article");
    // In French.
    await page.locator(".lang button", { hasText: "FR" }).click();
    await expect(closed.locator('[data-part="state"]')).toHaveText("Fait");
    await expect(open.locator('[data-part="between"]')).toHaveText("Iris à Ada");
    await page.locator(".lang button", { hasText: "EN" }).click();
    // Pausing is refused by the demo server, as written.
    await page.locator('[data-part="pause"]').click();
    await expect(page.locator('[data-part="refused"]')).toHaveText("Refused by the server: turned off.");
    expect(errors).toEqual([]);
  });

  test("one thread: its turns in order, as text; its result linked to its document; stop refused by the demo", async ({ page }) => {
    const errors = errorsOf(page);
    await page.goto(demo("spaces/bakery/threads"));
    await page.locator('tr[data-thread="th-k3v9q2m7x1pa"] .threads-subject').click();
    await expect(page).toHaveURL(/#spaces\/bakery\/threads\/th-k3v9q2m7x1pa$/);
    const turns = page.locator(".threads-turn");
    await expect(turns).toHaveCount(4);
    await expect(turns.nth(0)).toHaveAttribute("data-by", "from");
    await expect(turns.nth(0).locator(".threads-turn-who")).toContainText("Turn 1 · Ada");
    await expect(turns.nth(1).locator(".threads-turn-who")).toContainText("Turn 2 · Iris");
    await expect(turns.nth(2).locator(".threads-turn-text")).toHaveText("Only that it exists, every Sunday. No price.");
    await expect(page.locator('[data-part="note"]')).toHaveText("Two versions, one short.");
    const doc = page.locator('[data-part="document"]');
    await expect(doc).toHaveAttribute("href", "#spaces/bakery/knowledge/d-20261214-t4r7nd");
    // A closed thread offers no stop.
    await expect(page.locator('[data-part="stop"]')).toHaveCount(0);

    await page.goto(demo("spaces/bakery/threads/th-p7w2n5c8r4ze"));
    await expect(page.locator(".threads-turn")).toHaveCount(1);
    await expect(page.locator('[data-part="result"]')).toContainText("No result yet");
    await page.locator('[data-part="stop"]').click();
    await expect(page.locator('[data-part="refused"]')).toHaveText("Refused by the server: turned off.");

    await page.goto(demo("spaces/bakery/threads/th-000000000000"));
    await expect(page.locator('[data-part="missing"]')).toHaveText("This workspace has no thread “th-000000000000”.");
    expect(errors).toEqual([]);
  });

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
    await expect(threads.nth(0).locator("a")).toHaveAttribute("href", "#spaces/bakery/threads/th-p7w2n5c8r4ze");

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
    await page.goto(`${SERVERS.demo.base}/#spaces/bakery/threads/th-p7w2n5c8r4ze`);
    await expect(page.locator('[data-part="stop"]')).toBeDisabled();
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

  test("a thread is listed, opened as text, stopped from the page; the space's threads paused and resumed", async ({ page }) => {
    test.setTimeout(60_000);
    const errors = errorsOf(page);
    await page.goto(`${BASE}/?t=${TOKEN}#spaces/${SPACE}/threads`);
    const row = page.locator(`tr[data-thread="${ID}"]`);
    await expect(row.locator('[data-part="state"]')).toHaveText("Turn of marketer");
    await row.locator(".threads-subject").click();
    // The words of a turn are text: nothing of them becomes an element.
    await expect(page.locator(".threads-turn-text")).toHaveText("Which page is slow? <img src=x onerror=alert(1)>");
    await expect(page.locator(".threads-turn img")).toHaveCount(0);
    await page.locator('[data-part="stop"]').click();
    await expect(page.locator(".threads-one")).toHaveAttribute("data-state", "closed", { timeout: 10_000 });
    await expect(page.locator(".threads-one-line [data-part=\"state\"]")).toHaveText("Stopped");
    await expect(page.locator('[data-part="stop"]')).toHaveCount(0);
    const kept = JSON.parse(readFileSync(join(dir(), "thread.json"), "utf8"));
    expect(kept).toMatchObject({ state: "closed", result: { state: "stopped" } });

    await page.goto(`${BASE}/?t=${TOKEN}#spaces/${SPACE}/threads`);
    await expect(page.locator('[data-part="counts"]')).toContainText("0 waiting · 1 opened today · 1 stopped today");
    await page.locator('[data-part="pause"]').click();
    await expect(page.locator('[data-part="paused"]')).toBeVisible({ timeout: 10_000 });
    expect(JSON.parse(readFileSync(join(home, ".local/state/alta/spaces", SPACE, "threads.json"), "utf8")).paused).toBe(true);
    await page.locator('[data-part="resume"]').click();
    await expect(page.locator('[data-part="paused"]')).toHaveCount(0, { timeout: 10_000 });
    expect(JSON.parse(readFileSync(join(home, ".local/state/alta/spaces", SPACE, "threads.json"), "utf8")).paused).toBe(false);
    expect(errors).toEqual([]);
  });
});

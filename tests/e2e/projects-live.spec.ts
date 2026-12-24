// A project's context and an agent's dashboard played to the end on a server of its own (a temporary home, the fake
// programs, the sandbox, the capabilities ask and install, Alta OS's page as built): the owner writes the project's
// instructions and marks a file of its folder, a session is started in the project, and the fake runtime is
// given the context with that first turn (its own file of sessions says so) while the page shows the owner's words
// alone, again after a reload; then two files written in the project's folder `dashboards/`, as an agent writes them,
// appear on the page Dashboards and open in their frame. The demo and write servers of playwright.config.ts are demo
// machines, which change no project.
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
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

test.describe("on a machine of its own, with the fake runtime", () => {
  let server: ChildProcess | undefined;
  let home = "", folder = "";
  const PORT = Number(process.env.ALTA_E2E_PROJECTS_PORT ?? SERVERS.demo.port + 21);
  const BASE = `http://127.0.0.1:${PORT}`;
  const TOKEN = "e2e-projects-token";
  const fake = (): { messages: { role: string; text: string }[] }[] => { try { return Object.values(JSON.parse(readFileSync(join(home, ".fake-openclaw-sessions.json"), "utf8")).sessions); } catch { return []; } };

  test.beforeAll(async () => {
    home = realpathSync(mkdtempSync(join(tmpdir(), "world-e2e-projects-")));
    folder = join(home, "code", "site");
    mkdirSync(join(folder, ".git"), { recursive: true });
    mkdirSync(join(folder, "docs"));
    writeFileSync(join(folder, "docs/prices.md"), "# Prices\n" + "croissant 1.40\n".repeat(140));
    writeFileSync(join(folder, ".env"), "TOKEN=never-listed\n");
    mkdirSync(join(home, ".config/alta"), { recursive: true });
    writeFileSync(join(home, ".config/alta/spaces.json"), JSON.stringify({ format: "alta.spaces/0.1", spaces: [{ id: "default", title: "This machine", createdAt: "2026-12-14T10:00:00Z", projects: [{ id: "site", title: "Site", path: folder, createdAt: "2026-12-14T11:00:00Z" }] }] }));
    writeFileSync(join(home, ".fake-openclaw-sessions.json"), JSON.stringify({ sessions: {} }));
    server = spawn(process.execPath, [join(ROOT, "server/server.mjs"), "--port", String(PORT), "--allow-install", "--allow-ask"], {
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
  });
  // The server gone first: it still writes in its home as it stops.
  test.afterAll(async () => {
    if (server && server.exitCode === null) { const gone = new Promise(ok => server!.once("exit", ok)); server.kill(); await gone; }
    if (home) rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  });

  test("the context written, a session started in the project, the runtime given the context; a dashboard written, listed and opened", async ({ page, request }) => {
    test.setTimeout(90_000);
    const errors = errorsOf(page);
    const H = { "X-Alta-Token": TOKEN, Origin: BASE, "Content-Type": "application/json" };
    // A new home has no document of the machine yet: a change to its spaces has the server write it.
    expect((await request.post(`${BASE}/api/spaces/default/title`, { headers: H, data: { title: "This machine" } })).status()).toBe(200);
    await expect.poll(async () => (await request.get(`${BASE}/api/system`, { headers: H })).status(), { timeout: 20_000 }).toBe(200);
    await page.goto(`${BASE}/?t=${TOKEN}#spaces/default/projects/site/context`);
    await expect(page.locator("#space-project h1")).toHaveText("Site");

    // The instructions, written and kept in the spaces file.
    await page.locator('[data-part="instructions"] [data-part="edit"]').click();
    await page.locator('textarea[name="instructions"]').fill("Prices come from docs/prices.md, never from the code.");
    await page.locator('[data-part="instructions"] button[type="submit"]').click();
    await expect(page.locator('[data-part="instructions-text"]')).toHaveText("Prices come from docs/prices.md, never from the code.");

    // A file of the folder, marked from its read-only listing: no hidden file is offered.
    await page.locator('[data-part="add-file"]').click();
    const picker = page.locator('[data-part="file-picker"]');
    await expect(picker.locator("[data-entry]")).toHaveCount(1);
    await picker.locator('button[data-entry="docs"]').click();
    await picker.locator('span[data-entry="docs/prices.md"] [data-part="mark"]').click();
    await expect(page.locator('li[data-file="docs/prices.md"]')).toContainText("2.1 KB");
    await picker.locator('[data-part="picker-close"]').click();
    const kept = JSON.parse(readFileSync(join(home, ".config/alta/spaces.json"), "utf8")).spaces[0].projects[0];
    expect(kept.context).toEqual({ instructions: "Prices come from docs/prices.md, never from the code.", files: ["docs/prices.md"] });

    // The overview says what the sessions are given. This machine's document names no agent yet (no runtime was
    // installed through it), so the session is started as the page starts it: POST /api/sessions with the project.
    await page.locator('.project-tabs a[data-tab="overview"]').click();
    await expect(page.locator('[data-part="context-summary"]')).toContainText("Prices come from docs/prices.md");
    const started = await request.post(`${BASE}/api/sessions`, { headers: H, data: { space: "default", agent: { chart: "runtime-openclaw", agent: "main" }, project: "site", text: "Raise the croissant to 1.50" } });
    expect(started.status()).toBe(201);
    const id = (await started.json()).session.id;
    await page.evaluate(h => { location.hash = h; }, `sessions/id/${id}`);
    await expect(page.locator("#sessions")).toContainText("Heard:");
    await expect(page.locator("#sessions .session-owner").first()).toHaveText(/^Raise the croissant to 1\.50\d/);

    // What the runtime was given with that first turn: the context, framed, then the owner's words.
    await expect.poll(() => fake().flatMap(s => s.messages).filter(m => m.role === "user").length).toBe(1);
    const first = fake().flatMap(s => s.messages).find(m => m.role === "user")!.text;
    expect(first).toBe("<session-context>\nProject: Site\n\nInstructions of the project, written by its owner:\nPrices come from docs/prices.md, never from the code.\n\n"
      + "Context files of the project (paths in this session's folder; read them when the work needs them):\n- docs/prices.md (2 KB)\n</session-context>\n\nRaise the croissant to 1.50");

    // Read again from the runtime after a reload: still the owner's words alone.
    await page.reload();
    await expect(page.locator("#sessions .session-owner").first()).toHaveText(/^Raise the croissant to 1\.50\d/);
    // The session is listed under its project.
    await page.evaluate(() => { location.hash = "spaces/default/projects/site/sessions"; });
    await expect(page.locator(".project-sessions a[data-session]")).toHaveCount(1);
    await expect(page.locator(".project-sessions a[data-session]")).toContainText("Raise the croissant to 1.50");

    // An agent writes a dashboard in the project's folder: two files. It is listed, and opens in its frame.
    mkdirSync(join(folder, "dashboards"));
    writeFileSync(join(folder, "dashboards/prices.html"), "<!doctype html><meta charset=\"utf-8\"><title>Prices</title><h1 id=\"t\">Prices</h1><script>document.getElementById('t').textContent += ' · 1.50'; fetch('/api/system').catch(() => { document.title = 'no network'; });</script>");
    writeFileSync(join(folder, "dashboards/prices.json"), JSON.stringify({ schema: "alta.dashboard/0.1", title: { en: "Prices of the week", fr: "Prix de la semaine" } }));
    writeFileSync(join(folder, "dashboards/broken.html"), "<h1>Not listed</h1>");
    await page.evaluate(() => { location.hash = "dashboards"; });
    const cards = page.locator('#dashboards[data-view="gallery"] li[data-dashboard]');
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toContainText("Prices of the week");
    await expect(cards.first()).toContainText("Site");
    await cards.first().locator("a.dashboard-card").click();
    await expect(page.locator("iframe.dashboard-frame")).toHaveAttribute("sandbox", "allow-scripts");
    // Its own script ran; its request to the server did not leave the frame.
    await expect(page.frameLocator("iframe.dashboard-frame").locator("h1")).toHaveText("Prices · 1.50");
    expect(errors.filter(e => !/Content Security Policy|Refused to connect|violates the following/.test(e))).toEqual([]);
    await page.screenshot({ path: test.info().outputPath("dashboard-open.png") });
  });
});

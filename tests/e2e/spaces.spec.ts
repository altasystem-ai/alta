// The pages of spaces in Alta OS's own page. On the demo server: the list (the example space with its lead, its member
// and what waits, as the queue counts it), the left bar and its workspace picker, one space on its tab Team, and a change refused
// by the server with its own words. On a server of its own (a temporary home, the fakes, the sandbox, the
// capability install, Alta OS's page as built in desktop/ui-dist): a space added (its id proposed from its name, a
// second one with the same id refused as the server writes it), renamed, given a place to talk, then removed after
// its plan. The demo and write servers of playwright.config.ts are both demo machines, which change no space.
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { SERVERS } from "./fixtures";

// A request still answered through a route when a test ends is no failure of the file.
test.afterEach(({ page }) => page.unrouteAll({ behavior: "ignoreErrors" }));

const ROOT = process.cwd();
const FAKES = join(ROOT, "tests", "fakes");

const errorsOf = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error" && !/the server responded with a status of 4\d\d/.test(m.text())) errors.push(m.text()); });
  return errors;
};
const card = (page: Page, id: string) => page.locator(`.spaces-list > li[data-space="${id}"]`);

test.describe("on the demo machine", () => {
  test("the list: the example space, its lead and member, what waits; the left bar", async ({ page }) => {
    const errors = errorsOf(page);
    await page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}#spaces`);
    await expect(page.locator("#spaces h1")).toHaveText("Workspaces");
    await expect(page.locator(".spaces-list > li")).toHaveCount(2);
    await expect(card(page, "default").locator(".spaces-card-title")).toHaveText("This machine");
    const bakery = card(page, "bakery");
    await expect(bakery.locator(".spaces-card-title")).toHaveText("Corner Bakery");
    await expect(bakery.locator('[data-part="lead"]')).toContainText("Ada");
    await expect(bakery.locator('[data-part="lead"]')).toContainText("team-lead");
    await expect(bakery.locator('[data-part="members"]')).toContainText("Iris");
    await expect(bakery.locator('[data-part="waiting"]')).toHaveText("2 decisions");
    // `default` is never removed: no Remove on its card.
    await expect(card(page, "default").getByRole("button", { name: "Remove" })).toHaveCount(0);
    // The list of workspaces is no entry of the left bar: it opens from the picker at its foot. Home counts the
    // decisions that wait in the workspace shown (the first, none kept yet): nothing here.
    await expect(page.locator(".nav-item[aria-current]")).toHaveCount(0);
    await expect(page.locator('a.nav-item[href="#home"]')).toBeVisible();
    await expect(page.locator('li:has(> a.nav-item[href="#home"]) .nav-count')).toHaveCount(0);
    await page.locator(".ws-button").click();
    await expect(page.locator(".ws-manage")).toHaveAttribute("href", "#spaces");
    // In French.
    await page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}#spaces`);
    await page.locator(".lang button", { hasText: "FR" }).click();
    await expect(page.locator("#spaces h1")).toHaveText("Espaces de travail");
    await expect(card(page, "bakery").locator('[data-part="waiting"]')).toHaveText("2 décisions");
    await page.locator(".lang button", { hasText: "EN" }).click();
    expect(errors).toEqual([]);
  });

  test("the pages show the document as the window reads it: a failed read keeps them, a first one comes back, a new title shows", async ({ page }) => {
    let title = "Corner Bakery", down = true, reads = 0;
    await page.route("**/api/system", async r => {
      if (down) { reads++; await r.fulfill({ status: 500, json: { error: "server error" } }); return; }
      const doc = await (await r.fetch()).json();
      doc.spaces.find((s: { id: string }) => s.id === "bakery").title = title;
      await r.fulfill({ json: doc });
    });
    // The window reads the document again as it does when it comes back to the front.
    const again = () => page.evaluate(() => { document.dispatchEvent(new Event("visibilitychange")); });
    await page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}#spaces`);
    await expect(page.locator("#spaces [role=alert]")).toHaveText("The workspaces cannot be read: server error");
    down = false;
    await again();
    await expect(card(page, "bakery").locator(".spaces-card-title")).toHaveText("Corner Bakery");
    const before = reads;
    down = true;
    await again();
    await expect.poll(() => reads).toBeGreaterThan(before);
    await expect(page.locator("#spaces [role=alert]")).toHaveCount(0);
    await expect(card(page, "bakery")).toBeVisible();
    down = false; title = "Harbour Bakery";
    await again();
    await expect(card(page, "bakery").locator(".spaces-card-title")).toHaveText("Harbour Bakery");
  });

  test("the workspace shown, at the foot of the left bar: picked from its list, with what waits in each", async ({ page }) => {
    const errors = errorsOf(page);
    await page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}#spaces`);
    const button = page.locator(".ws-button");
    await expect(button).toHaveAttribute("data-space", "default");
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await button.click();
    await expect(page.locator(".ws-option")).toHaveCount(2);
    await expect(page.locator('.ws-option[data-space="default"]')).toHaveAttribute("aria-current", "true");
    await expect(page.locator('.ws-option[data-space="bakery"] .ws-count')).toHaveText("2");
    await page.locator('.ws-option[data-space="bakery"]').click();
    await expect(page).toHaveURL(/#spaces\/bakery$/);
    await expect(page.locator(".ws-pop")).toHaveCount(0);
    await expect(button).toHaveAttribute("data-space", "bakery");
    // Kept on a page that names no workspace; Charts names it, and its Change opens the picker.
    await page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}#charts`);
    await expect(button).toHaveAttribute("data-space", "bakery");
    await expect(page.locator(".charts-space")).toContainText("Corner Bakery");
    await page.locator(".charts-space button").click();
    await expect(page.locator(".ws-pop")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator(".ws-pop")).toHaveCount(0);
    expect(errors).toEqual([]);
  });
  test("one space on its tab Team: each instance with its role and a link to its page; its views in the left bar; Add", async ({ page }) => {
    const errors = errorsOf(page);
    await page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}#spaces`);
    await card(page, "bakery").locator(".spaces-card-title a").click();
    await expect(page).toHaveURL(/#spaces\/bakery$/);
    await expect(page.locator("#space h1")).toHaveText("Corner Bakery");
    // Configure is open on the views of the workspace opened: Team is the page shown. Home counts what waits in it.
    await expect(page.locator('a.nav-item[href="#spaces/bakery"]')).toHaveAttribute("aria-current", "page");
    await expect(page.locator('li:has(> a.nav-item[href="#home"]) .nav-count')).toHaveText("2");
    await expect(page.locator("#space .eyebrow")).toHaveText("Team");
    const lead = page.locator('.space-team-grid > li[data-chart="team-lead"]');
    await expect(lead.locator(".space-member-role")).toHaveText("Lead");
    await expect(lead.locator(".space-member-name")).toHaveText("Ada");
    await expect(page.locator('.space-team-grid > li[data-chart="marketing-machine"] .space-member-role')).toHaveText("Member");
    await expect(page.locator('[data-part="add"]')).toHaveAttribute("href", "#spaces/bakery/add");
    await lead.locator("a").click();
    await expect(page).toHaveURL(/#spaces\/bakery\/agents\/team-lead$/);
    await expect(page.locator("#space-instance")).toBeVisible();
    for (const tab of ["knowledge", "decisions", "threads"]) {
      await page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}#spaces/bakery/${tab}`);
      // Decisions opens from Home: it is no entry of the left bar.
      if (tab !== "decisions") await expect(page.locator(`a.nav-item[href="#spaces/bakery/${tab}"]`)).toHaveAttribute("aria-current", "page");
      await expect(page.locator(`.space-body[data-tab="${tab}"]`)).toBeVisible();
    }
    await page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}#spaces/nowhere`);
    await expect(page.locator("#spaces .notice")).toHaveText("This machine has no workspace “nowhere”.");
    expect(errors).toEqual([]);
  });

  test("an instance with something to do: its card and its page say what is missing, in the document's words", async ({ page }) => {
    const errors = errorsOf(page);
    // The demo document, with one skill of the director missing and the todo that names it (alta-system-1 §6).
    await page.route("**/api/system", async route => {
      const doc = await (await route.fetch()).json();
      const r = doc.releases.find((x: any) => x.chart === "team-lead" && x.space === "bakery");
      const id = "maya-mac/bakery/team-lead/skill/lead-interview";
      r.objects.push({ kind: "skill", id, title: { en: "The interview of the owner", fr: "L'entretien avec le propriétaire" }, sync: "out-of-sync", health: "missing", reason: "ObjectMissing", since: doc.at });
      r.sync = "out-of-sync"; r.health = "missing";
      Object.assign(doc.spaces.find((x: any) => x.id === "bakery"), { sync: r.sync, health: r.health });   // the worst of its releases
      doc.todo.push({ chart: "team-lead", space: "bakery", step: "part-agent", title: { en: "Create the agent director", fr: "Créer l'agent director" }, why: "ObjectMissing", needs: "person", objects: [id] });
      await route.fulfill({ json: doc });
    });
    await page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}#spaces/bakery`);
    const lead = page.locator('.space-team-grid > li[data-chart="team-lead"]');
    await expect(lead.locator(".space-member-state")).toHaveText("Missing");
    await expect(lead.locator('[data-part="about"]')).toHaveText("About: The interview of the owner");
    await expect(lead.locator('[data-part="todo-title"]')).toHaveText("To do: Create the agent director");
    // A member with nothing to do shows nothing more.
    await expect(page.locator('.space-team-grid > li[data-chart="marketing-machine"] [data-part="todo"]')).toHaveCount(0);
    await lead.locator("a").click();
    await expect(page.locator('#space-instance [data-part="about"]')).toHaveText("About: The interview of the owner");
    await expect(page.locator('#space-instance [data-part="todo-title"]')).toHaveText("To do: Create the agent director");
    // On its page, the todo leads to its step (in the card, itself a link, it does not).
    await expect(page.locator('#space-instance [data-part="todo-resume"]')).toHaveAttribute("href", "#setup/team-lead/part-agent?space=bakery");
    expect(errors).toEqual([]);
  });

  test("a change is refused by the demo server, in its own words", async ({ page }) => {
    await page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}#spaces`);
    await page.getByRole("button", { name: "Add a workspace" }).click();
    await page.locator('.spaces-panel input[name="title"]').fill("Atelier Nord");
    await expect(page.locator('.spaces-panel input[name="id"]')).toHaveValue("atelier-nord");
    await page.locator(".spaces-panel").getByRole("button", { name: "Add the workspace" }).click();
    // The demo server holds no capability: the route is turned off before it is reached.
    await expect(page.locator('[data-part="refused"]')).toHaveText("Refused by the server: turned off. The server of Alta OS was started without the right to install: a workspace can be read, not changed.");
  });
});

test.describe("on a machine of its own", () => {
  let server: ChildProcess | undefined;
  let home = "";
  const PORT = Number(process.env.ALTA_E2E_SPACES_PORT ?? SERVERS.demo.port + 20);
  const BASE = `http://127.0.0.1:${PORT}`;
  const TOKEN = "e2e-spaces-token";

  test.beforeAll(async () => {
    home = mkdtempSync(join(tmpdir(), "world-e2e-spaces-"));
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
  });
  // The server gone first: it still writes in its home as it stops.
  test.afterAll(async () => {
    if (server && server.exitCode === null) { const gone = new Promise(ok => server!.once("exit", ok)); server.kill(); await gone; }
    rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  });

  test("a space added, a second one with its id refused, renamed, given a place to talk, then removed", async ({ page }) => {
    test.setTimeout(60_000);
    const errors = errorsOf(page);
    await page.goto(`${BASE}/?t=${TOKEN}#spaces`);
    await expect(page.locator("#spaces h1")).toHaveText("Workspaces");

    // Added: the id proposed from the name; the page then says what comes next.
    await page.getByRole("button", { name: "Add a workspace" }).click();
    await page.locator('.spaces-panel input[name="title"]').fill("Atelier Nord");
    await expect(page.locator('.spaces-panel input[name="id"]')).toHaveValue("atelier-nord");
    await page.locator(".spaces-panel").getByRole("button", { name: "Add the workspace" }).click();
    await expect(page.locator(".spaces-done")).toContainText("Atelier Nord is added. Its lead comes next.");
    await expect(page.locator(".spaces-done a")).toHaveAttribute("href", "#spaces/atelier-nord/add");
    await expect(card(page, "atelier-nord").locator(".spaces-card-title")).toHaveText("Atelier Nord", { timeout: 10_000 });
    const spaces = () => JSON.parse(readFileSync(join(home, ".config/alta/spaces.json"), "utf8")).spaces.map((s: { id: string; title: string }) => `${s.id}:${s.title}`);
    expect(spaces()).toEqual(["default:This machine", "atelier-nord:Atelier Nord"]);

    // The same id again: the server's refusal, as written.
    await page.getByRole("button", { name: "Add a workspace" }).click();
    await page.locator('.spaces-panel input[name="title"]').fill("Another");
    await page.locator('.spaces-panel input[name="id"]').fill("atelier-nord");
    await page.locator(".spaces-panel").getByRole("button", { name: "Add the workspace" }).click();
    await expect(page.locator('[data-part="refused"]')).toHaveText("Refused by the server: the space atelier-nord exists.");
    await page.locator(".spaces-panel").getByRole("button", { name: "Cancel" }).click();

    // Renamed: only the title changes.
    await card(page, "atelier-nord").getByRole("button", { name: "Rename" }).click();
    await page.locator('.spaces-panel input[name="title"]').fill("Atelier du Nord");
    await page.locator(".spaces-panel").getByRole("button", { name: "Save" }).click();
    await expect(card(page, "atelier-nord").locator(".spaces-card-title")).toHaveText("Atelier du Nord", { timeout: 10_000 });
    expect(spaces()).toEqual(["default:This machine", "atelier-nord:Atelier du Nord"]);

    // A place to talk: what is done by hand is said; the group is written in the space.
    await card(page, "atelier-nord").getByRole("button", { name: "Where to talk" }).click();
    // Optional, and a group on Telegram only: the hand's part is Telegram's own limit.
    await expect(page.locator(".spaces-panel-lead")).toContainText("Optional.");
    await expect(page.locator(".spaces-steps")).toContainText("A Telegram bot cannot create a group.");
    await expect(page.locator('.spaces-panel select[name="provider"] option')).toHaveText(["Telegram"]);
    await page.locator(".spaces-panel").getByRole("button", { name: "Add the group" }).click();
    await expect(page.locator(".spaces-panel .spaces-groups")).toContainText("Atelier du Nord");
    const talk = JSON.parse(readFileSync(join(home, ".config/alta/spaces.json"), "utf8")).spaces[1].talk;
    expect(talk).toEqual([{ id: "atelier-du-nord", title: "Atelier du Nord", provider: "telegram", for: "all" }]);
    await page.locator(".spaces-panel").getByRole("button", { name: "Close" }).click();

    // Removed after its plan: no chart to remove first, the space leaves the file.
    await card(page, "atelier-nord").getByRole("button", { name: "Remove" }).click();
    await expect(page.locator('[data-part="plan"]')).toContainText("The workspace leaves the workspaces file");
    await page.locator(".spaces-panel").getByRole("button", { name: "Remove Atelier du Nord" }).click();
    await expect(page.locator(".spaces-done")).toContainText("Atelier du Nord is removed.");
    await expect(card(page, "atelier-nord")).toHaveCount(0, { timeout: 10_000 });
    expect(spaces()).toEqual(["default:This machine"]);
    expect(errors).toEqual([]);
  });
});

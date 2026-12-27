// Adding a chart to a space, from Alta OS's own page. On the demo server: the example space's catalog and one chart,
// shown only. On a server of its own (a temporary home, the fakes, the sandbox, the capability install, Alta OS's page
// as built in desktop/ui-dist): a space and its channel group added through the routes; its catalog greys the member
// that needs a lead, and the server refuses its consent (RoleMissing); the lead added through every card of the
// drawer, its channel sent to the group picked; the member then added; a value of the lead changed in its space; the
// member's removal started from its address in the space; the Charts page asking which space for a chart of space
// scope; and a connector, never a card, opening its add drawer from its address. The machine's own charts (alta-os,
// flows-inngest) are recorded through the route first, as a machine that went through its setup has them: their own
// install is the setup's, not this page's.
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { SERVERS, versionOf, speak } from "./fixtures";

const ROOT = process.cwd();
const FAKES = join(ROOT, "tests", "fakes");

const errorsOf = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error" && !/the server responded with a status of 4\d\d/.test(m.text())) errors.push(m.text()); });
  return errors;
};
const card = (page: Page, id: string) => page.locator(`.space-add-list > li[data-chart="${id}"]`);

test.describe("on the demo machine", () => {
  test("the example space's catalog and one chart, shown only", async ({ page }) => {
    const errors = errorsOf(page);
    await page.goto(`${SERVERS.demo.base}/?t=${SERVERS.demo.token}#spaces/bakery/add`);
    await expect(page.locator("#space-add h1")).toHaveText("Add to Corner Bakery");
    await expect(page.locator('[data-part="shown"]')).toBeVisible();
    const lead = card(page, "team-lead");
    await expect(lead.locator('[data-part="role"]')).toHaveText("Lead");
    await expect(lead.locator('[data-part="not"]')).toHaveText(`Already in this workspace (version ${versionOf("team-lead")}).`);
    await expect(card(page, "marketing-machine").locator('[data-part="role"]')).toHaveText("Member");
    // Shown only: no Add anywhere, a link to see each.
    await expect(page.locator(".space-add-open")).toHaveCount(0);
    await card(page, "marketing-machine").getByRole("link", { name: "See" }).click();
    await expect(page).toHaveURL(/#spaces\/bakery\/add\/marketing-machine$/);
    await expect(page.locator("#space-add h1")).toHaveText("Marketing");
    await expect(page.locator("#space-add alta-setup")).toHaveCount(0);
    await speak(page, "fr");
    await expect(page.locator('[data-part="role"]')).toHaveText("Membre");
    await speak(page, "en");
    expect(errors).toEqual([]);
  });
});

test.describe("on a machine of its own", () => {
  let server: ChildProcess | undefined;
  let home = "";
  const PORT = Number(process.env.ALTA_E2E_SPACES_ADD_PORT ?? SERVERS.demo.port + 5);
  const BASE = `http://127.0.0.1:${PORT}`;
  const TOKEN = "e2e-spaces-add-token";
  const H = { "X-Alta-Token": TOKEN, Origin: BASE, "Content-Type": "application/json" };
  const post = async (path: string, body: unknown) => { const r = await fetch(BASE + path, { method: "POST", headers: H, body: JSON.stringify(body) }); return { status: r.status, body: await r.json() as Record<string, unknown> }; };
  const release = (chart: string) => {
    const f = join(home, ".local/state/alta/spaces/atelier/charts", chart, "release.json");
    return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : null;
  };

  test.beforeAll(async () => {
    home = mkdtempSync(join(tmpdir(), "world-e2e-spaces-add-"));
    server = spawn(process.execPath, [join(ROOT, "server/server.mjs"), "--port", String(PORT), "--allow-install", "--allow-setup"], {
      env: {
        ...process.env, ALTA_USER_HOME: home, ALTA_SANDBOX: "1", XDG_CONFIG_HOME: join(home, ".config"), ALTA_TOKEN: TOKEN, ALTA_APP_DIRS: join(home, "Applications"),
        ALTA_BIN_PATH: join(FAKES, "bin"), ALTA_OPENCLAW: join(FAKES, "openclaw", "openclaw"), FAKE_LOG: join(home, "calls.jsonl"),
        ALTA_HOST_OS: "macos", ALTA_HOST_ARCH: "arm64", ALTA_HOST_MACHINE: "cpu:8,memory:24Gi,disk:200Gi,gpu:1",
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    await new Promise<void>((ok, ko) => {
      let out = "";
      const t = setTimeout(() => ko(new Error(`the server did not start: ${out}`)), 20_000);
      const read = (c: Buffer) => { out += c; if (/Alta server on 127\.0\.0\.1:\d+/.test(out)) { clearTimeout(t); ok(); } };
      server!.stdout!.on("data", read); server!.stderr!.on("data", read);
    });
    expect((await post("/api/spaces", { id: "atelier", title: "Atelier" })).status).toBe(201);
    expect((await post("/api/spaces/atelier/talk", { id: "main", title: "Atelier main", provider: "inbox", for: "all" })).status).toBe(201);
    expect((await post("/api/charts/install", { id: "alta-os", values: { name: "Nova", slug: "nova", "display-name": "Maya", language: "en", timezone: "Europe/Paris" } })).status).toBe(200);
    expect((await post("/api/charts/install", { id: "flows-inngest" })).status).toBe(200);
  });
  // The server is gone before its home is: a write of its last moments would leave the folder not empty.
  test.afterAll(async () => {
    if (server && server.exitCode === null) { const gone = new Promise(ok => server!.once("exit", ok)); server.kill(); await gone; }
    rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  });

  /** Plays the drawer: each question kept as proposed unless a pick is given, then the one agreement; until the page leaves. */
  async function playDrawer(page: Page, picks: string[], agree: string) {
    const drawer = page.locator("alta-setup");
    for (let i = 0; i < 20; i++) {
      const add = drawer.getByRole("button", { name: agree, exact: true });
      const next = drawer.getByRole("button", { name: "Continue", exact: true });
      // The card that follows a question is either another question or the agreement: wait for whichever comes.
      await expect(add.or(next).first()).toBeVisible({ timeout: 15_000 });
      if (await add.isVisible()) { await add.click(); return; }
      const texts = await drawer.locator("button").allInnerTexts();
      const pick = picks.find(p => texts.some(x => x.trim().startsWith(p)));
      if (pick) { await drawer.locator("button", { hasText: pick }).first().click(); picks.splice(picks.indexOf(pick), 1); }
      const before = await drawer.innerText();
      await next.click();
      await expect.poll(async () => (await drawer.innerText()) !== before, { timeout: 15_000 }).toBe(true);
    }
    throw new Error("the drawer did not come to its agreement");
  }

  test("the lead first (the member greyed and refused), through every card; then the member; a value; a removal", async ({ page }) => {
    test.setTimeout(240_000);
    const errors = errorsOf(page);
    await page.goto(`${BASE}/?t=${TOKEN}#spaces/atelier`);
    await expect(page.locator("#space h1")).toHaveText("Atelier");
    await page.locator('[data-part="add"]').click();
    await expect(page).toHaveURL(/#spaces\/atelier\/add$/);
    await expect(page.locator("#space-add h1")).toHaveText("Add to Atelier");
    await expect(page.locator('[data-part="lead-first"]')).toBeVisible();

    // Before a lead: the member is greyed with the catalog's reason, and the server refuses its consent.
    const member = card(page, "marketing-machine");
    await expect(member.locator('[data-part="not"]')).toHaveAttribute("data-why", "RoleMissing");
    await expect(member.locator('[data-part="not"]')).toHaveText("Needs an agent of the workspace with the role lead: add it first.");
    await expect(member.locator(".space-add-open")).toHaveCount(0);
    const refused = await post("/api/charts/consent", { id: "marketing-machine", space: "atelier" });
    expect(refused).toMatchObject({ status: 409, body: { reason: "RoleMissing" } });
    expect(release("marketing-machine")).toBeNull();

    // The lead, through every card: the questions, the group of the space picked beside them, the agreement, the install.
    const lead = card(page, "team-lead");
    await expect(lead.locator('[data-part="role"]')).toHaveText("Lead");
    await lead.locator(".space-add-open").click();
    await expect(page).toHaveURL(/#spaces\/atelier\/add\/team-lead$/);
    const talk = page.locator('[data-part="talk"]');
    await expect(talk).toBeVisible({ timeout: 15_000 });
    await talk.getByLabel(/Atelier main/).check();
    await playDrawer(page, ["The local inbox"], "Add to Atelier");
    await expect(page).toHaveURL(/#spaces\/atelier$/, { timeout: 120_000 });
    expect(release("team-lead")).toMatchObject({ space: "atelier", bindings: { channel: "inbox" }, talk: { channel: "main" } });
    await expect(page.locator('.space-team-grid > li[data-chart="team-lead"] .space-member-role')).toHaveText("Lead", { timeout: 15_000 });

    // The member, now that the space has its lead.
    await page.goto(`${BASE}/?t=${TOKEN}#spaces/atelier/add`);
    await expect(member.locator(".space-add-open")).toBeVisible();
    await member.locator(".space-add-open").click();
    await playDrawer(page, ["The local inbox"], "Add to Atelier");
    await expect(page).toHaveURL(/#spaces\/atelier$/, { timeout: 120_000 });
    expect(release("marketing-machine")).toMatchObject({ space: "atelier", revision: 1 });
    await expect(page.locator('.space-team-grid > li[data-chart="marketing-machine"]')).toBeVisible({ timeout: 15_000 });

    // A value of the lead changed in its space: a new revision of the instance of the space.
    await page.goto(`${BASE}/?t=${TOKEN}#charts/team-lead/change/report-day?space=atelier`);
    await expect(page.locator(".charts-value h1")).toHaveText("Day of the weekly report");
    await page.locator("alta-choice-group").getByText("Tuesday", { exact: true }).click();
    await page.getByRole("button", { name: "Save" }).click();
    await expect.poll(() => release("team-lead")?.values?.["report-day"], { timeout: 15_000 }).toBe("tuesday");
    expect(release("team-lead").revision).toBe(2);

    // A todo of the lead opens its step in the instance's own install: the address names the space, and Setup plays
    // that one step of `core.atelier.team-lead.install` (without the space, no quest of the machine holds it).
    await page.goto(`${BASE}/?t=${TOKEN}#setup/team-lead/part-agent-director?space=atelier`);
    await expect.poll(() => page.evaluate(() => {
      const v = (document.querySelector("alta-journey") as any)?.view;
      return v ? { missing: v.missing, steps: v.steps.map((x: any) => x.step) } : null;
    }), { timeout: 20_000 }).toEqual({ missing: [], steps: ["part-agent-director"] });

    // The member's removal, from its address in the space: its remove quest plays, each step with its plan card.
    // Nothing is marked before the first agreement: the page left there keeps the member.
    await page.goto(`${BASE}/?t=${TOKEN}#charts/marketing-machine/remove?space=atelier`);
    await expect(page.locator("#charts .eyebrow a").first()).toHaveAttribute("href", "#spaces/atelier");
    await page.getByRole("button", { name: "Uninstall", exact: true }).click();
    const journey = page.locator("alta-journey");
    await expect(journey).toContainText("Take the flow marketing-week off this machine", { timeout: 15_000 });
    // Named by its title, even when the button was pressed before the catalog answered.
    await expect(journey).toContainText("Uninstalling Marketing");
    const remove = journey.getByRole("button", { name: "Remove", exact: true });
    await expect(remove).toBeVisible();
    await expect(journey.getByText("This cannot be undone by Alta.").filter({ visible: true })).toBeVisible();
    expect(release("marketing-machine").removing).toBeUndefined();
    await page.getByRole("link", { name: "Keep it" }).click();
    await page.goto(`${BASE}/?t=${TOKEN}#spaces/atelier`);
    await expect(page.locator('[data-chart="marketing-machine"]')).toBeVisible({ timeout: 15_000 });
    await page.goto(`${BASE}/?t=${TOKEN}#charts/marketing-machine/remove?space=atelier`);
    await page.getByRole("button", { name: "Uninstall", exact: true }).click();
    await remove.click();
    await expect.poll(() => release("marketing-machine")?.removing, { timeout: 15_000 }).toBeTruthy();
    await expect(page.getByRole("link", { name: "Keep it" })).toHaveCount(0);
    await expect.poll(() => existsSync(join(home, ".local/state/alta/flows/spaces/atelier/marketing-week")), { timeout: 15_000 }).toBe(false);
    // Each step of the removal is proven by its own run (the release notes it), so the quest goes on to its end: the
    // instance is forgotten and the page is back on the space, where only the lead is left.
    await expect.poll(() => release("marketing-machine")?.undone?.["undo-flow-marketing-week"], { timeout: 15_000 }).toBeTruthy();
    for (const until = Date.now() + 90_000; release("marketing-machine") && Date.now() < until;) {
      const go = journey.getByRole("button", { name: /^(Go ahead|Remove)$/ });
      if (await go.isVisible().catch(() => false)) await go.click().catch(() => undefined);
      await page.waitForTimeout(400);
    }
    await expect.poll(() => release("marketing-machine"), { timeout: 20_000 }).toBeNull();
    await expect(page).toHaveURL(/#spaces\/atelier$/, { timeout: 15_000 });
    await expect(page.locator('[data-chart="team-lead"]')).toBeVisible();
    // Gone as soon as the page is back, not at the next reading of the document.
    await expect(page.locator('[data-chart="marketing-machine"]')).toHaveCount(0, { timeout: 2_000 });

    // The Charts page: a chart of space scope, on a machine of two spaces, goes to the workspace shown (the last one
    // opened, atelier; the left bar names it at its foot once the machine is set up), without asking which.
    await page.goto(`${BASE}/?t=${TOKEN}#charts`);
    await expect(page.locator('.charts-space[data-space="atelier"]')).toBeVisible({ timeout: 15_000 });
    await page.goto(`${BASE}/?t=${TOKEN}#charts/spirit-guide/add`);
    await expect(page).toHaveURL(/#spaces\/atelier\/add\/spirit-guide$/, { timeout: 15_000 });
    // Another workspace opened becomes the one shown.
    await page.goto(`${BASE}/?t=${TOKEN}#spaces/default`);
    await page.goto(`${BASE}/?t=${TOKEN}#charts`);
    await expect(page.locator('.charts-space[data-space="default"]')).toBeVisible({ timeout: 15_000 });
    expect(errors).toEqual([]);
  });

  // An Agent Plugin added from the Charts page (alta-plugin-0.1 §8): a folder that is not one is refused in words, then
  // its own drawer asks which agent gets it, the lead installed above among them.
  test("a plugin added from its folder goes to the agent picked", async ({ page }) => {
    test.setTimeout(150_000);
    const errors = errorsOf(page);
    await page.goto(`${BASE}/?t=${TOKEN}#charts`);
    await page.locator('[data-part="plugin-open"]').click();
    const panel = page.locator('[data-part="add-plugin"]');
    await panel.locator('input[name="source"]').fill(join(home, "nowhere"));
    await panel.locator('[data-part="go"]').click();
    await expect(panel.locator('[data-part="refused"]')).toHaveText("The folder does not exist.");
    await panel.locator('input[name="source"]').fill(join(ROOT, "examples/chart-agent/people-notes/plugins/people"));
    await panel.locator('[data-part="go"]').click();
    await expect(page).toHaveURL(/#charts\/people\/add$/, { timeout: 20_000 });
    const drawer = page.locator("alta-setup"), ideas = drawer.locator('[data-part="idea"]');
    await expect(drawer).toContainText("The agent that gets it", { timeout: 20_000 });
    await expect(ideas).toHaveCount(2);
    await expect(ideas.first()).toHaveText("Main agent");
    await ideas.nth(1).click();
    await drawer.locator('[data-part="next"]').click();
    // The agent is the one picked: the button names no other.
    await expect(drawer.locator('[data-part="install"]')).toHaveText("Add", { timeout: 20_000 });
    await drawer.locator('[data-part="install"]').click();
    await expect(page.locator("#charts")).toContainText("is added", { timeout: 90_000 });
    const kept = JSON.parse(readFileSync(join(home, ".local/state/alta/charts/people/release.json"), "utf8"));
    expect(kept.values["to-agent"]).toMatch(/^atelier--/);
    await page.goto(`${BASE}/?t=${TOKEN}#charts/people`);
    await expect(page.locator("#charts")).toContainText("The agent that gets it", { timeout: 20_000 });
    await expect(page.locator("#charts")).not.toContainText("atelier--");
    expect(errors).toEqual([]);
  });

  // A connector (alta-chart-extensions-0.2 §3c, RFC 0031) is never a card of the catalog; its add drawer still opens from its address.
  test("a connector, never a card, still opens its add drawer from #charts/<chart>/add", async ({ page }) => {
    const errors = errorsOf(page);
    const charts = (await (await fetch(`${BASE}/api/charts`, { headers: H })).json() as { charts: { id: string; listed: boolean; connects?: unknown }[] }).charts;
    expect(charts.find(c => c.id === "local-voice")).toMatchObject({ listed: false, connects: { kind: "machine" } });
    await page.goto(`${BASE}/?t=${TOKEN}#charts/local-voice/add`);
    await expect(page.locator("main.charts-add alta-setup")).toBeAttached({ timeout: 15_000 });
    await expect(page.locator("main.charts-add alta-chart-preview")).toBeAttached();
    // The drawer asks and installs without a name: the pane beside it says which chart is added.
    await expect(page.locator("main.charts-add alta-chart-preview [data-part=preview-title]")).toContainText("Local voice");
    await expect(page.locator("main.charts-add .notice")).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});

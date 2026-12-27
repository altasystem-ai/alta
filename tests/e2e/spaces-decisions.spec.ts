// The decisions in Alta OS's own page (desktop/src/spaces/DecisionsPage.tsx, DecisionsTab.tsx, decisions-view.tsx).
// On the demo server: every space's queue grouped by space (the machine's own card last), what was put aside, what
// closed and how, the budget of messages; a space's tab with its own items only; a decision open, its detail and its
// "Later" refused by the demo server as it answers. On a server of its own (a temporary home, the sandbox, the fakes,
// --allow-flows, a flow of ideas, a pick, drafts and an agreeable review, all by scripts, as tests/decisions-server.test.ts
// brings a run to a waiting step): the pick answered from the page within its bounds and the run going on, the review
// read and put aside, then answered yes; on a second run, a standing agreement given from the review answers it, and
// is ended from the list.
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { SERVERS, speak } from "./fixtures";

const ROOT = process.cwd();
const FAKES = join(ROOT, "tests", "fakes");
const demo = (hash: string) => `${SERVERS.demo.base}/?t=${SERVERS.demo.token}${hash}`;

const errorsOf = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error" && !/the server responded with a status of 4\d\d/.test(m.text())) errors.push(m.text()); });
  return errors;
};
const row = (page: Page, id: string) => page.locator(`.decisions-list > li[data-decision="${id}"]`);

test.describe("on the demo machine", () => {
  test("every decision: grouped by space, the machine's own last; put aside; closed and how; the budget", async ({ page }) => {
    const errors = errorsOf(page);
    await page.goto(demo("#decisions"));
    await expect(page.locator("#decisions h1")).toHaveText("Decisions");
    await expect(page.locator('[data-part="count"]')).toHaveText("3 decisions wait.");
    const groups = page.locator('[data-part="waiting"] .decisions-group');
    await expect(groups).toHaveCount(2);
    await expect(groups.nth(0)).toHaveAttribute("data-space", "bakery");
    await expect(groups.nth(0).locator(".decisions-group-title")).toHaveText("Corner Bakery");
    await expect(groups.nth(1)).toHaveAttribute("data-space", "machine");
    await expect(groups.nth(1).locator(".decisions-group-title")).toHaveText("This machine");
    // Oldest first, each with what it asks, its chart, its subject.
    await expect(groups.nth(0).locator("li")).toHaveCount(2);
    const pick = row(page, "step:wk51-bakery-seo:choose");
    await expect(pick.locator(".decisions-row-ask")).toHaveText("Choose among 6");
    await expect(pick.locator(".decisions-row-title")).toHaveText("Keep the fixes to write");
    await expect(pick.locator(".decisions-row-subject")).toHaveText("Week 51");
    await expect(pick.locator('[data-part="chart"]')).toHaveText("marketing-machine");
    await expect(row(page, "step:wk51-bakery-ads:golive").locator(".decisions-row-ask")).toHaveText("Choose");
    const todo = row(page, "todo:machine/briefing:ready-1");
    await expect(todo.locator('[data-part="reminded"]')).toHaveText("reminded once");
    await expect(todo.locator('[data-part="needs"]')).toHaveText("needs a person");
    // Put aside, until when.
    await expect(page.locator('[data-part="aside"] li[data-decision="block:bakery:audience"] [data-part="later"]')).toContainText("until");
    // Closed, and how, as the queue says it.
    const closed = page.locator('[data-part="closed"] li');
    await expect(closed).toHaveCount(2);
    await expect(closed.nth(0).locator('[data-part="outcome"]')).toContainText("Closed: Chosen, by the owner, from a page");
    await expect(closed.nth(1).locator('[data-part="outcome"]')).toContainText("Closed: Chosen, by the owner, from a page");
    // The budget of messages outside the apps.
    await expect(page.locator('[data-part="notify-line"]')).toContainText("4 a day at most, none between 21:00 and 08:00, 2 h apart at least (sent today: 1).");
    await expect(page.locator('[data-part="agreements"]')).toContainText("No standing agreement.");
    // In French.
    await speak(page, "fr");
    await expect(page.locator("#decisions h1")).toHaveText("Décisions");
    await expect(page.locator('[data-part="count"]')).toHaveText("3 décisions attendent.");
    await expect(pick.locator(".decisions-row-ask")).toHaveText("Choisir parmi 6");
    await expect(groups.nth(1).locator(".decisions-group-title")).toHaveText("Cette machine");
    await speak(page, "en");
    expect(errors).toEqual([]);
  });

  test("a space's tab: its own items only; a decision open, its detail and Later refused by the demo server", async ({ page }) => {
    const errors = errorsOf(page);
    await page.goto(demo("#spaces/bakery/decisions"));
    await expect(page.locator('[data-part="count"]')).toHaveText("2 decisions wait.");
    await expect(page.locator('[data-part="waiting"] .decisions-group-title')).toHaveCount(0);
    await expect(page.locator('[data-part="waiting"] li')).toHaveCount(2);
    await expect(row(page, "todo:machine/briefing:ready-1")).toHaveCount(0);
    await row(page, "step:wk51-bakery-seo:choose").locator("a").click();
    await expect(page).toHaveURL(/#spaces\/bakery\/decisions\/step%3Awk51-bakery-seo%3Achoose$/);
    const open = page.locator(".decisions-open");
    await expect(open.locator(".decisions-open-title")).toHaveText("Keep the fixes to write");
    await expect(open.locator(".decisions-open-subject")).toHaveText("Week 51");
    // The demo holds the run of the step: what its pick offers shows, six fixes; answering is refused by the demo server.
    await expect(page.locator('[data-part="detail-failed"]')).toHaveCount(0);
    const items = page.locator('[data-part="pick-form"] li[data-item]');
    await expect(items).toHaveCount(6);
    await expect(items.first()).toContainText("/ · Title of the page · Position 9");
    await page.locator('[data-part="later-box"] button[data-days="3"]').click();
    await expect(page.locator('[data-part="later-box"] [data-part="refused"]')).toContainText("Refused by the server: turned off");
    // A block is confirmed in the space's knowledge; a to-do is done in Setup.
    await page.goto(demo(`#spaces/bakery/decisions/${encodeURIComponent("block:bakery:audience")}`));
    await expect(page.locator('[data-part="block-open"]')).toHaveAttribute("href", "#spaces/bakery/knowledge");
    await page.goto(demo(`#decisions/${encodeURIComponent("todo:machine/briefing:ready-1")}`));
    await expect(page.locator('[data-part="todo"] a')).toHaveAttribute("href", "#setup/briefing/ready-1");
    // A closed one says how it closed; an unknown one says so.
    await page.goto(demo(`#decisions/${encodeURIComponent("step:wk50-bakery-ads:golive")}`));
    await expect(page.locator('[data-part="closed-as"]')).toContainText("Closed: Chosen, by the owner, from a page");
    await page.goto(demo(`#decisions/${encodeURIComponent("step:nothing:here")}`));
    await expect(page.locator('[data-part="missing"]')).toHaveText("The queue has no decision “step:nothing:here”: it is closed, or was never there.");
    await page.locator(".spaces-back", { hasText: "All decisions" }).click();
    await expect(page).toHaveURL(/#decisions$/);
    expect(errors).toEqual([]);
  });
});

test.describe("a page that meets an error", () => {
  test("stops alone: the left bar stays, a notice names the page and leads back; another address clears it", async ({ page }) => {
    // A profile the page cannot read (no blocks): the page of the space throws while it renders.
    await page.route("**/api/spaces/bakery/profile", r => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
    await page.goto(demo("#spaces/bakery/knowledge"));
    const stopped = page.locator('[data-part="page-stopped"]');
    await expect(stopped.locator("strong")).toHaveText("The page Workspaces stopped on an error");
    await expect(stopped.locator('[data-part="error"]')).not.toBeEmpty();
    await expect(page.locator(".shell > aside.sidebar")).toBeVisible();
    await expect(stopped.locator('[data-part="back"]')).toHaveText("Back to Settings");
    await page.unroute("**/api/spaces/bakery/profile");
    await page.goto(demo("#decisions"));
    await expect(page.locator("#decisions h1")).toHaveText("Decisions");
    await expect(stopped).toHaveCount(0);
  });

  test("a machine's document the standard refuses is said, instead of a page that waits", async ({ page }) => {
    await page.route("**/api/system", r => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
    await page.goto(demo("#spaces"));
    await expect(page.locator("#spaces [role=alert]")).toContainText("The workspaces cannot be read: ");
    await page.unroute("**/api/system");
    await expect(page.locator(".spaces-card, [data-space]").first()).toBeVisible({ timeout: 15_000 });   // asked for again alone
  });
});

// A flow of ideas (a script), a pick of 1 to 2, drafts (a script reading picked.json) and an agreeable review.
const FLOW = {
  schema: "alta.flow/0.1", id: "weekly-posts", version: "0.1.0", chart: "social-posts",
  title: { en: "Posts of the week", fr: "Les posts de la semaine" },
  inputs: {},
  steps: [
    { id: "ideas", title: { en: "Propose ideas", fr: "Proposer des idées" }, by: "script", run: "scripts/ideas.mjs", writes: ["ideas"], timeout: "1m" },
    { id: "choose", title: { en: "Choose the ideas", fr: "Choisir les idées" }, by: "human", ask: "pick", items: "ideas", pick: { min: 1, max: 2 }, after: ["ideas"], writes: ["kept"], timeout: "3d" },
    { id: "drafts", title: { en: "Draft the posts", fr: "Rédiger les posts" }, by: "script", run: "scripts/drafts.mjs", after: ["choose"], reads: ["kept"], writes: ["posts"], timeout: "1m" },
    { id: "review", title: { en: "Review the drafts", fr: "Relire les brouillons" }, by: "human", ask: "review", agreeable: true, after: ["drafts"], reads: ["posts"], verdict: { back: "drafts", max: 3 }, timeout: "3d" },
  ],
  outputs: ["posts"],
};
const IDEAS = `import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const step = JSON.parse(readFileSync(0, "utf8"));
writeFileSync(join(step.writes.ideas, "idea-1.md"), "<b>Spring</b> collection, in the window\\n");
writeFileSync(join(step.writes.ideas, "items.json"), JSON.stringify({ items: [{ id: "idea-1", title: "Spring collection", file: "idea-1.md" }, { id: "idea-2", title: "Linen shirt" }, { id: "idea-3", title: "Behind the scenes" }] }));
console.log(JSON.stringify({ note: "ideas" }));
`;
const DRAFTS = `import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const step = JSON.parse(readFileSync(0, "utf8"));
const kept = JSON.parse(readFileSync(join(step.reads.kept, "picked.json"), "utf8"));
writeFileSync(join(step.writes.posts, "posts.md"), kept.picked.map(x => "# " + x.title).join("\\n"));
console.log(JSON.stringify({ note: kept.picked.length + " drafts" }));
`;

test.describe("on a machine of its own", () => {
  let server: ChildProcess | undefined;
  let home = "";
  let base = "";
  const TOKEN = "e2e-decisions-token";
  const H = () => ({ "X-Alta-Token": TOKEN, Origin: base, "Content-Type": "application/json" });
  const get = async (p: string) => (await fetch(base + p, { headers: H() })).json() as Promise<any>;
  const post = async (p: string, b: unknown) => { const r = await fetch(base + p, { method: "POST", headers: H(), body: JSON.stringify(b) }); return { status: r.status, body: await r.json() as any }; };
  const until = async <V,>(f: () => Promise<V>, ok: (v: V) => boolean, ms = 15_000) => {
    const end = Date.now() + ms;
    for (;;) { const v = await f(); if (ok(v) || Date.now() > end) return v; await new Promise(r => setTimeout(r, 200)); }
  };
  const startRun = async (title: string) => {
    const r = await post("/api/flows/weekly-posts/runs", { inputs: {}, title });
    expect(r.status, JSON.stringify(r.body)).toBe(201);
    const id = r.body.run.id as string;
    await until(() => get("/api/decisions"), q => q.open?.some((d: any) => d.id === `step:${id}:choose`));
    return id;
  };

  test.beforeAll(async () => {
    home = mkdtempSync(join(tmpdir(), "world-e2e-decisions-"));
    const env = {
      ...process.env, ALTA_USER_HOME: home, ALTA_SANDBOX: "1", XDG_CONFIG_HOME: join(home, ".config"), ALTA_TOKEN: TOKEN,
      ALTA_BIN_PATH: join(FAKES, "bin"), ALTA_OPENCLAW: join(FAKES, "openclaw", "openclaw"), FAKE_LOG: join(home, "calls.jsonl"),
      ALTA_HOST_OS: "macos", ALTA_HOST_ARCH: "arm64", ALTA_HOST_MACHINE: "cpu:8,memory:16Gi,disk:100Gi,gpu:1",
      ALTA_EVENTS_HOME: join(home, "events"), INNGEST_BASE_URL: "http://127.0.0.1:9",
    };
    const dir = join(home, "src/weekly-posts");
    mkdirSync(join(dir, "scripts"), { recursive: true });
    writeFileSync(join(dir, "flow.json"), JSON.stringify(FLOW, null, 2));
    writeFileSync(join(dir, "scripts/ideas.mjs"), IDEAS);
    writeFileSync(join(dir, "scripts/drafts.mjs"), DRAFTS);
    mkdirSync(join(home, ".config/alta"), { recursive: true });
    writeFileSync(join(home, ".config/alta/system.toml"), 'target = "m-e2e01"\n');
    const add = spawnSync(process.execPath, [join(ROOT, "server/flows/cli.mjs"), "add", dir], { env, encoding: "utf8" });
    expect(add.status, add.stderr).toBe(0);
    // A port the system picks, read from the line the server prints.
    server = spawn(process.execPath, [join(ROOT, "server/server.mjs"), "--port", "0", "--allow-flows"], { env, stdio: ["ignore", "pipe", "pipe"] });
    base = await new Promise<string>((ok, ko) => {
      let out = "";
      const t = setTimeout(() => ko(new Error(`the server did not start: ${out}`)), 20_000);
      const read = (c: Buffer) => { out += c; const m = /Alta server on 127\.0\.0\.1:(\d+)/.exec(out); if (m) { clearTimeout(t); ok(`http://127.0.0.1:${m[1]}`); } };
      server!.stdout!.on("data", read); server!.stderr!.on("data", read);
    });
    const d = await get("/api/flows/weekly-posts/digests");
    expect((await post("/api/flows/weekly-posts/approve", { files: d.files })).status).toBe(200);
  });
  // The server gone first: it still writes in its home as it stops.
  test.afterAll(async () => {
    if (server && server.exitCode === null) { const gone = new Promise(ok => server!.once("exit", ok)); server.kill(); await gone; }
    rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  });

  test("all decisions read even when the file was written without waiting (an earlier version): the server builds it again", async ({ page }) => {
    const errors = errorsOf(page);
    const file = join(home, ".local/state/alta/decisions.json");
    await until(async () => { try { return JSON.parse(readFileSync(file, "utf8")); } catch { return null; } }, q => !!q?.waiting);
    const old = JSON.parse(readFileSync(file, "utf8"));
    delete old.waiting;
    writeFileSync(file, JSON.stringify(old));
    await page.goto(`${base}/?t=${TOKEN}#decisions`);
    await expect(page.locator("#decisions h1")).toHaveText("Decisions");
    await expect(page.locator('[data-part="count"]')).toHaveText("Nothing waits.");
    await expect(page.locator('[data-part="page-stopped"]')).toHaveCount(0);
    expect(JSON.parse(readFileSync(file, "utf8")).waiting).toEqual({ total: 0, spaces: {} });
    expect(errors).toEqual([]);
  });

  test("a pick answered within its bounds, the run going on; the review read, put aside, then answered yes", async ({ page }) => {
    test.setTimeout(90_000);
    const errors = errorsOf(page);
    const run = await startRun("Week 51");
    await page.goto(`${base}/?t=${TOKEN}#decisions`);
    const machine = page.locator('[data-part="waiting"] .decisions-group[data-space="machine"]');
    const pickRow = machine.locator(`li[data-decision="step:${run}:choose"]`);
    await expect(pickRow.locator(".decisions-row-ask")).toHaveText("Choose among 3");
    await expect(pickRow.locator(".decisions-row-subject")).toHaveText("Week 51");
    await pickRow.locator("a").click();

    // The items as the engine reads them, within 1 and 2; an item's file shown as text, never as HTML.
    const form = page.locator('[data-part="pick-form"]');
    await expect(form.locator(".spaces-panel-lead")).toHaveText("Keep the items to go on with: at least 1, at most 2.");
    await expect(form.locator(".decisions-item-title")).toHaveText(["Spring collection", "Linen shirt", "Behind the scenes"]);
    await form.locator('li[data-item="idea-1"] .decisions-file button').click();
    await expect(form.locator('[data-part="file-text"]')).toHaveText("<b>Spring</b> collection, in the window\n");
    await expect(form.locator("b")).toHaveCount(0);
    await form.getByRole("button", { name: "Send the answer" }).click();
    await expect(form.locator('[data-part="pick-problem"]')).toHaveText("picked: at least 1");
    await form.locator('input[value="idea-3"]').check();
    await form.locator('input[value="idea-1"]').check();
    await expect(form.locator('input[value="idea-2"]')).toBeDisabled();
    await expect(form.locator('[data-part="kept"]')).toHaveText("2 of 3 kept");
    await form.getByRole("button", { name: "Send the answer" }).click();
    await expect(page.locator('[data-part="sent"]')).toContainText("Answer taken.");
    // Written as the engine expects, by the owner's page, and the run goes on to the review.
    const picked = JSON.parse(readFileSync(join(home, ".local/state/alta/flows/runs", run, "work/kept/picked.json"), "utf8"));
    expect(picked).toEqual({ picked: [{ id: "idea-1", title: "Spring collection", file: "idea-1.md" }, { id: "idea-3", title: "Behind the scenes" }], left: ["idea-2"] });
    expect((await get(`/api/flows/runs/${run}`)).run.steps.choose).toMatchObject({ state: "done", by: "owner" });
    await until(() => get("/api/decisions"), q => q.open?.some((d: any) => d.id === `step:${run}:review`));

    // The review: what the step reads, as text; put aside for 3 days.
    await page.goto(`${base}/?t=${TOKEN}#decisions`);
    const reviewRow = page.locator(`[data-part="waiting"] li[data-decision="step:${run}:review"]`);
    await expect(reviewRow.locator('[data-part="agreeable"]')).toBeVisible();
    await reviewRow.locator("a").click();
    await page.locator('[data-part="files"] .decisions-file button', { hasText: "posts/posts.md" }).click();
    await expect(page.locator('[data-part="files"] [data-part="file-text"]')).toHaveText("# Spring collection\n# Behind the scenes");
    await page.locator('[data-part="later-box"] button[data-days="3"]').click();
    await expect(page.locator('[data-part="later-done"]')).toContainText("Put aside until");
    await page.locator(".spaces-back", { hasText: "All decisions" }).click();
    await expect(page.locator(`[data-part="aside"] li[data-decision="step:${run}:review"]`)).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('[data-part="count"]')).toHaveText("Nothing waits.");

    // Answered yes from the page: the run ends.
    await page.locator(`[data-part="aside"] li[data-decision="step:${run}:review"] a`).click();
    const review = page.locator('[data-part="review-form"]');
    await review.getByRole("button", { name: "Send the answer" }).click();
    await expect(review.locator('[role="alert"]')).toHaveText("Yes or no first.");
    await review.getByLabel("No, with what to change").check();
    await review.getByRole("button", { name: "Send the answer" }).click();
    await expect(review.locator('[role="alert"]').first()).toHaveText("A no says what to change.");
    await review.getByLabel("Yes", { exact: true }).check();
    await review.getByRole("button", { name: "Send the answer" }).click();
    await expect(page.locator('[data-part="sent"]')).toHaveText("Answer taken. The run: Done (4 of 4 done).");
    const done = await until(() => get(`/api/flows/runs/${run}`), d => d.run.state === "done");
    expect(done.run.steps.review).toMatchObject({ state: "done", verdict: "yes", by: "owner" });
    await page.locator(".spaces-back", { hasText: "All decisions" }).click();
    await expect(page.locator(`[data-part="closed"] li[data-decision="step:${run}:review"] [data-part="outcome"]`)).toContainText("Closed: Yes, by the owner, from a page", { timeout: 10_000 });
    expect(errors).toEqual([]);
  });

  test("after an answer the page follows the run: an engine that is stopped is said, then a run that fails, with why; the question is not put again", async ({ page }) => {
    test.setTimeout(60_000);
    const errors = errorsOf(page), run = await startRun("Week 53"), file = join(home, ".local/state/alta/flows/ledger", run, "run.json"), id = `step:${run}:choose`;
    // The run of an engine that does not answer (INNGEST_BASE_URL leads nowhere).
    const kept = JSON.parse(readFileSync(file, "utf8")), save = (r: any) => writeFileSync(file, JSON.stringify({ ...kept, engine: "inngest", ...r }));
    save({});
    await page.goto(`${base}/?t=${TOKEN}#decisions/${encodeURIComponent(id)}`);
    await page.locator('[data-part="pick-form"] input[value="idea-2"]').check();
    await page.getByRole("button", { name: "Send the answer" }).click();
    const sent = page.locator('[data-part="sent"]');
    await expect(sent).toHaveAttribute("data-state", "held");
    await expect(sent).toContainText("The run goes on by itself", { timeout: 15_000 });
    // The engine is back: a step fails and will be tried again, then the run stops.
    const steps = (drafts: any) => ({ ...kept.steps, choose: { ...kept.steps.choose, state: "done" }, drafts: { ...kept.steps.drafts, ...drafts } });
    save({ state: "running", steps: steps({ state: "waiting", tries: 1, attempt: 1, error: "The brain does not answer." }) });
    await expect(sent).toHaveText("Answer taken. A step could not end and will be tried again: The brain does not answer.");
    save({ state: "failed", error: "drafts: The brain does not answer.", steps: steps({ state: "failed", tries: 2, attempt: 2, error: "The brain does not answer." }) });
    await expect(sent).toHaveText("The answer is kept, but the run stopped before the end. The brain does not answer.");
    await expect(sent).toHaveAttribute("role", "alert");
    await page.locator(".spaces-back", { hasText: "All decisions" }).click();
    await expect(page.locator(`[data-part="closed"] li[data-decision="${id}"]`)).toBeVisible({ timeout: 10_000 });
    await expect(page.locator(`[data-part="waiting"] li[data-decision="${id}"]`)).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("a pick answered where the flows page leads", async ({ page }) => {
    test.setTimeout(60_000);
    const errors = errorsOf(page), run = await startRun("Week 54");
    // The row "Waiting for an answer" of the flows opens the step in its run: the items are there, with their bounds.
    await page.goto(`${base}/?t=${TOKEN}#flows/weekly-posts/runs/${run}/step/choose`);
    const form = page.locator('alta-flow-step [data-part="answer"]');
    await expect(form.locator('[data-part="option"]')).toHaveText(["Spring collection", "Linen shirt", "Behind the scenes"]);
    await expect(form.locator('input[type="file"]')).toHaveCount(0);
    await form.getByRole("button", { name: "Send" }).click();
    await expect(form.locator('[role="alert"]')).toContainText("At least 1 to keep.");
    await form.getByLabel("Linen shirt").check();
    await form.getByLabel("Behind the scenes").check();
    await expect(form.getByLabel("Spring collection")).toBeDisabled();
    await form.getByRole("button", { name: "Send" }).click();
    await until(() => get(`/api/flows/runs/${run}`), d => d.run.steps.choose.state === "done");
    const picked = JSON.parse(readFileSync(join(home, ".local/state/alta/flows/runs", run, "work/kept/picked.json"), "utf8"));
    expect(picked.picked.map((x: { id: string }) => x.id)).toEqual(["idea-2", "idea-3"]);
    await until(() => get(`/api/flows/runs/${run}`), d => d.run.steps.review?.state === "asking");
    expect((await post(`/api/flows/runs/${run}/answer`, { key: "review", decision: "yes" })).status).toBe(200);
    expect(errors).toEqual([]);
  });

  test("a standing agreement given from a review, with its limits; it answers; ended from the list; the budget changed", async ({ page }) => {
    test.setTimeout(90_000);
    const errors = errorsOf(page);
    const run = await startRun("Week 52");
    expect((await post(`/api/flows/runs/${run}/answer`, { key: "choose", picked: ["idea-2"] })).status).toBe(200);
    await until(() => get("/api/decisions"), q => q.open?.some((d: any) => d.id === `step:${run}:review`));
    // Paused first, so that the agreement does not answer before the page has read what it gave.
    expect((await post("/api/agreements/pause", {})).status).toBe(200);
    await page.goto(`${base}/?t=${TOKEN}#decisions/${encodeURIComponent(`step:${run}:review`)}`);
    const agree = page.locator('[data-part="agree"]');
    await agree.locator('[data-part="agree-open"]').click();
    const form = agree.locator('[data-part="agree-form"]');
    // No default is ticked: each limit is given.
    await form.getByRole("button", { name: "Give the agreement" }).click();
    await expect(form.locator('[role="alert"]')).toHaveText(["A number of answers from 1 to 20.", "A window.", "An end within 90 days."]);
    await form.locator('input[name="uses"]').fill("2");
    await form.getByLabel("7 days").check();
    const day = new Date(Date.now() + 20 * 86_400_000).toISOString().slice(0, 10);
    await form.locator('input[name="until"]').fill(day);
    await expect(form.locator('[data-part="agree-sentence"]')).toHaveText(`Yes to “Review the drafts” at most 2 times every 7 days, until ${day}.`);
    await form.getByRole("button", { name: "Give the agreement" }).click();
    await expect(agree.locator('[data-part="agree-note"]')).toContainText(/Agreement a_[a-z0-9]+ given\./);
    const a = (await get("/api/agreements")).agreements[0];
    expect(a).toMatchObject({ chart: "social-posts", flow: "weekly-posts", step: "review", limits: { uses: 2, per: "7d" }, until: `${day}T23:59:59.000Z` });

    // The list: paused, resumed; the agreement answers the review, as the queue says it.
    await page.locator(".spaces-back", { hasText: "All decisions" }).click();
    const list = page.locator('[data-part="agreements"]');
    await expect(list.locator('[data-part="paused"]')).toBeVisible();
    await list.locator('button[data-part="resume"]').click();
    await expect(list.locator('[data-part="paused"]')).toHaveCount(0);
    await expect(page.locator(`[data-part="closed"] li[data-decision="step:${run}:review"] [data-part="outcome"]`)).toContainText(`Closed: Yes, by the standing agreement ${a.id}`, { timeout: 15_000 });
    await expect(list.locator(`li[data-agreement="${a.id}"] [data-part="used"]`)).toHaveText("1 of 2 in the last 7 days", { timeout: 10_000 });
    await list.locator(`li[data-agreement="${a.id}"]`).getByRole("button", { name: "End" }).click();
    await expect(list.locator('[data-part="agreements-note"]')).toHaveText(`Agreement ${a.id} ended: its step is asked again.`);
    await expect(list.locator(`li[data-agreement="${a.id}"]`)).toHaveCount(0);
    expect((await get("/api/agreements")).agreements).toEqual([]);

    // The budget: changed through its route, a value out of bounds refused as written.
    const budget = page.locator('[data-part="notify"]');
    await budget.getByRole("button", { name: "Change" }).click();
    await budget.locator('input[name="perDay"]').fill("13");
    await budget.getByRole("button", { name: "Write" }).click();
    await expect(budget.locator('[data-part="refused"]')).toHaveText("Refused by the server: bad input · perDay: 0 to 12.");
    await budget.locator('input[name="perDay"]').fill("2");
    await budget.getByRole("button", { name: "Write" }).click();
    await expect(budget.locator('[data-part="notify-saved"]')).toBeVisible();
    await expect(budget.locator('[data-part="notify-line"]')).toContainText("2 a day at most", { timeout: 10_000 });
    expect(readFileSync(join(home, ".config/alta/system.toml"), "utf8")).toContain("per_day = 2");
    expect(errors).toEqual([]);
  });
});

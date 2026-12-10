// The Flows console end to end, against the real server (docs/standards/alta-flow-0.1.md §12): the UI library's
// elements, built into the harness (`?page=flows&live&token=`) and served by the server with --ui, over
// `flowsSource({ token })`. The server runs in a temporary home with the two example flows added and not approved,
// --allow-flows, and the fake `claude` for the agents (tests/fakes/flow-agent): nothing of the machine is read or run.
//
// One run of "Translate a text and review it", as a person would: the list, the flow, its files read and approved, a
// run started with a title and a file sent from the page, a person's "no" with a comment from <alta-flow-step> (the
// work goes back), then "yes", the run done. Then another run, cancelled.
import { expect, test, type Page } from "@playwright/test";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SERVERS } from "../e2e/fixtures";

const { token } = SERVERS.flows;
const live = (q = "") => `/?page=flows&live&token=${token}&fonts=off${q ? `&${q}` : ""}`;
const H = { "X-World-Token": token, Origin: SERVERS.flows.base, "Content-Type": "application/json" };

/** A text to translate, on disk for the file picker. */
function noteFile(): string {
  const dir = mkdtempSync(join(tmpdir(), "flows-live-"));
  const f = join(dir, "note.md");
  writeFileSync(f, "# Note\n\nThe meeting moves to Thursday at ten.\n");
  return f;
}

/** Fills the start form of translate-review (title, the file, English) and starts. */
async function startRun(page: Page, title: string) {
  const start = page.locator("alta-flow-start");
  await expect(start).toHaveAttribute("data-state", "ready");
  await start.locator('[data-input="title"] input').fill(title);
  await start.locator('[data-input="source"] input[type="file"]').setInputFiles(noteFile());
  await expect(start.locator('[data-input="source"] [data-part="file-chosen"]')).toHaveText("note.md");
  await start.locator('[data-input="languages"] input[value="en"]').check();
  await start.locator('[data-part="submit"]').click();
  await page.waitForURL(/view=run/);
}

/** Opens the person's step of the run in the step panel (a click on its node in the harness's graph). */
async function openApprove(page: Page) {
  await page.locator(".hNode", { hasText: "Approve the translations" }).click();
  await expect(page.locator("alta-flow-step")).toHaveAttribute("step", "approve");
}

test.describe.configure({ mode: "serial" });

test("a run of translate-review from the list to done: approve the files, send a file, a no with a comment, a yes", async ({ page, request }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));

  // The list: the two flows of the machine, nobody asked yet, the actions on (--allow-flows).
  await page.goto(live());
  const list = page.locator("alta-flow-list");
  await expect(list).toHaveAttribute("data-state", "ready");
  await expect(list.locator('[data-part="row"]')).toHaveCount(2);
  await expect(list.locator('[data-part="asking-row"]')).toHaveCount(0);
  await expect(list.locator('[data-part="note"][data-note="demo"]')).toHaveCount(0);

  // The flow: its files to approve before the next run.
  await list.locator('[data-part="row"]', { hasText: "Translate a text and review it" }).click();
  await page.waitForURL(/view=flow&flow=translate-review/);
  const header = page.locator("alta-flow-header");
  await expect(header).toHaveAttribute("data-state", "ready");
  await expect(header).toContainText("5 files to approve");
  await expect(page.locator('alta-run-list [data-part="row"]')).toHaveCount(0);
  await header.locator('[data-part="action"]').click();
  await page.waitForURL(/view=start&flow=translate-review/);

  // The start form: each file read before approving (the server's own copy of it).
  const start = page.locator("alta-flow-start");
  await expect(start).toHaveAttribute("data-state", "ready");
  const files = start.locator('[data-part="unapproved-file"]');
  await expect(files).toHaveCount(5);
  for (let i = 0; i < 5; i++) await files.nth(i).locator('[data-part="read"]').click();
  await expect(start.locator('[data-part="code-text-block"][aria-label="scripts/measure.mjs"]')).toContainText("counts the words of the source");
  await expect(start.locator('[data-part="code-text-block"]')).toHaveCount(5);
  await expect(start.locator('[data-part="submit"]')).toHaveText("Approve and start");

  // Approve and start: the file goes up first, then the approval of the digests shown, then the run.
  const calls: string[] = [];
  page.on("response", r => { if (r.request().method() !== "GET" && r.url().includes("/api/flows/")) calls.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`); });
  await startRun(page, "Note de service");
  expect(calls).toEqual(["201 PUT /api/flows/uploads/note.md", "200 POST /api/flows/translate-review/approve", "201 POST /api/flows/translate-review/runs"]);

  // The run: its title, waiting for someone once the agents (the fake claude) are done.
  const run = page.locator("alta-run-header");
  await expect(run.locator('[data-part="title"]')).toContainText("Note de service");
  await expect(run).toHaveAttribute("data-run-state", "asking", { timeout: 20_000 });
  await expect(run).toContainText("Waiting for someone");
  const runId = new URL(page.url()).searchParams.get("run")!;
  const detail = await (await request.get(`/api/flows/runs/${runId}`, { headers: H })).json();
  expect(detail.run).toMatchObject({ title: "Note de service", inputs: { languages: ["en"] } });
  expect(detail.run.inputs.source).toMatch(new RegExp(`/runs/${runId}/inputs/source/note\\.md$`));
  expect(detail.dashboard).toBeUndefined();

  // A "no" needs a comment; with one, the work goes back to the translation.
  await openApprove(page);
  const step = page.locator("alta-flow-step");
  const form = step.locator('[data-part="answer"]');
  await expect(form).toHaveAttribute("data-ask", "review");
  await form.locator('[data-part="decide"][data-value="no"]').click();
  await form.locator('[data-part="submit"]').click();
  await expect(form.locator('[data-part="field-error"]')).toBeVisible();
  await form.locator("textarea").fill("Keep the title as it is.");
  await form.locator('[data-part="submit"]').click();
  await expect(step.locator('[data-part="answer-sent"]')).toBeVisible();
  // Round 2: translated and checked again, then asked again.
  const steps = async () => (await (await request.get(`/api/flows/runs/${runId}`, { headers: H })).json()).run.steps;
  await expect.poll(async () => { const a = (await steps())["approve@en"]; return `${a.state} ${a.attempt}`; }, { timeout: 20_000 }).toBe("asking 2");
  expect((await steps())["translate@en"]).toMatchObject({ round: 2, comments: [expect.objectContaining({ text: "Keep the title as it is.", from: "approve@en" })] });
  await expect(run).toHaveAttribute("data-run-state", "asking", { timeout: 20_000 });

  // A "yes": the bundle runs, the run is done.
  await page.reload();
  await openApprove(page);
  await expect(form).toBeVisible({ timeout: 15_000 });
  await form.locator('[data-part="decide"][data-value="yes"]').click();
  await form.locator('[data-part="submit"]').click();
  await expect(run).toHaveAttribute("data-run-state", "done", { timeout: 20_000 });
  await expect(run).toContainText("Done");
  await expect(run.locator('[data-part="cancel"]')).toHaveCount(0);

  // Back to the list: the flow's last run, nobody asked.
  await run.locator('[data-part="crumb"]').first().click();
  await page.waitForURL(/view=list/);
  await expect(list.locator('[data-part="asking-row"]')).toHaveCount(0);
  await expect(list.locator('[data-part="row"]', { hasText: "Translate a text and review it" })).toContainText("Note de service");
  expect(errors).toEqual([]);
});

test("another run, cancelled from its header", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto(live("view=start&flow=translate-review"));
  // Approved by the first test: the button only starts now.
  await expect(page.locator('alta-flow-start [data-part="unapproved"]')).toHaveCount(0);
  await expect(page.locator('alta-flow-start [data-part="submit"]')).toHaveText("Start");
  await startRun(page, "To cancel");
  const run = page.locator("alta-run-header");
  await expect(run).toHaveAttribute("data-run-state", /running|asking/);
  await run.locator('[data-part="cancel"]').click();
  await expect(run).toHaveAttribute("data-run-state", "cancelled", { timeout: 10_000 });
  await expect(run.locator('[data-part="cancel"]')).toHaveCount(0);
  // The list of the flow's runs: one done, one cancelled.
  await run.locator('[data-part="crumb"]').nth(1).click();
  await page.waitForURL(/view=flow/);
  const rows = page.locator('alta-run-list [data-part="row"]');
  await expect(rows).toHaveCount(2);
  await expect(rows.and(page.locator('[data-state="cancelled"]'))).toHaveCount(1);
  await expect(rows.and(page.locator('[data-state="done"]'))).toHaveCount(1);
});

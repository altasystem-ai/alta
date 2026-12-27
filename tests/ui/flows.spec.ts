// The Flows console's elements in the harness (docs/ui/COMPONENTS.md §20), over the demo source (content/demo/flows.demo.json,
// the document the server serves in demo): each renders the demo's flows and runs, and one interaction each says its
// event. tests/flows-live/ drives the same elements over the real server.
import { expect, test, type Page } from "@playwright/test";

const open = async (page: Page, q: string) => {
  await page.goto(`/?page=flows&${q}&fonts=off`);
  await expect(page.locator("html[data-ready]")).toHaveCount(1);
};
const said = (page: Page) => page.locator('[data-test="said"]');

test("flow list: what waits for an answer, then the flows; a row opens its flow", async ({ page }) => {
  await open(page, "view=list");
  const list = page.locator("alta-flow-list");
  await expect(list).toHaveAttribute("data-state", "ready");
  await expect(list.locator('[data-part="asking-row"]')).toHaveCount(7);
  await expect(list.locator('[data-part="row"]')).toHaveCount(8);
  await expect(list.locator('[data-part="note"]')).toHaveAttribute("data-note", "demo");
  await list.locator('[data-part="row"]').first().click();
  await expect(said(page)).toContainText('alta-flow-open {"flow":"course-localization"}');
  await list.locator('[data-part="asking-row"]').first().click();
  await expect(said(page)).toContainText("alta-run-open");
  // A flow of a space opens by its key in the routes, and so does a run of it that waits.
  await list.locator('[data-part="row"][data-flow="bakery--seo-audit"]').click();
  await expect(said(page)).toContainText('alta-flow-open {"flow":"bakery--seo-audit"}');
  await list.locator('[data-part="asking-row"][data-run="wk51-bakery-seo"]').click();
  await expect(said(page)).toContainText('"flow":"bakery--seo-audit"');
});

test("flow list: empty and read-only", async ({ page }) => {
  await open(page, "view=list&readonly");
  await expect(page.locator("alta-flow-list")).toHaveAttribute("data-readonly", "");
  await expect(page.locator('alta-flow-list [data-part="start"]')).toHaveCount(0);
  await open(page, "view=list&empty");
  await expect(page.locator('alta-flow-list [data-part="asking-row"]')).toHaveCount(0);
});

test("flow header and run list: the runs of a flow; a row opens its run, Start says so", async ({ page }) => {
  await open(page, "view=flow");
  const header = page.locator("alta-flow-header");
  await expect(header).toHaveAttribute("data-state", "ready");
  await expect(header.locator('[data-part="title"]')).toContainText("v0.1.0");
  const runs = page.locator("alta-run-list");
  await expect(runs.locator('[data-part="row"]')).toHaveCount(5);
  await expect(runs.locator('[data-part="row"][data-state="failed"]')).toHaveCount(1);
  await runs.locator('[data-part="row"][data-run="20261205-gestes"]').click();
  await expect(said(page)).toContainText('alta-run-open {"run":"20261205-gestes"');
  await header.locator('[data-part="action"]').click();
  await expect(said(page)).toContainText("alta-flow-start");
  await header.locator('[data-part="crumb"]').first().click();
  await expect(said(page)).toContainText("alta-flows-home");
});

test("flow step without a run: its facts and its code with line numbers; Escape closes", async ({ page }) => {
  await open(page, "view=graph&step=avatar");
  const step = page.locator("alta-flow-step");
  await expect(step).toHaveAttribute("data-state", "ready");
  await expect(step.locator('[data-part="fact-value"][data-fact="by"]')).toContainText("scripts/avatar.mjs");
  await expect(step.locator('[data-part="code-num"]').first()).toHaveText("1");
  await step.locator('[data-part="close"]').click();
  await expect(said(page)).toContainText("alta-flow-step-close");
});

test("run header and step: the facts, the item tabs, the answer form", async ({ page }) => {
  await open(page, "view=run&step=text-review&item=de");
  const header = page.locator("alta-run-header");
  await expect(header).toHaveAttribute("data-run-state", "running");
  // The facts, a "·" between two of them, none at an end.
  expect((await header.locator('[data-part="facts"]').innerText()).trim()).not.toMatch(/^·|·$|· *·/);
  // The local engine has no page of its own: no link to it, nothing said about it in the step.
  await expect(header.locator('[data-part="open-engine"]')).toHaveCount(0);
  expect(await header.evaluate(h => (h as unknown as { dashboard?: string }).dashboard)).toBeUndefined();
  await expect(page.locator('alta-flow-step [data-part="engine-note"]')).toHaveCount(0);
  const step = page.locator("alta-flow-step");
  await expect(step.locator('[data-part="tab"]')).toHaveCount(2);
  const form = step.locator('[data-part="answer"]');
  await expect(form).toHaveAttribute("data-ask", "review");
  await form.locator('[data-part="decide"][data-value="yes"]').click();
  await form.locator('[data-part="submit"]').click();
  await expect(said(page)).toContainText("alta-flow-answer");
  await expect(step.locator('[data-part="answer-sent"]')).toBeVisible();
});

test("run header: a failed run says why it stopped, in red", async ({ page }) => {
  await open(page, "view=run&run=20261205-gestes&step=check-video");
  const header = page.locator("alta-run-header");
  await expect(header).toHaveAttribute("data-run-state", "failed");
  await expect(header.locator('[data-part="run-error"]')).toContainText("3 rounds without a yes");
  await expect(header.locator('[data-part="cancel"]')).toHaveCount(0);
});

test("a cancelled run: a step that ran or asked is shown stopped, quiet, with no answer form", async ({ page }) => {
  await open(page, "view=run&run=20261203-secinfo&step=excerpts&item=de&lang=en");
  await expect(page.locator("alta-run-header")).toHaveAttribute("data-run-state", "cancelled");
  const step = page.locator("alta-flow-step");
  await expect(step.locator('[data-part="instance"]')).toHaveAttribute("data-state", "stopped");
  await expect(step.locator('[data-part="instance-state"]')).toContainText("Stopped");
  await expect(step.locator('[data-part="answer"]')).toHaveCount(0);
  const mark = step.locator('[data-part="instance"] [data-part="mark"]');
  const [ink, bad] = await mark.evaluate(m => [getComputedStyle(m).color, getComputedStyle(document.documentElement).getPropertyValue("--aui-color-bad")]);
  expect(ink).not.toBe(bad.trim());
  // The graph beside it: nothing drawn as moving or waiting for someone.
  await expect(page.locator('.hNode[data-state="running"], .hNode[data-state="asking"]')).toHaveCount(0);
  await expect(page.locator('.hNode[data-state="stopped"]').first()).toBeVisible();
});

test("flow start: the files to approve first; Cancel says so", async ({ page }) => {
  await open(page, "view=start&flow=translate-review");
  const start = page.locator("alta-flow-start");
  await expect(start).toHaveAttribute("data-state", "ready");
  await expect(start.locator('[data-part="unapproved-file"]')).toHaveCount(5);
  await start.locator('[data-part="cancel"]').click();
  await expect(said(page)).toContainText("alta-flow-start-cancel");
});

test("run header: the flow crumb opens the flow, though the header was first drawn before the run was read", async ({ page }) => {
  await open(page, "view=run&step=text-review&item=de&slow");
  const header = page.locator("alta-run-header");
  await expect(header).toHaveAttribute("data-state", "ready");
  await header.locator('[data-part="crumb"]').nth(1).click();
  await expect(said(page)).toContainText('alta-flow-open {"flow":"course-localization"}');
});

test("flow header: Start names the flow given after the header was connected", async ({ page }) => {
  await open(page, "view=list");
  await expect(page.locator("alta-flow-list")).toHaveAttribute("data-state", "ready");
  const detail = await page.evaluate(() => new Promise<string>(ok => {
    const src = (document.querySelector("alta-flow-list") as unknown as { source: unknown }).source;
    const el = document.createElement("alta-flow-header") as HTMLElement & { source?: unknown };
    document.body.append(el);
    el.source = src;
    el.addEventListener("alta-flow-start", e => ok(JSON.stringify((e as CustomEvent).detail)));
    el.setAttribute("flow", "translate-review");
    const click = () => { const b = el.querySelector<HTMLButtonElement>('[data-part="action"]'); if (el.getAttribute("data-state") === "ready" && b) b.click(); else setTimeout(click, 50); };
    click();
  }));
  expect(JSON.parse(detail)).toEqual({ flow: "translate-review" });
});

test("flow step: a long line of code scrolls sideways inside the panel, never past its edge", async ({ page }) => {
  await open(page, "view=graph&flow=course-localization&step=avatar");
  const step = page.locator("alta-flow-step");
  const pre = step.locator('[data-part="code-text-block"]');
  await expect(pre).toBeVisible();
  // In a page's grid whose column fits its content (`auto`): the longest line must not widen the column.
  const m = await pre.evaluate(p => {
    const el = p.closest("alta-flow-step")!;
    const box = document.createElement("div");
    box.style.cssText = "display: grid; grid-template-columns: auto; width: 380px";
    el.replaceWith(box); box.append(el);
    const panel = box.getBoundingClientRect();
    p.scrollLeft = 120;
    return { right: p.getBoundingClientRect().right, edge: panel.right, scroll: p.scrollWidth, client: p.clientWidth, left: p.scrollLeft };
  });
  expect(m.right).toBeLessThanOrEqual(m.edge);
  expect(m.scroll).toBeGreaterThan(m.client);
  expect(m.left).toBeGreaterThan(0);
});

test("a flow of a space is named by its key: Start, its runs, the way back from a run", async ({ page }) => {
  await open(page, "view=flow&flow=bakery--seo-audit");
  const header = page.locator("alta-flow-header");
  await expect(header).toHaveAttribute("data-state", "ready");
  await header.locator('[data-part="action"]').click();
  await expect(said(page)).toContainText('alta-flow-start {"flow":"bakery--seo-audit"}');
  await page.locator('alta-run-list [data-part="row"]').first().click();
  await expect(said(page)).toContainText('alta-run-open {"run":"wk51-bakery-seo","flow":"bakery--seo-audit"}');
  await open(page, "view=run&run=wk51-bakery-seo&step=choose");
  await expect(page.locator("alta-run-header")).toHaveAttribute("data-state", "ready");
  await page.locator('alta-run-header [data-part="crumb"]').nth(1).click();
  await expect(said(page)).toContainText('alta-flow-open {"flow":"bakery--seo-audit"}');
  // A pick is not answered with files: the page opens it where its items are.
  const form = page.locator('alta-flow-step [data-part="answer"]');
  await expect(form).toHaveAttribute("data-ask", "pick");
  await expect(form.locator('input[type="file"]')).toHaveCount(0);
  await form.locator('[data-part="pick-open"]').click();
  await expect(said(page)).toContainText('alta-flow-pick {"run":"wk51-bakery-seo","key":"choose"}');
});

test("flow step: what was typed for one item is not in the answer to another", async ({ page }) => {
  await open(page, "view=run&run=20261207-distance&step=client-review&item=en");
  const form = page.locator('alta-flow-step [data-part="answer"]');
  await form.locator('[data-part="decide"][data-value="no"]').click();
  await form.locator("textarea").fill("The English title is wrong.");
  await page.locator('alta-flow-step [data-part="tab"]').nth(1).click();
  await expect(form).toHaveAttribute("data-key", "client-review@nl-be");
  await form.locator('[data-part="decide"][data-value="no"]').click();
  await expect(form.locator("textarea")).toHaveValue("");
});

test("flow step: a file written again by another round is read again", async ({ page }) => {
  await open(page, "view=run&run=20261208-incend&step=text-review&item=de");
  const step = page.locator("alta-flow-step");
  await expect(step.locator('[data-part="file"]').first()).toBeVisible();
  await step.evaluate((el: any) => {
    const read = el.source.runFile;
    (window as any).reads = 0;
    el.source.runFile = (...a: unknown[]) => { (window as any).reads++; return read(...a); };
  });
  const reads = () => page.evaluate(() => (window as any).reads);
  await step.locator('[data-part="file"]').first().click();
  await expect.poll(reads).toBe(1);
  // Read again as it was: the file is not.
  const again = (ended?: string) => step.evaluate((el: any, at?: string) => {
    const d = structuredClone(el.runDetail);
    if (at) for (const x of Object.values(d.run.steps) as any[]) if (x.endedAt) x.endedAt = at;
    el.runDetail = d;
  }, ended);
  await again();
  await page.waitForTimeout(200);
  expect(await reads()).toBe(1);
  await again("2026-12-08T23:00:00.000Z");
  await expect.poll(reads).toBe(2);
});

test("flow start: what is approved is the folder as it was shown", async ({ page }) => {
  await open(page, "view=start&flow=translate-review");
  const start = page.locator("alta-flow-start");
  await expect(start).toHaveAttribute("data-state", "ready");
  const shown = await start.evaluate((el: any) => el.source.digests("translate-review"));
  await start.evaluate((el: any) => {
    // The folder changes after it was shown.
    el.source.digests = async () => ({ "scripts/other.mjs": "0" });
    el.source.approve = async (_id: string, files: unknown) => { (window as any).approved = files; throw Object.assign(new Error("stop"), { status: 500, code: "stop" }); };
  });
  for (const f of await start.locator('[data-part="field"]').all()) if (!(await f.inputValue())) await f.fill("x");
  await start.locator('[data-part="submit"]').click();
  await expect.poll(() => page.evaluate(() => (window as any).approved)).toEqual(shown);
});

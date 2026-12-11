// The fresh start in the journal (quest core.clean, check `fresh`): offered first only when a previous install is
// found on the machine. A new machine is never asked to "Start clean" first: its install notes it clean itself (the
// base, or `machine` on a hosted machine), and until then the check is neither passed nor failed (docs/standards
// runs-routes-checks.md, `fresh`).
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { SERVERS } from "./fixtures";

const H = { "X-Alta-Token": "e2e-token", Origin: SERVERS.demo.base, "Content-Type": "application/json" };
const HOME = process.env.ALTA_E2E_DEMO_HOME!;
const W = (page: Page, fn: string) => page.evaluate(`(() => { const w = window.__world; return ${fn}; })()`) as Promise<any>;
/** The check `fresh` as the server answers it, read again (`?fresh=1` runs the checks again at most every 2 s). */
const freshNow = async (request: APIRequestContext) =>
  ((await (await request.get("/api/game?fresh=1", { headers: H })).json()).checks?.['{"type":"fresh"}']?.status as string | undefined);
const journal = async (page: Page, request: APIRequestContext, want: string) => {
  await expect.poll(() => freshNow(request), { timeout: 10_000, intervals: [500, 1000, 2100] }).toBe(want);
  await page.goto("/apps/alta.world/?t=e2e-token&nointro");
  await page.waitForFunction(() => (window as any).__world?.eval);
  await page.keyboard.press("l");
  return page.locator("#window .qcard.sel");
};

test.beforeEach(async ({ request }) => {
  expect((await request.post("/api/save", { headers: H, data: {} })).status()).toBe(200);
});

test("a new machine: the fresh start is not the first quest, and not in progress", async ({ page, request }) => {
  const sel = await journal(page, request, "unverifiable");
  await expect(sel).toHaveCount(1);
  await expect(sel).not.toHaveAttribute("data-uid", "core.clean");
  expect(await W(page, `w.eval.views.find(v => v.quest.uid === "core.clean").status`)).toBe("open");
});

test("a previous install found: the fresh start is the first quest", async ({ page, request }) => {
  const toml = join(HOME, ".config", "alta", "system.toml");
  mkdirSync(join(HOME, ".config", "alta"), { recursive: true });
  writeFileSync(toml, 'owner = "me"\n');
  try {
    const sel = await journal(page, request, "fail");
    await expect(sel).toHaveAttribute("data-uid", "core.clean");
    expect(await W(page, `w.eval.views.find(v => v.quest.uid === "core.clean").status`)).toBe("active");
  } finally {
    rmSync(toml, { force: true });
    await expect.poll(() => freshNow(request), { timeout: 10_000, intervals: [500, 1000, 2100] }).toBe("unverifiable");
  }
});

// Shared by the e2e tests: the two test servers, opening the game, a clean save, calls to the API, the journal of
// the fake programs. A spec imports `test` and `expect` from here to get the fixtures.
import { test as base, expect, type APIRequestContext, type Locator, type Page } from "@playwright/test";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

// ALTA_E2E_PORTS=<demo>,<write>[,<flows>[,<setup>]] moves the servers (default 8799,8798; the flows server takes the
// third value, else the port just below the two: 8797; the setup server the fourth, else two below the flows': 8795),
// so two checkouts can run their tests at once.
const [demoPort, writePort, flowsPort = Math.min(demoPort, writePort) - 1, setupPort = flowsPort - 2] = (process.env.ALTA_E2E_PORTS ?? "8799,8798").split(",").map(Number);
/** The version a module's chart has today: a page shows it, and it goes up with every change of the module. */
export const versionOf = (id: string): string => JSON.parse(readFileSync(join(import.meta.dirname, "../../modules", id, "chart.json"), "utf8")).version;
export const SERVERS = {
  /** The demo state, read only. */
  demo: { port: demoPort, base: `http://127.0.0.1:${demoPort}`, token: "e2e-token" },
  /** The demo state with --allow-ask, --allow-install, --allow-setup, --allow-forge and the fake programs. */
  write: { port: writePort, base: `http://127.0.0.1:${writePort}`, token: "e2e-write-token" },
  /** The flows of a temporary home (the two example flows added), --allow-flows, agents played by the fake `claude`,
   *  and the UI library's harness built and served with --ui: the Flows console's elements over the real routes. */
  flows: { port: flowsPort, base: `http://127.0.0.1:${flowsPort}`, token: "e2e-flows-token" },
  /** A blank Mac: an empty temporary home, the fake programs without Claude Code and Codex, every capability, and Alta
   *  OS's own page (desktop/) built and served with --ui. */
  setup: { port: setupPort, base: `http://127.0.0.1:${setupPort}`, token: "e2e-setup-token" },
} as const;
export type ServerName = keyof typeof SERVERS;

export const headers = (s: ServerName) => ({ "X-Alta-Token": SERVERS[s].token, Origin: SERVERS[s].base, "Content-Type": "application/json" });

/** The main agent named as `agent.render-main` leaves it: OpenClaw's config (the fake's) and the IDENTITY.md the agent reads. */
export function nameMain(home: string, name: string) {
  writeFileSync(join(home, ".fake-openclaw-agents.json"), JSON.stringify({ main: name }));
  const file = join(home, ".openclaw/workspace/IDENTITY.md");
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `# IDENTITY.md - Who Am I?\n\n- **Name:** ${name}\n`);
}

/** Opens the game with the token; collects page errors and console errors. */
export async function openGame(page: Page, s: ServerName = "demo", query = "nointro") {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto(`${SERVERS[s].base}/apps/alta.world/?t=${SERVERS[s].token}${query ? "&" + query : ""}`);
  await page.waitForFunction(() => (window as any).__world?.eval);
  return errors;
}

/** Evaluates an expression with `w` = window.__world. */
export const W = (page: Page, fn: string) => page.evaluate(`(() => { const w = window.__world; return ${fn}; })()`) as Promise<any>;

/** One API call on a fresh connection: a socket kept alive past the server's idle timeout (5 s in Node) may be closed by
 * the server just as the next call reuses it (ECONNRESET, seen after the 6 s fake password dialog). */
export async function api(request: APIRequestContext, s: ServerName, method: "GET" | "POST", path: string, data?: unknown) {
  const h = { ...headers(s), Connection: "close" };
  const r = method === "GET" ? await request.get(`${SERVERS[s].base}${path}`, { headers: h })
    : await request.post(`${SERVERS[s].base}${path}`, { headers: h, data: data ?? {} });
  return { status: r.status(), body: await r.json().catch(() => null) };
}

/** The server reads the machine again now: its checks are kept 20 s, and `?fresh=1` is taken at most once every 2 s. */
export async function freshChecks(request: APIRequestContext, s: ServerName = "write") {
  await new Promise(r => setTimeout(r, 2100));
  await api(request, s, "GET", "/api/game?fresh=1");
}

export async function resetSave(request: APIRequestContext, s: ServerName = "demo") {
  const r = await api(request, s, "POST", "/api/save", {});
  expect(r.status).toBe(200);
}

/**
 * The release of a chart on the write server forgotten (its state in the test home), with the engine's answers file
 * (the owner profile its need answers write): its consent and its answers start again.
 */
export function forgetRelease(id = "alta-os", home = process.env.ALTA_E2E_WRITE_HOME!) {
  // The machine scope's record, or the one of the space default (RFC 0020 §2).
  rmSync(join(home, ".local/state/alta/charts", id), { recursive: true, force: true });
  rmSync(join(home, ".local/state/alta/spaces/default/charts", id), { recursive: true, force: true });
  rmSync(join(home, ".config/alta/onboarding.json"), { force: true });
}

/** The consent of alta-os and answers to its steps, as the game's steps write them (POST /api/charts/consent, /answer). */
export async function answerChart(request: APIRequestContext, o: { needs?: Record<string, string>; values?: Record<string, string> } = {}, id = "alta-os") {
  expect((await api(request, "write", "POST", "/api/charts/consent", { id })).status).toBe(200);
  for (const [need, provider] of Object.entries(id === "alta-os" ? { embeddings: "ollama", ...o.needs } : o.needs ?? {})) expect((await api(request, "write", "POST", "/api/charts/answer", { id, need, provider })).status, need).toBe(200);
  for (const [value, answer] of Object.entries(o.values ?? {})) expect((await api(request, "write", "POST", "/api/charts/answer", { id, value, answer })).status, value).toBe(200);
}

/** The fake programs' journal of the write server (its home is created by playwright.config.ts). */
export function readCalls(file = `${process.env.ALTA_E2E_WRITE_HOME}/calls.jsonl`): { bin: string; argv: string[]; stdinBytes?: number }[] {
  return existsSync(file) ? readFileSync(file, "utf8").trim().split("\n").filter(Boolean).map(l => JSON.parse(l)) : [];
}

/**
 * From the journal open on a quest: "Do it in the quest panel" (the journal closes), then the primary control the
 * game draws in the step to do now (I did it, It is done, Watch...). Returns that step in the panel.
 */
export async function tickInRail(page: Page) {
  await page.locator('#window [data-part="open-in-rail"]').click();
  await expect(page.locator("#window")).toBeHidden();
  const s = railNow(page);
  const id = await s.getAttribute("data-step");
  await s.locator('[data-part="game-body"] [data-part="controls"] [data-variant="primary"]').first().click();
  return railStep(page, id ?? "");
}

/**
 * Opens a quest in the quest panel as a player does: the journal (L), the quest's card, then "Do it in the quest
 * panel" on its step to do now. The journal closes; the panel shows the quest.
 */
export async function openInRail(page: Page, uid: string) {
  await page.keyboard.press("l");
  await page.locator(`#window .qcard[data-uid="${uid}"]`).click();
  await expect(page.locator("#window .qcard.sel")).toHaveAttribute("data-uid", uid);
  await page.locator('#window [data-part="open-in-rail"]').click();
  await expect(page.locator("#window")).toBeHidden();
  await expect.poll(() => page.evaluate(() => (window as any).__world.rail)).toBe(uid);
}

/** The status of a step of the quest in the quest panel ("done", "declared", "open", "failing"). */
export function stepState(page: Page, id: string): Promise<string | undefined> {
  return page.evaluate(id => {
    const w = (window as any).__world;
    return w.eval.views.find((v: any) => v.quest.uid === w.rail)?.steps.find((s: any) => s.step.id === id)?.status;
  }, id);
}

export const test = base.extend<{ server: ServerName }>({
  server: ["demo", { option: true }],
});
export { expect };

/** The quest rail (<alta-quest-rail>), its step to do now, and a step of its chain by id. */
export const rail = (page: Page) => page.locator("#rail");
/** The step to do now in the quest panel (while the guide plays, the panel on demand's brief). */
export const railNow = (page: Page) => page.locator('#rail [data-part="brief"][data-step], #rail [data-part="step"][aria-current="step"]');
export const railStep = (page: Page, id: string) => page.locator(`#rail [data-part="step"][data-step="${id}"]`);
/**
 * The step to do now in the quest panel: while the guide plays, the panel on demand shows it alone (its brief); else
 * the rail's current step.
 */
export const nowStep = (page: Page, id: string) =>
  page.locator(`#rail [data-part="brief"][data-step="${id}"], #rail [data-part="step"][aria-current="step"][data-step="${id}"]`);
/** Waits until the step of the quest in the panel is proven (the panel on demand may show it no more). */
export const proven = (page: Page, id: string, timeout = 40_000) =>
  expect.poll(() => stepState(page, id), { message: `${id} proves itself`, timeout }).toBe("done");
/** Picks a choice of a step (the panel on demand then asks "Continue": the pick is said once it is pressed). */
export async function pick(step: Locator, choice: string) {
  await step.locator(`[data-part="choice"][data-choice="${choice}"]`).click();
  const go = step.locator('[data-part="continue"]');
  if (await go.isVisible().catch(() => false)) await go.click();
}
/** While the guide plays, a run goes with the panel closed (its chip): the chip opens it again, to see the run. */
export async function showRun(page: Page) {
  const chip = page.locator('#rail [data-part="run-chip"]');
  await expect(chip).toBeVisible({ timeout: 10_000 });
  await chip.click();
}

/** What a played guide showed: the beats seen, every line the narrator typed, every text of the rail's quest. */
export interface Played { beats: string[]; total: number; lines: string[]; card: string[]; cutscenes: number; off: string[] }

/**
 * Plays the guide from where it is to its end, the way a player does: skips the cutscenes, types a name, picks the
 * first card that can be picked (the recommended one comes first), says "done" on the current step, and takes Later
 * when only steps the system cannot see yet are left. Each control is used once per beat, so nothing loops.
 */
export async function playGuide(page: Page, name = "Nova", maxTurns = 300): Promise<Played> {
  const out: Played = { beats: [], total: 0, lines: [], card: [], cutscenes: 0, off: [] };
  const beatOf = async () => (await page.locator("#gStep").textContent()) ?? "";
  out.total = Number((await beatOf()).split("/")[1]);
  const used = new Set<string>();
  const once = (k: string) => (used.has(k) ? false : (used.add(k), true));
  const seenText = async () => {
    const t = await page.evaluate(() => {
      const say = (document.querySelector("#gSay") as HTMLElement | null)?.dataset.full ?? "";
      const q = document.querySelector('#rail [data-part="chain"]') as HTMLElement | null;
      const off = [...document.querySelectorAll<HTMLElement>('#rail [data-part="choice"][data-state="off"]')].map(x => x.dataset.choice ?? "");
      return { say, card: q ? q.innerText : "", off };
    });
    for (const id of t.off) if (!out.off.includes(id)) out.off.push(id);
    if (t.say && out.lines.at(-1) !== t.say) out.lines.push(t.say);
    if (t.card && out.card.at(-1) !== t.card) out.card.push(t.card);
  };
  for (let i = 0; i < maxTurns && await page.locator("#guide").isVisible(); i++) {
    const beat = await beatOf();
    if (out.beats.at(-1) !== beat) out.beats.push(beat);
    if (await page.locator("#cut").isVisible()) {
      const skip = page.locator("#cutSkip");
      if (await skip.isVisible()) {
        await skip.click({ timeout: 1500 }).catch(() => {});
        if (await page.locator(".cutRecap").isVisible()) out.cutscenes++;
      }
      const go = page.locator(".cutRecap button.primary");
      if (await go.isVisible()) await go.click({ timeout: 1500 }).catch(() => {});
      continue;
    }
    await seenText();
    const next = page.locator("#gBtns button.primary");
    // Continue is there only when it can be pressed (never shown disabled).
    if (await next.count() && await next.isEnabled()) { await next.click({ timeout: 1500 }).catch(() => {}); await page.waitForTimeout(60); continue; }
    const now = railNow(page);
    const at = beat + "/" + ((await now.count()) ? await now.first().getAttribute("data-step") : "");
    const input = now.locator('[data-part="beat-value"]').first();
    if (await input.isVisible() && once(at + "/input")) {
      await input.fill(name);
      await now.locator('[data-part="beat-send"]').first().click();
      await page.waitForTimeout(200);
      continue;
    }
    const card = now.locator('[data-part="choice"]:not([aria-disabled="true"])').first();
    if (await card.count() && once(at + "/card")) {
      await card.click({ timeout: 1500 }).catch(() => {});
      // The panel on demand: the pick is said with Continue.
      const go = now.locator('[data-part="continue"]').first();
      if (await go.isVisible().catch(() => false)) await go.click({ timeout: 1500 }).catch(() => {});
      await page.waitForTimeout(400);
      continue;
    }
    const done = now.locator('[data-part="game-body"] [data-part="controls"] [data-variant="primary"]:not(:disabled)').first();
    if (await done.count() && once(at + "/done")) {
      await done.click({ timeout: 1500 }).catch(() => {});
      await page.waitForTimeout(150);
      continue;
    }
    const later = page.locator("#gBtns button:not(.primary)");
    if (await later.count()) { await later.click({ timeout: 1500 }).catch(() => {}); continue; }
    await page.waitForTimeout(200); // an auto beat, a celebration or the typing is still playing
  }
  await seenText();
  return out;
}

/** The page of Alta OS read again in another language, as this window keeps it (the switch is in Settings, This Mac). */
export async function speak(page: Page, lang: "en" | "fr"): Promise<void> {
  await page.evaluate(l => sessionStorage.setItem("alta-os.lang", l), lang);
  await page.reload();
}

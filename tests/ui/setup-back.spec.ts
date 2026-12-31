// Adding a chart, on the list before the agreement: "Change" on an answer, another one picked, then "Back". The list
// and the install both keep the answer given before. The page's own modules, a client that keeps what it is sent.
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";

const ROOT = fileURLToPath(new URL("../..", import.meta.url)).replace(/\/$/, "");

/** The add of the agent, up to its list. `window.kept`: what the machine keeps, by need. */
async function toTheList(page: Page, disk = 500) {
  await page.route("**/__guide.json", r => r.fulfill({ path: join(ROOT, "desktop/setup/journey.json"), contentType: "application/json" }));
  await page.goto("/?page=tokens&fonts=off");
  await expect(page.locator("html[data-ready]")).toHaveCount(1);
  await page.evaluate(async ({ root, disk }) => {
    const load = (p: string) => import(/* @vite-ignore */ `/@fs${root}/${p}`);
    const wake = await load("packages/ui/harness/wake.ts"), { REF_HOSTS } = await load("core/platform/platform.ts"), { checkKey } = await load("core/steps/checks.ts");
    const guide = await (await fetch("/__guide.json")).json();
    const ok = { status: "pass", detail: "ok" }, release = { picked: {} as Record<string, string>, values: {} as Record<string, string> };
    const host = { ...REF_HOSTS.local, machine: { cores: 10, memory: 64 * 2 ** 30, disk: disk * 2 ** 30 } };
    const checks = () => Object.fromEntries([
      ...["claude", "codex"].map(tool => ({ type: "signin", tool })),
      ...Object.keys(release.picked).map(need => ({ type: "chart", id: "alta-os", need })), ...Object.keys(release.values).map(value => ({ type: "chart", id: "alta-os", value })),
    ].map(c => [checkKey(c), ok]));
    const client = {
      game: async () => ({ game: wake.servedGame(host, release), checks: checks(), proven: {}, host }), save: async () => ({}), changeSave: async () => ({ ok: true }),
      chartAnswer: async (a: { need?: string; provider?: string; value?: string; answer?: string }) => { if (a.need) release.picked[a.need] = a.provider!; else release.values[a.value!] = a.answer!; return { ok: true }; },
      chartConsent: async () => ({ ok: true }), plan: () => new Promise(() => {}), chartDrive: async () => ({}),
    };
    const s = Object.assign(document.createElement("alta-setup"), { client, lang: "en", shipped: ["alta-os"], adding: true, onboarding: guide }) as HTMLElement & { begin(): void };
    s.addEventListener("alta-setup-change", e => { if ((e as CustomEvent).detail.phase === "start") s.begin(); });
    document.body.replaceChildren(s);
    Object.assign(window, { kept: release.picked, free: (gb: number) => { host.machine.disk = gb * 2 ** 30; } });
  }, { root: ROOT, disk });
  const part = partOf(page);
  for (let i = 0; i < 12 && !(await part("install").count()); i++) {
    await page.waitForTimeout(250);
    for (const f of await part("field-input").all()) if (!(await f.inputValue())) await f.fill("Nova");
    if (await part("next").count()) await part("next").click();
  }
  await expect(part("install")).toBeVisible();
}
const partOf = (page: Page) => (x: string) => page.locator(`alta-setup [data-part="${x}"]`);

test("Back from an answer being changed gives the answer before back", async ({ page }) => {
  await toTheList(page);
  const part = partOf(page);
  const mind = page.locator('alta-setup [data-part="uses"] li').filter({ hasText: "Which AI" });
  const before = await mind.innerText();
  await mind.locator('[data-part="change"]').click();
  await part("choice").nth(1).click();
  await part("back").click();
  await expect(part("install")).toBeVisible();
  expect(await mind.innerText()).toBe(before);
  // Changed once more: the card marked is the answer given back.
  await mind.locator('[data-part="change"]').click();
  await expect(part("choice").nth(0)).toHaveAttribute("aria-checked", "true");
});

test("Back from the sign-in a changed answer brought: the answer before is kept on the machine too", async ({ page }) => {
  await toTheList(page);
  const part = partOf(page), kept = () => page.evaluate(() => (window as unknown as { kept: Record<string, string> }).kept.embeddings);
  const before = await kept(), memory = page.locator('alta-setup [data-part="uses"] li').filter({ hasText: "Choose its memory" });
  expect(before).not.toBe("openai");
  const said = await memory.innerText();
  await memory.locator('[data-part="change"]').click();
  await page.locator('alta-setup [data-choice="openai"]').click();
  await part("next").click();
  await expect(part("title")).toHaveText("Connect OpenAI");
  expect(await kept()).toBe("openai");
  // To the question, then to the list.
  await part("back").click();
  await expect(part("title")).toHaveText("Choose its memory");
  await part("back").click();
  await expect(part("install")).toBeVisible();
  expect(await memory.innerText()).toBe(said);
  await expect.poll(kept).toBe(before);
});

test("too little free disk is said on the list, before the install starts; room made, it installs", async ({ page }) => {
  await toTheList(page, 16);
  const part = partOf(page);
  await expect(part("refused")).toHaveText("Needs 20 GB of free disk (this machine: 16 GB). Nothing is installed until there is room.");
  await expect(part("install")).toHaveText("Check again");
  await part("install").click();
  await expect(part("refused")).toBeVisible();
  await page.evaluate(() => (window as unknown as { free(gb: number): void }).free(60));
  await part("install").click();
  await expect(part("refused")).toHaveCount(0);
  await expect(part("install")).toHaveText("Install");
});

test("the list says what is downloaded, then the room it takes on the disk", async ({ page }) => {
  await toTheList(page);
  await expect(partOf(page)("weight")).toHaveText(/^About \d+ GB to download, \d+ GB on the disk, /);
});

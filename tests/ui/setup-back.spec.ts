// Adding a chart, on the list before the agreement: "Change" on an answer, another one picked, then "Back". The list
// and the install both keep the answer given before. The page's own modules, a client that keeps what it is sent.
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

const ROOT = fileURLToPath(new URL("../..", import.meta.url)).replace(/\/$/, "");

test("Back from an answer being changed gives the answer before back", async ({ page }) => {
  await page.route("**/__guide.json", r => r.fulfill({ path: join(ROOT, "desktop/setup/journey.json"), contentType: "application/json" }));
  await page.goto("/?page=tokens&fonts=off");
  await expect(page.locator("html[data-ready]")).toHaveCount(1);
  await page.evaluate(async root => {
    const load = (p: string) => import(/* @vite-ignore */ `/@fs${root}/${p}`);
    const wake = await load("packages/ui/harness/wake.ts"), { REF_HOSTS } = await load("core/platform/platform.ts"), { checkKey } = await load("core/steps/checks.ts");
    const guide = await (await fetch("/__guide.json")).json();
    const ok = { status: "pass", detail: "ok" }, release = { picked: {} as Record<string, string>, values: {} as Record<string, string> };
    const host = { ...REF_HOSTS.local, machine: { cores: 10, memory: 64 * 2 ** 30, disk: 500 * 2 ** 30 } };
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
  }, ROOT);
  const part = (x: string) => page.locator(`alta-setup [data-part="${x}"]`);
  for (let i = 0; i < 12 && !(await part("install").count()); i++) {
    await page.waitForTimeout(250);
    for (const f of await part("field-input").all()) if (!(await f.inputValue())) await f.fill("Nova");
    if (await part("next").count()) await part("next").click();
  }
  await expect(part("install")).toBeVisible();
  const mind = page.locator('alta-setup [data-part="uses"] li').filter({ hasText: "Which AI" });
  const before = await mind.innerText();
  await mind.locator('[data-part="change"]').click();
  await part("choice").nth(1).click();
  await part("back").click();
  await expect(part("install")).toBeVisible();
  expect(await mind.innerText()).toBe(before);
});

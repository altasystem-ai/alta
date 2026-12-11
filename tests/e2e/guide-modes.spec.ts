import { expect, test } from "@playwright/test";
import { playGuide, resetSave, SERVERS, W } from "./fixtures";
import { wordingHits, type Mode } from "../helpers/wording";

// ONBOARDING-V2 §8: the guide played to its end in every mode, universe and language, on the demo state (`?host=`
// replaces the server's host there only). Each run checks the door it went through, the quest it hands over, the LLM
// choices it offers, and that no line nor card text outside "Details" says what this mode must not say.

const MODES: Mode[] = ["local", "hosted-free", "hosted-paid"];
const UNIVERSES = ["space", "claw", "ember"];
const LANGS = ["fr", "en"] as const;

for (const lang of LANGS) {
  test.describe(`guide in ${lang}`, () => {
    test.use({ locale: lang === "fr" ? "fr-FR" : "en-US" });
    for (const u of UNIVERSES) for (const mode of MODES) {
      test(`${u} · ${mode}: played to the end, through its own door`, async ({ page, request }) => {
        test.setTimeout(120_000);
        await resetSave(request);
        const errors: string[] = [];
        page.on("pageerror", e => errors.push(String(e)));
        page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
        await page.goto(`${SERVERS.demo.base}/apps/alta.world/?t=${SERVERS.demo.token}&guide&u=${u}&host=${mode}`);
        await page.waitForFunction(() => (window as any).__world?.eval);
        await expect(page.locator("#guide")).toBeVisible();
        expect(await W(page, "w.universe")).toBe(u);
        expect(await W(page, "w.host.tier ?? 'none'")).toBe(mode === "local" ? "none" : mode.slice(7));

        const played = await playGuide(page);
        await expect(page.locator("#guide")).toBeHidden();
        expect(played.beats.length).toBe(played.total);
        expect(played.total).toBe(mode === "local" ? 8 : 5);

        const status = (uid: string) => W(page, `w.eval.views.find(v => v.quest.uid === "${uid}")?.status`);
        if (mode === "local") {
          for (const uid of ["core.get", "core.install", "core.launch"]) expect(await status(uid)).toBe("done");
          expect(await status("core.arrive")).not.toBe("done");
        } else {
          expect(await status("core.arrive")).toBe("done");
          for (const uid of ["core.get", "core.install", "core.launch"]) expect(await status(uid)).not.toBe("done");
        }
        expect(await W(page, "w.save.tracked[0]")).toBe(mode === "local" ? "core.voice" : "core.mail");
        // The demo state writes no release (no install right): the chart's steps (consent, the mind, the name) step
        // aside with their reason, so no choice is offered here. The local mind greyed on a free trial is played on the
        // write server (guide-wake.write.spec.ts) and in tests/ui-choice.test.ts.
        expect(played.off).toEqual([]);

        const shown = [...played.lines, ...played.card].join("\n");
        expect(wordingHits(shown, mode)).toEqual([]);
        expect(errors).toEqual([]);
      });
    }
  });
}

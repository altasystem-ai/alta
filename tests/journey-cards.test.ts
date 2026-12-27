// The example journey (examples/journey/onboarding.json) speaks neutral words end to end: no step and no plan card of
// its executors says a word of one universe ("Daemon"). The cards are drawn by the server's run engine over the real
// quests (content/branches.json), in a temporary home with the fakes of tests/fakes; the engine's own report lines are
// its words, left aside.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { journey, type GameAnswer } from "../packages/ui-core/src/index";
import { resolveArgs } from "../core/runs/inputs";
import { REF_HOSTS } from "../core/platform/platform";
import { expandFrom } from "../core/quests/from";
import { sandboxEnv } from "./helpers/server";
import { readJson } from "./helpers/charts";

const home = mkdtempSync(join(tmpdir(), "world-journey-cards-"));
Object.assign(process.env, sandboxEnv(home));
const { createEngine } = await import("../server/runs/engine.mjs" as any);

const ROOT = join(__dirname, "..");
const json = (p: string) => readJson(join(ROOT, p));
const RAW = json("content/branches.json");
/** The game as the server serves it on a Mac whose owner thinks with `mind`: core.wake and core.settle render alta-os. */
const served = (mind: string) => expandFrom(RAW, id => (id === "alta-os" ? { chart: json("engine/chart.json"), options: { host: REF_HOSTS.local, setup: { owner: { mind } }, values: { name: "Nova", "display-name": "Ana" }, change: "control" } } : undefined));
const GUIDE = json("examples/journey/onboarding.json");
const UNIVERSE_WORDS = /Daemon/;

const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "terminal", "keychain", "audio", "sudo"] };
const engine = createEngine({ caps: { ask: true, install: true, setup: true, forge: false, pay: false }, host: mac });
const questOf = (game: any, uid: string) => game.branches.flatMap((b: any) => b.quests).find((q: any) => q.uid === uid);
/** The card in the game's own words: the engine's report lines and its raw question of a need are the engine's, shown as
 *  they are (a known need is shown by its field's label). */
const gameWords = (card: any) => ({ ...card, steps: undefined, fails: undefined, needs: (card.needs ?? []).map((n: any) => ({ ...n, question: n.known ? undefined : n.question })) });
const SAMPLE: Record<string, unknown> = { text: "nova", email: "nova@example.com", path: "~/Documents", number: 1, boolean: true };

describe("examples/journey: neutral words in every step and every plan card", () => {
  it("each step of each mind, and the card its executor draws, says no universe word", async () => {
    const cards: string[] = [];
    for (const mind of ["claude", "codex", "local"]) {
      const game = served(mind);
      const v = journey(GUIDE, { game, checks: {}, proven: {}, host: REF_HOSTS.local } as GameAnswer, {});
      expect(JSON.stringify(v.steps.map(s => [s.title, s.hint, s.def.choices, s.def.inputs]))).not.toMatch(UNIVERSE_WORDS);
      for (const s of v.steps.filter(x => x.state !== "skipped")) {
        const beat = GUIDE.beats.find((b: any) => b.id === s.beat);
        const step = questOf(game, beat.quest)?.steps.find((x: any) => x.id === s.step);
        if (!step?.run) continue;
        const values = Object.fromEntries((step.inputs ?? []).map((i: any) => [i.id, i.kind === "choice" ? i.choices[0].id : SAMPLE[i.kind]]));
        const r = resolveArgs(step, "macos", values, {});
        expect(r.problems, `${s.beat}/${s.step}`).toEqual([]);
        const p = await engine.plan(step.run.do, r.args);
        cards.push(`${s.beat}/${s.step}`);
        expect(JSON.stringify(gameWords(p.card)), `${s.beat}/${s.step} (${step.run.do})`).not.toMatch(UNIVERSE_WORDS);
      }
    }
    // the name step is among them: its card is drawn by the runtime
    expect(cards).toContain("wake/part-main");
    expect(cards).toContain("wake/part-bind-need-mind");
    expect(cards).toContain("settle/part-agents");
  });
});

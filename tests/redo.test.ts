// A choice taken back and picked again (client/quests/redo.ts): the steps whose action reads that answer run again
// before their proof counts; the same answer picked again changes nothing; the quest done again earns nothing twice;
// the save keeps both lists (server/save.mjs).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkKey, evaluate, record, upgradeGame, type CheckResult, type Context, type Game } from "../core/quests/standard";
import { pickAnswer, ranAgain, takeBack, withRedo } from "../client/quests/redo";
import type { Save } from "../client/app/state";
import { cleanSave } from "../server/server.mjs";

// A quest whose action reads a choice's answer (`{ "answer": … }` in run.args), added to the real game.
const T = (en: string) => ({ en, fr: en });
const PICK = {
  id: "pick", uid: "core.pick", act: 0, giver: "daemon", title: T("Pick"), reward: { xp: 40 },
  steps: [
    { id: "mind", kind: "choice", title: T("Mind"), saves: "answers.pick.mind", choices: [{ id: "local", label: T("Local") }, { id: "claude", label: T("Claude") }, { id: "codex", label: T("Codex") }] },
    { id: "mind-ready", kind: "action", title: T("Set it up"), run: { do: "setup.alta-apply", args: { part: "mind", model: { answer: "answers.pick.mind" } } }, check: { type: "part", id: "mind" } },
    { id: "name", kind: "action", title: T("Name"), check: { type: "identity" } },
  ],
};
const game = (() => {
  const g = upgradeGame(JSON.parse(readFileSync(join(__dirname, "..", "content", "branches.json"), "utf8"))) as Game;
  (g.branches.find(b => b.id === "core")!.quests as unknown[]).push(PICK);
  return g;
})();
const pass: CheckResult = { status: "pass", detail: "ok" };
// A Mac where the mind was set up with a local model, then Claude signed in and connected: every machine check passes.
const checks: Record<string, CheckResult> = Object.fromEntries(game.branches.flatMap(b => b.quests.flatMap(q => q.steps)).filter(s => s.check).map(s => [checkKey(s.check!), pass]));
const ctx = (save: Save): Context => ({ game, os: "macos", checks: withRedo(checks, game, save), provenQuests: {}, save, now: Date.parse("2026-12-05T12:00:00Z") });
const wake = (save: Save) => evaluate(ctx(save)).views.find(v => v.quest.uid === "core.pick")!;
const mindStep = (save: Save) => wake(save).steps.find(s => s.step.id === "mind")!;
const choice = (id: string) => mindStep({}).step.choices!.find(c => c.id === id)!;

describe("changing a choice after its quest is done", () => {
  const first = (): Save => {
    const save: Save = { v: 2, answers: { "answers.pick.mind": "local" }, seen: { "trailer:space": true } };
    return { ...save, ...record(ctx(save), evaluate(ctx(save))).save };
  };

  it("takes the answer back: the quest asks for the choice again, its reward kept", () => {
    const save = first();
    expect(wake(save).status).toBe("done");
    const xp = evaluate(ctx(save)).xp;
    takeBack(save, mindStep(save));
    expect(save.answers?.["answers.pick.mind"]).toBeUndefined();
    expect(save.changed).toEqual({ "answers.pick.mind": "local" });
    const v = wake(save);
    expect(v.status).toBe("active");
    expect(v.reopened).toBe(true);
    expect(v.steps.find(s => s.status === "open")?.step.id).toBe("mind");
    expect(evaluate(ctx(save)).xp).toBe(xp);
  });

  it("another answer: the steps whose action reads it are to run again; their run done, the quest is done with the same xp", () => {
    const save = first();
    const xp = evaluate(ctx(save)).xp;
    takeBack(save, mindStep(save));
    pickAnswer(save, game, mindStep(save), choice("claude"));
    expect(save.changed).toBeUndefined();
    expect(save.redo).toEqual(["core.pick/mind-ready"]);
    const v = wake(save);
    expect(v.status).not.toBe("done");
    expect(v.steps.find(s => s.step.id === "mind-ready")?.status).toBe("failing");
    // The name is never asked again.
    expect(v.steps.find(s => s.step.id === "name")?.status).toBe("done");
    expect(ranAgain(save, "core.pick/mind-ready")).toBe(true);
    expect(save.redo).toBeUndefined();
    expect(wake(save).status).toBe("done");
    expect(evaluate(ctx(save)).xp).toBe(xp);
    expect(record(ctx(save), evaluate(ctx(save))).gained).toEqual([]);
  });

  it("the same answer picked again: nothing to run again", () => {
    const save = first();
    takeBack(save, mindStep(save));
    pickAnswer(save, game, mindStep(save), choice("local"));
    expect(save.redo).toBeUndefined();
    expect(wake(save).status).toBe("done");
  });

  it("a first answer (nothing taken back) sets nothing aside", () => {
    const save: Save = {};
    pickAnswer(save, game, mindStep(save), choice("codex"));
    expect(save.redo).toBeUndefined();
  });

  it("the server keeps both lists, bounded, and nothing else", () => {
    expect(cleanSave({ changed: { "answers.wake.mind": "local", "bad key": "x", "core.wake/mind": "y" }, redo: ["core.wake/mind-ready", "core.wake/mind-ready", "answers.x", 3, "../x"] }))
      .toEqual({ changed: { "answers.wake.mind": "local" }, redo: ["core.wake/mind-ready"] });
  });
});

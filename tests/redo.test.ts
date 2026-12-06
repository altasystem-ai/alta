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

const game = upgradeGame(JSON.parse(readFileSync(join(__dirname, "..", "content", "branches.json"), "utf8"))) as Game;
const pass: CheckResult = { status: "pass", detail: "ok" };
// A Mac where the mind was set up with a local model, then Claude signed in and connected: every machine check passes.
const checks: Record<string, CheckResult> = Object.fromEntries(game.branches.flatMap(b => b.quests.flatMap(q => q.steps)).filter(s => s.check).map(s => [checkKey(s.check!), pass]));
const ctx = (save: Save): Context => ({ game, os: "macos", checks: withRedo(checks, game, save), provenQuests: {}, save, now: Date.parse("2026-12-05T12:00:00Z") });
const wake = (save: Save) => evaluate(ctx(save)).views.find(v => v.quest.uid === "core.wake")!;
const mindStep = (save: Save) => wake(save).steps.find(s => s.step.id === "mind")!;
const choice = (id: string) => mindStep({}).step.choices!.find(c => c.id === id)!;

describe("changing a choice after its quest is done", () => {
  const first = (): Save => {
    const save: Save = { v: 2, answers: { "answers.wake.mind": "local", "answers.wake.name": "Nova" }, seen: { "trailer:space": true } };
    return { ...save, ...record(ctx(save), evaluate(ctx(save))).save };
  };

  it("takes the answer back: the quest asks for the choice again, its reward kept", () => {
    const save = first();
    expect(wake(save).status).toBe("done");
    const xp = evaluate(ctx(save)).xp;
    takeBack(save, mindStep(save));
    expect(save.answers?.["answers.wake.mind"]).toBeUndefined();
    expect(save.changed).toEqual({ "answers.wake.mind": "local" });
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
    expect(save.redo).toEqual(["core.wake/mind-ready"]);
    const v = wake(save);
    expect(v.status).not.toBe("done");
    expect(v.steps.find(s => s.step.id === "mind-ready")?.status).toBe("failing");
    // The name is never asked again.
    expect(v.steps.find(s => s.step.id === "name")?.status).toBe("done");
    expect(ranAgain(save, "core.wake/mind-ready")).toBe(true);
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

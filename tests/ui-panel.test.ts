// The panel on demand (packages/ui-core/src/flows/panel.ts): when it opens and closes, the seal and what waits for its
// end, what a run or a sign-in needs of the person, a run's parts and minutes left, and the terminal's lines (secrets
// masked, emphasis, links).
import { describe, expect, it } from "vitest";
import {
  ASKS, PANEL, maskLine, minutesLeftOf, panelMachine, runGlance, runNeed, signinNeed, subSteps, terminalMark, terminalPieces,
  type PanelE, type PanelS, type RunS, type SigninS,
} from "../packages/ui-core/src/index";
import { trace } from "../packages/ui-core/src/machine";
import type { PlanCard } from "../core/runs/card";

const S0 = panelMachine.initial({});
const steps = (events: PanelE[], from: PanelS = S0) => trace(panelMachine, from, events);
const play = (events: PanelE[], from: PanelS = S0) => steps(events, from).at(-1)!.s;
const need = (step: string, n: PanelS["need"]): PanelE => ({ type: "need", step, need: n });

describe("panel: when it opens", () => {
  it("starts closed; opens only for what asks the person (agree, choose, input, failed), in the brief view", () => {
    expect([S0.state, S0.need, S0.view, S0.sealMs]).toEqual(["closed", "none", "brief", PANEL.sealMs]);
    expect(ASKS).toEqual(["agree", "choose", "input", "failed"]);
    for (const n of ASKS) expect(play([need("base", n)])).toMatchObject({ state: "open", need: n, step: "base", view: "brief" });
    expect(play([need("base", "none")]).state).toBe("closed");
  });
  it("a run going closes it (the chip keeps the progress in sight), unless the person opened it", () => {
    expect(play([need("base", "agree"), need("base", "running")]).state).toBe("closed");
    expect(play([need("base", "agree"), need("base", "running"), { type: "open" }]).state).toBe("open");
    expect(play([need("base", "agree"), { type: "open", view: "chain" }, need("base", "running")]).state).toBe("open");
  });
  it("the step planned again while the person types (its form changed) keeps it open; another step's none closes it", () => {
    expect(play([need("name", "agree"), need("name", "none")]).state).toBe("open");
    expect(play([need("name", "agree"), need("name", "none"), need("name", "agree")]).state).toBe("open");
    expect(play([need("name", "agree"), need("memory", "none")]).state).toBe("closed");
  });
  it("the person closes it: closed until the next ask; the views swap and opening by hand is remembered", () => {
    const s = play([need("base", "agree"), { type: "close" }]);
    expect([s.state, s.byPerson]).toEqual(["closed", false]);
    expect(play([need("machine", "choose")], s).state).toBe("open");
    expect(play([{ type: "view", view: "chain" }])).toMatchObject({ state: "open", view: "chain", byPerson: true });
  });
});

describe("panel: the seal", () => {
  it("done shows the seal for its time (an effect), then closes", () => {
    const t = steps([need("base", "running"), need("base", "done")]);
    const sealing = t.at(-1)!;
    expect(sealing.s.state).toBe("sealing");
    expect(sealing.fx).toEqual([{ type: "seal", id: sealing.s.seal, ms: PANEL.sealMs }]);
    expect(play([{ type: "sealed", id: sealing.s.seal }], sealing.s)).toMatchObject({ state: "closed", need: "none" });
  });
  it("a seal of 0 ms stays until closed; an old seal's timer is ignored", () => {
    const t = steps([need("base", "done")], panelMachine.initial({ sealMs: 0 })).at(-1)!;
    expect([t.s.state, t.fx ?? []]).toEqual(["sealing", []]);
    expect(play([{ type: "sealed", id: t.s.seal - 1 }], t.s).state).toBe("sealing");
    expect(play([{ type: "close" }], t.s).state).toBe("closed");
  });
  it("what the next step asks waits for the seal's end, then opens after a short gap", () => {
    const sealing = play([need("base", "done"), need("machine", "agree")]);
    expect(sealing).toMatchObject({ state: "sealing", step: "base", pending: { step: "machine", need: "agree" } });
    const t = steps([{ type: "sealed", id: sealing.seal }], sealing).at(-1)!;
    expect(t.s).toMatchObject({ state: "closed", step: "machine", need: "agree" });
    expect(t.fx).toEqual([{ type: "reopen", id: t.s.seal, ms: PANEL.gapMs }]);
    expect(play([{ type: "reopen", id: t.s.seal }], t.s)).toMatchObject({ state: "open", view: "brief" });
    // A next step that only runs does not open it.
    const run = play([{ type: "sealed", id: play([need("base", "done"), need("machine", "running")]).seal }], play([need("base", "done"), need("machine", "running")]));
    expect(run).toMatchObject({ state: "closed", need: "running" });
  });
});

describe("panel: what a step needs", () => {
  const r = (state: RunS["state"], more: Partial<RunS> = {}) => ({ state, ...more }) as RunS;
  it("a run: planned asks to agree, going runs, failed fails, done seals; a late proof asks", () => {
    expect(runNeed(undefined)).toBe("none");
    expect(runNeed(r("idle"))).toBe("none");
    // The plan is being read: the panel opens on the card that says so, never a page with nothing to press.
    expect(runNeed(r("planning"))).toBe("agree");
    expect(runNeed(r("planned"))).toBe("agree");
    expect(runNeed(r("running"))).toBe("running");
    expect(runNeed(r("waiting"))).toBe("running");
    expect(runNeed(r("failed"))).toBe("failed");
    expect(runNeed(r("plan-error"))).toBe("failed");
    expect(runNeed(r("done"))).toBe("done");
    expect(runNeed(r("proving", { proof: "late" }))).toBe("input");
    // The run ended, its proof cannot be read here: the person is asked (Check again), the chip does not stay.
    expect(runNeed(r("proving", { proof: "unverifiable" }))).toBe("input");
    expect(runNeed(r("proving", { proof: "checking" }))).toBe("running");
  });
  it("a sign-in: waiting for the person is input, checking runs, failed or expired fails", () => {
    const si = (state: SigninS["state"]) => ({ state }) as SigninS;
    expect(signinNeed(si("idle"))).toBe("none");
    expect(signinNeed(si("planning"))).toBe("agree");
    expect(signinNeed(si("waiting"))).toBe("input");
    expect(signinNeed(si("checking"))).toBe("running");
    expect(signinNeed(si("expired"))).toBe("failed");
    expect(signinNeed(si("done"))).toBe("done");
  });
});

describe("panel: a run, briefly", () => {
  const card = {
    title: "Prepare your Mac", phases: [
      { id: "preflight", title: { en: "Checking this Mac", fr: "Vérification de ce Mac" } },
      { id: "brew", title: { en: "Homebrew", fr: "Homebrew" }, weight: 4 },
      { id: "engine", title: "Alta OS" },
    ],
  } as unknown as PlanCard;
  it("the parts are the card's phases: those before the one going are done, those after still to do", () => {
    expect(subSteps(card, { phase: "brew" }, "fr")).toEqual([
      { name: "Vérification de ce Mac", state: "done" }, { name: "Homebrew", state: "running" }, { name: "Alta OS", state: "todo" }]);
  });
  it("before any phase: all still to do; ended: all done; an unknown phase or no phases: nothing guessed", () => {
    expect(subSteps(card, undefined).map(p => p.state)).toEqual(["todo", "todo", "todo"]);
    expect(subSteps(card, { phase: "brew" }, "en", true).every(p => p.state === "done")).toBe(true);
    expect(subSteps(card, { phase: "nope" }).map(p => p.state)).toEqual(["todo", "todo", "todo"]);
    expect(subSteps({ title: "x" } as PlanCard, { phase: "brew" })).toEqual([]);
    expect(subSteps(undefined, { phase: "brew" })).toEqual([]);
  });
  it("a run that ended is no longer working: its glance says so while its proof is read", () => {
    const run = { id: "r1", executor: "runtime.bind", state: "ok", result: { ok: true } };
    const going = runGlance({ state: "running", run: { ...run, state: "running" }, plan: { planId: "p", executor: "runtime.bind", card } } as unknown as RunS, 5000);
    expect(going.ended).toBe(false);
    const proving = runGlance({ state: "proving", run, percent: 100, proof: "checking", plan: { planId: "p", executor: "runtime.bind", card } } as unknown as RunS, 5000);
    expect([proving.ended, proving.percent, proving.minutes]).toEqual([true, 100, undefined]);
  });
  it("minutes left: from the time gone and the percentage, never too early", () => {
    expect(minutesLeftOf(60_000, 50)).toBe(1);
    expect(minutesLeftOf(120_000, 25)).toBe(6);
    expect(minutesLeftOf(2_000, 50)).toBeUndefined();
    expect(minutesLeftOf(60_000, undefined)).toBeUndefined();
    expect(minutesLeftOf(60_000, 100)).toBeUndefined();
  });
});

describe("panel: the terminal's lines", () => {
  it("masks keys, tokens, a password after `password=`, a bearer, a code in a link's query", () => {
    expect(maskLine("export ANTHROPIC_API_KEY=sk-ant-abcdefghijklmnop123")).not.toContain("abcdefghijklmnop");
    expect(maskLine("token ghp_abcdefghijklmnopqrstuvwxyz0123")).not.toContain("ghp_");
    expect(maskLine("password=hunter2 next")).toBe("password=••• next");
    expect(maskLine("Authorization: Bearer abc.def")).not.toContain("abc.def");
    expect(maskLine("open https://claude.ai/oauth?code=XYZ123&client_id=demo")).toBe("open https://claude.ai/oauth?code=•••&client_id=demo");
    expect(maskLine("123456789:AAHdqTcvCH1vGWJxfSeofSAs0K5PALDsaw0")).toBe("•••");
    expect(maskLine("==> Installing Node")).toBe("==> Installing Node");
  });
  it("the emphasis: ok, fail, warn, a command, plain", () => {
    expect(terminalMark("OK    gh 2.71")).toBe("ok");
    expect(terminalMark("curl: (6) Could not resolve host: github.com")).toBe("fail");
    expect(terminalMark("Error: no space left")).toBe("fail");
    expect(terminalMark("Warning: old version")).toBe("warn");
    expect(terminalMark("$ brew install node")).toBe("cmd");
    expect(terminalMark("==> Fetching")).toBe("plain");
  });
  it("links: only http and https, as pieces", () => {
    expect(terminalPieces("see https://a.b/c then")).toEqual([{ text: "see " }, { text: "https://a.b/c", link: true }, { text: " then" }]);
    expect(terminalPieces("file:///etc/passwd")).toEqual([{ text: "file:///etc/passwd" }]);
  });
});

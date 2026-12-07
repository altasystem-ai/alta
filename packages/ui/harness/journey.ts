// The journey of a guide outside the game, in the harness: the example guide (examples/journey/onboarding.json) over the
// real quests (content/branches.json), with a fake server that answers GET /api/game and /api/save from memory and
// proves a step once its run ended (its check passes). Nothing talks to a server. `?c=journey` plays it live (`play`);
// the kitchen's cells draw it at fixed points.
import branches from "../../../content/branches.json";
import guide from "../../../examples/journey/onboarding.json";
import { checkKey, type Check, type CheckResult } from "../../../core/quests/standard";
import { createJourneyStore, type AltaClient, type GameAnswer, type SaveAnswer, type Target } from "../../ui-core/src/index";
import type { FakeClient } from "../../ui-core/src/testing/fake-client";
import { LOCAL_MAC, questClient } from "./quest";
import { h } from "./dom";
import type { Params } from "./fixtures";

export const GUIDE = guide;
const checkOf = (quest: string, step: string): Check | undefined =>
  (branches as unknown as { branches: { quests: { uid: string; steps: { id: string; check?: Check }[] }[] }[] }).branches
    .flatMap(b => b.quests).find(q => q.uid === quest)?.steps.find(s => s.id === step)?.check;

/** A fake server for the journey: the run flows of questClient, and the game and the save in memory. */
export function journeyFake(o: { proven?: [string, string][]; answers?: Record<string, string>; fail?: boolean } = {}): FakeClient & { state: { checks: Record<string, CheckResult>; save: SaveAnswer } } {
  const base = questClient();
  const state = { checks: {} as Record<string, CheckResult>, save: { answers: { ...(o.answers ?? {}) } } as SaveAnswer };
  const pass = (quest: string, step: string) => { const c = checkOf(quest, step); if (c) state.checks[checkKey(c)] = { status: "pass", detail: "proven in the harness" }; };
  for (const [q, s] of o.proven ?? []) pass(q, s);
  const planned = new Map<string, Target>();
  const client: AltaClient = {
    ...base,
    async plan(t) { const p = await base.plan(t); planned.set(p.planId, t); return p; },
    async agree(planId, a) {
      const r = await base.agree(planId, a);
      const t = planned.get(planId);
      // The run ends well a moment later: the server's check then passes.
      if (t && "quest" in t) setTimeout(() => pass(t.quest, t.step), 300);
      return r;
    },
    async game() {
      if (o.fail) throw Object.assign(new Error("network"), { code: "network" });
      return { game: branches, checks: state.checks, proven: {}, host: LOCAL_MAC } satisfies GameAnswer;
    },
    async save() { return state.save; },
    async storeSave(s) { state.save = s as SaveAnswer; return { ok: true }; },
  };
  return Object.assign(client, { requests: base.requests, state }) as never;
}

/** A journey element over the fake server. */
export function journeyEl(p: Params, o: Parameters<typeof journeyFake>[0] & { play?: boolean; line?: "plain" } = {}): HTMLElement {
  const fake = journeyFake(o);
  const el = h("alta-journey", { ...(o.play ? { play: "" } : {}), ...(o.line ? { line: o.line } : {}) }) as HTMLElement & { client?: unknown; host?: unknown; journey?: unknown };
  el.client = fake; el.host = LOCAL_MAC;
  el.journey = createJourneyStore({ client: fake, onboarding: GUIDE });
  Object.assign(window as object, { __journeyFake: fake });
  void p;
  return el;
}

const WAKE_DONE: [string, string][] = [["core.wake", "base"], ["core.wake", "machine"]];
const ALL: [string, string][] = [
  ...WAKE_DONE, ["core.wake", "signin-claude"], ["core.wake", "connect-claude"], ["core.wake", "mind-ready"], ["core.wake", "name"],
  ["core.settle", "memory"], ["core.settle", "agents"], ["core.voice", "local-transcription-ready"],
];
/** The kitchen's cells: the journey at fixed points. */
export const journeyCells = (p: Params) => [
  { label: "first step", make: () => journeyEl(p) },
  { label: "a mind chosen", make: () => journeyEl(p, { proven: WAKE_DONE, answers: { "answers.wake.mind": "claude" } }) },
  { label: "a mind to choose · plain line", make: () => journeyEl(p, { proven: WAKE_DONE, play: true, line: "plain" }) },
  { label: "complete", make: () => journeyEl(p, { proven: ALL, answers: { "answers.wake.mind": "claude" } }) },
  { label: "error", make: () => journeyEl(p, { fail: true }) },
];

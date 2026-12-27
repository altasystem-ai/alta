// The journey of a guide outside the game, in the harness: the example guide (examples/journey/onboarding.json) over the
// real quests (content/branches.json, rendered from the chart alta-os as a server serves them for the host), with a fake
// server that answers GET /api/game and /api/save from memory, keeps the release of alta-os (POST /api/charts/consent,
// /api/charts/answer: the steps are rendered again with it), and proves a step once its run ended (its check passes).
// Nothing talks to a server. `?c=journey-live` plays it live (`play`; `&host=hosted` for a hosted machine); the
// kitchen's cells draw it at fixed points.
import guide from "../../../examples/journey/onboarding.json";
import { REF_HOSTS, type Host } from "../../../core/platform/platform";
import { allQuests, checkKey, type Check, type CheckResult } from "../../../core/quests/standard";
import { createJourneyStore, type AltaClient, type GameAnswer, type SaveAnswer, type Target } from "../../ui-core/src/index";
import type { FakeClient } from "../../ui-core/src/testing/fake-client";
import { LOCAL_MAC, questClient } from "./quest";
import { servedGame, TAKEN, type FakeRelease } from "./wake";
import { h } from "./dom";
import type { Params } from "./fixtures";

export const GUIDE = guide;
const OS = "alta-os";
/** A hosted machine: no Mac, the same chart without the Mac's own part. */
export const HOSTED: Host = REF_HOSTS["hosted-paid"];

/** A fake server for the journey: the run flows of questClient, the game, the save and the release in memory. */
export function journeyFake(o: { proven?: [string, string][]; answers?: Record<string, string>; fail?: boolean; host?: Host; release?: FakeRelease & { consent?: boolean } } = {}): FakeClient & { state: { checks: Record<string, CheckResult>; save: SaveAnswer; release: FakeRelease } } {
  const base = questClient();
  const host = o.host ?? LOCAL_MAC;
  const release: FakeRelease = { values: { ...(o.release?.values ?? {}) }, picked: { ...(o.release?.picked ?? {}) }, connected: [...(o.release?.connected ?? [])] };
  const state = { checks: {} as Record<string, CheckResult>, save: { answers: { ...(o.answers ?? {}) } } as SaveAnswer, release };
  const game = () => servedGame(host, state.release);
  const checkOf = (quest: string, step: string): Check | undefined =>
    allQuests(game()).find(x => x.q.uid === quest)?.q.steps.find(s => s.id === step)?.check ?? undefined;
  const passCheck = (c: Check) => { state.checks[checkKey(c)] = { status: "pass", detail: "proven in the harness" }; };
  const pass = (quest: string, step: string) => { const c = checkOf(quest, step); if (c) passCheck(c); };
  // The consent takes the values the chart answers by its own default, as the server does.
  const consented = () => { passCheck({ type: "chart", id: OS } as Check); for (const v of TAKEN) passCheck({ type: "chart", id: OS, value: v } as Check); };
  if (o.release?.consent) consented();
  for (const v of Object.keys(release.values ?? {})) passCheck({ type: "chart", id: OS, value: v } as Check);
  for (const n of Object.keys(release.picked ?? {})) passCheck({ type: "chart", id: OS, need: n } as Check);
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
      return { game: game(), checks: state.checks, proven: {}, host } satisfies GameAnswer;
    },
    async save() { return state.save; },
    async changeSave(c) { const x = c as SaveAnswer; state.save = { ...state.save, answers: { ...state.save.answers, ...x.answers }, ...(x.seen ? { seen: { ...state.save.seen, ...x.seen } } : {}) }; return { ok: true }; },
    async chartConsent(id) {
      await base.chartConsent(id);
      if (id === OS) consented(); else passCheck({ type: "chart", id } as Check);
      return { ok: true, chart: id, revision: 1, written: true };
    },
    async chartAnswer(a) {
      await base.chartAnswer(a);
      if ("need" in a) { state.release.picked = { ...state.release.picked, [a.need]: a.provider }; passCheck({ type: "chart", id: a.id, need: a.need } as Check); }
      else { state.release.values = { ...state.release.values, [a.value]: String(a.answer) }; passCheck({ type: "chart", id: a.id, value: a.value } as Check); }
      return { ok: true, chart: a.id, revision: 1 };
    },
    // The release this fake keeps is never Ready (no `ready` proof is ever written here): a done need answered again
    // is rewritten in place, as the server answers before Ready (POST /api/charts/change/plan → `inPlace`).
    async chartChangePlan(a) {
      await base.chartChangePlan(a);
      return { chart: a.id, need: a.need, provider: a.provider, from: { revision: 1 }, inPlace: true };
    },
  };
  return Object.assign(client, { requests: base.requests, state }) as never;
}

/** A journey element over the fake server. */
export function journeyEl(p: Params, o: Parameters<typeof journeyFake>[0] & { play?: boolean; line?: "plain" } = {}): HTMLElement {
  const host = o.host ?? (p.q.get("host") === "hosted" ? HOSTED : LOCAL_MAC);
  const fake = journeyFake({ ...o, host });
  const el = h("alta-journey", { ...(o.play ? { play: "" } : {}), ...(o.line ? { line: o.line } : {}) }) as HTMLElement & { client?: unknown; host?: unknown; journey?: unknown };
  el.client = fake; el.host = host;
  el.journey = createJourneyStore({ client: fake, onboarding: GUIDE });
  Object.assign(window as object, { __journeyFake: fake });
  return el;
}

/** The first two steps proven on the machine before the guide opens (`?c=journey-live&already`). */
export const WAKE_DONE: [string, string][] = [["core.wake", "part-base"], ["core.wake", "part-machine"]];
const ALL: [string, string][] = [
  ...WAKE_DONE, ["core.wake", "signin-need-claude"], ["core.wake", "part-bind-need-mind"], ["core.wake", "part-mind"], ["core.wake", "part-main"],
  ["core.settle", "part-memory"], ["core.settle", "part-agents"], ["core.voice", "local-transcription-ready"],
];
/** The kitchen's cells: the journey at fixed points. */
export const journeyCells = (p: Params) => [
  { label: "first step", make: () => journeyEl(p) },
  { label: "a mind chosen", make: () => journeyEl(p, { proven: WAKE_DONE, release: { consent: true, picked: { mind: "claude" } } }) },
  { label: "complete", make: () => journeyEl(p, { proven: ALL, release: { consent: true, picked: { mind: "claude" }, values: { name: "Nova", slug: "ada" } } }) },
  { label: "error", make: () => journeyEl(p, { fail: true }) },
];

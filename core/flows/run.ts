// The run of a flow (alta.run/0.1, docs/standards/alta-flow-0.1.md §6): the state of one piece of work going through
// a flow, and the only rules that move it. Pure: no disk, no clock, no network. Each of the two engines (the local
// engine of the server and the Inngest runner, RFC 0011) keeps a Run, asks `ready()` what may start, calls `begin()`,
// does the step its own way, and gives the outcome to `settle()`, so a flow runs the same way on both.

import { isSpaceId } from "../spaces/space-id";
import { ancestors, DEFAULT_ROUNDS, durationMs, listsOf, type Flow, type FlowStep, type FlowTrigger, type ListItem } from "./flow";
import { eventMatches, MAX_EVENT_DEPTH } from "../events/events";
import { cutSaid, mapSaid, readSaid, saidEn, type Said } from "./said";

export const RUN_SCHEMA = "alta.run/0.1";

/** The state of one instance of a step (one per item when the step has `each`). */
export type StepState = "waiting" | "running" | "asking" | "done" | "skipped" | "failed";
/** The state of the whole run: `asking` while it waits only for people. */
export type RunState = "running" | "asking" | "done" | "failed" | "cancelled";

export interface RunComment { round: number; from: string; text: string; at: string }
/** Who answered a human step (closed): the owner's page, the command line, or a standing agreement of the owner. Set
 *  by the server from where the answer came, never from the answer's body. */
export const ANSWERED_BY = ["owner", "cli", "agreement"] as const;
export type AnsweredBy = (typeof ANSWERED_BY)[number];
export interface StepRun {
  step: string;
  item?: string;
  state: StepState;
  /** 1 the first time; +1 each time a verdict sends the work back to this step. */
  round: number;
  /** Failed tries in this round (retry). */
  tries: number;
  /** How many times the instance began, whatever the round: an engine names each attempt by it (`<key>#<attempt>`). */
  attempt: number;
  /** What the steps that said no wrote, oldest first: the step reads them when it runs again. */
  comments: RunComment[];
  verdict?: "yes" | "no";
  /** A short word from the step (its last line), shown to people. */
  note?: Said;
  error?: Said;
  /** Asking: held until this block of its space holds (`requires.blocks`), not for a person's answer. */
  block?: string;
  /** A pick: how many items the person kept. */
  picked?: number;
  /** Waiting for the agents' account, at its limit, or for its service, out of reach (ISO): the step begins again then at the latest. `error` holds what was said. */
  until?: string;
  /** When the first try of this round that its account's limit, or its service out of reach, cut short began (ISO): what the
   *  step wrote since is kept, and the next try is told of it instead of starting over. */
  cutAt?: string;
  /** The step said it will not do the work (`{"refused":…}`): `error` holds why. Never tried again. */
  refused?: true;
  /** A human step: who answered it (absent: not said, as in a run kept before). */
  by?: AnsweredBy;
  startedAt?: string;
  endedAt?: string;
}

/** What a person gives at start: a path for a file, paths for files, the text, a choice id, choice ids. */
export type InputValue = string | string[];

export interface Run {
  schema: typeof RUN_SCHEMA;
  id: string;
  flow: { id: string; version: string };
  /** A few words given at start ("Fire safety course"), shown instead of the id. */
  title?: string;
  inputs: Record<string, InputValue>;
  state: RunState;
  /** The engine that moves it (`local` or `inngest`): the other engine never touches it. */
  engine?: string;
  steps: Record<string, StepRun>;
  /** The lists its steps wrote, by name (the flow's `each` on a name a step writes): the items the steps of each one
   *  run for, in the order written. A name is absent until its step is done. */
  lists?: Record<string, ListItem[]>;
  /** The skills the engine kept when the run ended done (the flow's `skills`): the name written, the skill's name in
   *  the machine's store and the revision it became. */
  skills?: KeptSkill[];
  /** The event that started it, when no person did (the flow's `on`): its name, its id, and how many runs deep. */
  cause?: RunCause;
  /** The space of the instance whose flow it is (RFC 0020 §7); absent: the machine scope. */
  space?: string;
  /** Why it failed. */
  error?: Said;
  /** The step instance `error` comes from; absent when no step failed (the engine stopped, a skill was not kept). */
  failedStep?: string;
  startedAt: string;
  endedAt?: string;
}

export interface KeptSkill { name: string; skill: string; revision: number }
/** What keeping one skill folder gave (server/skills/store.mjs `keepSkill`). */
export type Kept = { name: string } & ({ ok: true; slug: string; revision: number } | { ok: false; error: string });

export interface RunCause { event: string; id: string; depth: number; /** How many events started it together (a trigger's `batch`), when more than one. */ events?: number }

/** What doing a step gave. A step with a verdict says yes or no; a no carries the comment sent back. A failure that
 *  trying again cannot fix (a missing secret, a missing file of the flow) is `final`: no retry. A step that says it will
 *  not do the work is `refused`: no retry either, and the run says so. `until`: the account the step thinks with is at its
 *  limit, or its service cannot be reached: when to begin again (ISO). Nothing of the work went wrong, so it is not a
 *  failed try: the step begins again at that time. */
export type Outcome =
  | { ok: true; verdict?: "yes" | "no"; comment?: string; note?: Said; by?: string; picked?: number;
      /** The lists the step wrote, by name (the `items.json` of each folder), read by the engine once the step ended. */
      items?: Record<string, ListItem[]> }
  | { ok: false; error: Said; final?: boolean; refused?: boolean; until?: string };

export const RUN_ID = /^[a-z0-9][a-z0-9-]{5,63}$/;
export const MAX_RUN_TITLE = 80;
export const keyOf = (step: string, item?: string) => (item === undefined ? step : `${step}@${item}`);
const TERMINAL: readonly RunState[] = ["done", "failed", "cancelled"];
const stepOf = (flow: Flow, id: string) => flow.steps.find(s => s.id === id)!;

/** Problems of the inputs given to start a run (empty = it can start). */
export function checkInputs(flow: Flow, inputs: Record<string, unknown>): string[] {
  const p: string[] = [];
  for (const k of Object.keys(inputs ?? {})) if (!flow.inputs[k]) p.push(`${k}: not an input of the flow`);
  for (const [id, i] of Object.entries(flow.inputs)) {
    const v = inputs?.[id];
    const absent = v === undefined || v === "" || (Array.isArray(v) && !v.length);
    if (absent) { if (i.required !== false) p.push(`${id}: required`); continue; }
    const one = typeof v === "string", many = Array.isArray(v) && v.every(x => typeof x === "string" && x.length > 0);
    const ids = new Set((i.choices ?? []).map(c => c.id));
    switch (i.kind) {
      case "file": case "text": if (!one) p.push(`${id}: a ${i.kind === "file" ? "path" : "text"}`); break;
      case "files": if (!many) p.push(`${id}: a list of paths`); break;
      case "choice": if (!one || !ids.has(v as string)) p.push(`${id}: one of ${[...ids].join(", ")}`); break;
      case "choices": if (!many || (v as string[]).some(x => !ids.has(x)) || new Set(v as string[]).size !== (v as string[]).length) p.push(`${id}: some of ${[...ids].join(", ")}, each once`); break;
    }
    if ((i.kind === "file" || i.kind === "files") && i.accept && (one || many)) {
      for (const f of one ? [v as string] : (v as string[])) {
        const ext = /\.([A-Za-z0-9]{1,10})$/.exec(f)?.[1]?.toLowerCase();
        if (!ext || !i.accept.includes(ext)) p.push(`${id}: ${f} is not one of ${i.accept.join(", ")}`);
      }
    }
  }
  return p;
}

/**
 * What an event starts (alta-flow-0.1 §3.1): the inputs of the run the trigger `t` of `flow` starts for an event that
 * holds `data`, or why it starts none. An event born in a run of this same flow never starts it again, and a chain of
 * runs that start one another stops at MAX_EVENT_DEPTH.
 */
export function fromEvent(flow: Flow, t: FlowTrigger, data: Record<string, unknown>): { inputs: Record<string, InputValue>; depth: number; events: number } | { skip: string } {
  return fromEvents(flow, t, [data]);
}

/**
 * The same for the events of a batch (the trigger's `batch`): one run for those that may start it. An input that
 * takes several values (`files`, `choices`) gets the fact of every event, each value once, in the order they came;
 * an input that takes one gets the first event's.
 */
export function fromEvents(flow: Flow, t: FlowTrigger, all: Record<string, unknown>[]): { inputs: Record<string, InputValue>; depth: number; events: number } | { skip: string } {
  const depthOf = (d: Record<string, unknown>) => (typeof d?.depth === "number" && d.depth > 0 ? Math.floor(d.depth) : 0);
  let why = "no event";
  const kept = all.filter(data => {
    if (data?.flow === flow.id) { why = "an event of a run of this flow does not start it again"; return false; }
    if (depthOf(data) >= MAX_EVENT_DEPTH) { why = `${MAX_EVENT_DEPTH} runs already started one another`; return false; }
    if (!eventMatches(data ?? {}, t.when)) { why = "the event does not hold what `when` asks"; return false; }
    return true;
  });
  if (!kept.length) return { skip: why };
  const inputs: Record<string, InputValue> = {};
  for (const [id, v] of Object.entries(t.inputs ?? {})) {
    if (typeof v === "string" || Array.isArray(v)) { inputs[id] = v; continue; }
    const many = flow.inputs[id]?.kind === "files" || flow.inputs[id]?.kind === "choices";
    const got = kept.map(d => d?.[v.from]).filter(x => x !== undefined && x !== "").flatMap(x => (many ? String(x).split(",").map(y => y.trim()).filter(Boolean) : [String(x)]));
    if (!got.length) continue;
    inputs[id] = many ? [...new Set(got)] : got[0];
  }
  const problems = checkInputs(flow, inputs);
  return problems.length ? { skip: `inputs: ${problems.join("; ")}` } : { inputs, depth: Math.max(...kept.map(depthOf)) + 1, events: kept.length };
}

/** The items a step runs for: one per chosen item when it has `each`, else one instance. */
export function itemsOf(flow: Flow, run: Pick<Run, "inputs" | "lists">, step: FlowStep): (string | undefined)[] {
  if (!step.each) return [undefined];
  if (!Object.hasOwn(flow.inputs ?? {}, step.each)) return (run.lists?.[step.each] ?? []).map(i => i.id);
  const v = run.inputs[step.each];
  return Array.isArray(v) ? v : [];
}
/** The step's `each` names a list whose step is not done yet: its instances do not exist, and what comes after waits. */
const unlisted = (flow: Flow, run: Pick<Run, "lists">, step: FlowStep) =>
  !!step.each && !Object.hasOwn(flow.inputs ?? {}, step.each) && run.lists?.[step.each] === undefined;
const fresh = (s: FlowStep, item: string | undefined, skip: boolean): StepRun =>
  ({ step: s.id, ...(item !== undefined ? { item } : {}), state: skip ? "skipped" : "waiting", round: 1, tries: 0, attempt: 0, comments: [] });
const skipped = (s: FlowStep, inputs: Record<string, InputValue>) => {
  if (!s.when) return false;
  const given = !isAbsent(inputs[s.when.input]);
  return s.when.is === "given" ? !given : given;
};

/** Why a run's title cannot be kept (null: it can, or there is none): one line, at most 80 characters. */
export function titleProblem(title: unknown): string | null {
  if (title === undefined) return null;
  if (typeof title !== "string" || !title.trim()) return "title: a few words";
  if (title.trim().length > MAX_RUN_TITLE) return `title: at most ${MAX_RUN_TITLE} characters`;
  if (/[\u0000-\u001f\u007f]/.test(title)) return "title: one line, no control character";
  return null;
}

/** A new run: every instance waiting, or skipped when its `when` does not hold. `title`: a few words shown instead of the id. */
export function startRun(flow: Flow, id: string, inputs: Record<string, InputValue>, now: string, opts: { title?: string; cause?: RunCause; space?: string } = {}): Run {
  if (!RUN_ID.test(id)) throw new Error(`run id must match ${RUN_ID.source}`);
  if (opts.space !== undefined && !isSpaceId(opts.space)) throw new Error("space: a space id (absent for the machine scope)");
  const problems = checkInputs(flow, inputs);
  if (problems.length) throw new Error(`inputs: ${problems.join("; ")}`);
  const tp = titleProblem(opts.title);
  if (tp) throw new Error(tp);
  const run: Run = { schema: RUN_SCHEMA, id, flow: { id: flow.id, version: flow.version }, ...(opts.title !== undefined ? { title: opts.title.trim() } : {}), inputs, state: "running", steps: {}, ...(opts.cause ? { cause: opts.cause } : {}), ...(opts.space !== undefined ? { space: opts.space } : {}), startedAt: now };
  // A list whose step is skipped is empty: its steps have no instance. The others are written when their step is done.
  for (const [name, w] of listsOf(flow)) if (skipped(stepOf(flow, w), inputs)) run.lists = { ...run.lists, [name]: [] };
  for (const s of flow.steps) {
    const skip = skipped(s, inputs);
    for (const item of itemsOf(flow, run, s)) run.steps[keyOf(s.id, item)] = fresh(s, item, skip);
  }
  return withState(flow, run);
}
const isAbsent = (v: unknown) => v === undefined || v === "" || (Array.isArray(v) && !v.length);

/** The instances an instance waits for: per item when both steps run per the same input; all of them for a join. */
export function depsOf(flow: Flow, run: Run, key: string): string[] {
  const r = run.steps[key];
  const s = stepOf(flow, r.step);
  const out: string[] = [];
  for (const a of s.after ?? []) {
    const d = stepOf(flow, a);
    if (d.each && s.each === d.each) out.push(keyOf(a, r.item));
    else if (unlisted(flow, run, d)) out.push(keyOf(a, "?"));   // no such instance: the list is not written yet
    else for (const item of itemsOf(flow, run, d)) out.push(keyOf(a, item));
  }
  return out;
}

/** An instance that will never be done unless the run is taken up again: it failed, or it waits for one that did. */
export function isLost(flow: Flow, run: Run, key: string): boolean {
  const r = run.steps[key];
  if (r?.state === "failed") return true;
  return r?.state === "waiting" && !canStart(flow, run, key) && depsOf(flow, run, key).some(d => isLost(flow, run, d))
    && !(stepOf(flow, r.step).partial && holdsOn(flow, run, key));
}
const isOver = (run: Run, key: string) => run.steps[key]?.state === "done" || run.steps[key]?.state === "skipped";
/** A `partial` join still has something to join, now or later: no dependency without an item is lost, and of each step
 *  that runs per item one instance at least is not. */
function holdsOn(flow: Flow, run: Run, key: string): boolean {
  const per = new Map<string, boolean>();
  for (const d of depsOf(flow, run, key)) {
    const x = run.steps[d];
    const lost = isLost(flow, run, d);
    if (x?.item === undefined) { if (lost) return false; } else per.set(x.step, (per.get(x.step) ?? false) || !lost);
  }
  return [...per.values()].every(Boolean);
}
/** Everything the instance waits for is over; for a `partial` join, over or left out (an item that is lost). */
function canStart(flow: Flow, run: Run, key: string): boolean {
  const deps = depsOf(flow, run, key);
  if (deps.every(d => isOver(run, d))) return true;
  return !!stepOf(flow, run.steps[key].step).partial
    && deps.every(d => isOver(run, d) || (run.steps[d]?.item !== undefined && isLost(flow, run, d))) && holdsOn(flow, run, key);
}

/**
 * The items an instance goes without: those of its `partial` join, or of one before it, whose steps failed. Item → why
 * (the error of the step that failed). Empty for a run where nothing failed.
 */
export function leftOut(flow: Flow, run: Run, key: string): Record<string, string> {
  const id = run.steps[key].step;
  const before = ancestors(flow).get(id) ?? new Set<string>();
  const out: Record<string, string> = {};
  for (const j of flow.steps) {
    if (!j.partial || (j.id !== id && !before.has(j.id))) continue;
    const upTo = ancestors(flow).get(j.id) ?? new Set<string>();
    for (const [k, x] of Object.entries(run.steps)) if (x.item !== undefined && upTo.has(x.step) && x.state === "failed") out[x.item] ??= `${k}: ${saidEn(x.error ?? "failed")}`;
  }
  return out;
}

/** The instances that may start now, in the flow's order. */
export function ready(flow: Flow, run: Run): string[] {
  if (TERMINAL.includes(run.state)) return [];
  return readyKeys(flow, run);
}
function readyKeys(flow: Flow, run: Run): string[] {
  return Object.keys(run.steps).filter(k => run.steps[k].state === "waiting" && canStart(flow, run, k));
}

/** An instance starts: `running` for an agent or a script, `asking` for a person. */
export function begin(flow: Flow, run: Run, key: string, now: string): Run {
  const r = run.steps[key];
  if (!r || r.state !== "waiting") throw new Error(`${key} is not waiting`);
  const s = stepOf(flow, r.step);
  return withState(flow, { ...run, steps: { ...run.steps, [key]: { ...r, state: s.by === "human" ? "asking" : "running", attempt: r.attempt + 1, startedAt: now, endedAt: undefined, error: undefined, until: undefined, refused: undefined } } });
}

/** An account at its limit is asked again before the end it announced: a limit may be lifted early. After an eighth of the
 *  time left, ten minutes at least and two hours at most. */
export const sooner = (ms: number) => Math.min(ms, Math.max(10 * 60_000, Math.min(2 * 3_600_000, ms / 8)));

/**
 * When a step that waits for its account (`until`) begins again, in ms from its end. One such step of the run goes first,
 * before the end announced (`sooner`); the others wait for it. Once an agent has worked since, the account answers: at once.
 */
function untilAfter(flow: Flow, run: Run, key: string): number {
  const r = run.steps[key], end = Date.parse(r.endedAt ?? r.until!);
  const since = (x: StepRun) => x.startedAt !== undefined && Date.parse(x.startedAt) > end && stepOf(flow, x.step).by === "agent";
  const all = Object.keys(run.steps);
  if (all.some(k => { const x = run.steps[k]; return x.state !== "running" && !x.until && since(x); })) return 0;
  const full = Math.max(0, Date.parse(r.until!) - end);
  const first = all.find(k => run.steps[k].until !== undefined && run.steps[k].state === "waiting") === key;
  return first && !all.some(k => run.steps[k].state === "running" && since(run.steps[k])) ? sooner(full) : full;
}

/** How long to wait before the next try of a step that failed and may retry, or whose account is at its limit, in ms from
 *  its end; null when it may not. */
export function retryAfter(flow: Flow, run: Run, key: string): number | null {
  const r = run.steps[key];
  const s = stepOf(flow, r.step);
  if (r.until) return untilAfter(flow, run, key);
  if (!s.retry || r.tries >= s.retry.times + 1) return null;
  return durationMs(s.retry.wait) ?? 0;
}

/** Every step that comes after `id`, transitively. */
export function descendants(flow: Flow, id: string): Set<string> {
  const anc = ancestors(flow);
  return new Set(flow.steps.filter(s => anc.get(s.id)?.has(id)).map(s => s.id));
}

/**
 * The outcome of an instance. A failure is tried again while the step's `retry` allows, then the instance fails: what
 * waits for it stays waiting, everything else goes on (another item, another branch), and the run fails once nothing
 * else can move. A no from a step with a verdict sends the work back: the step `back` (same item) runs again, one round
 * more, with the comment; it and everything after it go back to waiting. After `max` rounds without a yes, the instance
 * fails the same way. An outcome for an
 * instance that is no longer running or asking (it was sent back meanwhile), or for a run that ended (a step stopped
 * by a cancel ends in an error: the run stays cancelled), is ignored.
 */
export function settle(flow: Flow, run: Run, key: string, outcome: Outcome, now: string): Run {
  const r = run.steps[key];
  if (TERMINAL.includes(run.state) || !r || (r.state !== "running" && r.state !== "asking")) return run;
  const s = stepOf(flow, r.step);
  const steps = { ...run.steps };
  if (!outcome.ok && outcome.until && Number.isFinite(Date.parse(outcome.until))) {
    steps[key] = { ...r, state: "waiting", until: outcome.until, cutAt: r.cutAt ?? r.startedAt, error: cutSaid(outcome.error, 500), endedAt: now };
    return withState(flow, { ...run, steps });
  }
  if (!outcome.ok) {
    const tries = r.tries + 1;
    const again = !outcome.final && !outcome.refused && !!s.retry && tries <= s.retry.times;
    steps[key] = { ...r, tries, error: cutSaid(outcome.error, 500), ...(outcome.refused ? { refused: true as const } : {}), state: again ? "waiting" : "failed", endedAt: now };
    return withState(flow, { ...run, steps, ...(again ? {} : firstError(run, key, steps[key].error!)) });
  }
  if (s.verdict && outcome.verdict === "no") {
    const back = stepOf(flow, s.verdict.back);
    const backKey = keyOf(back.id, back.each ? r.item : undefined);
    const target = steps[backKey];
    // A step skipped at start has nothing to do again: the verdict cannot send the work back, now or later.
    if (target.state === "skipped") {
      const comment = String(outcome.comment ?? "").trim();
      const error = cutSaid({ en: `no, and ${back.id}, which the work goes back to, was skipped: ${comment || "(no comment)"}`,
        fr: `non, et ${back.id}, où le travail revient, a été passée : ${comment || "(sans commentaire)"}` }, 500);
      steps[key] = { ...r, state: "failed", verdict: "no", error, endedAt: now };
      return withState(flow, { ...run, steps, ...firstError(run, key, error) });
    }
    const max = s.verdict.max ?? DEFAULT_ROUNDS;
    const comment: RunComment = { round: target.round, from: key, text: String(outcome.comment ?? "").slice(0, 4000) || "(no comment)", at: now };
    if (target.round >= max) {
      const error = { en: `${max} rounds without a yes`, fr: `${max} tours sans oui` };
      steps[key] = { ...r, state: "failed", verdict: "no", error, endedAt: now };
      return withState(flow, { ...run, steps, ...firstError(run, key, error) });
    }
    const again = new Set([back.id, ...descendants(flow, back.id)]);
    // A list written by a step that runs again is written again: its items' instances leave, and come back with the new list.
    const lists = { ...run.lists };
    for (const [name, w] of listsOf(flow)) {
      if (!again.has(w) || steps[w]?.state === "skipped") continue;
      delete lists[name];
      for (const [k, x] of Object.entries(steps)) if (stepOf(flow, x.step).each === name) delete steps[k];
    }
    run = { ...run, ...(Object.keys(lists).length ? { lists } : { lists: undefined }) };
    for (const [k, x] of Object.entries(steps)) {
      if (!again.has(x.step) || x.state === "skipped") continue;
      // The other items of the same list keep their work; an item of another list comes after a join, so after this one.
      if (back.each && stepOf(flow, x.step).each === back.each && x.item !== r.item) continue;
      const reset: StepRun = { ...x, state: "waiting", tries: 0, verdict: undefined, note: undefined, picked: undefined, error: undefined, until: undefined, cutAt: undefined, refused: undefined, by: undefined, startedAt: undefined, endedAt: undefined };
      steps[k] = k === backKey ? { ...reset, round: x.round + 1, comments: [...x.comments, comment] } : reset;
    }
    return withState(flow, { ...run, steps });
  }
  const by = s.by === "human" && (ANSWERED_BY as readonly string[]).includes(outcome.by ?? "") ? { by: outcome.by as AnsweredBy } : {};
  steps[key] = { ...r, state: "done", tries: 0, endedAt: now, error: undefined, cutAt: undefined,
    ...(outcome.verdict ? { verdict: outcome.verdict } : {}), ...(outcome.note ? { note: cutSaid(outcome.note, 300) } : {}), ...(outcome.picked !== undefined ? { picked: outcome.picked } : {}), ...by };
  // The lists this step wrote: one instance per item of each step that runs per item of one of them.
  let lists = run.lists;
  for (const [name, w] of listsOf(flow)) {
    if (w !== s.id) continue;
    lists = { ...lists, [name]: outcome.items?.[name] ?? [] };
    for (const e of flow.steps) if (e.each === name) for (const i of lists[name]) steps[keyOf(e.id, i.id)] = fresh(e, i.id, skipped(e, run.inputs));
  }
  return withState(flow, { ...run, steps, ...(lists ? { lists } : {}) });
}

/**
 * Is this instance asked again after a no? It was sent back itself, or a person's no is behind the work it is about (a
 * comment on a step before it). A standing agreement never answers it (alta-decisions-0.1 §3).
 */
export function askedAgain(flow: Flow, run: Run, key: string): boolean {
  const r = run.steps[key];
  if (r.attempt > 1 || r.round > 1) return true;
  const each = stepOf(flow, r.step).each;
  const before = ancestors(flow).get(r.step) ?? new Set<string>();
  const people = new Set(flow.steps.filter(s => s.by === "human").map(s => s.id));
  return Object.values(run.steps).some(x => before.has(x.step) && !(each && stepOf(flow, x.step).each === each && x.item !== r.item)
    && x.comments.some(c => people.has(c.from.split("@")[0])));
}

/** The person stops a run. */
export function cancel(run: Run, now: string): Run {
  if (TERMINAL.includes(run.state)) return run;
  return { ...run, state: "cancelled", endedAt: now };
}

/**
 * Why a run cannot be taken up again now (null: it can). A failed run can; so can a run that waits for people while one
 * of its instances failed (a language that failed is taken up again while the others wait for their review). A run
 * with steps still running is taken up once they end; a cancelled or done run never.
 */
export function retryProblem(run: Run): string | null {
  if (run.state === "failed") return null;
  if (run.state === "asking" && Object.values(run.steps).some(x => x.state === "failed")) return null;
  if (run.state === "running" && Object.values(run.steps).some(x => x.state === "failed")) return "the run still has steps running: take it up again once they end";
  return `the run is ${run.state}: only a run with a failed step is taken up again`;
}

/**
 * A run goes on from where it failed (alta-flow §6): each failed instance, and in a run that failed each one stopped
 * while it ran, waits again with its tries back to 0; what was done stays done and is not paid again, and what waits
 * for a person still waits. A run `retryProblem` refuses is left as it is.
 */
export function retryRun(flow: Flow, run: Run): Run {
  if (retryProblem(run)) return run;
  const ended = run.state === "failed";
  const steps = Object.fromEntries(Object.entries(run.steps).map(([k, x]) => [k, x.state === "failed" || (ended && x.state === "running")
    ? { ...x, state: "waiting" as StepState, tries: 0, error: undefined, refused: undefined, endedAt: undefined } : x]));
  return withState(flow, { ...run, state: "running", steps, error: undefined, failedStep: undefined, endedAt: undefined });
}

/**
 * A run that ended done, once the engine tried to keep the skills its flow names: with them, or failed when one could
 * not be kept (nothing of the steps is lost: the run's folder still holds what they wrote).
 */
export function delivered(run: Run, kept: Kept[], now: string): Run {
  if (run.state !== "done" || !kept.length) return run;
  const bad = kept.find(k => !k.ok);
  if (bad && !bad.ok) return { ...run, state: "failed", error: { en: `the skill ${bad.name} was not kept: ${String(bad.error).slice(0, 300)}`, fr: `la compétence ${bad.name} n'a pas été gardée : ${String(bad.error).slice(0, 300)}` }, endedAt: now };
  return { ...run, skills: kept.map(k => (k.ok ? { name: k.name, skill: k.slug, revision: k.revision } : null)).filter((k): k is KeptSkill => k !== null) };
}

/** A run keeps its first error, and the step instance it comes from. */
const firstError = (run: Run, key: string, error: Said): Pick<Run, "error" | "failedStep"> => (run.error ? {} : { error, failedStep: key });

/** Why a run failed, with the step instance it comes from ("translate@en: overloaded"): the line of a log or an event. */
export function runError(run: Run): Said | undefined {
  const at = run.failedStep;
  if (!run.error || !at) return run.error;
  const refused = !!run.steps[at]?.refused;
  return mapSaid(run.error, (why, lang) => (lang === "fr" ? `${at}${refused ? " refusée" : ""} : ${why}` : `${at}${refused ? " refused" : ""}: ${why}`));
}

/** The engine itself cannot go on (what moves the run failed for good): the run ends failed, with what the engine says. */
export function stop(run: Run, error: string, now: string): Run {
  if (TERMINAL.includes(run.state)) return run;
  return { ...run, state: "failed", error: { en: `the engine stopped: ${String(error).slice(0, 500)}`, fr: `le moteur s'est arrêté : ${String(error).slice(0, 500)}` }, endedAt: now };
}

function withState(flow: Flow, run: Run): Run {
  if (TERMINAL.includes(run.state)) return run;
  const all = Object.values(run.steps);
  if (all.every(x => x.state === "done" || x.state === "skipped")) return { ...run, state: "done", endedAt: run.endedAt ?? lastEnd(all) };
  // An item left out by every join after it does not fail the run: what it holds back is only its own steps.
  const settledOrLeft = (k: string) => isOver(run, k) || (run.steps[k].item !== undefined && isLost(flow, run, k)
    && flow.steps.some(j => j.partial && run.steps[j.id]?.state === "done" && ancestors(flow).get(j.id)?.has(run.steps[k].step)));
  if (Object.keys(run.steps).every(settledOrLeft)) return { ...run, state: "done", error: undefined, failedStep: undefined, endedAt: run.endedAt ?? lastEnd(all) };
  const moving = all.some(x => x.state === "running") || readyKeys(flow, run).length > 0 || all.some(x => x.state === "waiting" && (x.tries > 0 || x.until !== undefined));
  const asking = all.some(x => x.state === "asking");
  // A failed instance holds back only what waits for it: the run fails once nothing else runs or waits for a person.
  if (!moving && !asking && all.some(x => x.state === "failed")) return { ...run, state: "failed", endedAt: lastEnd(all) };
  return { ...run, state: !moving && asking ? "asking" : "running" };
}
const lastEnd = (all: StepRun[]) => all.map(x => x.endedAt ?? "").sort().pop() || undefined;

// Where the work is kept, relative to the run's folder: `inputs/<name>/` for the files given at start (an engine copies
// them there), `work/<name>/` for what a step writes, `work/<name>@<item>/` when the step runs per item.

export interface StepIO {
  /** Each name the step reads → a path (an input file or text, or the folder a step wrote), or one per item for a join. */
  reads: Record<string, string | string[] | Record<string, string>>;
  /** Each name the step writes → the folder it writes in, relative to the run's folder. */
  writes: Record<string, string>;
}

/** What an instance reads and where it writes, relative to the run's folder (inputs are given as they are). */
export function ioOf(flow: Flow, run: Run, key: string): StepIO {
  const r = run.steps[key];
  const s = stepOf(flow, r.step);
  const writer = new Map<string, FlowStep>();
  for (const x of flow.steps) for (const w of x.writes ?? []) writer.set(w, x);
  const reads: StepIO["reads"] = {};
  const left = leftOut(flow, run, key);
  for (const name of s.reads ?? []) {
    if (flow.inputs[name]) { if (!isAbsent(run.inputs[name])) reads[name] = run.inputs[name]; continue; }
    const w = writer.get(name)!;
    if (w.each && s.each === w.each) { if (run.steps[keyOf(w.id, r.item)]?.state !== "skipped") reads[name] = `work/${name}@${r.item}`; }
    else if (w.each) reads[name] = Object.fromEntries(itemsOf(flow, run, w).filter(i => run.steps[keyOf(w.id, i)]?.state !== "skipped" && !Object.hasOwn(left, i!)).map(i => [i!, `work/${name}@${i}`]));
    else if (run.steps[w.id]?.state !== "skipped") reads[name] = `work/${name}`;
  }
  const writes: StepIO["writes"] = {};
  for (const name of s.writes ?? []) writes[name] = s.each ? `work/${name}@${r.item}` : `work/${name}`;
  return { reads, writes };
}

/** What a script gets on its standard input, as JSON (alta-flow §5.2). Paths are absolute under `dir`. */
export function scriptInput(flow: Flow, run: Run, key: string, dir: string) {
  const r = run.steps[key];
  const io = ioOf(flow, run, key);
  const left = leftOut(flow, run, key);
  const abs = (x: string) => `${dir}/${x}`;
  const deep = (v: string | string[] | Record<string, string>): unknown =>
    typeof v === "string" ? abs(v) : Array.isArray(v) ? v.map(abs) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, abs(x)]));
  return {
    schema: "alta.flow-step/0.1",
    run: run.id, flow: run.flow, ...(run.space !== undefined ? { space: run.space } : {}), step: r.step, ...(r.item !== undefined ? { item: r.item } : {}), round: r.round,
    inputs: Object.fromEntries(Object.entries(run.inputs).filter(([k]) => flow.inputs[k].kind === "choice" || flow.inputs[k].kind === "choices" || flow.inputs[k].kind === "text")),
    reads: Object.fromEntries(Object.entries(io.reads).map(([k, v]) => [k, Object.hasOwn(flow.inputs, k) ? v : deep(v)])),
    writes: Object.fromEntries(Object.entries(io.writes).map(([k, v]) => [k, abs(v)])),
    comments: r.comments,
    ...(Object.keys(left).length ? { left } : {}),
    dir,
  };
}

/** The most files listed under one folder an agent reads (alta-flow §5.1). */
export const MAX_LISTED = 50;

/** The message an agent gets for an instance (alta-flow §5.1): its brief, then what it reads and writes, then the comments.
 *  `filesIn(folder)`: the files in a folder it reads, relative names, at send time (null: not a folder, shown as is);
 *  `filesIn(folder, since)`: those written since. */
export function agentMessage(flow: Flow, run: Run, key: string, dir: string, brief: string, filesIn?: (folder: string, since?: string) => string[] | null): string {
  const r = run.steps[key];
  const s = stepOf(flow, r.step);
  const io = scriptInput(flow, run, key, dir);
  // An agent's tools read files, not folders: each folder it reads comes with the files in it at send time (§5.1).
  const withFiles = (p: string, since?: string) => {
    const names = filesIn?.(p, since);
    if (!names) return p;
    if (!names.length) return `${p}  (empty)`;
    const shown = names.slice(0, MAX_LISTED).join(", ");
    return `${p}  (files: ${shown}${names.length > MAX_LISTED ? ` … and ${names.length - MAX_LISTED} more` : ""})`;
  };
  const readLines = Object.entries(io.reads).flatMap(([k, v]): string[] =>
    typeof v === "string" ? [`- ${k}: ${withFiles(v)}`]
      : Array.isArray(v) ? [`- ${k}: ${(v as string[]).join(", ")}`]
        : [`- ${k}:`, ...Object.entries(v as Record<string, string>).map(([item, p]) => `  - ${item}: ${withFiles(p)}`)]);
  const lines = [brief.trim(), "", `---`, `Flow: ${flow.id} ${flow.version} · run ${run.id} · step ${r.step}${r.item ? ` (${r.item})` : ""} · round ${r.round}`];
  const choices = Object.entries(io.inputs);
  if (choices.length) lines.push("", "Choices of this run:", ...choices.map(([k, v]) => `- ${k}: ${Array.isArray(v) ? v.join(", ") : v}`));
  if (readLines.length) lines.push("", "Read:", ...readLines);
  if (Object.keys(io.writes).length) lines.push("", "Write your results as files in these folders (create them):", ...Object.entries(io.writes).map(([k, v]) => `- ${k}: ${v}`));
  // A try cut short by the account's limit lost none of its files: the next one completes them.
  const kept = r.cutAt ? Object.entries(io.writes).filter(([, p]) => filesIn?.(p, r.cutAt)?.length) : [];
  if (kept.length) lines.push("", "An earlier try of this step was cut short, not by the work. What it wrote is still there: check it, keep what is right as it is, and do only what is missing:", ...kept.map(([k, p]) => `- ${k}: ${withFiles(p, r.cutAt)}`));
  if (io.left) lines.push("", "Left out, because one of their steps failed (go on without them, and say so):", ...Object.entries(io.left).map(([i, why]) => `- ${i}: ${why}`));
  if (r.comments.length) lines.push("", "This step is done again. What was said about the earlier rounds:", ...r.comments.map(c => `- round ${c.round}, ${c.from}: ${c.text}`));
  // A step that judges the same work again is told what it asked: it looks at that first, and does not ask by instalments.
  const judged = s.verdict && stepOf(flow, s.verdict.back);
  const asked = judged ? (run.steps[keyOf(judged.id, judged.each ? r.item : undefined)]?.comments ?? []).filter(c => c.from === key) : [];
  if (asked.length) lines.push("", "This work was done again. What this step asked in the earlier rounds:", ...asked.map(c => `- round ${c.round}: ${c.text}`));
  lines.push("", s.verdict
    ? 'End your answer with one line of JSON: {"verdict":"yes"} when the work is right, or {"verdict":"no","comment":"what to change"}.'
    : 'End your answer with one line of JSON: {"note":{"en":"a few words on what you did","fr":"the same words in French"}}.');
  lines.push('When this work cannot or must not be done, do none of it and end with this line instead: {"refused":{"en":"why","fr":"the same in French"}}.');
  return lines.join("\n");
}

const NO_VERDICT: Said = { en: "the answer gives no verdict", fr: "la réponse ne donne pas de verdict" };

/** The outcome in the last line of an agent's answer or a script's output: `{"verdict":…,"comment":…,"note":…}`, or
 *  `{"refused":…}` when it will not do the work (alta-flow §5.3). */
export function parseAnswer(text: string, wantsVerdict: boolean): Outcome {
  const read = (raw: string): Outcome | undefined => {
    let j: any;
    try { j = JSON.parse(raw); } catch { return undefined; }
    if (!j || typeof j !== "object" || Array.isArray(j)) return undefined;
    const refused = readSaid(j.refused), note = readSaid(j.note);
    if (refused) return { ok: false, refused: true, error: mapSaid(refused, w => w.trim().slice(0, 300)) };
    const verdict = j.verdict === "yes" || j.verdict === "no" ? j.verdict : undefined;
    if (wantsVerdict && !verdict) return { ok: false, error: NO_VERDICT };
    return { ok: true, ...(verdict ? { verdict } : {}), ...(typeof j.comment === "string" ? { comment: j.comment } : {}), ...(note ? { note } : {}) };
  };
  const whole = String(text ?? "").trim().replace(/\s*```\s*$/, "");
  const last = whole.split("\n").map(l => l.trim()).filter(Boolean).reverse();
  for (const l of last.slice(0, 5)) {
    const m = /\{.*\}\s*$/.exec(l.replace(/^```(json)?|```$/g, ""));
    const o = m && read(m[0]);
    if (o) return o;
  }
  // A model that wrote the object over several lines: the last object the answer ends with.
  for (let at = whole.lastIndexOf("{"), n = 0; at >= 0 && n < 20; at = whole.lastIndexOf("{", at - 1), n++) {
    const o = read(whole.slice(at));
    if (o) return o;
    if (at === 0) break;
  }
  return wantsVerdict ? { ok: false, error: NO_VERDICT } : { ok: true };
}

/**
 * The agent session an instance's message goes to (alta-flow §5.1): one of its own for each run, instance, round and
 * attempt, so that no step reads what another step, another run or an earlier attempt said to the same agent, and two
 * instances sent at once never share a session. Deterministic: an engine that replays a step sends it to the same one.
 */
export function sessionOf(run: Run, key: string): string {
  const r = run.steps[key];
  return `flow:${run.id}:${key}:r${r.round}:a${r.attempt}`;
}

// ---------------------------------------------------------------- a step that waits for blocks (alta-knowledge-0.1 §7)

/** Is this instance held for blocks of its space (asking, with its `block`), not for a person's answer? */
export const heldForBlocks = (r: StepRun | undefined): boolean => r?.state === "asking" && r.block !== undefined;
/** The blocks a step requires (`requires.blocks`), or undefined. */
export const stepRequires = (flow: Flow, key: string, run: Run): Readonly<Record<string, "proposed" | "confirmed">> | undefined => {
  const r = run.steps[key];
  return r ? flow.steps.find(s => s.id === r.step)?.requires?.blocks : undefined;
};

/**
 * A waiting instance whose step requires blocks that do not hold (`waiting`: their names, in the requirement's order)
 * is held instead of begun: `asking`, with `block: "<first name>"`, as a step that waits for the owner. Nothing
 * else changes: no attempt is counted, nothing is sent.
 */
export function holdForBlocks(flow: Flow, run: Run, key: string, waiting: readonly string[], now: string): Run {
  const r = run.steps[key];
  if (!r || r.state !== "waiting" || !waiting.length) return run;
  return withState(flow, { ...run, steps: { ...run.steps, [key]: { ...r, state: "asking", block: waiting[0], startedAt: now, endedAt: undefined } } });
}

/** A held instance whose blocks now hold waits again, to begin as any other (its `block` taken away). */
export function releaseBlocks(flow: Flow, run: Run, key: string): Run {
  const r = run.steps[key];
  if (TERMINAL.includes(run.state) || !heldForBlocks(r)) return run;
  return withState(flow, { ...run, steps: { ...run.steps, [key]: { ...r, state: "waiting", block: undefined, startedAt: undefined } } });
}

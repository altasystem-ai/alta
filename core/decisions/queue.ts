// The owner's queue of decisions, alta.decisions/0.1 (docs/standards/alta-decisions-0.1.md, RFC 0022 §2): one list per
// machine of what the owner is asked, every space together, each item tagged with its space. Its sources are the
// people asked by flows (the `asking` rows of the flows API), the todos of the machine's document and the profile
// blocks that wait for the owner; the server reads them, gives them to `decisionQueue` with the queue it wrote last,
// and writes what comes back. A page and the command line show it; they never merge the sources themselves.
// Pure: the sources, the previous queue and the time are parameters. No disk, no clock, no network.

import { type FlowText, type StepAsk } from "../flows/flow";
import { RUN_ID, MAX_RUN_TITLE } from "../flows/run";
import { CHART_ID } from "../charts/catalog";
import { TARGET_ID, TODO_NEEDS, TODO_STEP, type TodoNeed } from "../system/document";
import { isSpaceId } from "../spaces/space-id";
import { instanceId, MACHINE_SCOPE, parseInstanceId } from "../spaces/spaces";
import { MAX_PICK } from "../flows/flow";
import { BLOCK_KEY } from "../knowledge/profile";

export const DECISIONS_FORMAT = "alta.decisions/0.1";

// ---------------------------------------------------------------- closed lists

/** Where an item comes from (closed): a person's step of a run, a todo of the machine's document, a profile block. */
export const DECISION_KINDS = ["step", "todo", "block"] as const;
export type DecisionKind = (typeof DECISION_KINDS)[number];
/** What the owner is asked (closed): a step's own `ask`, a plan card (a todo), a block to confirm. */
export const DECISION_ASKS = ["review", "pick", "files", "text", "card", "confirm"] as const;
export type DecisionAsk = (typeof DECISION_ASKS)[number];
/** How an item left the queue (closed). */
export const DECISION_OUTCOMES = ["yes", "no", "picked", "given", "confirmed", "declined", "done", "gone"] as const;
export type DecisionOutcome = (typeof DECISION_OUTCOMES)[number];
/** Who closed it (closed): the owner's page, the command line, a standing agreement, the engine (a cause gone). */
export const DECISION_BY = ["owner", "cli", "agreement", "engine"] as const;
export type DecisionBy = (typeof DECISION_BY)[number];

/** The asks, the outcomes and the closers each kind allows. */
export const KIND_RULES: Record<DecisionKind, { asks: readonly DecisionAsk[]; outcomes: readonly DecisionOutcome[]; by: readonly DecisionBy[] }> = {
  step: { asks: ["review", "pick", "files", "text"], outcomes: ["yes", "no", "picked", "given", "gone"], by: ["owner", "cli", "agreement", "engine"] },
  todo: { asks: ["card"], outcomes: ["done"], by: ["engine"] },
  block: { asks: ["confirm"], outcomes: ["confirmed", "declined", "gone"], by: ["owner", "engine"] },
};

/** How long a closed item stays in the queue, and how many at most. */
export const CLOSED_DAYS = 7;
export const MAX_CLOSED = 200;
/** How far an item may be put aside (`later`). */
export const MAX_LATER_DAYS = 7;
/** How many times a digest names an open item again (`reminded`). */
export const MAX_REMINDED = 2;
export const MAX_SUBJECT = MAX_RUN_TITLE;
const DAY = 86_400_000;

// ---------------------------------------------------------------- the document

export type Text = FlowText;
export type DecisionRef = { run: string; flow: string; key: string } | { chart: string; step: string } | { space: string; block: string };

export interface Decision {
  /** Stable, from its source: `step:<run>:<key>`, `todo:<instance>:<step>`, `block:<space>:<block key>`. */
  id: string;
  kind: DecisionKind;
  /** Absent: the machine scope. */
  space?: string;
  chart?: string;
  /** Words of the chart: the step's title, the todo's title, the block's title. */
  title: Text;
  /** The run's title, one line, 80 characters at most. */
  subject?: string;
  ask: DecisionAsk;
  /** pick: how many items are proposed. */
  count?: number;
  /** todo: what it needs (alta-system-1 §6). */
  needs?: TodoNeed;
  /** A standing agreement may answer it (a review marked `agreeable`). */
  agreeable?: true;
  since: string;
  /** How many digests named it again. */
  reminded: 0 | 1 | 2;
  /** Put aside until then: no reminder before. */
  later?: string;
  /** Where its detail is read and where it is answered. */
  ref: DecisionRef;
}

export interface Closed {
  id: string; kind: DecisionKind; space?: string; chart?: string; title: Text; subject?: string;
  outcome: DecisionOutcome;
  by: DecisionBy;
  agreement?: string;
  at: string;
}

/** The budget of messages outside the apps (alta-decisions-0.1 §5), as the queue says it to a page. */
export interface Notify {
  perDay: number;
  quiet: string;
  gap: string;
  /** Messages sent today (the owner's day). */
  used: number;
  /** When the next message may leave, when something waits for one. */
  next?: string;
}

export interface Decisions {
  format: typeof DECISIONS_FORMAT;
  at: string;
  target: string;
  open: Decision[];
  closed: Closed[];
  /** How many open items wait for the owner now: those not put aside (no `later`), in all and by space. */
  waiting: Waiting;
  notify: Notify;
}
/**
 * The open items not put aside, counted by the server when it writes the queue (a page reads them, never counts):
 * `total` every one, `spaces` those of each space that has one (the machine scope's are in `total` only).
 */
export interface Waiting { total: number; spaces: Record<string, number> }

/** The `waiting` of a list of open items: those with no `later` (a build drops a `later` that passed). */
export function waitingOf(open: readonly Pick<Decision, "space" | "later">[]): Waiting {
  const spaces: Record<string, number> = {};
  let total = 0;
  for (const d of open) {
    if (d.later) continue;
    total++;
    if (d.space) spaces[d.space] = (spaces[d.space] ?? 0) + 1;
  }
  return { total, spaces: Object.fromEntries(Object.entries(spaces).sort(([a], [b]) => a.localeCompare(b))) };
}

// ---------------------------------------------------------------- ids

const STEP_KEY = /^[a-z][a-z0-9-]{0,31}(?:@[a-z][a-z0-9-]{0,31})?$/;
/** An agreement's id (alta.agreements/0.1). */
export const AGREEMENT_ID = /^a_[a-z0-9]{6,16}$/;
export const QUIET = /^([01][0-9]|2[0-3]):([0-5][0-9])-([01][0-9]|2[0-3]):([0-5][0-9])$/;
export const GAP = /^([1-9][0-9]{0,2})(m|h)$/;
export const MAX_PER_DAY = 12;

export const stepDecisionId = (run: string, key: string) => `step:${run}:${key}`;
/** A todo's id: its instance as RFC 0020 §3 writes it (`<space>/<chart>`, `machine/<chart>`), and its step. */
export const todoDecisionId = (space: string | undefined, chart: string, step: string) => `todo:${instanceId(space ?? MACHINE_SCOPE, chart)}:${step}`;
export const blockDecisionId = (space: string, key: string) => `block:${space}:${key}`;

/** What an id says, or null when it is none of the three shapes. */
export function parseDecisionId(id: unknown): { kind: "step"; run: string; key: string } | { kind: "todo"; space?: string; chart: string; step: string } | { kind: "block"; space: string; key: string } | null {
  if (typeof id !== "string") return null;
  const parts = id.split(":");
  if (parts.length !== 3) return null;
  const [kind, a, b] = parts;
  if (kind === "step" && RUN_ID.test(a) && STEP_KEY.test(b)) return { kind, run: a, key: b };
  if (kind === "todo") {
    const i = parseInstanceId(a);
    if (!i || !CHART_ID.test(i.chart) || !TODO_STEP.test(b)) return null;
    return { kind, ...(i.scope === MACHINE_SCOPE ? {} : { space: i.scope }), chart: i.chart, step: b };
  }
  if (kind === "block" && isSpaceId(a) && BLOCK_KEY.test(b)) return { kind, space: a, key: b };
  return null;
}

// ---------------------------------------------------------------- the check

export const DECISIONS_RULES = ["decisions.format", "decisions.key", "decisions.status", "decisions.id"] as const;
export type DecisionsRule = (typeof DECISIONS_RULES)[number];
export interface DecisionsProblem { rule: DecisionsRule; field: string; msg: string }
export const formatDecisionsProblem = (p: DecisionsProblem) => `${p.field || "document"}: ${p.msg} (${p.rule})`;

const KEYS = {
  document: ["format", "at", "target", "open", "closed", "waiting", "notify"],
  decision: ["id", "kind", "space", "chart", "title", "subject", "ask", "count", "needs", "agreeable", "since", "reminded", "later", "ref"],
  closed: ["id", "kind", "space", "chart", "title", "subject", "outcome", "by", "agreement", "at"],
  notify: ["perDay", "quiet", "gap", "used", "next"],
  refStep: ["run", "flow", "key"], refTodo: ["chart", "step"], refBlock: ["space", "block"],
} as const;

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
export const isDate = (x: unknown): x is string => typeof x === "string" && /^\d{4}-\d{2}-\d{2}T/.test(x) && !Number.isNaN(Date.parse(x));
const inList = (list: readonly string[], x: unknown) => typeof x === "string" && list.includes(x);
const LANG = /^[a-z]{2}$/;
const isText = (t: unknown): t is Text => isObj(t) && typeof t.en === "string" && !!t.en.trim()
  && Object.entries(t).every(([k, v]) => LANG.test(k) && typeof v === "string" && v.length <= 200 && !/[\r\n]/.test(v));
const isLine = (x: unknown, max: number) => typeof x === "string" && !!x.trim() && x.length <= max && !/[\u0000-\u001f\u007f]/.test(x);

/** Every problem of a queue (empty = valid). The server never serves a queue that has one. */
export function decisionsProblems(doc: unknown): DecisionsProblem[] {
  const out: DecisionsProblem[] = [];
  const say = (rule: DecisionsRule, field: string, msg: string) => out.push({ rule, field, msg });
  const keys = (o: Record<string, unknown>, allowed: readonly string[], at: string) => {
    for (const k of Object.keys(o)) if (!allowed.includes(k)) say("decisions.key", at ? `${at}.${k}` : k, "unknown key");
  };
  const date = (x: unknown, at: string) => { if (!isDate(x)) say("decisions.format", at, "an ISO date"); };
  /** The fields an open and a closed item share. */
  const common = (x: Record<string, unknown>, at: string): DecisionKind | undefined => {
    const parsed = parseDecisionId(x.id);
    const kind = inList(DECISION_KINDS, x.kind) ? (x.kind as DecisionKind) : undefined;
    if (!kind) say("decisions.status", `${at}.kind`, DECISION_KINDS.join(", "));
    if (!parsed) say("decisions.id", `${at}.id`, "step:<run>:<key>, todo:<instance>:<step> or block:<space>:<block key>");
    else if (kind && parsed.kind !== kind) say("decisions.id", `${at}.id`, `an id of kind ${parsed.kind} on an item of kind ${kind}`);
    if (x.space !== undefined && !isSpaceId(x.space)) say("decisions.format", `${at}.space`, "a space id");
    if (parsed && parsed.kind !== "step" && (parsed.space ?? undefined) !== (x.space ?? undefined)) say("decisions.id", `${at}.id`, "the id names another space than the item");
    if (parsed?.kind === "todo" && x.chart !== parsed.chart) say("decisions.id", `${at}.id`, "the id names another chart than the item");
    if (x.chart !== undefined && (typeof x.chart !== "string" || !CHART_ID.test(x.chart))) say("decisions.format", `${at}.chart`, "a chart id");
    if (!isText(x.title)) say("decisions.format", `${at}.title`, "words of the chart: { en, fr? }, one line each");
    if (x.subject !== undefined && !isLine(x.subject, MAX_SUBJECT)) say("decisions.format", `${at}.subject`, `one line, ${MAX_SUBJECT} characters at most`);
    if (x.subject !== undefined && kind && kind !== "step") say("decisions.format", `${at}.subject`, "a run's title, on a step only");
    return kind;
  };

  if (!isObj(doc)) { say("decisions.format", "", `a document ${DECISIONS_FORMAT} is an object`); return out; }
  keys(doc, KEYS.document, "");
  if (doc.format !== DECISIONS_FORMAT) say("decisions.format", "format", DECISIONS_FORMAT);
  date(doc.at, "at");
  if (typeof doc.target !== "string" || !TARGET_ID.test(doc.target)) say("decisions.format", "target", "a machine's name");

  if (!Array.isArray(doc.open)) say("decisions.format", "open", "a list of the items open");
  const ids = new Set<string>();
  for (const [i, x] of (Array.isArray(doc.open) ? doc.open : []).entries()) {
    const at = `open[${i}]`;
    if (!isObj(x)) { say("decisions.format", at, "an object"); continue; }
    keys(x, KEYS.decision, at);
    const kind = common(x, at);
    if (typeof x.id === "string") { if (ids.has(x.id)) say("decisions.id", `${at}.id`, `${x.id} is open twice`); ids.add(x.id); }
    if (!inList(DECISION_ASKS, x.ask)) say("decisions.status", `${at}.ask`, DECISION_ASKS.join(", "));
    else if (kind && !KIND_RULES[kind].asks.includes(x.ask as DecisionAsk)) say("decisions.status", `${at}.ask`, `an item of kind ${kind} asks ${KIND_RULES[kind].asks.join(" or ")}`);
    if (x.count !== undefined && (x.ask !== "pick" || !Number.isInteger(x.count) || (x.count as number) < 1 || (x.count as number) > MAX_PICK)) say("decisions.format", `${at}.count`, `a pick's count of items, 1 to ${MAX_PICK}`);
    if (x.needs !== undefined && !inList(TODO_NEEDS, x.needs)) say("decisions.status", `${at}.needs`, TODO_NEEDS.join(", "));
    if ((x.needs !== undefined) !== (kind === "todo") && kind) say("decisions.format", `${at}.needs`, "a todo says what it needs; another item has no needs");
    if (x.agreeable !== undefined && (x.agreeable !== true || kind !== "step" || x.ask !== "review")) say("decisions.format", `${at}.agreeable`, "true, on a step that asks review only");
    date(x.since, `${at}.since`);
    if (![0, 1, 2].includes(x.reminded as number)) say("decisions.format", `${at}.reminded`, "0, 1 or 2");
    if (x.later !== undefined) {
      if (!isDate(x.later)) say("decisions.format", `${at}.later`, "an ISO date");
      else if (isDate(doc.at) && Date.parse(x.later) - Date.parse(doc.at) > MAX_LATER_DAYS * DAY) say("decisions.format", `${at}.later`, `${MAX_LATER_DAYS} days at most after the queue was built`);
    }
    const r = x.ref, parsed = parseDecisionId(x.id);
    if (!isObj(r)) { say("decisions.format", `${at}.ref`, "where the item is read and answered"); continue; }
    if (kind === "step") {
      keys(r, KEYS.refStep, `${at}.ref`);
      if (typeof r.run !== "string" || !RUN_ID.test(r.run) || typeof r.key !== "string" || !STEP_KEY.test(r.key) || typeof r.flow !== "string" || !/^[a-z][a-z0-9-]{1,40}$/.test(r.flow)) say("decisions.format", `${at}.ref`, "{ run, flow, key }");
      else if (parsed?.kind === "step" && (parsed.run !== r.run || parsed.key !== r.key)) say("decisions.id", `${at}.id`, "the id is not step:<ref.run>:<ref.key>");
    } else if (kind === "todo") {
      keys(r, KEYS.refTodo, `${at}.ref`);
      if (typeof r.chart !== "string" || !CHART_ID.test(r.chart) || typeof r.step !== "string" || !TODO_STEP.test(r.step)) say("decisions.format", `${at}.ref`, "{ chart, step }");
      else if (parsed?.kind === "todo" && (parsed.chart !== r.chart || parsed.step !== r.step)) say("decisions.id", `${at}.id`, "the id is not todo:<instance>:<ref.step>");
    } else if (kind === "block") {
      keys(r, KEYS.refBlock, `${at}.ref`);
      if (!isSpaceId(r.space) || typeof r.block !== "string" || !BLOCK_KEY.test(r.block)) say("decisions.format", `${at}.ref`, "{ space, block }");
      else if (parsed?.kind === "block" && (parsed.space !== r.space || parsed.key !== r.block)) say("decisions.id", `${at}.id`, "the id is not block:<ref.space>:<ref.block>");
    }
  }

  if (!Array.isArray(doc.closed)) say("decisions.format", "closed", "a list of the items closed");
  else if (doc.closed.length > MAX_CLOSED) say("decisions.format", "closed", `${MAX_CLOSED} items at most`);
  for (const [i, x] of (Array.isArray(doc.closed) ? doc.closed : []).entries()) {
    const at = `closed[${i}]`;
    if (!isObj(x)) { say("decisions.format", at, "an object"); continue; }
    keys(x, KEYS.closed, at);
    const kind = common(x, at);
    if (!inList(DECISION_OUTCOMES, x.outcome)) say("decisions.status", `${at}.outcome`, DECISION_OUTCOMES.join(", "));
    else if (kind && !KIND_RULES[kind].outcomes.includes(x.outcome as DecisionOutcome)) say("decisions.status", `${at}.outcome`, `an item of kind ${kind} ends ${KIND_RULES[kind].outcomes.join(", ")}`);
    if (!inList(DECISION_BY, x.by)) say("decisions.status", `${at}.by`, DECISION_BY.join(", "));
    else if (kind && !KIND_RULES[kind].by.includes(x.by as DecisionBy)) say("decisions.status", `${at}.by`, `an item of kind ${kind} is closed by ${KIND_RULES[kind].by.join(", ")}`);
    else if ((x.outcome === "gone" || x.outcome === "done") !== (x.by === "engine")) say("decisions.status", `${at}.by`, "the engine closes an item whose cause is gone, and only that");
    if (x.by === "agreement" && x.outcome !== "yes") say("decisions.status", `${at}.outcome`, "an agreement answers yes only");
    if (x.agreement !== undefined && (typeof x.agreement !== "string" || !AGREEMENT_ID.test(x.agreement))) say("decisions.id", `${at}.agreement`, `an agreement's id (${AGREEMENT_ID.source})`);
    if ((x.agreement !== undefined) !== (x.by === "agreement")) say("decisions.format", `${at}.agreement`, "an item closed by an agreement names it, and only that one");
    date(x.at, `${at}.at`);
  }

  const w = doc.waiting;
  if (!isObj(w) || !Number.isInteger(w.total) || (w.total as number) < 0 || !isObj(w.spaces)
    || Object.entries(w.spaces).some(([k, v]) => !isSpaceId(k) || !Number.isInteger(v) || (v as number) < 1)) say("decisions.format", "waiting", "{ total, spaces: { <space id>: count } }");
  else {
    keys(w, ["total", "spaces"], "waiting");
    if (Array.isArray(doc.open) && doc.open.every(x => isObj(x) && (x.space === undefined || isSpaceId(x.space)))) {
      const want = waitingOf(doc.open as Pick<Decision, "space" | "later">[]);
      const got = Object.entries(w.spaces as Record<string, number>).sort(([a], [b]) => a.localeCompare(b));
      if (w.total !== want.total || JSON.stringify(got) !== JSON.stringify(Object.entries(want.spaces))) say("decisions.format", "waiting", "the open items with no later, in all and by space");
    }
  }

  const n = doc.notify;
  if (!isObj(n)) say("decisions.format", "notify", "{ perDay, quiet, gap, used, next? }");
  else {
    keys(n, KEYS.notify, "notify");
    if (!Number.isInteger(n.perDay) || (n.perDay as number) < 0 || (n.perDay as number) > MAX_PER_DAY) say("decisions.format", "notify.perDay", `0 to ${MAX_PER_DAY}`);
    if (typeof n.quiet !== "string" || !QUIET.test(n.quiet)) say("decisions.format", "notify.quiet", "HH:MM-HH:MM");
    if (typeof n.gap !== "string" || !GAP.test(n.gap)) say("decisions.format", "notify.gap", "a duration in minutes or hours: 30m, 2h");
    if (!Number.isInteger(n.used) || (n.used as number) < 0) say("decisions.format", "notify.used", "a whole number");
    if (n.next !== undefined) date(n.next, "notify.next");
  }
  return out;
}

/** The problems of a queue, as `alta lint` and the server say them: "<field>: <message> (<rule>)". */
export const checkDecisions = (doc: unknown): string[] => decisionsProblems(doc).map(formatDecisionsProblem);

// ---------------------------------------------------------------- the builder

/** A person's step that waits (an `asking` row of the flows API, alta-flow-0.1 §12), with its space and its flow. */
export interface StepSource {
  run: string; key: string; flow: string; step: string;
  title: Text; ask: StepAsk;
  runTitle?: string; chart?: string; space?: string;
  /** pick: how many items are proposed. */
  count?: number;
  /** The step is marked `agreeable` in its flow. */
  agreeable?: boolean;
  since: string;
  /** The step waits for a block (`note: "block:<key>"`, RFC 0021 §7): the block's item stands for it. */
  waitsForBlock?: string;
}
/** A todo of the machine's document (alta-system-1 §6), with the scope of its release as the document writes it: a
 *  space id, or `machine` (or absent) for the machine scope. */
export interface TodoSource { space?: string; chart: string; step: string; title: Text; needs: TodoNeed }
/** A profile block with a proposal, or a confirmed block a document disputes (RFC 0021 §1, §5). */
export interface BlockSource { space: string; key: string; title: Text; chart?: string; since: string }
/** What a source says happened to an item since the last build: how and by whom it was answered. */
export interface Settled { id: string; outcome: DecisionOutcome; by: DecisionBy; agreement?: string; at: string; /** pick: how many were kept. */ picked?: number }

export interface DecisionSources {
  target: string;
  steps: readonly StepSource[];
  todos: readonly TodoSource[];
  blocks: readonly BlockSource[];
  /** The answers given since the last build (an item that left with none is closed by the engine: gone or done). */
  settled?: readonly Settled[];
  /** The budget as it stands (core/decisions/notify.ts `notifyState`). */
  notify: Notify;
}

/** An event the build says (alta-event-0.1 §2, source `decisions`): the space is the envelope's, never a fact. */
export interface DecisionEvent { name: "decision.opened" | "decision.closed"; source: "decisions"; space?: string; data: Record<string, string | number> }

const subjectOf = (t: unknown): string | undefined => {
  if (typeof t !== "string") return undefined;
  const one = t.replace(/[\u0000-\u001f\u007f]+/g, " ").trim();
  return one ? (one.length > MAX_SUBJECT ? `${one.slice(0, MAX_SUBJECT - 1)}…` : one) : undefined;
};
const words = (t: Text): Text => Object.fromEntries(Object.entries(t).filter(([, v]) => typeof v === "string").map(([k, v]) => [k, String(v).replace(/[\r\n]+/g, " ").trim().slice(0, 200)])) as Text;

type Draft = Omit<Decision, "reminded" | "since"> & { since?: string };
/** What each item would be if it opened now, from its source. */
function fromSources(s: DecisionSources): Draft[] {
  const out: Draft[] = [];
  for (const x of s.steps) {
    if (x.waitsForBlock) continue;
    const ask = x.ask as DecisionAsk;
    out.push({
      id: stepDecisionId(x.run, x.key), kind: "step", ...(x.space ? { space: x.space } : {}), ...(x.chart ? { chart: x.chart } : {}),
      title: words(x.title), ...(subjectOf(x.runTitle) ? { subject: subjectOf(x.runTitle) } : {}), ask,
      ...(ask === "pick" && Number.isInteger(x.count) ? { count: Math.max(1, Math.min(MAX_PICK, x.count as number)) } : {}),
      ...(x.agreeable && ask === "review" ? { agreeable: true as const } : {}),
      since: x.since, ref: { run: x.run, flow: x.flow, key: x.key },
    });
  }
  for (const t of s.todos) {
    const space = t.space === MACHINE_SCOPE ? undefined : t.space;
    out.push({
      id: todoDecisionId(space, t.chart, t.step), kind: "todo", ...(space ? { space } : {}), chart: t.chart,
      title: words(t.title), ask: "card", needs: t.needs, ref: { chart: t.chart, step: t.step },
    });
  }
  for (const b of s.blocks) out.push({
    id: blockDecisionId(b.space, b.key), kind: "block", space: b.space, ...(b.chart ? { chart: b.chart } : {}),
    title: words(b.title), ask: "confirm", since: b.since, ref: { space: b.space, block: b.key },
  });
  return out;
}

const flowOf = (d: Pick<Decision, "ref">) => ("flow" in d.ref ? d.ref.flow : undefined);
const stepOfRef = (d: Pick<Decision, "ref">) => ("key" in d.ref ? d.ref.key.split("@")[0] : "step" in d.ref ? d.ref.step : undefined);
const runOf = (d: Pick<Decision, "ref">) => ("run" in d.ref ? d.ref.run : undefined);

/**
 * The queue from its sources (RFC 0022 §2), and the events its changes say. An item keeps its id, its `since`, its
 * `reminded` and its `later` from one build to the next; a newer proposal of the same block keeps the same item. An
 * item that left the sources is closed with the answer a source gave (`settled`), else by the engine: `done` for a
 * todo, `gone` for a step or a block. Closed items stay 7 days, 200 at most, newest first.
 */
export function buildDecisions(sources: DecisionSources, previous: Decisions | null | undefined, now: string): { queue: Decisions; events: DecisionEvent[] } {
  const before = new Map((previous?.open ?? []).map(d => [d.id, d]));
  const nowMs = Date.parse(now);
  const open: Decision[] = [];
  const seen = new Set<string>();
  for (const x of fromSources(sources)) {
    if (seen.has(x.id)) continue;
    seen.add(x.id);
    const was = before.get(x.id);
    const later = was?.later && Date.parse(was.later) > nowMs ? { later: was.later } : {};
    open.push({ ...x, since: was?.since ?? x.since ?? now, reminded: was?.reminded ?? 0, ...later } as Decision);
  }
  open.sort((a, b) => a.since.localeCompare(b.since) || a.id.localeCompare(b.id));

  const settled = new Map((sources.settled ?? []).map(s => [s.id, s]));
  const events: DecisionEvent[] = [];
  const facts = (d: Decision | Closed, count?: number) => {
    const ref = "ref" in d ? d : before.get(d.id);
    const f: Record<string, string | number> = {};
    if (d.chart) f.chart = d.chart;
    if (ref) {
      const run = runOf(ref), flow = flowOf(ref), step = d.kind === "step" ? stepOfRef(ref) : undefined;
      if (run) f.run = run;
      if (flow) f.flow = flow;
      if (step) f.step = step;
    }
    if (count !== undefined) f.count = count;
    return f;
  };
  for (const d of open) if (!before.has(d.id))
    events.push({ name: "decision.opened", source: "decisions", ...(d.space ? { space: d.space } : {}), data: { decision: d.id, kind: d.kind, ask: d.ask, ...facts(d, d.count) } });

  const closedNow: Closed[] = [];
  for (const d of previous?.open ?? []) {
    if (seen.has(d.id)) continue;
    const s = settled.get(d.id);
    const fits = s && KIND_RULES[d.kind].outcomes.includes(s.outcome) && KIND_RULES[d.kind].by.includes(s.by)
      && (s.by === "engine") === (s.outcome === "gone" || s.outcome === "done") && (s.by !== "agreement" || (s.outcome === "yes" && !!s.agreement && AGREEMENT_ID.test(s.agreement)));
    const outcome: DecisionOutcome = fits ? s!.outcome : d.kind === "todo" ? "done" : "gone";
    const by: DecisionBy = fits ? s!.by : "engine";
    const at = fits && isDate(s!.at) ? s!.at : now;
    const c: Closed = {
      id: d.id, kind: d.kind, ...(d.space ? { space: d.space } : {}), ...(d.chart ? { chart: d.chart } : {}), title: d.title,
      ...(d.subject ? { subject: d.subject } : {}), outcome, by, ...(by === "agreement" ? { agreement: s!.agreement } : {}), at,
    };
    closedNow.push(c);
    const ms = Date.parse(at) - Date.parse(d.since);
    events.push({
      name: "decision.closed", source: "decisions", ...(d.space ? { space: d.space } : {}),
      data: { decision: d.id, kind: d.kind, outcome, by, ...facts(d, d.count), ...(c.agreement ? { agreement: c.agreement } : {}),
        ...(fits && Number.isInteger(s!.picked) ? { picked: s!.picked as number } : {}), ...(ms >= 0 ? { ms } : {}) },
    });
  }
  const closed = [...closedNow, ...(previous?.closed ?? [])]
    .filter(c => nowMs - Date.parse(c.at) <= CLOSED_DAYS * DAY)
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, MAX_CLOSED);

  return { queue: { format: DECISIONS_FORMAT, at: now, target: sources.target, open, closed, waiting: waitingOf(open), notify: sources.notify }, events };
}

/** The queue from its sources (`buildDecisions` without its events). */
export const decisionQueue = (sources: DecisionSources, previous: Decisions | null | undefined, now: string): Decisions => buildDecisions(sources, previous, now).queue;

/** Only the items of one space (`GET /api/decisions?space=<id>`): the same queue, filtered by the server. */
export function queueOfSpace(q: Decisions, space: string): Decisions {
  const open = q.open.filter(d => d.space === space);
  return { ...q, open, closed: q.closed.filter(c => c.space === space), waiting: waitingOf(open) };
}

/**
 * The owner puts an open item aside until `until` (`POST /api/decisions/later`): no reminder before, at most 7 days
 * ahead. `not-open` for an id the queue does not hold open (404), `bad-date` for a date past or too far (400).
 */
export function putAside(q: Decisions, id: string, until: string, now: string): { queue: Decisions } | { error: "not-open" | "bad-date" } {
  const i = q.open.findIndex(d => d.id === id);
  if (i < 0) return { error: "not-open" };
  const t = Date.parse(until), n = Date.parse(now);
  if (!isDate(until) || t <= n || t - n > MAX_LATER_DAYS * DAY) return { error: "bad-date" };
  const open = q.open.slice();
  open[i] = { ...open[i], later: new Date(t).toISOString() };
  return { queue: { ...q, open, waiting: waitingOf(open) } };
}


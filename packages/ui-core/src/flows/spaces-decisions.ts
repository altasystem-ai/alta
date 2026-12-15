// The owner's queue of decisions as the pages of spaces open and answer it (docs/standards/alta-decisions-0.1.md): the
// routes that put an item aside and change the budget of messages (POST /api/decisions/later, /notify), the standing
// agreements (GET /api/agreements, /offer, POST /give, /revoke, /pause, /resume), and the routes of the flows API an
// answer keeps (alta-flow-0.1 §12: a run, a file of it, what a pick offers, POST …/answer). The queue itself is read
// with SpacesSource.decisions (spaces.ts).
//
// `decisionsSource({ token })` over the owner's server, `decisionsDemo()` (testing/) without one. The helpers below only
// arrange what the routes give (the queue's items by space, put aside or not; the files an instance reads, as the flows
// console shows them) and check a form before it leaves with the core's own rules (`pickProblem`, the limits of an
// agreement); the server checks everything again and its refusal is shown as written.
import type { Closed, Decision, Decisions, Notify } from "../../../../core/decisions/queue";
import { MAX_LATER_DAYS } from "../../../../core/decisions/queue";
import type { Agreement, AgreementWindow } from "../../../../core/decisions/agreements";
import { AGREEMENT_WINDOWS, MAX_AGREEMENT_DAYS, MAX_AGREEMENT_USES } from "../../../../core/decisions/agreements";
import { pickProblem, type PickItem } from "../../../../core/flows/pick";
import { callerOver, fetchTransport, type ClientOptions, type Transport } from "../client";
import type { FileView, RunDetail, RunSummary } from "./flows";

export type { Agreement, AgreementWindow, Notify, PickItem };
export { AGREEMENT_WINDOWS, MAX_AGREEMENT_DAYS, MAX_AGREEMENT_USES, MAX_LATER_DAYS };

// ---------------------------------------------------------------- the routes' answers

/** What a pick instance offers (`GET /api/flows/runs/<run>/pick?key=`, alta-flow-0.1 §12). */
export interface PickView { key: string; folder: string; items: PickItem[]; min: number; max: number; verdict: boolean }
/** An agreement as `GET /api/agreements` lists it: with what it answered in its current window, void or ended. */
export type AgreementRow = Agreement & { used: number; void?: true; ended?: true };
export interface AgreementsView { paused: boolean; agreements: AgreementRow[]; problems?: string[] }
/** `GET /api/agreements/offer`: the digest a give sends back, and why an agreement may not be given on this step. */
export interface AgreementOffer { digest?: string; problems: string[] }
/** What the owner gives (`POST /api/agreements/give`): the answer is always yes, set by the server. */
export interface AgreementGive { space?: string; chart: string; flow: string; step: string; limits: { uses: number; per: AgreementWindow }; until: string; digest: string }
/** The answer to a step (`POST /api/flows/runs/<run>/answer`): who answered is the server's to say. */
export interface StepAnswer { key: string; decision?: "yes" | "no"; comment?: string; picked?: string[] }
/** The budget of messages as `POST /api/decisions/notify` takes it (each key optional). */
export interface NotifySettings { perDay?: number; quiet?: string; gap?: string }

/** The routes a decision is opened, answered and agreed through. */
export interface DecisionsSource {
  /** `GET /api/flows/runs/<run>`. */
  run(id: string): Promise<RunDetail>;
  /** `GET /api/flows/runs/<run>/file?path=`. */
  runFile(run: string, path: string): Promise<FileView>;
  /** `GET /api/flows/runs/<run>/pick?key=`. */
  pick(run: string, key: string): Promise<PickView>;
  /** `POST /api/flows/runs/<run>/answer` (capability flows). */
  answer(run: string, body: StepAnswer): Promise<RunSummary>;
  /** `POST /api/decisions/later { id, until }`: the date the server kept. */
  later(id: string, until: string): Promise<{ id: string; later: string }>;
  /** `POST /api/decisions/notify`: the settings written. */
  notify(body: NotifySettings): Promise<{ notify: NotifySettings }>;
  /** `GET /api/agreements`. */
  agreements(): Promise<AgreementsView>;
  /** `GET /api/agreements/offer?chart=&flow=&step=[&space=]`. */
  offer(q: { space?: string; chart: string; flow: string; step: string }): Promise<AgreementOffer>;
  /** `POST /api/agreements/give` (capability flows). */
  give(body: AgreementGive): Promise<{ agreement: Agreement }>;
  /** `POST /api/agreements/revoke { id }`. */
  revoke(id: string): Promise<{ revoked: string }>;
  /** `POST /api/agreements/pause` or `/resume`. */
  pause(paused: boolean): Promise<{ paused: boolean }>;
}

const enc = encodeURIComponent;

export function decisionsSource(o: ClientOptions = {}): DecisionsSource {
  const token = () => (typeof o.token === "function" ? o.token() : o.token) ?? "";
  return decisionsSourceOver(fetchTransport(o), { token });
}

/** The same over any transport (the tests give theirs). A refusal is an AltaError: the server's `error` as written. */
export function decisionsSourceOver(transport: Transport, o: { token?: () => string } = {}): DecisionsSource {
  const call = callerOver(transport, o);
  return {
    run: id => call<RunDetail>("GET", `/api/flows/runs/${enc(id)}`),
    runFile: (run, path) => call<FileView>("GET", `/api/flows/runs/${enc(run)}/file?path=${enc(path)}`),
    pick: (run, key) => call<PickView>("GET", `/api/flows/runs/${enc(run)}/pick?key=${enc(key)}`),
    answer: (run, body) => call<{ run: RunSummary }>("POST", `/api/flows/runs/${enc(run)}/answer`, body).then(r => r.run),
    later: (id, until) => call<{ id: string; later: string }>("POST", "/api/decisions/later", { id, until }),
    notify: body => call<{ notify: NotifySettings }>("POST", "/api/decisions/notify", body),
    agreements: () => call<AgreementsView>("GET", "/api/agreements"),
    offer: q => call<AgreementOffer>("GET", `/api/agreements/offer?${Object.entries(q).filter(([, v]) => v !== undefined).map(([k, v]) => `${k}=${enc(String(v))}`).join("&")}`),
    give: body => call<{ agreement: Agreement }>("POST", "/api/agreements/give", body),
    revoke: id => call<{ revoked: string }>("POST", "/api/agreements/revoke", { id }),
    pause: paused => call<{ paused: boolean }>("POST", `/api/agreements/${paused ? "pause" : "resume"}`, {}),
  };
}

// ---------------------------------------------------------------- the queue as the pages arrange it

/** The queue's items as a page lists them: what waits (no `later`), what was put aside, what closed; the queue's order. */
export interface QueueView { waiting: Decision[]; aside: Decision[]; closed: Closed[] }
export function queueView(q: Pick<Decisions, "open" | "closed"> | null | undefined): QueueView {
  const open = q?.open ?? [];
  return { waiting: open.filter(d => !d.later), aside: open.filter(d => !!d.later), closed: q?.closed ?? [] };
}

/** Items grouped by space, in the order of the spaces given (the document's), the machine's own (no space) last. */
export function bySpace<T extends { space?: string }>(items: readonly T[], spaces: readonly string[]): { space?: string; items: T[] }[] {
  const order = [...spaces, ...items.map(x => x.space).filter((s): s is string => !!s && !spaces.includes(s))];
  const groups: { space?: string; items: T[] }[] = [...new Set(order)].map(space => ({ space, items: items.filter(x => x.space === space) }));
  groups.push({ items: items.filter(x => !x.space) });
  return groups.filter(g => g.items.length);
}

/** What a decision's `ref` points to, by kind. */
export type DecisionTarget =
  | { kind: "step"; run: string; flow: string; key: string }
  | { kind: "todo"; chart: string; step: string }
  | { kind: "block"; space: string; block: string };
export function targetOf(d: Pick<Decision, "kind" | "ref">): DecisionTarget | null {
  const r = d.ref as Record<string, string>;
  if (d.kind === "step" && r.run && r.flow && r.key) return { kind: "step", run: r.run, flow: r.flow, key: r.key };
  if (d.kind === "todo" && r.chart && r.step) return { kind: "todo", chart: r.chart, step: r.step };
  if (d.kind === "block" && r.space && r.block) return { kind: "block", space: r.space, block: r.block };
  return null;
}

/** The choices of "Later": days ahead, within the route's bound (7 days). */
export const LATER_DAYS = [1, 3, MAX_LATER_DAYS] as const;
/** The date "Later" sends for `days` days from now. */
export const laterUntil = (days: number, now = Date.now()) => new Date(now + days * 86_400_000).toISOString();

// ---------------------------------------------------------------- answering

/**
 * The files the asking instance `key` reads (what earlier steps wrote), as the flows console shows them: a name
 * written per item is read per item by a step of the same `each`, and every item's by a join.
 */
export function readFilesOf(run: Pick<RunDetail, "run" | "flow" | "files">, key: string): string[] {
  const r = run.run.steps[key];
  const step = r && run.flow.steps.find(s => s.id === r.step);
  if (!step) return [];
  const writer = (name: string) => run.flow.steps.find(s => s.writes?.includes(name));
  return run.files.filter(f => (step.reads ?? []).some(n => {
    const w = writer(n);
    if (!w) return false;
    if (!w.each) return f.startsWith(`work/${n}/`);
    return w.each === step.each ? f.startsWith(`work/${n}@${r.item}/`) : f.startsWith(`work/${n}@`);
  }));
}

/** Why a pick cannot leave as it is (null: it can), by the core's own rule (`pickProblem`). */
export function pickAnswerProblem(view: PickView, picked: readonly string[], comment = ""): string | null {
  const step = { pick: { min: view.min, max: view.max }, ...(view.verdict ? { verdict: { back: "-" } } : {}) } as Parameters<typeof pickProblem>[0];
  return pickProblem(step, view.items, { picked: [...picked], ...(comment.trim() ? { comment } : {}) });
}

/** The picked ids in the order of the items (the order picked.json keeps). */
export const pickedInOrder = (view: PickView, picked: ReadonlySet<string>) => view.items.filter(x => picked.has(x.id)).map(x => x.id);

// ---------------------------------------------------------------- an agreement's limits

/** The end of an agreement given on `day` (YYYY-MM-DD): the end of that day, UTC, as the command line sends it. */
export const untilOfDay = (day: string) => `${day}T23:59:59Z`;
/** The last day an agreement may end, `MAX_AGREEMENT_DAYS` from now (YYYY-MM-DD), and the first (tomorrow). */
export const agreementDays = (now = Date.now()) => ({
  first: new Date(now + 86_400_000).toISOString().slice(0, 10),
  last: new Date(now + MAX_AGREEMENT_DAYS * 86_400_000).toISOString().slice(0, 10),
});
export type LimitProblem = "uses" | "per" | "until";
/** What is wrong with the limits a page holds (empty: they can be sent): no default is ticked, so each must be given. */
export function limitProblems(l: { uses?: number; per?: string; day?: string }, now = Date.now()): LimitProblem[] {
  const p: LimitProblem[] = [];
  if (!Number.isInteger(l.uses) || l.uses! < 1 || l.uses! > MAX_AGREEMENT_USES) p.push("uses");
  if (!(AGREEMENT_WINDOWS as readonly string[]).includes(l.per ?? "")) p.push("per");
  const { first, last } = agreementDays(now);
  if (!l.day || !/^\d{4}-\d\d-\d\d$/.test(l.day) || l.day < first || l.day > last) p.push("until");
  return p;
}

/** The agreements of one space (or the machine's own, `space` undefined); all of them when `space` is null. */
export const agreementsOf = (v: AgreementsView | undefined, space: string | undefined | null): AgreementRow[] =>
  (v?.agreements ?? []).filter(a => space === null || (a.space ?? undefined) === space);

/** A flow's key in the flows console (RFC 0020 §7): its id, or `<space>--<id>` for a flow of a space other than default. */
export const flowKeyOf = (flow: string, space?: string) => (space && space !== "default" ? `${space}--${flow}` : flow);

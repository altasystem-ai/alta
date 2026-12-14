// Standing agreements, alta.agreements/0.1 (docs/standards/alta-decisions-0.1.md §3, RFC 0022 §4): the owner's yes,
// given once, to one human `review` of one flow of one chart instance, within a count per window and until a date.
// It follows the rules of the repair grant (explicit, scoped, visible, revocable, logged: alta-chart-0.1 §13) and adds
// a space, a count and an end. The server writes `~/.config/alta/agreements.json` after the owner's gesture; this
// module says what the file may hold (`checkAgreements`), what an agreement may never answer (`agreementProblems`)
// and whether it may answer now (`agreementDue`). Pure: the flow, its approval, the uses and the time are parameters.

import { spendsService, untilNextHuman, type Flow } from "../flows/flow";
import { CHART_ID } from "../charts/catalog";
import { isSpaceId } from "../spaces/space-id";
import { instanceId, MACHINE_SCOPE } from "../spaces/spaces";
import { AGREEMENT_ID, isDate, type DecisionKind } from "./queue";

export const AGREEMENTS_SCHEMA = "alta.agreements/0.1";
/** The only answer an agreement gives. */
export const AGREEMENT_ANSWERS = ["yes"] as const;
/** The windows of a limit (closed), and their length. */
export const AGREEMENT_WINDOWS = ["1d", "7d", "30d"] as const;
export type AgreementWindow = (typeof AGREEMENT_WINDOWS)[number];
export const WINDOW_MS: Record<AgreementWindow, number> = { "1d": 86_400_000, "7d": 7 * 86_400_000, "30d": 30 * 86_400_000 };
export const MAX_AGREEMENT_USES = 20;
/** How long an agreement may last, from the time it is given. */
export const MAX_AGREEMENT_DAYS = 90;
/** The digest of a flow's approval: the sha256, in hex, of `approvalText` of the files the owner approved. */
export const APPROVAL_DIGEST = /^[0-9a-f]{64}$/;
const FLOW_ID = /^[a-z][a-z0-9-]{1,40}$/;
const STEP_ID = /^[a-z][a-z0-9-]{0,31}$/;

export interface Agreement {
  id: string;
  /** With chart, it names the instance (RFC 0020 §3); absent: the machine scope. */
  space?: string;
  chart: string;
  flow: string;
  step: string;
  answer: "yes";
  limits: { uses: number; per: AgreementWindow };
  until: string;
  digest: string;
  givenAt: string;
}
export interface Agreements { schema: typeof AGREEMENTS_SCHEMA; paused: boolean; agreements: Agreement[] }

/**
 * The text whose sha256 is a flow's approval digest: one line `<path> <sha256>` per file the owner approved
 * (alta-flow-0.1 §7, approvals.json), sorted by path. A new version of the flow, or any file approved again, changes it.
 */
export function approvalText(files: Readonly<Record<string, string>>): string {
  return Object.keys(files).sort().map(f => `${f} ${files[f]}\n`).join("");
}

/** What can never be answered by an agreement, whatever its limits (alta-decisions-0.1 §3). */
export const NEVER_UNDER_AGREEMENT = [
  "a step that is not a human review marked agreeable (a pick, files, a text, an unmarked review)",
  "a review whose run goes on, before the next person, into a paid online service or a service whose data the approved flow did not list",
  "a round after a no",
  "an answer other than yes",
  "a todo, a block, a sign-in, a secret or a code",
  "an item of another space or another instance",
] as const;

/** An item an agreement is asked to answer: its kind and, for a step, where it is. */
export interface AgreementItem {
  kind: DecisionKind;
  space?: string; chart?: string; flow?: string; step?: string;
  /** The step instance's round (1 the first time; more after a no sent the work back). */
  round?: number;
}
export interface AgreementCase {
  agreement: Pick<Agreement, "space" | "chart" | "flow" | "step"> & { answer?: unknown };
  item: AgreementItem;
  /** The flow as it is on the machine now. Absent: the step and what follows it cannot be read, so it is refused. */
  flow?: Flow;
  /** What each service of the flow sent out when the owner approved it (`data` by service id). Absent: the flow's own. */
  approvedData?: Readonly<Record<string, readonly string[]>>;
  /** The instance still exists (a removed instance loses its agreements). Default true. */
  instance?: boolean;
}

/**
 * Why an agreement may not answer this item (empty: it may), at the give and at each use. The list of alta-chart-0.1
 * §13 ("What can never run under a grant") holds as it is; this adds what is a flow's own (NEVER_UNDER_AGREEMENT).
 */
export function agreementProblems(c: AgreementCase): string[] {
  const p: string[] = [];
  const { agreement: a, item } = c;
  if (a.answer !== undefined && a.answer !== "yes") p.push("an agreement answers yes, never no, a comment or a pick");
  if (item.kind !== "step") {
    p.push(item.kind === "todo" ? "a todo is answered by its own plan card, never by an agreement"
      : item.kind === "block" ? "only the owner confirms a block" : "only a person's step of a flow can be answered by an agreement");
    return p;
  }
  if (c.instance === false) p.push("the instance was removed: its agreements are gone");
  if ((a.space ?? undefined) !== (item.space ?? undefined) || a.chart !== item.chart) p.push("the item is of another space or another instance");
  if (a.flow !== item.flow || a.step !== item.step) p.push("the item is another flow's or another step's");
  if (item.round !== undefined && item.round > 1) p.push("a step sent back after a no is asked again");
  const flow = c.flow;
  const step = flow?.steps?.find(s => s?.id === a.step);
  if (!flow || !step) { p.push("the flow or the step is not on the machine"); return p; }
  if (!(step.by === "human" && step.ask === "review" && step.agreeable === true))
    p.push(step.by === "human" && step.ask === "review" ? "the author did not mark this review agreeable: a person makes it" : "only a review marked agreeable can be answered by an agreement: a pick, files or a text ask a person to choose or write");
  const after = untilNextHuman(flow, step.id);
  const paid = after.filter(s => spendsService(flow, s)).map(s => s.id);
  if (paid.length) p.push(`the run goes on into ${paid.join(", ")}, which spends on a paid service, before the next person`);
  const services = new Map((flow.services ?? []).map(sv => [sv.id, sv]));
  const fresh = after.filter(s => s.service).flatMap(s => {
    const sv = services.get(s.service!);
    const approved = new Set(c.approvedData ? (c.approvedData[s.service!] ?? []) : (sv?.data ?? []));
    return (sv?.data ?? []).filter(d => !approved.has(d)).map(d => `${s.id}: ${d} to ${s.service}`);
  });
  if (fresh.length) p.push(`the run goes on into a service with data the approved flow did not list (${fresh.join(", ")})`);
  return p;
}

/** How many times an agreement answered in the window that ends now. `uses`: the times it answered (ISO dates). */
export function usedInWindow(a: Pick<Agreement, "limits">, uses: readonly string[], now: string): number {
  const end = Date.parse(now), span = WINDOW_MS[a.limits.per] ?? 0;
  return uses.filter(u => { const t = Date.parse(u); return t <= end && end - t < span; }).length;
}

export type AgreementState = { due: true; used: number } | { due: false; why: "paused" | "void" | "ended" | "over"; used: number };

/**
 * May the agreement answer now? Not while all are `paused`; `void` once the flow's approval changed (a new version, a
 * file approved again); `ended` once `until` passed; `over` when it answered `uses` times in the last `per`: the item is
 * then asked as any other, nothing waits for the window to roll.
 */
export function agreementDue(a: Pick<Agreement, "limits" | "until" | "digest">, ctx: { uses: readonly string[]; now: string; digest: string; paused?: boolean }): AgreementState {
  const used = usedInWindow(a, ctx.uses, ctx.now);
  if (ctx.paused) return { due: false, why: "paused", used };
  if (a.digest !== ctx.digest) return { due: false, why: "void", used };
  if (Date.parse(ctx.now) > Date.parse(a.until)) return { due: false, why: "ended", used };
  if (used >= a.limits.uses) return { due: false, why: "over", used };
  return { due: true, used };
}

// ---------------------------------------------------------------- the check

export const AGREEMENTS_RULES = ["agreements.schema", "agreements.agreement", "agreements.digest"] as const;
export type AgreementsRule = (typeof AGREEMENTS_RULES)[number];
export interface AgreementsProblem { rule: AgreementsRule; field: string; msg: string }
export const formatAgreementsProblem = (p: AgreementsProblem) => `${p.field || "document"}: ${p.msg} (${p.rule})`;

/** What the file is checked against on a machine: the flows of each instance as they are, with their approval digest. */
export interface AgreementsEnv {
  /** The flow of an instance and the digest of its approval now; undefined when the instance or the flow is unknown. */
  flowOf?: (space: string | undefined, chart: string, flow: string) => { flow: Flow; digest: string } | undefined;
}

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const DOC_KEYS = ["schema", "paused", "agreements"];
const KEYS = ["id", "space", "chart", "flow", "step", "answer", "limits", "until", "digest", "givenAt"];

/** Every problem of an agreements file (empty = valid). A file that has one is never used: every step is asked. */
export function agreementsProblems(doc: unknown, env: AgreementsEnv = {}): AgreementsProblem[] {
  const out: AgreementsProblem[] = [];
  const say = (rule: AgreementsRule, field: string, msg: string) => out.push({ rule, field, msg });
  if (!isObj(doc)) { say("agreements.schema", "", `a file ${AGREEMENTS_SCHEMA} is an object`); return out; }
  for (const k of Object.keys(doc)) if (!DOC_KEYS.includes(k)) say("agreements.schema", k, "unknown key");
  if (doc.schema !== AGREEMENTS_SCHEMA) say("agreements.schema", "schema", AGREEMENTS_SCHEMA);
  if (typeof doc.paused !== "boolean") say("agreements.schema", "paused", "true or false");
  if (!Array.isArray(doc.agreements)) { say("agreements.schema", "agreements", "a list of agreements"); return out; }
  const ids = new Set<string>();
  for (const [i, a] of doc.agreements.entries()) {
    const at = `agreements[${i}]`;
    if (!isObj(a)) { say("agreements.agreement", at, "an object"); continue; }
    const bad = (f: string, msg: string) => say("agreements.agreement", `${at}.${f}`, msg);
    for (const k of Object.keys(a)) if (!KEYS.includes(k)) bad(k, "unknown key");
    if (typeof a.id !== "string" || !AGREEMENT_ID.test(a.id)) bad("id", `must match ${AGREEMENT_ID.source}`);
    else if (ids.has(a.id)) bad("id", `${a.id} is listed twice`);
    else ids.add(a.id);
    if (a.space !== undefined && !isSpaceId(a.space)) bad("space", "a space id");
    if (typeof a.chart !== "string" || !CHART_ID.test(a.chart)) bad("chart", "a chart id");
    if (typeof a.flow !== "string" || !FLOW_ID.test(a.flow)) bad("flow", "a flow id");
    if (typeof a.step !== "string" || !STEP_ID.test(a.step)) bad("step", "a step id");
    if (a.answer !== "yes") bad("answer", "yes: an agreement never answers anything else");
    const l = a.limits;
    if (!isObj(l) || Object.keys(l).some(k => k !== "uses" && k !== "per") || !Number.isInteger(l.uses) || (l.uses as number) < 1 || (l.uses as number) > MAX_AGREEMENT_USES || !(AGREEMENT_WINDOWS as readonly unknown[]).includes(l.per))
      bad("limits", `{ uses: 1 to ${MAX_AGREEMENT_USES}, per: ${AGREEMENT_WINDOWS.join(", ")} }`);
    if (!isDate(a.givenAt)) bad("givenAt", "an ISO date");
    if (!isDate(a.until)) bad("until", "an ISO date");
    else if (isDate(a.givenAt)) {
      const span = Date.parse(a.until) - Date.parse(a.givenAt);
      if (span <= 0) bad("until", "after givenAt");
      else if (span > MAX_AGREEMENT_DAYS * 86_400_000) bad("until", `${MAX_AGREEMENT_DAYS} days after givenAt at most`);
    }
    if (typeof a.digest !== "string" || !APPROVAL_DIGEST.test(a.digest)) bad("digest", "the sha256 of the flow's approval, 64 hex characters");
    if (!env.flowOf || typeof a.chart !== "string" || typeof a.flow !== "string" || typeof a.step !== "string") continue;
    const now = env.flowOf(a.space as string | undefined, a.chart, a.flow);
    if (!now) { bad("flow", `no flow ${a.flow} of the instance ${instanceId(typeof a.space === "string" ? a.space : MACHINE_SCOPE, a.chart)} on this machine`); continue; }
    const step = now.flow.steps?.find(s => s?.id === a.step);
    if (!step) { bad("step", `no step ${a.step} in the flow ${a.flow}`); continue; }
    if (!(step.by === "human" && step.ask === "review" && step.agreeable === true)) bad("step", `${a.step} is not a review marked agreeable`);
    if (typeof a.digest === "string" && APPROVAL_DIGEST.test(a.digest) && a.digest !== now.digest) say("agreements.digest", `${at}.digest`, "the flow changed since the agreement was given: it is void");
  }
  return out;
}

/** The problems of an agreements file, as `alta lint` and the server say them: "<field>: <message> (<rule>)". */
export const checkAgreements = (doc: unknown, env: AgreementsEnv = {}): string[] => agreementsProblems(doc, env).map(formatAgreementsProblem);

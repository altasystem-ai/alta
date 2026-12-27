// The sign-in flow: an account or a device connected in the way its kind needs, ending on a proof (never on "I am
// done"). It sits over the run flow: one run store (plan → agreement → run → proof) does the work, and this machine
// reads each of its states, adds what a sign-in has of its own, and sends the run store its events. Ported from the
// live panel of the game's first quest card and the table of core/runs/signin.ts.
//
//   kind (`flow`)  what waits                      what the page sends
//   link-code      a link, then a code to paste    the code, as a secret field (POST /api/runs/input)
//   page-code      the provider's page, then its code   the same; the page is known before the run
//   device-code    a short code typed elsewhere    nothing
//   email-link     a link in an e-mail             nothing
//   secret         a key                           the key, with the agreement (POST /api/runs/run)
//   tool-browser   the tool's own Terminal window  nothing (a local Mac with a screen only)
//
// Transition table (on top of the run flow's, which it follows):
//
//   any               + run (RunS)       → the state read from the run, below
//   going             + switch (flow)    → same, next = flow [run stop]; once the run stopped, as below
//   not going         + switch (flow)    → same kind's table: the run is given the new flow (values) and planned again,
//                                          or blocked when this host cannot (FLOW_NEEDS)
//   going             + tick (now)       → waiting [tick in ≤ 60 s]; once the tool's minutes pass: expired [run stop]
//   waiting (code)    + code (field)     → same, sending [input]
//   sending           + code-answer      → same; refused: problem "refused" (the field was emptied by the client)
//   expired | failed | cancelled + again → planning [run retry] (the run still stopping: once it has stopped)
//
//   run → sign-in:  idle/declined → idle · planning/stale → planning · planned/already → ready · agreeing → starting
//                   blocked/missing/off → blocked · unavailable → unavailable · plan-error/refused → failed
//                   running/waiting/stopping → by the live phase: starting, waiting (link | code | device | email |
//                   tool), checking · proving/lost → proving · done → done · failed/cancelled → expired when the
//                   time ran out, else failed/cancelled
//
// No state, event or effect holds a code or a key: the field itself travels to the client, which takes its value.
import type { SigninLive } from "../../../../core/runs/card";
import { FLOW_NEEDS, LINK_FLOWS, SIGNIN_FLOWS, isAllowedLink, signinTool, signinWay, type SigninFlow } from "../../../../core/runs/signin";
import type { Host } from "../../../../core/platform/platform";
import type { AltaClient, Target } from "../client";
import { patch, run as start, type Machine, type Perform, type Store } from "../machine";
import { createRunStore, type RunE, type RunS, type RunStoreOptions } from "./run";

export { SIGNIN_FLOWS };
export type { SigninFlow };
export const SIGNIN_STATES = ["idle", "planning", "ready", "starting", "waiting", "checking", "proving", "done", "failed", "expired", "cancelled", "blocked", "unavailable"] as const;
export type SigninState = (typeof SIGNIN_STATES)[number];
export const SIGNIN_WAITS = ["link", "code", "device", "email", "tool"] as const;
export type SigninWait = (typeof SIGNIN_WAITS)[number];
/** Why a sign-in cannot start: no screen here for the tool's window, the tool missing, another sign-in first, the card's own reason. */
export const SIGNIN_BLOCKS = ["screen", "missing", "first", "card", "off"] as const;
export type SigninBlock = (typeof SIGNIN_BLOCKS)[number];

export interface SigninS {
  state: SigninState;
  wait?: SigninWait;
  block?: SigninBlock;
  /** The run flow's state, as last read. */
  run: RunS;
  tool: string;
  flow: SigninFlow;
  /** The kinds this host can offer for this tool, the default first. */
  kinds: SigninFlow[];
  /** Minutes before the link or the code expires (the tool's table). */
  minutes: number;
  startedAt?: number;
  now?: number;
  expired: boolean;
  /** A pasted code that was not taken: `refused` (the server said no), or the program's own key (`incomplete`…). */
  problem?: string;
  sending: boolean;
  /** Another sign-in must come first (the page says so). */
  first: boolean;
  /** The hosts the page gave (see `hostsArg`). */
  hosts?: string[];
  /** Whether this host can run the tool's own window (a local Mac with a screen). */
  screen: boolean;
  /** A kind asked for while the run went: taken once the run has stopped. */
  next?: SigninFlow;
  /** Asked for again while the run was still stopping: started once it has stopped. */
  again?: boolean;
}

export type SigninE =
  | { type: "run"; s: RunS }
  | { type: "switch"; flow: SigninFlow }
  | { type: "tick"; now: number }
  | { type: "code"; field: object }
  | { type: "code-answer"; accepted: boolean }
  | { type: "again" };

export type SigninX =
  | { type: "run"; e: RunE }
  | { type: "input"; id: string; field: object }
  | { type: "tick"; afterMs: number };

export interface SigninInput {
  tool: string;
  flow?: SigninFlow;
  run: RunS;
  host?: Host;
  /** The kinds the page offers (else every kind of the tool this host can run). */
  kinds?: SigninFlow[];
  first?: boolean;
  /** The hosts the page allows the link to point at (a part of the tool's), for the kinds that show a link. */
  hosts?: string[];
}

/**
 * The `hosts` argument of a kind: only a kind that shows a link takes one, the page's hosts that this kind's link may
 * point at, else all of this kind's own. A kind with no link (a key, the tool's window) takes none: the server refuses it.
 */
export function hostsArg(tool: string, flow: SigninFlow, given?: readonly string[]): string | undefined {
  if (!LINK_FLOWS.includes(flow)) return undefined;
  const own = signinWay(tool, flow)?.hosts ?? [];
  const kept = (given ?? []).filter(h => own.includes(h));
  const list = kept.length ? kept : own;
  return list.length ? list.join(",") : undefined;
}

const GOING = ["running", "waiting", "stopping"] as const;
const going = (r: RunS) => (GOING as readonly string[]).includes(r.state);
/** Whether a host has what a kind needs (no host known: a local Mac is assumed). */
export function hostCan(flow: SigninFlow, host: Host | undefined): boolean {
  const needs = FLOW_NEEDS[flow] ?? [];
  if (!needs.length || !host) return true;
  return host.mode === "local" && needs.every(n => host.has.includes(n));
}
/** The kinds of a tool, in the table's order with link kinds first, that this host can offer. */
export function kindsOf(tool: string, host?: Host, offered?: SigninFlow[]): SigninFlow[] {
  const t = signinTool(tool);
  const all = (["link-code", "page-code", "device-code", "email-link", "secret", "tool-browser"] as SigninFlow[]).filter(f => t?.ways[f]);
  const list = offered?.length ? offered.filter(f => all.includes(f)) : all;
  return list.filter(f => hostCan(f, host));
}
export const minutesOf = (tool: string, flow: SigninFlow) => signinWay(tool, flow)?.minutes ?? 15;

/** What waits, from the live phase of the run and the kind. */
function waitOf(flow: SigninFlow, live: SigninLive | undefined): SigninWait | "starting" | "checking" {
  const p = live?.phase;
  if (p === "starting" || p === "checking") return p;
  if (p === "link") return "link";
  if (p === "code") return "code";
  if (p === "device") return "device";
  if (p === "email") return "email";
  // No live panel: the tool's own window, or a key being checked.
  if (flow === "tool-browser") return "tool";
  if (flow === "secret") return "checking";
  return "starting";
}

/** The sign-in's state, read from the run's and its own. */
export function derive(s: SigninS): Pick<SigninS, "state" | "wait" | "block"> {
  const r = s.run;
  if (!s.screen && s.flow === "tool-browser") return { state: "blocked", block: "screen" };
  if (s.first) return { state: "blocked", block: "first" };
  switch (r.state) {
    case "idle": case "declined": return { state: "idle" };
    case "planning": case "stale": return { state: "planning" };
    case "planned": case "already": return { state: "ready" };
    case "agreeing": return { state: "starting" };
    case "blocked": return { state: "blocked", block: "card" };
    case "missing": return { state: "blocked", block: "missing" };
    case "unavailable": return { state: "unavailable" };
    // Turned off by the owner of this server: blocked, never "this version cannot".
    case "off": return { state: "blocked", block: "off" };
    case "plan-error": case "refused": return { state: "failed" };
    case "running": case "waiting": case "stopping": {
      if (s.expired) return { state: "expired" };
      const w = waitOf(s.flow, r.run?.live);
      if (w === "starting") return { state: "starting" };
      if (w === "checking") return { state: "checking" };
      return { state: "waiting", wait: w };
    }
    case "proving": case "lost": {
      // The tool's own window: waited on while its program runs; stopped with no proof, the sign-in did not end.
      if (r.state === "proving" && r.wait === "window") return { state: "waiting", wait: "tool" };
      if (r.state === "proving" && r.proof === "late" && r.run?.result?.window) return { state: "failed" };
      return { state: "proving" };
    }
    case "done": case "undoing": return { state: "done" };
    case "undone": return { state: "idle" };
    case "failed": return { state: s.expired || /expired/i.test(r.run?.log?.at(-1)?.msg ?? "") ? "expired" : "failed" };
    case "cancelled": return { state: s.expired ? "expired" : "cancelled" };
  }
  return { state: "idle" };
}

const settle = (s: SigninS): SigninS => {
  const d = derive(s);
  return d.state === s.state && d.wait === s.wait && d.block === s.block ? s : { ...s, ...d, wait: d.wait, block: d.block };
};

/** Minutes left before the link or the code expires (rounded up), when a sign-in waits. */
export function minutesLeft(s: SigninS): number | undefined {
  if (s.startedAt === undefined || s.now === undefined || s.state !== "waiting") return undefined;
  return Math.max(0, Math.ceil((s.startedAt + s.minutes * 60_000 - s.now) / 60_000));
}

export const signinMachine: Machine<SigninS, SigninE, SigninX, SigninInput> = {
  states: SIGNIN_STATES,
  initial(i) {
    const kinds = kindsOf(i.tool, i.host, i.kinds);
    const flow = i.flow ?? kinds[0] ?? "link-code";
    const s: SigninS = {
      state: "idle", run: i.run, tool: i.tool, flow, kinds: kinds.includes(flow) ? kinds : [flow, ...kinds],
      minutes: minutesOf(i.tool, flow), expired: false, sending: false, first: !!i.first, screen: hostCan("tool-browser", i.host),
      ...(i.hosts?.length ? { hosts: [...i.hosts] } : {}),
    };
    return settle(s);
  },
  reduce(s, e) {
    switch (e.type) {
      case "run": {
        const was = s.run;
        let next = patch(s, { run: e.s });
        const fx: SigninX[] = [];
        // A run that starts: the clock starts with it (the first tick reads the time).
        if (going(e.s) && !going(was)) { next = patch(next, { startedAt: undefined, now: undefined }); fx.push({ type: "tick", afterMs: 0 }); }
        // The program says a pasted code was not taken (its own words, as a key).
        const lp = e.s.run?.live?.problem;
        if (lp && lp !== was.run?.live?.problem) next = patch(next, { problem: lp });
        // The program moved on (checking): a problem said before is over.
        if (e.s.run?.live?.phase === "checking" && next.problem) next = patch(next, { problem: undefined });
        if (e.s.state === "planning" && was.state !== "planning") next = patch(next, { expired: false, problem: undefined, sending: false, startedAt: undefined, now: undefined });
        // The run stopped for another kind: that kind now.
        if (next.next && !going(e.s) && e.s.state !== "agreeing") {
          const flow = next.next;
          const r = signinMachine.reduce(settle(patch(next, { next: undefined, expired: false })), { type: "switch", flow });
          return { s: r.s, fx: [...fx, ...(r.fx ?? [])] };
        }
        // Asked for again while it stopped: again now, unless it was signed in meanwhile.
        if (next.again && !going(e.s)) {
          const r = signinMachine.reduce(settle(patch(next, { again: undefined })), { type: "again" });
          return { s: r.s, fx: [...fx, ...(r.fx ?? [])] };
        }
        return { s: settle(next), fx };
      }
      case "switch": {
        if (e.flow === s.flow || !s.kinds.includes(e.flow) || s.run.state === "agreeing") return { s };
        // While the run goes: it is stopped first, then the kind changes ("Use the tool's own login instead").
        if (going(s.run)) return s.next === e.flow ? { s } : { s: patch(s, { next: e.flow }), fx: [{ type: "run", e: { type: "stop" } }] };
        const next = settle(patch(s, { flow: e.flow, minutes: minutesOf(s.tool, e.flow), expired: false, problem: undefined }));
        if (e.flow === "tool-browser" && !s.screen) return { s: next };
        // The run is given the new kind and planned again (its card names the flow).
        const fx: SigninX[] = [{ type: "run", e: { type: "values", values: { flow: e.flow, hosts: hostsArg(s.tool, e.flow, s.hosts) } } }];
        if (["idle", "declined", "unavailable", "off", "plan-error", "refused", "planned", "already", "blocked", "stale", "missing", "failed", "cancelled", "undone"].includes(s.run.state)) {
          fx.push({ type: "run", e: ["failed", "cancelled", "undone"].includes(s.run.state) ? { type: "retry" } : { type: "plan" } });
        }
        return { s: next, fx };
      }
      case "tick": {
        if (!going(s.run)) return { s };
        const startedAt = s.startedAt ?? e.now;
        const end = startedAt + s.minutes * 60_000;
        if (e.now >= end && !s.expired) {
          return { s: settle(patch(s, { startedAt, now: e.now, expired: true })), fx: [{ type: "run", e: { type: "stop" } }] };
        }
        return { s: patch(s, { startedAt, now: e.now }), fx: [{ type: "tick", afterMs: Math.max(1000, Math.min(60_000, end - e.now)) }] };
      }
      case "code": {
        const id = s.run.run?.id;
        if (s.state !== "waiting" || (s.wait !== "code" && s.wait !== "link") || !id || s.sending) return { s };
        return { s: patch(s, { sending: true, problem: undefined }), fx: [{ type: "input", id, field: e.field }] };
      }
      case "code-answer":
        if (!s.sending) return { s };
        return { s: patch(s, { sending: false, problem: e.accepted ? undefined : "refused" }) };
      case "again":
        if (!["expired", "failed", "cancelled"].includes(s.state)) return { s };
        // The run of the link that expired is still stopping: a retry now would be lost.
        if (going(s.run)) return { s: patch(s, { again: true }) };
        return {
          s: patch(s, { expired: false, problem: undefined, sending: false, startedAt: undefined, now: undefined }),
          fx: [{ type: "run", e: ["plan-error", "refused"].includes(s.run.state) ? { type: "plan" } : { type: "retry" } }],
        };
    }
    return { s };
  },
};

/** The link a waiting sign-in may show: only one `isAllowedLink` accepts, for the card's hosts and the tool's paths. */
export function shownLink(s: SigninS): { url: string; host: string } | undefined {
  const live = s.run.run?.live;
  if (!live?.url) return undefined;
  const way = signinWay(s.tool, s.flow);
  const hosts = (s.run.plan?.card.signin?.hosts ?? way?.hosts ?? []).filter(h => way?.hosts?.includes(h));
  if (!isAllowedLink(live.url, hosts, way?.paths ?? [])) return undefined;
  return { url: live.url, host: new URL(live.url).hostname };
}
/** A device code spelled for a screen reader, one character at a time: "A B C D - 1 2 3 4". */
export const spell = (code: string): string => code.split("").join(" ");

// ------------------------------------------------------------------------------------------ the stores

export interface SigninStoreOptions extends Omit<RunStoreOptions, "target"> {
  client: AltaClient;
  tool: string;
  flow?: SigninFlow;
  /** The hosts the link may point at (a part of the tool's). */
  hosts?: string[];
  /** The step that holds the sign-in; else `signin.cli` is named directly with tool, flow and hosts. */
  target?: Target;
  host?: Host;
  kinds?: SigninFlow[];
  first?: boolean;
  now?: () => number;
}
export interface SigninStores { signin: Store<SigninS, SigninE>; run: Store<RunS, RunE>; stop(): void }

/** A sign-in over a run store: the run does the work, the sign-in reads it and adds its clock and its code. */
export function createSigninStore(o: SigninStoreOptions): SigninStores {
  const kinds = kindsOf(o.tool, o.host, o.kinds);
  const flow = o.flow ?? kinds[0] ?? "link-code";
  const first = hostsArg(o.tool, flow, o.hosts);
  const target: Target = o.target ?? { executor: "signin.cli", args: { tool: o.tool, flow, ...(first ? { hosts: first } : {}) } };
  const blocked = (flow === "tool-browser" && !hostCan(flow, o.host)) || !!o.first;
  const run = createRunStore({ ...o, target, auto: o.auto && !blocked });
  const set = o.setTimeout ?? ((fn, ms) => globalThis.setTimeout(fn, ms));
  const clear = o.clearTimeout ?? (h => globalThis.clearTimeout(h as ReturnType<typeof setTimeout>));
  const now = o.now ?? (() => Date.now());
  const perform: Perform<SigninE, SigninX> = (fx, ctx) => {
    switch (fx.type) {
      case "run": run.send(fx.e); return;
      case "input":
        o.client.sendInput(fx.id, { codeFrom: fx.field }).then(r => ctx.send({ type: "code-answer", accepted: r?.accepted !== false }), () => ctx.send({ type: "code-answer", accepted: false }));
        return;
      case "tick": {
        if (fx.afterMs <= 0) { ctx.send({ type: "tick", now: now() }); return; }
        const h = set(() => { if (!ctx.stopped) ctx.send({ type: "tick", now: now() }); }, fx.afterMs);
        ctx.onStop(() => clear(h));
      }
    }
  };
  const signin = start(signinMachine, { tool: o.tool, flow, run: run.get(), host: o.host, kinds: o.kinds, first: o.first, hosts: o.hosts }, perform);
  const off = run.subscribe(s => signin.send({ type: "run", s }));
  return { signin, run, stop() { off(); signin.stop(); run.stop(); } };
}

// The panel on demand: the right-side panel is closed while the guide talks, opens only when the step in front needs
// the person (an agreement, a choice, something to type or open, a failure), closes once its run goes (a chip keeps
// the progress in sight) and, when the step is proven, shows the seal for a moment, then closes and the guide goes on.
// Pure: the element gives each step's need as an event, and runs the timers the effects ask for.
//
//   need (step, n)   agree | choose | input | failed → open (brief view); a plan being read is `agree` already
//                    running → closed, unless the person opened it (the chip keeps the progress in sight)
//                    done    → sealing [seal timer]; a need of another step that comes meanwhile waits for the end
//                    none    → closed
//   sealed (id)      sealing → closed; a waiting need that asks the person → open again [after a short gap]
//   close            the person closed it: closed (a seal ends at once); it opens again for the next need
//   open (view?)     the person opened it (the chip, "All steps"): open
//   view (v)         brief ⇄ chain (every step, where the size control is)
//
// A wait never goes without visible progress: while a run goes and the panel is closed, the element draws the chip.
import { patch, type Machine } from "../machine";
import { activity, runNow, type RunS } from "./run";
import type { SigninS } from "./signin";
import type { PlanCard } from "../../../../core/runs/card";
import { phaseParts } from "../../../../core/runs/card";

export const PANEL_STATES = ["closed", "open", "sealing"] as const;
export type PanelState = (typeof PANEL_STATES)[number];
export const PANEL_NEEDS = ["none", "agree", "choose", "input", "failed", "running", "done"] as const;
export type PanelNeed = (typeof PANEL_NEEDS)[number];
export const PANEL_VIEWS = ["brief", "chain"] as const;
export type PanelView = (typeof PANEL_VIEWS)[number];
/** The needs that ask the person something: the panel opens for them. */
export const ASKS: readonly PanelNeed[] = ["agree", "choose", "input", "failed"];
/** How long the seal stays (reading time, not motion: the same with movement off), and the gap before the next ask. */
export const PANEL = { sealMs: 2500, gapMs: 400 } as const;

export interface PanelS {
  state: PanelState;
  need: PanelNeed;
  /** The step the need is about. */
  step?: string;
  view: PanelView;
  /** The person opened it (the chip, "All steps"): a run going does not close it. */
  byPerson: boolean;
  /** A need of another step that came while the seal was shown. */
  pending?: { step: string; need: PanelNeed };
  /** The seal (and the gap) in progress: a timer of an older seal is ignored. */
  seal: number;
  sealMs: number;
}
export type PanelE =
  | { type: "need"; step: string; need: PanelNeed }
  | { type: "sealed"; id: number }
  | { type: "reopen"; id: number }
  | { type: "close" }
  | { type: "open"; view?: PanelView }
  | { type: "view"; view: PanelView };
export type PanelX = { type: "seal"; id: number; ms: number } | { type: "reopen"; id: number; ms: number };

const asks = (n: PanelNeed) => ASKS.includes(n);

/** The state a need puts the panel in, outside a seal. */
function apply(s: PanelS, step: string, need: PanelNeed): { s: PanelS; fx?: PanelX[] } {
  if (need === "done") {
    const seal = s.seal + 1;
    const next = patch(s, { state: "sealing", step, need, view: "brief", byPerson: false, pending: undefined, seal });
    return { s: next, fx: s.sealMs > 0 ? [{ type: "seal", id: seal, ms: s.sealMs }] : [] };
  }
  if (asks(need)) return { s: patch(s, { state: "open", step, need, view: s.view === "chain" && s.byPerson ? "chain" : "brief", byPerson: false }) };
  // The same step planned again (its form changed while the person types): the panel that asked stays open.
  if (need === "none" && step === s.step && s.state === "open" && asks(s.need)) return { s: patch(s, { need }) };
  if (need === "running") return { s: patch(s, { step, need, state: s.state === "open" && s.byPerson ? "open" : "closed" }) };
  return { s: patch(s, { step, need, state: s.state === "open" && s.byPerson ? "open" : "closed" }) };
}

export const panelMachine: Machine<PanelS, PanelE, PanelX, { sealMs?: number }> = {
  states: PANEL_STATES,
  initial: i => ({ state: "closed", need: "none", view: "brief", byPerson: false, seal: 0, sealMs: Math.max(0, i.sealMs ?? PANEL.sealMs) }),
  reduce(s, e) {
    switch (e.type) {
      case "need": {
        if (s.state === "sealing" && e.need !== "done") {
          // The seal stays; what the next step needs waits for its end.
          return e.step === s.step ? { s } : { s: patch(s, { pending: { step: e.step, need: e.need } }) };
        }
        if (e.step === s.step && e.need === s.need) return { s };
        return apply(s, e.step, e.need);
      }
      case "sealed": {
        if (s.state !== "sealing" || e.id !== s.seal) return { s };
        const p = s.pending;
        const closed = patch(s, { state: "closed", pending: undefined, ...(p ? { step: p.step, need: p.need } : { need: "none" as PanelNeed }) });
        if (p && asks(p.need)) {
          const seal = s.seal + 1;
          return { s: patch(closed, { seal }), fx: [{ type: "reopen", id: seal, ms: PANEL.gapMs }] };
        }
        return { s: closed };
      }
      case "reopen":
        if (s.state !== "closed" || e.id !== s.seal || !asks(s.need)) return { s };
        return { s: patch(s, { state: "open", view: "brief", byPerson: false }) };
      case "close":
        if (s.state === "sealing") return panelMachine.reduce(s, { type: "sealed", id: s.seal });
        if (s.state === "closed") return { s };
        return { s: patch(s, { state: "closed", view: "brief", byPerson: false, seal: s.seal + 1 }) };
      case "open":
        if (s.state === "sealing") return { s };
        if (s.state === "open" && (!e.view || e.view === s.view)) return { s };
        return { s: patch(s, { state: "open", byPerson: true, view: e.view ?? s.view }) };
      case "view":
        if (e.view === s.view && s.state === "open") return { s };
        return { s: patch(s, { view: e.view, state: s.state === "sealing" ? "sealing" : "open", byPerson: true }) };
    }
    return { s };
  },
};

// ------------------------------------------------------------------------------------------ what a step needs

/** What a step that runs (a plan card, its agreement, its run, its proof) needs of the person now. */
export function runNeed(s: RunS | undefined): PanelNeed {
  switch (s?.state) {
    case undefined: case "idle": return "none";
    // Its plan is being read (seconds, for a part that looks at the whole machine): the panel opens on the card, which
    // says so, and the agreement follows in the same place. A wait never goes without visible progress.
    case "planning":
    case "planned": case "already": case "stale": case "missing": case "blocked": case "refused": case "declined": case "unavailable": case "off": case "undone": return "agree";
    case "plan-error": case "failed": case "cancelled": return "failed";
    case "done": return "done";
    // The run ended; its proof is read. Late, or not readable here: the person is asked (Check again).
    case "proving": case "lost": return s.proof === "late" || s.proof === "unverifiable" ? "input" : "running";
    default: return "running";
  }
}
/** What a sign-in needs of the person now. */
export function signinNeed(s: SigninS | undefined): PanelNeed {
  switch (s?.state) {
    case undefined: case "idle": return "none";
    case "waiting": return "input";
    case "starting": case "checking": case "proving": return "running";
    case "done": return "done";
    case "failed": case "expired": case "cancelled": return "failed";
    default: return "agree";
  }
}

// ------------------------------------------------------------------------------------------ a run, briefly

export const SUB_STEP_STATES = ["done", "running", "todo"] as const;
export type SubStepState = (typeof SUB_STEP_STATES)[number];
export interface SubStep { name: string; state: SubStepState }

/**
 * The parts of a run (its card's `phases`, core/runs/card.ts), each done, running or to do, from the phase its
 * progress names: those before it done, the rest to do; all done once the run `ended` well. Empty without phases.
 */
export function subSteps(card: PlanCard | undefined, progress: { phase?: string } | undefined, lang = "en", ended = false): SubStep[] {
  return phaseParts(card, progress, lang, ended).map(p => ({ name: p.name, state: p.state }));
}

/** Minutes left, from the time the run has been going and its percentage; undefined while too early to say. */
export function minutesLeftOf(elapsedMs: number, percent: number | undefined): number | undefined {
  if (typeof percent !== "number" || percent < 3 || percent >= 100 || elapsedMs < 4000) return undefined;
  return Math.max(0, Math.round(((elapsedMs * (100 - percent)) / percent) / 60000));
}

// ------------------------------------------------------------------------------------------ the terminal

/**
 * A line of a run's output as the terminal view shows it: secrets the page could recognise are masked (the server
 * already scrubs what was typed in the page; this is a second net for what a program prints: keys, tokens, a
 * password after `password=`, a code in a link's query), then its emphasis: ok, fail, warn, a command, or plain.
 */
export const TERMINAL_MARKS = ["ok", "fail", "warn", "cmd", "plain"] as const;
export type TerminalMark = (typeof TERMINAL_MARKS)[number];
const SECRETS: RegExp[] = [
  /\b(sk|pk|rk)-[A-Za-z0-9_-]{12,}/g,                                 // API keys (sk-…, sk-ant-…)
  /\b(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})/g,     // GitHub tokens
  /\bxox[abposr]-[A-Za-z0-9-]{10,}/g,                                 // Slack tokens
  /\bAIza[0-9A-Za-z_-]{30,}/g,                                        // Google keys
  /\b\d{6,}:[A-Za-z0-9_-]{30,}/g,                                     // a Telegram bot token
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}/g,  // a JWT
];
const AFTER = /\b(password|passwd|pwd|token|secret|api[_-]?key|authorization|bearer)(\s*[:=]\s*|\s+)((?:Bearer|Basic|Token)\s+)?("[^"]*"|'[^']*'|\S+)/gi;
const QUERY = /([?&](?:code|token|access_token|refresh_token|key|secret|password|state)=)[^&\s#]+/gi;
export function maskLine(text: string): string {
  let out = String(text);
  for (const re of SECRETS) out = out.replace(re, "•••");
  out = out.replace(AFTER, (_m, k: string, sep: string, scheme?: string) => `${k}${sep}${scheme ?? ""}•••`);
  out = out.replace(QUERY, "$1•••");
  return out;
}
/** The emphasis of a line: what it says, not its colour (the stylesheet colours it from the tokens). */
export function terminalMark(text: string): TerminalMark {
  const t = text.trim();
  if (/^(\$|>|%)\s/.test(t)) return "cmd";
  if (/^(FAIL|ERROR|Error:|error:|fatal:|✗|×)|\b(failed|could not|cannot|not found|denied|refused)\b/i.test(t) && !/^(OK|✓)/.test(t)) return "fail";
  if (/^(WARN|Warning:|warning:|⚠)/i.test(t)) return "warn";
  if (/^(OK|✓|✔|==> .*done|Done\b|Installed\b|Success)/i.test(t)) return "ok";
  return "plain";
}
/** The pieces of a line: plain text and links (only http and https, drawn as text the person can select). */
export function terminalPieces(text: string): { text: string; link?: boolean }[] {
  const out: { text: string; link?: boolean }[] = [];
  let last = 0;
  for (const m of text.matchAll(/https?:\/\/[^\s"'<>]+/g)) {
    if (m.index! > last) out.push({ text: text.slice(last, m.index) });
    out.push({ text: m[0], link: true });
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}

// ------------------------------------------------------------------------------------------ a run at a glance

/**
 * What the chip and the brief progress say of a run going: its percentage, the minutes left, its parts (the card's
 * phases), the one going now, and its line: the title of the phase going (the run's one state, `runNow`), else the
 * last line of its log in words (English only, `activity`). `ended`: the run is over (its proof is being read, or passed): no longer working.
 */
export interface RunGlance { percent?: number; minutes?: number; parts: SubStep[]; now?: string; line: string; ended: boolean }
export function runGlance(s: RunS | undefined, elapsedMs: number, lang = "en"): RunGlance {
  const ended = s?.state === "proving" || s?.state === "done";
  const now = runNow(s, lang);
  const percent = ended ? 100 : now.percent;
  const parts = subSteps(s?.plan?.card, s?.run?.progress, lang, ended);
  if (ended) return { percent, minutes: undefined, parts, line: "", ended };
  return { percent, minutes: minutesLeftOf(elapsedMs, percent), parts, now: now.title, line: now.title ?? activity(s?.run, lang), ended };
}

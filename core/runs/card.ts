// The plan card an executor's `plan` returns (POST /api/runs/plan → `card`), as the page reads it, and the words of a
// run's report lines. The server's executors (server/exec/*.mjs) build the card; a renderer (<alta-plan-card>, an app's own
// panel) draws it the same way for every executor. Nothing here runs anything.
//
// What the owner sees first: the title, the short list of what gets installed or changed (`items`: a name and a few
// words each), and two chips (`duration`, `size`). The long `body`, the exact `command`, `writes` and the undo are
// folded under "Details". An executor without `items` falls back to its `writes`. What the run leaves as it is
// (`kept`) is listed the same way, under its own heading. An executor that reports progress has `phases`: its
// milestones in order, which the run's progress names (`RunProgress`) and the page shows as the run's parts.

import type { Input } from "../steps/step";

/** A text of a card: one string (English, or a name the same in every language), or `{ en, fr }`. */
export type CardText = string | { en: string; fr?: string; [lang: string]: string | undefined };

/** One thing the run installs or changes, in the owner's words: "Postgres" / "where the memory lives". */
export interface CardItem {
  /** What the run knows it by, when a page lets the owner choose among the items (`channel.topics`: an agent). */
  id?: string;
  /** What it is: a program, a setting, a folder (one to four words). */
  name: CardText;
  /** Why, in two to five words. */
  what?: CardText;
  /** Already there: the run only checks it (shown ticked). */
  done?: boolean;
}

/**
 * One thing a person does in the service itself before the run can go (create a group, add the bot): something no program
 * may do for them. The executor's plan reads whether it is done; planning again reads it again.
 */
export interface CardTodo {
  /** A word of the executor's own (`a-z`, `0-9`, `-`), unique in the list. */
  id: string;
  /** Seen done by the executor's own reading of the service, never declared by the person. */
  done: boolean;
  /** What to do, as an instruction addressed to nobody ("Create a group in Telegram"). */
  title: CardText;
  /** Where to tap, in one or two short sentences. */
  text?: CardText;
  /**
   * The service says nothing of this one alone: it is seen done with the next one (a group is known once the bot is in
   * it). The page lets the person go on to the next one by themselves.
   */
  unseen?: boolean;
  /** The service opened at the right place: an `https:` address, or a chat app's own `tg:` one. */
  link?: { url: string; label: CardText };
}

/**
 * One milestone of a run, in order (the card's `phases`, from the executor table: core/runs/executors.ts). `weight`
 * is its share of the whole run relative to the others (default 1): the percentage of the run is counted from it.
 */
export interface CardPhase {
  /** A word of the executor's own (`a-z`, `0-9`, `-`), unique in the list: what the run's progress names. */
  id: string;
  /** What happens in this milestone, in a few words, in every language ("Postgres and the brain"). */
  title: CardText;
  /** Its share of the run, relative to the others (a positive number; default 1). */
  weight?: number;
}

/**
 * Where a run is (the run view's `progress`, server/runs/engine.mjs): the phase going now (an id of the card's
 * `phases`) and the percentage of the WHOLE run (0 to 100, never going back), counted by the server from the phases'
 * weights and the share of the current phase the executor reported. `at`: when it last moved.
 */
export interface RunProgress { phase: string; percent: number; at?: string }

export interface PlanCard {
  /** What happens, in one line (the card's head). */
  title?: CardText;
  /** The same in English, for the logs (never shown before `title`). */
  summary?: string;
  /** What happens, in a few sentences: folded under "Details" when `items` says it. */
  body?: CardText;
  /** The short list of what is installed or changed (at most 12 shown). */
  items?: CardItem[];
  /** What the run leaves as it is, the same way as `items`, under a "kept" heading (at most 12 shown). */
  kept?: CardItem[];
  /**
   * What a person does in the service first, in order. While one is not done the card is `blocked` with it, so that no
   * run waits for a person; a page shows the first one not done, and plans again to see it done.
   */
  todo?: CardTodo[];
  /**
   * The run's milestones, in order (set by the server from the executor table, never by an executor's plan): the
   * run's progress names one of them, and the page shows them as the run's parts.
   */
  phases?: CardPhase[];
  /** How long it takes, roughly ("5 to 20 min"): a chip. */
  duration?: CardText;
  /** What it downloads, roughly ("about 1 GB"): a chip. */
  size?: CardText;
  /** The exact command (under "Details"). */
  command?: string;
  /** What it writes on the machine, one line each (under "Details"; the list when there are no `items`). */
  writes?: CardText[];
  /** One short line the person must know before agreeing (macOS asks for the password in its own window): shown
   *  under the action, outside "Details". */
  notice?: CardText;
  /** The verb on the button that agrees, one to three words ("Start clean"); else the executor's kind says it
   *  (Install, Sign in…). A step's own `cta` comes first. */
  cta?: CardText;
  /** The one sentence a brief card says under the step's title; else the items still to install, or the title.
   *  A step's own `lead` comes first. */
  lead?: CardText;
  /** It cannot run now, and why. */
  blocked?: CardText;
  /**
   * With `blocked`: a person does it somewhere else first (adding a bot to a server), on this page of the service. The
   * caller plans again to see it done: no run waits for a person.
   */
  waits?: { url: string; label: CardText };
  /** With `blocked`: an argument to pick first, and the values found (the servers the bot is on). */
  choices?: { arg: string; options: { value: string; label: string }[] };
  /** The place it acts on (the server of a chat service), and its page. */
  on?: { name: string; url?: string };
  /** With `blocked`: a pairing code comes first (`channel.pair-approve`): nobody is paired on the channel. */
  pairs?: true;
  /**
   * It can never run as asked, and why (an alert channel for a provider that has no alert form): the step is
   * `Unsupported` (alta-chart §14), not a failure; the engine refuses its run (409 `unsupported`).
   */
  unsupported?: CardText;
  /**
   * The run of this executor still going (its id), set by the engine: the page follows that run instead of the card
   * (docs/standards/runs-routes-checks.md, plan card).
   */
  following?: string;
  /** It is already done: the run only checks. */
  already?: CardText | boolean;
  undo?: { how: "auto" | "command" | "archive" | "none"; command?: string; text?: CardText };
  /** The optional arguments this machine needs typed (a first account's address): a page shows those fields only. */
  fill?: string[];
  /** Those fields themselves, for a page that plays the action with no step (a sign-in from System's lists). */
  asks?: Input[];
  missing?: { pkg?: string; workflow?: string; executor?: string; args?: Record<string, string>; text?: CardText };
  capture?: { kind: "audio"; required?: boolean; maxSeconds?: number };
  /** The words to read aloud while it records; in both languages when any will do (the page says them in its own). */
  read?: CardText | null;
  /** The ways it can run, the first being the default: "page" (here), "terminal" (a Terminal window on this Mac). */
  ways?: string[];
  /** The command a Terminal window would run (the other way), under "Details". */
  terminalCommand?: string;
  /** A sign-in (signin.cli): the tool, its flow, its names and the hosts its link may point at. */
  signin?: { tool: string; flow: string; label: CardText; product: string; hosts: string[]; secret?: "password" };
}

/**
 * What a sign-in run going shows the owner (the run view's `live`, server/exec/signin-cli.mjs): its phase, the link
 * (already checked by the server against the step's hosts), a device code to type on the provider's page, and the
 * key of a problem with a pasted code. A QR code to scan with a phone (`qr`, phase `qr`: a PNG data URL, as a channel's
 * link gives it, channel.connect WhatsApp), replaced each time it is renewed.
 */
export interface SigninLive {
  flow: string;
  phase: "starting" | "link" | "code" | "checking" | "device" | "email" | "qr";
  label?: CardText; product?: string;
  url?: string; host?: string; code?: string; problem?: string; qr?: string;
}

/** A card's text in a language (English when that language is not written). */
export function cardText(x: CardText | undefined | null, lang: string): string {
  if (x == null) return "";
  if (typeof x === "string") return x;
  return x[lang] ?? x.en ?? "";
}

/** What the card lists first: its `items`, else one item per line of `writes`. */
export function cardItems(card: PlanCard): CardItem[] {
  if (Array.isArray(card.items) && card.items.length) return card.items.slice(0, 12);
  return (card.writes ?? []).slice(0, 12).map(w => ({ name: w }));
}

/** What the run leaves as it is (at most 12). */
export function cardKept(card: PlanCard): CardItem[] {
  return Array.isArray(card.kept) ? card.kept.slice(0, 12) : [];
}

const weightOf = (p: CardPhase) => (typeof p.weight === "number" && Number.isFinite(p.weight) && p.weight > 0 ? p.weight : 1);

/**
 * The percentage of the whole run when `phase` is going and `within` percent of it is done (0 to 100): the weights
 * of the phases before it, plus that share of its own, over the weights of all. An unknown phase gives null.
 */
export function phasePercent(phases: readonly CardPhase[], phase: string, within = 0): number | null {
  const i = phases.findIndex(p => p.id === phase);
  if (i < 0) return null;
  const total = phases.reduce((n, p) => n + weightOf(p), 0);
  const before = phases.slice(0, i).reduce((n, p) => n + weightOf(p), 0);
  const share = Math.max(0, Math.min(100, Number.isFinite(within) ? within : 0)) / 100;
  return Math.max(0, Math.min(100, Math.round(((before + share * weightOf(phases[i])) / total) * 100)));
}

/** The state of one phase of a run: done, going now, or still to do. */
export type PhaseState = "done" | "running" | "todo";
/** One phase of a run as the page shows it: its title in the reader's language and its state. */
export interface PhasePart { id: string; name: string; state: PhaseState }

/**
 * The parts of a run, from its card's `phases` and its progress: the phases before the one going are done, the one
 * going is running, the rest to do; all done once the run `ended` well. Before any progress, nothing is going yet
 * (all to do). Without phases, none.
 */
export function phaseParts(card: PlanCard | undefined | null, progress: { phase?: string } | undefined | null, lang = "en", ended = false): PhasePart[] {
  const phases = Array.isArray(card?.phases) ? card!.phases : [];
  const at = progress?.phase ? phases.findIndex(p => p.id === progress.phase) : -1;
  return phases.map((p, i) => ({ id: p.id, name: cardText(p.title, lang), state: ended || i < at ? "done" : i === at ? "running" : "todo" }));
}

/** The phase going now (its id and title in the reader's language), or null before any progress or for an unknown id. */
export function phaseNow(card: PlanCard | undefined | null, progress: { phase?: string } | undefined | null, lang = "en"): { id: string; title: string } | null {
  const p = progress?.phase ? card?.phases?.find(x => x.id === progress.phase) : undefined;
  return p ? { id: p.id, title: cardText(p.title, lang) } : null;
}

/** The status of a report line: done, a warning, failed, or a plain line. */
export type LineMark = "ok" | "warn" | "fail" | "todo" | "note";

/** One line of a run's report, in words: its mark and its text without the engine's code ("OK  R10 x  the model answers"). */
export interface ReportLine { mark: LineMark; text: string }

const KINDS: Record<string, LineMark> = { OK: "ok", DIFF: "todo", WARN: "warn", FAIL: "fail", NOTE: "note", SKIP: "note", NEED: "warn" };

/**
 * A report line of the Alta install engine (`<KIND> <where> <text>`, where = a sub-step id and a short name, padded
 * with spaces) or of Homebrew (`==> …`, `Error: …`), in words: the code prefix stripped, the first letter up. Any
 * other line is kept as it is.
 */
export function reportLine(raw: string): ReportLine {
  // Colours of a terminal (ANSI escapes) are dropped first: "\x1b[31m  FAIL\x1b[0m Only 17 GB free…".
  const line = String(raw ?? "").replace(/\x1b\[[0-9;]*[A-Za-z]/g, "").replace(/\s+$/, "");
  const m = line.match(/^\s*(OK|DIFF|WARN|FAIL|NOTE|SKIP|NEED)\s+([A-Z]?[0-9]{1,2}|[WX])\b(.*)$/);
  if (m) {
    let rest = m[3];
    // The where's short name ends at the padding (two spaces or more); without padding only the id is dropped.
    const pad = rest.match(/^ [^\s]+(?: [^\s]+)?\s{2,}(.*)$/);
    rest = pad ? pad[1] : rest.trim();
    return { mark: KINDS[m[1]], text: up(rest.trim() || line.trim()) };
  }
  // A kind without a sub-step (the base installer's own lines: "FAIL Only 17 GB free on the disk, …").
  const bare = line.match(/^\s*(OK|DIFF|WARN|FAIL|NOTE|SKIP|NEED)\s+(.*)$/);
  if (bare) return { mark: KINDS[bare[1]], text: up(bare[2].trim()) };
  const brew = line.match(/^\s*==>\s+(.*)$/);
  if (brew) return { mark: "note", text: up(brew[1]) };
  const err = line.match(/^\s*(Error|Warning):\s*(.*)$/);
  if (err) return { mark: err[1] === "Error" ? "fail" : "warn", text: up(err[2]) };
  return { mark: "note", text: up(line.trim()) };
}

/** A finished run as the page reads it: its result and its log. */
export interface RunReport {
  result?: { error?: string; fails?: { text?: string }[]; steps?: { kind?: string; text?: string }[] } | null;
  log?: { msg: string }[];
}

/**
 * What stopped a run, in its own words (English, as the program gave it): the Alta install engine's FAIL lines
 * (`result.fails`, else its FAIL report lines: `engine` true, running the same command again would stop the same way),
 * else the FAIL lines of the run's log and of its error (the base installer's "FAIL Only 17 GB free…"), colours and
 * codes stripped, each once.
 */
export function failReasons(run: RunReport | null | undefined): { reasons: string[]; engine: boolean } {
  const res = run?.result ?? {};
  const eng = res.fails?.length ? res.fails : (res.steps ?? []).filter(s => s.kind === "FAIL");
  if (eng.length) return { reasons: uniq(eng.map(s => up(String(s.text ?? "").trim()))), engine: true };
  const lines = [...(run?.log ?? []).map(l => l.msg), ...String(res.error ?? "").split("\n")];
  return { reasons: uniq(lines.map(reportLine).filter(l => l.mark === "fail").map(l => l.text)), engine: false };
}

const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))];

/** A program's line as the owner reads it: capitalised, without a rule reference of the engine's ("(R-038 point 5)"). */
const up = (s: string) => { s = s.replace(/\s*\(R-\d{3}[^)]*\)/g, ""); return s ? s[0].toUpperCase() + s.slice(1) : s; };

/**
 * A known reason a program gives (in English), as the key of a sentence the page says in the owner's language
 * (`run.why.<key>` in content/copy/<lang>/runs.json) and its values. The raw words stay under "Details". Unknown
 * words give null: the page says them as they are in English, or a plain sentence in another language.
 */
export interface Reason { key: string; vars?: Record<string, string> }
const REASONS: [RegExp, (m: RegExpMatchArray) => Reason][] = [
  // A sign-in with a tool's own command line (server/exec/signin-cli.mjs says these in its own words).
  [/sign-in code was refused/i, () => ({ key: "signinCode" })],
  [/sign-in link expired/i, () => ({ key: "signinExpired" })],
  [/host this step does not allow/i, () => ({ key: "signinHost" })],
  [/refused the token/i, () => ({ key: "signinToken" })],
  [/gave no link Alta can show|ended before the sign-in was done/i, () => ({ key: "signinEnded" })],
  // The Alta install engine refuses a short name kept for Alta System's own install (O1 owner).
  [/slug '[^']*' is reserved for Alta System|is reserved for Alta System's own install/i, () => ({ key: "reservedName" })],
  [/(\d+(?:[.,]\d+)?)\s*GB free[^,]*,\s*(\d+(?:[.,]\d+)?)\s*GB needed/i, m => ({ key: "disk", vars: { free: m[1], need: m[2] } })],
  [/no space left|disk (?:is )?full|not enough (?:disk )?space/i, () => ({ key: "diskFull" })],
  // Ollama itself not answering (its server is down); never a line that only names it (a log file, a download).
  [/ollama[^\n]*(?:does not answer|did not answer|doesn't answer|not running|not responding)|(?:could not|couldn't|cannot|can't) (?:connect|reach)[^\n]*ollama/i, () => ({ key: "ollama" })],
  [/could not resolve|cannot download|can't download|network is unreachable|connection (?:refused|reset|timed out)|timed out|offline|ENOTFOUND|ECONNREFUSED|ETIMEDOUT/i, () => ({ key: "network" })],
  [/incorrect password|wrong password|sudo: .*password|password is required|askpass/i, () => ({ key: "password" })],
  [/permission denied|operation not permitted|not permitted|EACCES|EPERM/i, () => ({ key: "permission" })],
  [/never (?:replaced|rewritten)|points? elsewhere|differs from this install|already exists|already taken/i, () => ({ key: "conflict" })],
  [/command not found|not installed|no such file or directory|is missing|not found/i, () => ({ key: "missing" })],
];
export function knownReason(text: string): Reason | null {
  for (const [rx, fn] of REASONS) { const m = String(text ?? "").match(rx); if (m) return fn(m); }
  return null;
}

/**
 * What a run is doing, read from a line of its log while it runs: only a fallback, for a run that has not named a
 * phase of its card yet (`RunProgress`; the phase's title is what the page says first). A line of a run still going is
 * never said as a reason it stopped (knownReason is for failures only). The key of a phrase in the owner's language
 * (`run.doing.<key>`, `run.doing.<key>.pct` when the program gave its own percentage), and that percentage. Unknown
 * lines give null.
 *   model     the local model downloading: the engine's "downloading qwen3:4b in the background", "waiting for … to
 *             finish downloading", "downloading the local model qwen3:4b: 45%", or `ollama pull`'s own lines
 *   download  anything else downloading ("==> Downloading …", "Pulling …")
 */
export interface Activity { key: string; pct?: number }
const ACTIVITIES: [RegExp, string][] = [
  [/downloading the local model|(?:downloading|pulling) \S+ in the background|waiting for \S+ to finish downloading|ollama pull|^pulling (?:manifest|[0-9a-f]{6,})/i, "model"],
  [/^(?:downloading|pulling|fetching)\b/i, "download"],
];
export function knownActivity(text: string): Activity | null {
  const line = String(text ?? "");
  for (const [rx, key] of ACTIVITIES) {
    if (!rx.test(line)) continue;
    const p = line.match(/(\d{1,3})\s?%/);
    return p ? { key, pct: Math.min(100, Number(p[1])) } : { key };
  }
  return null;
}

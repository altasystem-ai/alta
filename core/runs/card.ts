// The plan card an executor's `plan` returns (POST /api/runs/plan → `card`), as the page reads it, and the words of a
// run's report lines. The server's executors (server/exec/*.mjs) build the card; the quest panel (client/quests/rail.ts,
// <alta-plan-card>) draws it the same way for every executor. Nothing here runs anything.
//
// What the player sees first: the title, the short list of what gets installed or changed (`items`: a name and a few
// words each), and two chips (`duration`, `size`). The long `body`, the exact `command`, `writes` and the undo are
// folded under "Details". An executor without `items` falls back to its `writes`.

/** A text of a card: one string (English, or a name the same in every language), or `{ en, fr }`. */
export type CardText = string | { en: string; fr?: string; [lang: string]: string | undefined };

/** One thing the run installs or changes, in the player's words: "Postgres" / "where the memory lives". */
export interface CardItem {
  /** What it is: a program, a setting, a folder (one to four words). */
  name: CardText;
  /** Why, in two to five words. */
  what?: CardText;
  /** Already there: the run only checks it (shown ticked). */
  done?: boolean;
}

export interface PlanCard {
  /** What happens, in one line (the card's head). */
  title?: CardText;
  /** The same in English, for the logs (never shown before `title`). */
  summary?: string;
  /** What happens, in a few sentences: folded under "Details" when `items` says it. */
  body?: CardText;
  /** The short list of what is installed or changed (at most 12 shown). */
  items?: CardItem[];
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
   *  (Install, Sign in…). A quest step's own `cta` comes first. */
  cta?: CardText;
  /** The one sentence a brief card says under the step's title; else the items still to install, or the title.
   *  A quest step's own `lead` comes first. */
  lead?: CardText;
  /** It cannot run now, and why. */
  blocked?: CardText;
  /** It is already done: the run only checks. */
  already?: CardText | boolean;
  /** The executor reports a percentage while it runs. */
  progress?: boolean;
  undo?: { how: "auto" | "command" | "archive" | "none"; command?: string; text?: CardText };
  missing?: { pkg?: string; workflow?: string; executor?: string; args?: Record<string, string>; text?: CardText };
  capture?: { kind: "audio"; required?: boolean; maxSeconds?: number };
  read?: string | null;
  /** The ways it can run, the first being the default: "page" (here), "terminal" (a Terminal window on this Mac). */
  ways?: string[];
  /** The command a Terminal window would run (the other way), under "Details". */
  terminalCommand?: string;
  /** A sign-in (signin.cli): the tool, its flow, its names and the hosts its link may point at. */
  signin?: { tool: string; flow: string; label: CardText; product: string; hosts: string[] };
}

/**
 * What a sign-in run going shows the player (the run view's `live`, server/exec/signin-cli.mjs): its phase, the link
 * (already checked by the server against the step's hosts), a device code to type on the provider's page, and the
 * key of a problem with a pasted code.
 */
export interface SigninLive {
  flow: string;
  phase: "starting" | "link" | "code" | "checking" | "device" | "email";
  label?: CardText; product?: string;
  url?: string; host?: string; code?: string; problem?: string;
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

/** A program's line as the player reads it: capitalised, without a rule reference of the engine's ("(R-038 point 5)"). */
const up = (s: string) => { s = s.replace(/\s*\(R-\d{3}[^)]*\)/g, ""); return s ? s[0].toUpperCase() + s.slice(1) : s; };

/**
 * A known reason a program gives (in English), as the key of a sentence the page says in the player's language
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
  [/gave no link the game can show|ended before the sign-in was done/i, () => ({ key: "signinEnded" })],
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
 * What a run is doing, read from a line of its log while it runs. A line of a run still going is never said as a
 * reason it stopped (knownReason is for failures only). The key of a phrase in the player's language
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

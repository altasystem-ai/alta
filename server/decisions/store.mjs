// Where the owner's queue of decisions and its companions are kept (docs/standards/alta-decisions-0.1.md), and how
// they are written: every file mode 600 in a folder 700, written to a temporary file then renamed.
//
//   ~/.local/state/alta/decisions.json                 the queue (alta.decisions/0.1), as last built
//   ~/.local/state/alta/decisions/journal.jsonl        each give, use, refusal and end of an agreement: one line, no text
//   ~/.local/state/alta/decisions/answered.jsonl       the answers given since the last build (who, how), taken by it
//   ~/.local/state/alta/decisions/notify.json          when the messages about decisions were sent: { sent: [ISO] }
//   ~/.config/alta/agreements.json                     the standing agreements (alta.agreements/0.1)
//
// The home is a parameter (default: the server's), so that a test or the command line names its own.

import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { dirname, join } from "node:path";
import { HOME } from "../lib/paths.mjs";

export const queuePath = (home = HOME) => join(home, ".local/state/alta/decisions.json");
export const decisionsHome = (home = HOME) => join(home, ".local/state/alta/decisions");
export const journalPath = (home = HOME) => join(decisionsHome(home), "journal.jsonl");
export const answeredPath = (home = HOME) => join(decisionsHome(home), "answered.jsonl");
export const sentPath = (home = HOME) => join(decisionsHome(home), "notify.json");
export const agreementsPath = (home = HOME) => join(home, ".config/alta/agreements.json");

export const readJson = (file, fallback = null) => { try { return JSON.parse(readFileSync(file, "utf8")); } catch { return fallback; } };

/** Writes a JSON file mode 600 (its folder 700), atomically. */
export function writePrivate(file, data) {
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const tmp = `${file}.${process.pid}.${randomBytes(4).toString("hex")}.tmp`;
  try {
    writeFileSync(tmp, JSON.stringify(data, null, 2) + "\n", { mode: 0o600, flag: "wx" });
    renameSync(tmp, file);
  } catch (e) { rmSync(tmp, { force: true }); throw e; }
}

/** Adds one JSON line to a file mode 600 (its folder 700). */
export function appendLine(file, entry) {
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  appendFileSync(file, JSON.stringify(entry) + "\n", { mode: 0o600 });
}

/** The lines of a JSON-lines file, the unreadable ones left out (the last `max`). */
export function readLines(file, max = 5000) {
  let text;
  try { text = readFileSync(file, "utf8"); } catch { return []; }
  const out = [];
  for (const l of text.split("\n").slice(-max - 1)) { if (!l.trim()) continue; try { out.push(JSON.parse(l)); } catch { /* a line that is not JSON is skipped */ } }
  return out;
}

// ---------------------------------------------------------------- the journal of agreements

export const JOURNAL_RESULTS = ["given", "used", "over", "void", "ended", "revoked"];
/**
 * One line of the journal: `{ at, verb: "agreement", result, agreement, space?, chart, flow, step, run?, key? }`. Never a comment, an item or a text.
 * @param {string} result
 * @param {any} a
 * @param {{ run?: string, key?: string, at?: string }} [where]
 * @param {string} [home]
 */
export function journal(result, a, { run, key, at = new Date().toISOString() } = {}, home = HOME) {
  if (!JOURNAL_RESULTS.includes(result)) throw new Error(`journal: ${result} is not a result`);
  appendLine(journalPath(home), { at, verb: "agreement", result, agreement: a.id, ...(a.space ? { space: a.space } : {}), chart: a.chart, flow: a.flow, step: a.step, ...(run ? { run } : {}), ...(key ? { key } : {}) });
}
export const journalLines = (home = HOME) => readLines(journalPath(home)).filter(l => l?.verb === "agreement");

// ---------------------------------------------------------------- the answers given since the last build

const OUTCOME_OF = { review: null, pick: "picked", files: "given", text: "given" };
/**
 * Notes who answered a person's step and how (`answered.jsonl`), for the next build to close its item with it:
 * `{ id: step:<run>:<key>, outcome, by, agreement?, picked?, at }`. Written by whatever took the answer (the flows
 * route, `alta-flow answer`, an agreement), in this process or another.
 * @param {{ run: string, key: string, ask?: string, answer?: any, by: string, agreement?: string, at?: string }} note
 * @param {string} [home]
 */
export function noteAnswer({ run, key, ask, answer, by, agreement, at = new Date().toISOString() }, home = HOME) {
  const outcome = ask === "review" ? (answer?.decision === "no" ? "no" : "yes") : OUTCOME_OF[ask];
  if (!outcome || !["owner", "cli", "agreement"].includes(by)) return;
  const picked = ask === "pick" && Array.isArray(answer?.picked) ? answer.picked.length : undefined;
  try { appendLine(answeredPath(home), { id: `step:${run}:${key}`, outcome, by, ...(agreement ? { agreement } : {}), ...(picked !== undefined ? { picked } : {}), at }); } catch { /* best effort: the answer itself is taken */ }
}

/**
 * Notes the owner's gesture on a block the queue lists (`block:<space>:<key>`, alta-decisions-0.1 §2): a confirmation
 * or a write is `confirmed`, a decline `declined`; a clear says nothing (the item goes when its source does). `event`:
 * the knowledge's event of the gesture (server/knowledge/store.mjs `onBlockChange`), or its name.
 */
export function noteBlockAnswer({ space, key, event, at = new Date().toISOString() }, home = HOME) {
  const name = typeof event === "string" ? event : event?.name;
  const outcome = name === "knowledge.block.confirmed" ? "confirmed" : name === "knowledge.block.declined" ? "declined" : null;
  if (!outcome || typeof space !== "string" || typeof key !== "string") return;
  try { appendLine(answeredPath(home), { id: `block:${space}:${key}`, outcome, by: "owner", at }); } catch { /* best effort: the gesture itself is taken */ }
}

/** Takes every answer noted (the file is renamed first: a note written meanwhile goes to a new file, never lost). */
export function takeAnswered(home = HOME) {
  const p = answeredPath(home);
  if (!existsSync(p)) return [];
  const taking = `${p}.${process.pid}.${randomBytes(3).toString("hex")}.taking`;
  try { renameSync(p, taking); } catch { return []; }
  const lines = readLines(taking);
  rmSync(taking, { force: true });
  return lines;
}
/** Gives back the notes a build did not use (their item is still open: an engine elsewhere has not taken the answer yet). */
export function keepAnswered(lines, home = HOME) {
  for (const l of lines) { try { appendLine(answeredPath(home), l); } catch { /* best effort: the next build lists the item again */ } }
}

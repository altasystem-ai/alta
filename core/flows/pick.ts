// A pick (alta-flow-0.1 §5.4): a human step that asks a person to keep some of the items an earlier step proposed. The
// step named by `items` leaves `items.json` in its folder; the person keeps some ids; the step writes `picked.json` in
// its first `writes` folder. Pure: the engine reads and writes the files, these functions say what they may hold and
// what an answer means. No disk, no clock.

import type { FlowStep } from "./flow";
import { MAX_PICK } from "./flow";
import type { Outcome } from "./run";

/** The file the step named by `items` leaves in its folder, and the one a pick writes in its first `writes` folder. */
export const ITEMS_FILE = "items.json";
export const PICKED_FILE = "picked.json";
export const ITEM_ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
export const MAX_ITEM_TITLE = 120;
export const MAX_PICK_COMMENT = 4000;

export interface PickItem { id: string; title: string; file?: string }
export interface PickAnswer { picked: string[]; comment?: string }
/** What `picked.json` holds: the items kept, in the order of `items.json`, the ids left, and the comment. */
export interface Picked { picked: PickItem[]; left: string[]; comment?: string }

/** A relative path inside the folder: no `..`, no absolute path, no dot folder (the rules of a file view, alta-flow §12). */
const isRelative = (p: unknown) => typeof p === "string" && p.length > 0 && p.length <= 240 && !p.startsWith("/") && !/^[A-Za-z]:/.test(p)
  && !p.includes("\\") && p.split("/").every(seg => seg.length > 0 && seg !== "." && seg !== ".." && !seg.startsWith("."));

/** The problems of the content of an `items.json` (empty = it can be offered). */
export function itemsProblems(doc: unknown): string[] {
  const p: string[] = [];
  if (!doc || typeof doc !== "object" || Array.isArray(doc)) return ["items.json is an object { items }"];
  for (const k of Object.keys(doc)) if (k !== "items") p.push(`${k}: unknown key`);
  const items = (doc as { items?: unknown }).items;
  if (!Array.isArray(items) || !items.length || items.length > MAX_PICK) { p.push(`items: a list of 1 to ${MAX_PICK} items`); return p; }
  const seen = new Set<string>();
  items.forEach((x, i) => {
    const at = `items[${i}]`;
    if (!x || typeof x !== "object" || Array.isArray(x)) { p.push(`${at}: an object { id, title, file? }`); return; }
    for (const k of Object.keys(x)) if (!["id", "title", "file"].includes(k)) p.push(`${at}.${k}: unknown key`);
    const it = x as Record<string, unknown>;
    if (typeof it.id !== "string" || !ITEM_ID.test(it.id)) p.push(`${at}.id: must match ${ITEM_ID.source}`);
    else if (seen.has(it.id)) p.push(`${at}.id: ${it.id} is listed twice`);
    else seen.add(it.id);
    if (typeof it.title !== "string" || !it.title.trim() || it.title.length > MAX_ITEM_TITLE || /[\u0000-\u001f\u007f]/.test(it.title))
      p.push(`${at}.title: one line, ${MAX_ITEM_TITLE} characters at most`);
    if (it.file !== undefined && !isRelative(it.file)) p.push(`${at}.file: a relative path of the folder`);
  });
  return p;
}

/** The items of an `items.json`, or null when it is not valid (the step that wrote it then fails: `itemsError`). */
export function readItems(doc: unknown): PickItem[] | null {
  if (itemsProblems(doc).length) return null;
  return (doc as { items: PickItem[] }).items.map(x => ({ id: x.id, title: x.title, ...(x.file !== undefined ? { file: x.file } : {}) }));
}

/** The error of the step instance that wrote no valid `items.json` under `name`: the owner is never asked to choose among nothing. */
export const itemsError = (instance: string, name: string) => `${instance} wrote no valid ${ITEMS_FILE} under ${name}`;

/** How many may be kept, with the defaults: min 0, max all the items. */
export function pickBounds(step: Pick<FlowStep, "pick">, count: number): { min: number; max: number } {
  return { min: step.pick?.min ?? 0, max: Math.min(step.pick?.max ?? count, count) };
}

/**
 * Why a person's answer to a pick cannot be taken (null: it can): `picked` a list of ids of the items, each once, at
 * least `min`, at most `max`. With a verdict, keeping nothing is a no, so it says what to change (a comment).
 */
export function pickProblem(step: Pick<FlowStep, "pick" | "verdict">, items: readonly PickItem[], answer: unknown): string | null {
  if (!answer || typeof answer !== "object" || Array.isArray(answer)) return "no answer";
  const a = answer as Record<string, unknown>;
  if (!Array.isArray(a.picked) || a.picked.some(x => typeof x !== "string")) return "picked: a list of the ids kept";
  if (a.comment !== undefined && typeof a.comment !== "string") return "comment: a text";
  const ids = new Set(items.map(x => x.id));
  const seen = new Set<string>();
  for (const id of a.picked as string[]) {
    if (!ids.has(id)) return `picked: ${id} is not one of the items`;
    if (seen.has(id)) return `picked: ${id} is given twice`;
    seen.add(id);
  }
  const { min, max } = pickBounds(step, items.length);
  if (seen.size < min) return `picked: at least ${min}`;
  if (seen.size > max) return `picked: at most ${max}`;
  if (step.verdict && !seen.size && !String(a.comment ?? "").trim()) return "keeping none is a no: it says what to change (comment)";
  return null;
}

/** What `picked.json` holds for a valid answer: the items kept in the order of `items.json`, the ids left, the comment. */
export function pickedOf(items: readonly PickItem[], answer: PickAnswer): Picked {
  const kept = new Set(answer.picked);
  const comment = typeof answer.comment === "string" && answer.comment.trim() ? answer.comment.slice(0, MAX_PICK_COMMENT) : undefined;
  return { picked: items.filter(x => kept.has(x.id)), left: items.filter(x => !kept.has(x.id)).map(x => x.id), ...(comment ? { comment } : {}) };
}

/**
 * The outcome of a valid answer (given to `settle`): done, with a note of how many were kept. With a verdict, keeping
 * one or more is a yes and keeping none a no, which sends the work back with the comment.
 */
export function pickOutcome(step: Pick<FlowStep, "verdict">, items: readonly PickItem[], answer: PickAnswer): Outcome & { ok: true } {
  const kept = pickedOf(items, answer);
  const note = pickNote(kept.picked.length, items.length);
  if (!step.verdict) return { ok: true, note, ...(kept.comment ? { comment: kept.comment } : {}) };
  return { ok: true, verdict: kept.picked.length ? "yes" : "no", note, ...(kept.comment ? { comment: kept.comment } : {}) };
}

/** The note a pick leaves on its step instance: "<kept> of <proposed> kept". */
export const pickNote = (kept: number, of: number) => `${kept} of ${of} kept`;
/** How many items a pick kept, read back from its note (the fact `picked` of `person.answered`); undefined for another note. */
export function keptOf(note: unknown): number | undefined {
  const m = typeof note === "string" ? /^(\d{1,2}) of \d{1,2} kept$/.exec(note) : null;
  return m ? Number(m[1]) : undefined;
}

// The choice flow: one answer among a few, as cards (ported from the game's first quest card). A choice this machine
// cannot take stays visible, greyed, with its reason in a sentence; one the machine was not measured for is never
// refused. The recommended ones come first, then file order.
import type { Host } from "../../../../core/platform/platform";
import { onHost } from "../../../../core/platform/platform";
import { missing, shortText, type Resources, type Short } from "../../../../core/platform/resources";
import type { Choice } from "../../../../core/quests/standard";
import type { Text } from "../model";

export const CHOICE_GROUP_STATES = ["idle", "picking", "picked", "locked"] as const;
export type ChoiceGroupState = (typeof CHOICE_GROUP_STATES)[number];
export const CHOICE_STATES = ["available", "recommended", "picked", "dimmed", "off"] as const;
export type ChoiceState = (typeof CHOICE_STATES)[number];
export const OFF_REASONS = ["resources", "host", "os", "hosted"] as const;
export type OffReason = (typeof OFF_REASONS)[number];
export const GATE_STATES = ["ok", "short", "unmeasured"] as const;
export type GateState = (typeof GATE_STATES)[number];

export interface ChoiceRow {
  choice: Choice;
  state: ChoiceState;
  off?: OffReason;
  /** The resource keys that are short (`memory disk`). */
  short?: string[];
  /** Why it cannot be picked here, in the owner's words. */
  why?: Text;
}

/** What a resource gate says of a choice's needs on this machine. */
export function gate(r: Resources | undefined, host: Host | undefined): { state: GateState; short: Short[]; why: Text } {
  if (!r) return { state: "ok", short: [], why: null };
  // Not measured: only the processor family (always known) can refuse.
  const short = host?.machine ? missing(r, host) : missing({ arch: r.arch }, host ?? null);
  if (!short.length && !host?.machine && (r.cpu !== undefined || r.memory !== undefined || r.disk !== undefined || r.gpu)) return { state: "unmeasured", short: [], why: null };
  return short.length ? { state: "short", short, why: shortText(short) } : { state: "ok", short: [], why: null };
}

/** The cards of a choice, in order, each with its state on this host and the current answer. */
export function choiceRows(choices: Choice[], host: Host | undefined, value: string | undefined, locked = false): ChoiceRow[] {
  const rows: ChoiceRow[] = [];
  for (const c of choices) {
    if (!onHost(c.host, host)) continue;
    let off: OffReason | undefined, why: Text | undefined, short: string[] | undefined;
    if (c.off && onHost(c.off.host, host)) { off = c.off.host.startsWith("hosted") ? "hosted" : "host"; why = c.off.why; }
    else {
      const g = gate(c.resources, host);
      if (g.state === "short") { off = "resources"; why = g.why; short = g.short.map(s => s.key); }
    }
    const picked = value === c.id;
    const state: ChoiceState = off ? "off" : picked ? "picked" : value && !picked ? "dimmed" : c.recommended ? "recommended" : "available";
    rows.push({ choice: c, state, ...(off ? { off, why, short } : {}) });
  }
  // The recommended ones that can be picked come first; then file order.
  const first = rows.filter(r => r.choice.recommended && !r.off);
  return [...first, ...rows.filter(r => !first.includes(r))];
}

/**
 * The boxes of a choice of many answers (a step with `many`, such as the step `options`): any number ticked, none
 * included. Each box keeps its state on this host (`off` greyed with its reason, never ticked); a ticked one is
 * `picked`, the others stay `available` (never dimmed: ticking one does not set the others aside). File order.
 */
export function manyRows(choices: Choice[], host: Host | undefined, picked: readonly string[]): ChoiceRow[] {
  return choiceRows(choices, host, undefined).map((r): ChoiceRow => (r.state === "off" ? r : { ...r, state: picked.includes(r.choice.id) ? "picked" : "available" }))
    .sort((a, b) => choices.indexOf(a.choice) - choices.indexOf(b.choice));
}

/** A box toggled: the ids ticked after it, in the choices' order; an `off` box or an unknown id changes nothing. */
export function toggleMany(rows: ChoiceRow[], picked: readonly string[], id: string): string[] {
  const r = rows.find(x => x.choice.id === id);
  if (!r || r.state === "off") return [...picked];
  const next = picked.includes(id) ? picked.filter(x => x !== id) : [...picked, id];
  return rows.map(x => x.choice.id).filter(x => next.includes(x));
}

/** The group's state word. */
export function groupState(value: string | undefined, o: { locked?: boolean; picking?: boolean }): ChoiceGroupState {
  if (o.locked) return "locked";
  if (o.picking) return "picking";
  return value ? "picked" : "idle";
}

/** Whether a choice can be picked: shown here, not off, the group not locked. Never "none pickable" by mistake. */
export const pickable = (rows: ChoiceRow[], id: string, locked = false) => !locked && rows.some(r => r.choice.id === id && r.state !== "off");

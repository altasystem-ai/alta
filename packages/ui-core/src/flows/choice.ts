// The choice flow: one answer among a few, as cards (ported from the game's first quest card). A choice this machine
// cannot take stays visible, greyed, with its reason in a sentence; one the machine was not measured for is never
// refused. The recommended ones come first, then file order.
import type { Host } from "../../../../core/platform/platform";
import { onHost } from "../../../../core/platform/platform";
import { missing, shortText, type Resources, type Short } from "../../../../core/platform/resources";
import type { Choice } from "../../../../core/quests/standard";
import { SOON } from "../../../../core/steps/step";
import type { Text } from "../model";

export const CHOICE_GROUP_STATES = ["idle", "picking", "picked", "locked"] as const;
export type ChoiceGroupState = (typeof CHOICE_GROUP_STATES)[number];
export const CHOICE_STATES = ["available", "recommended", "picked", "dimmed", "off"] as const;
export type ChoiceState = (typeof CHOICE_STATES)[number];
export const OFF_REASONS = ["resources", "host", "os", "hosted", "soon", "answer"] as const;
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

/** A choice as a question offers it: `ruled`, why an earlier answer rules it out (`off` of a guide, RFC 0065). */
export type OfferedChoice = Choice & { ruled?: Text };

/** The cards of a choice, in order, each with its state on this host and the current answer. */
export function choiceRows(choices: OfferedChoice[], host: Host | undefined, value: string | undefined, locked = false): ChoiceRow[] {
  const rows: ChoiceRow[] = [];
  for (const c of choices) {
    if (!onHost(c.host, host)) continue;
    let off: OffReason | undefined, why: Text | undefined, short: string[] | undefined;
    if (c.soon) { off = "soon"; why = SOON; }
    else if (c.ruled) { off = "answer"; why = c.ruled; }
    else if (c.off && onHost(c.off.host, host)) { off = !c.off.host ? "answer" : c.off.host.startsWith("hosted") ? "hosted" : "host"; why = c.off.why; }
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

/** The group's state word. */
export function groupState(value: string | undefined, o: { locked?: boolean; picking?: boolean }): ChoiceGroupState {
  if (o.locked) return "locked";
  if (o.picking) return "picking";
  return value ? "picked" : "idle";
}

/** Whether a choice can be picked: shown here, not off, the group not locked. Never "none pickable" by mistake. */
export const pickable = (rows: ChoiceRow[], id: string, locked = false) => !locked && rows.some(r => r.choice.id === id && r.state !== "off");

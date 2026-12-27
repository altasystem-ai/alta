// A chart that is a connector (alta-chart-extensions-0.2 §3c, RFC 0031 §1): `connects` says that installing it connects the
// machine to something of the owner's: a channel (where the owner writes to the agents and they answer), a
// source (mail, a calendar, a tablet, a drive: what they read, where they send files), an account (an online service
// the owner signs in to) or a part of the machine (what runs on it: a local voice, a local transcription). A connector adds no capability of its own: a catalog never lists it as a card,
// it is set up where the machine's connections are, and the charts that use it bring it (`requires.charts`). Pure.

import { CONNECTION_KINDS, DIRECTIONS, KIND_DIRECTIONS, type ConnectionKind, type Direction } from "./needs";

export { CONNECTION_KINDS, DIRECTIONS, KIND_DIRECTIONS };
export type { ConnectionKind, Direction };

/** A chart's `connects`. `directions`: what the connection is used for; required for a source, never for a channel, an account or a part of the machine. */
export interface Connects { kind: ConnectionKind; directions?: Direction[] }
export const CONNECTS_KEYS = ["$comment", "kind", "directions"] as const;
/** The kinds of chart that may be a connector: a module (it installs a program, a sign-in, a sync). */
export const CONNECTOR_KINDS = ["module"] as const;

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);

/** A chart's `connects` when it is well formed, else undefined (lint reports it). */
export function connectsOf(c: unknown): Connects | undefined {
  const x = isObj(c) ? c.connects : undefined;
  if (!isObj(x) || !(CONNECTION_KINDS as readonly unknown[]).includes(x.kind)) return undefined;
  const kind = x.kind as ConnectionKind;
  const dirs = Array.isArray(x.directions) ? x.directions.filter((d): d is Direction => (KIND_DIRECTIONS[kind] as readonly unknown[]).includes(d)) : [];
  return { kind, ...(dirs.length ? { directions: [...new Set(dirs)] } : {}) };
}
/** Is this chart a connector? */
export const isConnector = (c: unknown): boolean => connectsOf(c) !== undefined;

/** The problems of a chart's `connects` (rule `chart.connects`). */
export function connectsProblems(c: { kind?: unknown; connects?: unknown; space?: unknown }): { rule: string; field: string; msg: string }[] {
  const out: { rule: string; field: string; msg: string }[] = [];
  const say = (field: string, msg: string) => out.push({ rule: "chart.connects", field, msg });
  const x = c.connects;
  if (x === undefined) return out;
  if (!isObj(x)) { say("connects", "{ kind, directions? }"); return out; }
  for (const k of Object.keys(x)) if (!(CONNECTS_KEYS as readonly string[]).includes(k)) say(`connects.${k}`, `unknown key ${k}; this object accepts kind, directions`);
  if (typeof c.kind === "string" && !(CONNECTOR_KINDS as readonly string[]).includes(c.kind)) say("connects", `a ${c.kind} chart is not a connector: only a ${CONNECTOR_KINDS.join(" or ")} chart connects the machine to something`);
  if (isObj(c.space) && c.space.scope === "project") say("connects", "a connector is installed once per machine or per space, never per project");
  if (!(CONNECTION_KINDS as readonly unknown[]).includes(x.kind)) { say("connects.kind", `${String(x.kind)} is not a kind of connection (${CONNECTION_KINDS.join(", ")})`); return out; }
  const kind = x.kind as ConnectionKind;
  const allowed = KIND_DIRECTIONS[kind];
  if (!allowed.length) {
    if (x.directions !== undefined) say("connects.directions", `${kind === "channel" ? "a channel" : kind === "account" ? "an account" : "a part of the machine"} has no direction: leave directions out`);
    return out;
  }
  if (!Array.isArray(x.directions) || !x.directions.length) { say("connects.directions", `a ${kind} says what it is used for: 1 to ${allowed.length} of ${allowed.join(", ")}`); return out; }
  x.directions.forEach((d, i) => {
    if (!(DIRECTIONS as readonly unknown[]).includes(d)) say(`connects.directions[${i}]`, `${String(d)} is not a direction (${DIRECTIONS.join(", ")})`);
    else if (!(allowed as readonly unknown[]).includes(d)) say(`connects.directions[${i}]`, `a ${kind} is not used to ${String(d)}: ${allowed.join(" or ")}`);
  });
  if (new Set(x.directions).size !== x.directions.length) say("connects.directions", "a direction is listed twice");
  return out;
}

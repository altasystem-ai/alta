// alta.flow-engine/0.1: the manifest of an engine of flows (docs/standards/alta-flow-0.1.md §8). The engines are a
// closed list of two (RFC 0011): Inngest and the local engine; a flow never names one. The manifest says what the
// engine of a run can do, for the API and a page. Every engine moves runs with the same rules (core/flows/run.ts) and
// answers the same four commands: start, answer, cancel, status.

import { isVersion } from "../charts/semver";

export const ENGINE_SCHEMA = "alta.flow-engine/0.1";

/** What an engine of flows can do (closed). */
export const ENGINE_CAPABILITIES = [
  "durable",      // a run survives a restart of the engine's process and of the machine
  "wait.people",  // waits days for a person without holding a process
  "sleep",        // waits between two tries without holding a process
  "parallel",     // does several ready instances at once
  "cancel",       // stops a run's steps when the run is cancelled
  "dashboard",    // shows each run and step in an interface of its own
  "edit.visual",  // lets a person see and arrange the flow in an interface of its own
  "start.event",  // starts a run by itself when an event the flow names happens (`on`)
] as const;
export type EngineCapability = (typeof ENGINE_CAPABILITIES)[number];

export interface FlowEngine {
  schema: typeof ENGINE_SCHEMA;
  id: string;
  title: { en: string; fr: string };
  adapter: string;
  /** The program it needs, outside Alta (absent: none). */
  needs?: { program: string; version: string };
  capabilities: Record<EngineCapability, boolean>;
  /** Where it runs: on the owner's machine, on a server, or both. */
  hosts: ("local" | "server")[];
}

export const ENGINE_ID = /^[a-z][a-z0-9-]{1,31}$/;

/** Problems of an engine's manifest (empty = valid). */
export function checkEngine(e: unknown): string[] {
  const p: string[] = [];
  const m = e as FlowEngine;
  if (!m || typeof m !== "object") return ["not an object"];
  if (m.schema !== ENGINE_SCHEMA) p.push(`schema must be ${ENGINE_SCHEMA}`);
  if (typeof m.id !== "string" || !ENGINE_ID.test(m.id)) p.push(`id must match ${ENGINE_ID.source}`);
  if (!m.title || typeof m.title.en !== "string" || typeof m.title.fr !== "string") p.push("title needs en and fr");
  if (!isVersion(m.adapter)) p.push("adapter must be a semver version");
  if (m.needs !== undefined && (typeof m.needs?.program !== "string" || typeof m.needs?.version !== "string")) p.push("needs is { program, version }");
  const caps = m.capabilities && typeof m.capabilities === "object" ? m.capabilities : null;
  if (!caps) p.push("capabilities must be an object");
  else {
    for (const c of ENGINE_CAPABILITIES) if (typeof caps[c] !== "boolean") p.push(`capabilities.${c} must be true or false`);
    for (const k of Object.keys(caps)) if (!(ENGINE_CAPABILITIES as readonly string[]).includes(k)) p.push(`capabilities.${k}: unknown capability`);
  }
  if (!Array.isArray(m.hosts) || !m.hosts.length || m.hosts.some(h => h !== "local" && h !== "server")) p.push("hosts lists local, server");
  return p;
}

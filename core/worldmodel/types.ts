// The neutral world model: what exists on the machine, read from the system map (alta.map/1).
// No universe word lives here: an entity has a neutral kind, and each universe decides how it looks and what it is called.

export type Provenance = "measured" | "stale" | "declared" | "example" | "mock";

export type EntityState =
  | "running" | "building" | "degraded" | "incomplete" | "paused" | "dormant" | "archived"
  | "available" | "declared" | "unknown"
  | "ok" | "error" | "disabled" | "absent";

/** Neutral kinds. Every universe must give each of them a label (tests/universe-contract.test.ts). */
export const ENTITY_KINDS = [
  "core",            // the main agent at the centre (memory, the one you talk to)
  "agent",           // one of the four core agents around it
  "module",          // an installed or available capability
  "proposed",        // a module not validated yet
  "automation",      // a scheduled job that runs by itself
  "automation-orphan",
  "device",          // a physical object linked to the system
  "account",         // an online account linked to the system
  "interface",       // a way to talk to the system (voice, chat app)
  "market",          // the shared library and shop
  "peer",            // another owner's system, opaque
] as const;
export type EntityKind = (typeof ENTITY_KINDS)[number];

export const AGENT_ROLES = ["daemon", "architect", "operator", "reviewer", "guardian"] as const;
export type AgentRole = (typeof AGENT_ROLES)[number];

export const ELEMENTS: Record<AgentRole, "Earth" | "Wood" | "Fire" | "Metal" | "Water"> = {
  daemon: "Earth", architect: "Wood", operator: "Fire", reviewer: "Metal", guardian: "Water",
};

export interface Source {
  file?: string;
  key?: string;
  cmd?: string;
  probe?: string;
}

export interface Entity {
  id: string;
  kind: EntityKind;
  /** The real name on the machine (module id, automation name). Never translated by a universe. */
  name: string;
  state: EntityState;
  prov: Provenance;
  src: Source | null;
  /** Agent role for core/agent entities, or the agent an automation belongs to. */
  role?: AgentRole;
  /** Seconds between runs, for automations. */
  periodS?: number | null;
  enabled?: boolean;
  /** Lines saying what is missing or failing, straight from the map. */
  notes?: string[];
  measuredAt?: string | null;
}

export interface Balance {
  /** 0 = calm water, 1 = every control pair over its limit. Null when nothing was measured. */
  value: number | null;
  pairs: { who: string; state: string; over: boolean }[];
}

export interface WorldState {
  schema: string;
  generatedAt: string | null;
  owner: string | null;
  /** True when the state comes from a demo fixture, not this machine. */
  demo: boolean;
  entities: Entity[];
  balance: Balance;
  counts: { measured: number; declared: number; mock: number; total: number };
}

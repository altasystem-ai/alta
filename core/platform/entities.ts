// What a machine has, by kind, and the roles of its agents: the words the system map (alta.map/1), a chart's agents
// (`role`) and the `world` check name them with. Neutral: no app's own word lives here; each app that draws the map
// decides how a kind looks and what it is called (core/worldmodel/ reads these as the world model's own).

/** Neutral kinds. Every look of the map must give each of them a label (a contract test checks it). */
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

// Reads a system map (schema alta.map/1, written by alta-map) into the neutral WorldState.
// Read only. Nothing is invented: an element with no source is kept with prov "mock" and counted.

import categories from "../../content/categories.json";
import {
  AGENT_ROLES, type AgentRole, type Balance, type Entity, type EntityKind, type EntityState, type Provenance,
  type Source, type WorldState,
} from "./types";

type Json = Record<string, any>;

const CATEGORY = categories as Record<string, EntityKind>;

function prov(p: unknown): Provenance {
  return p === "measured" || p === "stale" || p === "declared" || p === "example" ? p : "mock";
}

function src(s: unknown): Source | null {
  if (!s || typeof s !== "object") return null;
  const o = s as Json, out: Source = {};
  for (const k of ["file", "key", "cmd", "probe"] as const) if (typeof o[k] === "string") out[k] = o[k];
  return Object.keys(out).length ? out : null;
}

/** The map names the main agent "main"; the game calls its role "daemon". */
export function roleOf(agent: unknown): AgentRole | undefined {
  if (agent === "main" || agent === "daemon") return "daemon";
  return (AGENT_ROLES as readonly string[]).includes(String(agent)) ? (agent as AgentRole) : undefined;
}

function automationState(a: Json): EntityState {
  if (a.enabled === false) return "disabled";
  if (a.state === "error" || a.state === "failing" || a.state === "overdue") return "error";
  return a.state === "ok" ? "ok" : "unknown";
}

function balance(control: Json | undefined): Balance {
  const pairs = Array.isArray(control?.pairs) ? control!.pairs : [];
  const measured = pairs.filter((p: Json) => p.state !== "unmeasured");
  const rows = pairs.map((p: Json) => ({
    who: String(p.who ?? ""), state: String(p.state ?? "unmeasured"),
    over: !!(p.pressure?.over || p.stagnation?.over),
  }));
  const over = rows.filter((r: { state: string; over: boolean }) => r.state !== "unmeasured" && r.over).length;
  return { value: measured.length ? over / measured.length : null, pairs: rows };
}

/**
 * `extra`: entities that come from another real source than the map (the store's catalog, lot S1): each keeps its own
 * provenance; one with the id of a map entity is left out (the map wins).
 */
export function normalize(map: Json, opts: { demo?: boolean; extra?: Entity[] } = {}): WorldState {
  if (!map || typeof map !== "object") throw new Error("system map: not an object");
  if (map.schema !== "alta.map/1") throw new Error(`system map: unsupported schema ${String(map.schema)}`);
  const entities: Entity[] = [];
  const automations: Json[] = Array.isArray(map.automations) ? map.automations : [];

  // The main agent: the map's `daemon` row (its workspace folder, measured; its name; written by alta-map), and its own
  // automations. A map without that row (older alta-map) reads it from the automations only.
  const mine = automations.filter(a => roleOf(a.agent) === "daemon");
  const d = map.daemon && typeof map.daemon === "object" ? map.daemon as Json : null;
  const dws = d?.workspace as Json | undefined;
  const dProv = d ? prov(d.prov) : "mock";
  const fromAutos = mine.length > 0;
  entities.push({
    id: "agent:daemon", kind: "core", role: "daemon",
    name: typeof d?.name === "string" && d.name.trim() ? d.name.trim() : "daemon",
    state: fromAutos ? (mine.some(a => automationState(a) === "error") ? "degraded" : "running")
      : dws ? (dws.present === true ? "running" : dProv === "mock" ? "unknown" : "incomplete") : "unknown",
    prov: fromAutos ? "measured" : dProv,
    src: fromAutos ? { cmd: "openclaw automations list", key: "agent main" } : src(d?.src),
    notes: d && dws && dws.present !== true && dProv !== "mock" ? [`workspace missing: ${dws.path ?? "?"}`] : [],
    measuredAt: mine[0]?.measured_at ?? d?.measured_at ?? null,
  });

  for (const a of (Array.isArray(map.core_agents) ? map.core_agents : []) as Json[]) {
    const role = roleOf(a.id);
    if (!role || role === "daemon") continue;
    const ws = a.workspace as Json | undefined;
    const present = ws?.present === true;
    entities.push({
      id: `agent:${role}`, kind: "agent", role, name: String(a.id),
      state: ws ? (present ? "running" : "incomplete") : "declared",
      prov: ws?.measured_at ? "measured" : prov(a.prov),
      src: src(a.src) ?? src(a.definition),
      notes: present ? [] : ws ? [`workspace missing: ${ws.path ?? "?"}`] : [],
      measuredAt: ws?.measured_at ?? null,
    });
  }
  // A core agent the map does not list stays on the map, marked as having no source.
  for (const role of AGENT_ROLES) {
    if (role !== "daemon" && !entities.some(e => e.role === role && e.kind === "agent"))
      entities.push({ id: `agent:${role}`, kind: "agent", role, name: role, state: "unknown", prov: "mock", src: null });
  }

  const catalogue = new Map<string, Json>();
  for (const c of (Array.isArray(map.catalogue) ? map.catalogue : []) as Json[]) catalogue.set(String(c.id), c);
  const seen = new Set<string>();
  for (const i of (Array.isArray(map.installs) ? map.installs : []) as Json[]) {
    const id = String(i.module);
    const cat = catalogue.get(id);
    if (cat?.kind === "agent" || seen.has(id)) continue;
    seen.add(id);
    const state = (String(i.state ?? "unknown") as EntityState);
    const missing = Array.isArray(i.missing) ? i.missing.map((m: Json) => String(m.how ?? m.name ?? m)) : [];
    const detail = i.check?.detail ? [`check: ${i.check.detail}`] : [];
    entities.push({
      id: `module:${id}`, kind: state === "building" ? "proposed" : CATEGORY[id] ?? "module", name: id,
      state, prov: prov(i.prov), src: src(i.src), notes: [...missing, ...detail],
      measuredAt: i.check?.measured_at ?? null,
    });
  }
  for (const [id, c] of catalogue) {
    if (c.kind === "agent" || seen.has(id)) continue;
    entities.push({ id: `module:${id}`, kind: CATEGORY[id] ?? "module", name: id, state: "available", prov: prov(c.prov), src: src(c.src) });
  }

  for (const a of automations) {
    entities.push({
      id: `automation:${a.id}`, kind: a.orphan ? "automation-orphan" : "automation", name: String(a.name ?? a.id),
      state: automationState(a), prov: prov(a.prov), src: src(a.src), role: roleOf(a.agent),
      periodS: typeof a.period_s === "number" ? a.period_s : null, enabled: a.enabled !== false,
      measuredAt: a.measured_at ?? null,
    });
  }

  for (const p of (Array.isArray(map.peers) ? map.peers : []) as Json[]) {
    entities.push({ id: `peer:${p.slug ?? p.name}`, kind: "peer", name: String(p.name ?? p.slug), state: "declared", prov: "declared", src: src(p.src) });
  }

  // Nothing is invented here: the shop entity comes from the real catalog, through `extra` (lot S1).
  const ids = new Set(entities.map(e => e.id));
  for (const e of opts.extra ?? []) if (!ids.has(e.id)) { ids.add(e.id); entities.push(e); }

  const counts = { measured: 0, declared: 0, mock: 0, total: entities.length };
  for (const e of entities) {
    if (e.prov === "measured" || e.prov === "stale") counts.measured++;
    else if (e.prov === "mock") counts.mock++;
    else counts.declared++;
  }
  const owner = Array.isArray(map.owners) && map.owners[0] ? String(map.owners[0].slug ?? "") || null : null;
  return {
    schema: map.schema, generatedAt: map.generated_at ?? null, owner, demo: !!opts.demo,
    entities, balance: balance(map.control), counts,
  };
}

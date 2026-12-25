// What an installed chart owns on a machine (docs/standards/alta-chart-0.1.md, "One owner per object"): the agents it
// declares, its automations (by key), the flows it ships (by id), the MCP servers it connects (by their name in the
// runtime, the shared Alta server left out) and, for a chart with no agent whose plugins go to the main agent (§10b),
// the skills it gives it: the main agent itself is nobody's. Two installed charts never own the same object: an install that would is refused before anything
// is recorded, naming the owner and how to rename; a removal never undoes an object another installed chart also
// declares. With spaces (RFC 0020 §5) "installed" means "in the same set of runtime names" (`nameSet`). Services have their own registry (alta-chart §9, `services`). Pure: the caller reads the releases.

import { CHART_FLOW, type Chart, type ChartPart } from "./chart";
import { ALTA_SERVER, mcpName, mcpOf, type McpServer } from "./mcp";
import { DEFAULT_SPACE } from "../spaces/space-id";

/** The machine scope's word (RFC 0020 §1), as core/spaces/spaces.ts names it. */
const MACHINE_SCOPE = "machine";

export const OWNED_KINDS = ["agent", "automation", "flow", "mcp", "skill"] as const;
export type OwnedKind = (typeof OWNED_KINDS)[number];
/** One object a chart owns: its kind and its id (an agent id, an automation key, a flow id, an MCP server's name, a skill of the main agent). */
export interface Owned { kind: OwnedKind; id: string }
/** An object a chart would own that another installed chart owns already. */
export interface OwnerConflict extends Owned { owner: string; /** The plugin of the chart that brings the object (§10b): its author names it, not the chart. */ plugin?: string }

/**
 * The set of runtime names an instance's objects are in (RFC 0020 §5): the machine scope and `default` share one set
 * (bare names, ""), every other space is a set of its own. "One owner per object" holds within one set.
 */
export const nameSet = (scope: string): string => (scope === MACHINE_SCOPE || scope === DEFAULT_SPACE ? "" : scope);
/** Whether two instances' objects can collide: their scopes are in one set of runtime names. */
export const sameNameSet = (a: string, b: string): boolean => nameSet(a) === nameSet(b);

/** `<kind>:<id>`, the key of an owned object (the plan's `keep`). */
export const ownedKey = (o: Owned) => `${o.kind}:${o.id}`;

/** Is this agent the machine's main agent, given a chart's plugins (`withPlugins`)? No chart's own agent says `on`. */
const onMain = (a: unknown): boolean => (a as { on?: unknown } | null)?.on === "main";

/** The objects a chart owns once installed. */
export function ownedBy(c: Pick<Chart, "agents" | "automations" | "flows" | "mcp">): Owned[] {
  const out = new Map<string, Owned>();
  const add = (kind: OwnedKind, id: unknown) => { if (typeof id === "string" && id && id !== "main") out.set(`${kind}:${id}`, { kind, id }); };
  for (const a of Array.isArray(c.agents) ? c.agents : []) {
    if (onMain(a)) for (const k of a.skills ?? []) add("skill", k);
    else add("agent", a?.id);
  }
  for (const a of Array.isArray(c.automations) ? c.automations : []) add("automation", a?.key);
  for (const f of Array.isArray(c.flows) ? c.flows : []) add("flow", typeof f === "string" ? CHART_FLOW.exec(f)?.[1] : undefined);
  for (const [id, s] of Object.entries(mcpOf(c))) { const name = mcpName(id, s as McpServer); if (name !== ALTA_SERVER) add("mcp", name); }
  return [...out.values()];
}

/** The object a part's undo would put away (agent.create, automation.enable, flow.add, mcp.add), or undefined. */
export function ownedByPart(p: Pick<ChartPart, "do" | "args">, args: Record<string, unknown> = p.args ?? {}, c?: Pick<Chart, "mcp">): Owned | undefined {
  if (p.do === "agent.create" && typeof args.agent === "string") return { kind: "agent", id: args.agent };
  if ((p.do === "automation.enable" || p.do === "automation.disable") && typeof args.key === "string") return { kind: "automation", id: args.key };
  if (p.do === "flow.add" && typeof args.flow === "string") return { kind: "flow", id: args.flow };
  if (p.do === "mcp.add" && typeof args.server === "string") {
    const s = c ? (mcpOf(c)[args.server] as McpServer | undefined) : undefined;
    return { kind: "mcp", id: s ? mcpName(args.server, s) : args.server };
  }
  return undefined;
}

/**
 * The objects `c` would own that one of `others` (installed charts, never `c` itself) owns already, in the order of
 * `others`: the first chart that declares an object is its owner.
 */
export function ownerConflicts(c: Pick<Chart, "id" | "agents" | "automations" | "flows" | "mcp" | "skills">, others: readonly Pick<Chart, "id" | "agents" | "automations" | "flows" | "mcp">[]): OwnerConflict[] {
  const mine = spaceShared(c);
  return heldBy(c, others).filter(x => !(x.kind === "mcp" && mine.has(x.id) && x.shared)).map(({ shared: _s, ...x }) => {
    const plugin = x.kind === "mcp" ? Object.entries(mcpOf(c)).find(([id, s]) => mcpName(id, s as McpServer) === x.id)?.[1]?.plugin
      : x.kind === "skill" ? (c.skills ?? []).flatMap(k => ("slug" in k && k.slug === x.id && k.plugin ? [k.plugin] : []))[0] : undefined;
    return { ...x, ...(plugin ? { plugin } : {}) };
  });
}

/** The servers a chart declares with `share: "space"` (RFC 0020 §9), by their runtime name. */
const spaceShared = (c: Pick<Chart, "mcp">): Set<string> =>
  new Set(Object.entries(mcpOf(c)).filter(([, s]) => (s as McpServer)?.share === "space").map(([id, s]) => mcpName(id, s as McpServer)));

/** Every object of `c` one of `others` declares too, with whether that one shares it with the space (`share: "space"`). */
function heldBy(c: Pick<Chart, "id" | "agents" | "automations" | "flows" | "mcp">, others: readonly Pick<Chart, "id" | "agents" | "automations" | "flows" | "mcp">[]): (OwnerConflict & { shared: boolean })[] {
  const held = new Map<string, { owner: string; shared: boolean }>();
  for (const o of others) if (o.id !== c.id) {
    const shared = spaceShared(o);
    for (const x of ownedBy(o)) if (!held.has(ownedKey(x))) held.set(ownedKey(x), { owner: o.id, shared: x.kind === "mcp" && shared.has(x.id) });
  }
  return ownedBy(c).flatMap(x => { const h = held.get(ownedKey(x)); return h ? [{ ...x, ...h }] : []; });
}

/**
 * `<kind>:<id>` → the other installed chart that declares it too: what a removal of `c` leaves in place. A server two
 * instances of a space declare with `share: "space"` is one server of the space (RFC 0020 §9): never a conflict, kept
 * while one of them is installed.
 */
export function sharedWith(c: Pick<Chart, "id" | "agents" | "automations" | "flows" | "mcp" | "space">, others: readonly Pick<Chart, "id" | "agents" | "automations" | "flows" | "mcp" | "space">[]): Record<string, string> {
  const keep: Record<string, string> = Object.fromEntries(heldBy(c, others).map(x => [ownedKey(x), x.owner]));
  // A server of the space `c` declares that another instance only uses (`space.uses`) stays too (RFC 0020 §9).
  for (const [id, s] of Object.entries(mcpOf(c))) {
    if ((s as McpServer)?.share !== "space") continue;
    const key = ownedKey({ kind: "mcp", id: mcpName(id, s as McpServer) });
    const user = keep[key] ? undefined : others.find(o => o.id !== c.id && usesOf(o).includes(id));
    if (user) keep[key] = user.id;
  }
  return keep;
}

/** The shared servers of the space a chart uses (`space.uses: ["mcp:<server>"]`), by their id. */
const usesOf = (c: Pick<Chart, "space">): string[] => {
  const sp = c.space as { uses?: unknown } | undefined;
  return Array.isArray(sp?.uses) ? sp.uses.flatMap(u => { const m = typeof u === "string" ? /^mcp:([a-z][a-z0-9-]{0,27})$/.exec(u) : null; return m ? [m[1]] : []; }) : [];
};

/**
 * The shared servers `c` uses that no other instance of its space (`others`) declares with `share: "space"` or uses:
 * `c` is the last, so its removal takes them away (RFC 0020 §9, "taken away with the last instance that declares or
 * uses it"). Normally empty: a server's declarer is removed last, as long as an instance uses it it keeps it.
 */
export function usedLast(c: Pick<Chart, "id" | "space">, others: readonly Pick<Chart, "id" | "mcp" | "space">[]): string[] {
  return usesOf(c).filter(id => !others.some(o => o.id !== c.id && (usesOf(o).includes(id) || (mcpOf(o)[id] as McpServer | undefined)?.share === "space")));
}

/**
 * The servers `c` declares with `share: "space"` that one of `others` (the instances of its space installed before it)
 * declares the same way: registered once per space, by the first; `c`'s own step only proves it is there.
 */
export function sharedHeld(c: Pick<Chart, "id" | "agents" | "automations" | "flows" | "mcp">, others: readonly Pick<Chart, "id" | "agents" | "automations" | "flows" | "mcp">[]): string[] {
  const mine = spaceShared(c);
  return [...new Set(heldBy(c, others).filter(x => x.kind === "mcp" && x.shared && mine.has(x.id)).map(x => x.id))];
}

/** What to change in the chart `id` so that it owns its own object, in one line. */
export function renameHint(x: Owned): string {
  if (x.kind === "agent") return `rename the agent: its folder agents/${x.id}/ and its "id" in "agents" (and the parts and proofs that name ${x.id})`;
  if (x.kind === "automation") return `change the automation's "key" in "automations" (and the parts and proofs that name ${x.id})`;
  if (x.kind === "flow") return `rename the flow: its folder flows/${x.id}/, the "id" of its flow.json and its line in "flows" (and the parts and proofs that name ${x.id})`;
  if (x.kind === "skill") return `rename the skill ${x.id}`;
  return `rename the MCP server ${x.id} in "mcp" (and the tools that name it)`;
}

const WORD: Record<OwnedKind, string> = { agent: "the agent", automation: "the automation", flow: "the flow", mcp: "the MCP server", skill: "the main agent's skill" };

/** The refusal of an install whose chart would own objects another installed chart owns: one sentence per object. */
export function conflictDetail(id: string, conflicts: readonly OwnerConflict[]): string {
  return conflicts.map(x => x.plugin
    ? `${WORD[x.kind]} ${x.id}, which the plugin ${x.plugin} of ${id} brings, is owned by the chart ${x.owner}, installed here; a chart never shares it: remove ${x.owner} first, then install ${id} again`
    : `${WORD[x.kind]} ${x.id} is owned by the chart ${x.owner}, installed here; a chart never shares it: in ${id}, ${renameHint(x)}, then install again`).join("\n");
}

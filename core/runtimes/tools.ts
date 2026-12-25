// The Alta tools (alta-runtime §6): one closed vocabulary of tools for every runtime. An agent's
// `permissions.tools.allow` and `deny` name these; each adapter's manifest says which of its own units give each one
// (`tools.map`), and `translateTools` turns the chart's lists into the units the runtime switches on and off. The
// validator's floor, network, agent-to-agent and peer lists come from this table, never from a manifest. Pure.
//
// runtimes/lib/tools.mjs is the same table and the same function in plain JavaScript, for the adapters (a test keeps
// the two in step).

/** One Alta tool and its columns in §6. */
export interface AltaTool {
  id: string;
  /** A community chart never allows it (alta-chart §8). */
  floor?: true;
  /** It reaches the network where the agent chooses. */
  net?: true;
  /** It reaches another agent (`multi-agent`). */
  multi?: true;
  /** It reaches an agent of another chart of the same space, through the engine (a thread, RFC 0023): no `multi-agent`. */
  peer?: true;
  /** It acts only on the agent itself: only an inner tool may be in a manifest's `always`. */
  inner?: true;
}

const BOARD_VERBS = ["list", "read", "create", "comment", "move", "block", "claim", "complete", "dispatch"] as const;

/** The Alta tools, in the order of §6 (MCP tools, `mcp.<server>.<tool>`, are not listed: see `isAltaTool`). */
export const TOOLS: readonly AltaTool[] = [
  { id: "fs.read" }, { id: "fs.write" }, { id: "fs.edit" }, { id: "fs.patch" },
  { id: "shell.run" }, { id: "shell.process" }, { id: "shell.session", floor: true },
  { id: "code.run" },
  { id: "web.browse", net: true }, { id: "web.search", net: true }, { id: "web.fetch", net: true },
  { id: "channel.send", net: true },
  { id: "agent.start", multi: true }, { id: "agent.send", multi: true }, { id: "agent.spawn", floor: true, multi: true }, { id: "agent.wait", multi: true },
  { id: "thread.open", peer: true }, { id: "thread.read", peer: true },
  ...BOARD_VERBS.map(v => ({ id: `board.${v}` })),
  { id: "schedule.manage" }, { id: "skills.manage" },
  { id: "runtime.admin", floor: true },
  // A paired device's raw commands (a node's screen, its shell, its UI), with none of Alta's guards: never a community chart's.
  { id: "devices.use", floor: true }, { id: "canvas.draw" },
  { id: "secrets.use", floor: true }, { id: "computer.use", floor: true },
  { id: "media.see" }, { id: "media.make", net: true }, { id: "speech.say" },
  { id: "memory.use", inner: true }, { id: "todo.use", inner: true }, { id: "owner.ask", inner: true }, { id: "skills.read", inner: true },
  // The knowledge of the agent's space (alta-knowledge-0.1 §4), served by its instance's Alta server.
  { id: "knowledge.read" }, { id: "knowledge.search" }, { id: "knowledge.write" }, { id: "knowledge.propose" },
  // The projects of the agent's space (RFC 0029 §6), read only, served by its instance's Alta server.
  { id: "project.list" }, { id: "project.read" },
  // One phone, through the engine's guards (RFC 0036): served by its instance's Alta server, during a step whose
  // `phone` lends it (a lease). See the screen; one act on it, which reaches outside the machine through the phone's apps.
  { id: "phone.see", floor: true }, { id: "phone.act", floor: true, net: true },
];

/** An MCP tool: `mcp.<server>.<tool>`, or `mcp.<server>.*` for every tool of a server (never of Alta's own, whose tools are given one by one). */
export const MCP_TOOL = /^mcp\.([a-z0-9][a-z0-9_-]*)\.(\*|[a-z0-9][a-z0-9_-]*)$/;
/** A unit of a runtime: the smallest thing it switches on or off for one agent. */
export const UNIT = /^[a-z][a-z0-9_.-]*$/;

const BY_ID = new Map(TOOLS.map(t => [t.id, t]));
export const TOOL_IDS: readonly string[] = TOOLS.map(t => t.id);

const EVERY_ALTA = "mcp.alta.*";
/** Is it an Alta tool (of the table, or an MCP tool)? */
export const isAltaTool = (id: unknown): id is string => typeof id === "string" && (BY_ID.has(id) || (MCP_TOOL.test(id) && id !== EVERY_ALTA));
/** An inner tool: one a manifest may give every agent (`always`). */
export const isInnerTool = (id: unknown): boolean => typeof id === "string" && BY_ID.get(id)?.inner === true;
/** The tools a community chart may never allow. */
export const toolsFloor = (): string[] => TOOLS.filter(t => t.floor).map(t => t.id);
/** The tools that reach the network where the agent chooses. */
export const netTools = (): string[] => TOOLS.filter(t => t.net).map(t => t.id);
/** The tools that reach another agent. */
export const multiTools = (): string[] => TOOLS.filter(t => t.multi).map(t => t.id);
/** The tools that reach an agent of another chart of the space through the engine (column Peer). */
export const peerTools = (): string[] => TOOLS.filter(t => t.peer).map(t => t.id);

/**
 * The Alta tool to write in place of a name that is not one: a runtime's own unit that gives exactly one Alta tool
 * (by the manifests' maps), or an MCP tool written the way a runtime names it. Undefined when none fits.
 */
export function altaToolFor(name: string, manifests: readonly { tools?: Partial<ToolsBlock> | unknown }[]): string | undefined {
  for (const m of manifests) {
    const block = (m?.tools ?? {}) as Partial<ToolsBlock>;
    const map = block.map && typeof block.map === "object" ? block.map : {};
    const hits = Object.entries(map).filter(([, us]) => list(us).includes(name)).map(([t]) => t);
    if (hits.length === 1) return hits[0];
  }
  for (const m of manifests) {
    const tpl = ((m?.tools ?? {}) as Partial<ToolsBlock>).mcp;
    if (typeof tpl !== "string" || !tpl.includes("{server}") || !tpl.includes("{tool}")) continue;
    const word = "([a-z0-9][a-z0-9_-]*?)";
    const parts = tpl.split(/(\{server\}|\{tool\})/);
    const order = parts.filter(p => p === "{server}" || p === "{tool}");
    const re = new RegExp("^" + parts.map(p => (p === "{server}" || p === "{tool}" ? word : p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))).join("") + "$");
    const x = re.exec(name);
    if (!x) continue;
    const server = x[order.indexOf("{server}") + 1], tool = x[order.indexOf("{tool}") + 1];
    const id = `mcp.${server}.${tool}`;
    if (MCP_TOOL.test(id)) return id;
  }
  return undefined;
}

/** How a manifest gives the Alta tools (alta-runtime §2). */
export interface ToolsBlock {
  map: Record<string, string | string[]>;
  always?: string[];
  mcp?: string;
}
export interface ToolLists { allow?: readonly string[]; deny?: readonly string[] }
export interface Translation {
  /** The units switched on for the agent. */
  on: string[];
  /** Every other unit of the manifest. */
  off: string[];
  /** Allowed tools the agent is installed without (a unit off, or none on this runtime). */
  narrowed: string[];
  /** Denied tools the runtime gives anyway (in `always`): the chart is refused on this runtime. */
  unenforceable: string[];
}

const list = (x: unknown): string[] => (Array.isArray(x) ? x.filter((s): s is string => typeof s === "string") : typeof x === "string" ? [x] : []);
const uniq = (xs: readonly string[]) => [...new Set(xs)];

/** The units a manifest gives an Alta tool ([] when it has none). */
export function unitsOf(tool: string, manifest: { tools?: Partial<ToolsBlock> | unknown }): string[] {
  const t = (manifest?.tools ?? {}) as Partial<ToolsBlock>;
  const map = t.map && typeof t.map === "object" ? t.map : {};
  if (Object.prototype.hasOwnProperty.call(map, tool)) return uniq(list(map[tool]));
  const m = MCP_TOOL.exec(tool);
  if (m && typeof t.mcp === "string") return [t.mcp.split("{server}").join(m[1]).split("{tool}").join(m[2])];
  return [];
}

/**
 * The chart's lists of one agent, on one runtime (alta-runtime §6, rules 1 to 4): the units on and off, the allowed
 * tools narrowed, the denied tools the runtime cannot take away. `on` follows the order of `allow`; `off` the order
 * of the manifest, then the MCP units the lists name.
 */
export function translateTools(tools: ToolLists, manifest: { tools?: Partial<ToolsBlock> | unknown }): Translation {
  const deny = uniq(list(tools?.deny));
  const allow = uniq(list(tools?.allow)).filter(t => !deny.includes(t));
  const block = (manifest?.tools ?? {}) as Partial<ToolsBlock>;
  const map = block.map && typeof block.map === "object" ? block.map : {};
  const always = list(block.always);
  // Every unit, with the Alta tools that map to it.
  const tools4: Map<string, string[]> = new Map();
  const add = (unit: string, tool: string) => { const xs = tools4.get(unit) ?? []; if (!xs.includes(tool)) xs.push(tool); tools4.set(unit, xs); };
  for (const [tool, units] of Object.entries(map)) for (const u of list(units)) add(u, tool);
  for (const t of [...allow, ...deny]) if (MCP_TOOL.test(t) && !Object.prototype.hasOwnProperty.call(map, t)) for (const u of unitsOf(t, manifest)) add(u, t);
  const isOn = (u: string) => (tools4.get(u) ?? []).every(t => allow.includes(t));
  const on = uniq(allow.flatMap(t => unitsOf(t, manifest)).filter(isOn));
  const off = [...tools4.keys()].filter(u => !on.includes(u));
  const narrowed = allow.filter(t => {
    if (always.includes(t)) return false;
    const us = unitsOf(t, manifest);
    return !us.length || us.some(u => !on.includes(u));
  });
  const unenforceable = deny.filter(t => always.includes(t));
  return { on, off, narrowed, unenforceable };
}

/**
 * The runtime's own allow and deny lists for one agent: allow, the units on (in the order of `allow`); deny, the
 * units of the denied tools (in the order of `deny`). For a map of one unit per tool, the chart's lists unit for unit.
 */
export function nativeLists(tools: ToolLists, manifest: { tools?: Partial<ToolsBlock> | unknown }): { allow: string[]; deny: string[] } {
  const { on } = translateTools(tools, manifest);
  const deny = uniq(uniq(list(tools?.deny)).flatMap(t => unitsOf(t, manifest)));
  return { allow: on, deny };
}

// ---------------------------------------------------------------- Alta's own server of an instance (RFC 0020 §6)

/** The name every manifest and every chart knows Alta's own MCP server by: `mcp.alta.<tool>`, units of the server `alta`. */
export const ALTA_SERVER_WORD = "alta";
/**
 * The Alta tools Alta's own server serves to the agents of an instance, each with its MCP tool name (the unit a manifest
 * maps it to is that tool of the server `alta`). An agent that allows one of them, or an `mcp.alta.<tool>`, gets its
 * instance's Alta server (the generated part `alta`, alta-chart §10a).
 */
export const ALTA_SERVED: Readonly<Record<string, string>> = Object.freeze({
  "knowledge.read": "knowledge_read", "knowledge.search": "knowledge_search", "knowledge.write": "knowledge_write", "knowledge.propose": "knowledge_propose",
  "thread.open": "thread_open", "thread.read": "thread_read",
  "project.list": "project_list", "project.read": "project_read",
  "phone.see": "phone_see", "phone.act": "phone_act",
});

/**
 * The units of an agent with the server `alta` written as its instance's (`RenderInput.alta`, alta-runtime §3): each
 * unit that the manifest's MCP pattern reads as a tool of the server `alta` takes the server `alta` (`alta__event_emit` →
 * `alta-3f9a0c71e2__event_emit`); every other unit is kept. Without a pattern, or without `alta`, the units as they are.
 */
export function altaUnits(units: readonly string[], manifest: { tools?: Partial<ToolsBlock> | unknown }, alta: string | undefined): string[] {
  const tpl = ((manifest?.tools ?? {}) as Partial<ToolsBlock>).mcp;
  if (!alta || typeof tpl !== "string" || !tpl.includes("{server}") || !tpl.includes("{tool}")) return [...units];
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp("^" + tpl.split(/(\{server\}|\{tool\})/).map(p => (p === "{server}" ? esc(ALTA_SERVER_WORD) : p === "{tool}" ? "([a-z0-9][a-z0-9_-]*)" : esc(p))).join("") + "$");
  return units.map(u => { const m = re.exec(u); return m ? tpl.split("{server}").join(alta).split("{tool}").join(m[1]) : u; });
}

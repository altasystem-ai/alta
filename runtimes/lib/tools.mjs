// The Alta tools (docs/standards/alta-runtime-0.1.md §6) for the adapters, in plain JavaScript: the same table and the
// same pure functions as core/runtimes/tools.ts (tests/runtimes.test.ts keeps the two in step). An adapter calls
// `nativeLists(tools, manifest)` (or `translateTools`) at agent.render to turn the chart's Alta tools into its own
// units. No import, no disk, no network.

const BOARD_VERBS = ["list", "read", "create", "comment", "move", "block", "claim", "complete", "dispatch"];

/** The Alta tools, in the order of §6: { id, floor?, net?, multi?, peer?, inner? }. MCP tools (`mcp.<server>.<tool>`) are not listed. */
export const TOOLS = Object.freeze([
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
  // `phone` lends it (a lease).
  { id: "phone.see", floor: true }, { id: "phone.act", floor: true, net: true },
].map(t => Object.freeze(t)));

export const MCP_TOOL = /^mcp\.([a-z0-9][a-z0-9_-]*)\.(\*|[a-z0-9][a-z0-9_-]*)$/;
export const UNIT = /^[a-z][a-z0-9_.-]*$/;
const IDS = new Set(TOOLS.map(t => t.id));

export const isAltaTool = id => typeof id === "string" && (IDS.has(id) || (MCP_TOOL.test(id) && id !== "mcp.alta.*"));
export const isInnerTool = id => typeof id === "string" && TOOLS.some(t => t.id === id && t.inner === true);
export const toolsFloor = () => TOOLS.filter(t => t.floor).map(t => t.id);
export const netTools = () => TOOLS.filter(t => t.net).map(t => t.id);
export const multiTools = () => TOOLS.filter(t => t.multi).map(t => t.id);
export const peerTools = () => TOOLS.filter(t => t.peer).map(t => t.id);

const list = x => (Array.isArray(x) ? x.filter(s => typeof s === "string") : typeof x === "string" ? [x] : []);
const uniq = xs => [...new Set(xs)];
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const blockOf = manifest => { const b = (manifest && manifest.tools) || {}; return { map: b.map && typeof b.map === "object" ? b.map : {}, always: list(b.always), mcp: b.mcp }; };

/** The units a manifest gives an Alta tool ([] when it has none). */
export function unitsOf(tool, manifest) {
  const { map, mcp } = blockOf(manifest);
  if (has(map, tool)) return uniq(list(map[tool]));
  const m = MCP_TOOL.exec(tool);
  if (m && typeof mcp === "string") return [mcp.split("{server}").join(m[1]).split("{tool}").join(m[2])];
  return [];
}

/** §6 rules 1 to 4: { on, off, narrowed, unenforceable }. `on` in the order of allow; `off` in the manifest's order. */
export function translateTools(tools, manifest) {
  const deny = uniq(list(tools && tools.deny));
  const allow = uniq(list(tools && tools.allow)).filter(t => !deny.includes(t));
  const { map, always } = blockOf(manifest);
  const toolsOf = new Map();
  const add = (unit, tool) => { const xs = toolsOf.get(unit) || []; if (!xs.includes(tool)) xs.push(tool); toolsOf.set(unit, xs); };
  for (const [tool, units] of Object.entries(map)) for (const u of list(units)) add(u, tool);
  for (const t of [...allow, ...deny]) if (MCP_TOOL.test(t) && !has(map, t)) for (const u of unitsOf(t, manifest)) add(u, t);
  const isOn = u => (toolsOf.get(u) || []).every(t => allow.includes(t));
  const on = uniq(allow.flatMap(t => unitsOf(t, manifest)).filter(isOn));
  const off = [...toolsOf.keys()].filter(u => !on.includes(u));
  const narrowed = allow.filter(t => {
    if (always.includes(t)) return false;
    const us = unitsOf(t, manifest);
    return !us.length || us.some(u => !on.includes(u));
  });
  const unenforceable = deny.filter(t => always.includes(t));
  return { on, off, narrowed, unenforceable };
}

/** The runtime's own lists: allow, the units on (order of allow); deny, the units of the denied tools (order of deny). */
export function nativeLists(tools, manifest) {
  const { on } = translateTools(tools, manifest);
  const deny = uniq(uniq(list(tools && tools.deny)).flatMap(t => unitsOf(t, manifest)));
  return { allow: on, deny };
}

// ---------------------------------------------------------------- Alta's own server of an instance (RFC 0020 §6)

/** The name every manifest and every chart knows Alta's own MCP server by. */
export const ALTA_SERVER_WORD = "alta";
/** The Alta tools Alta's own server serves to the agents of an instance, each with its MCP tool name. */
export const ALTA_SERVED = Object.freeze({
  "knowledge.read": "knowledge_read", "knowledge.search": "knowledge_search", "knowledge.write": "knowledge_write", "knowledge.propose": "knowledge_propose",
  "thread.open": "thread_open", "thread.read": "thread_read",
  "project.list": "project_list", "project.read": "project_read",
  "phone.see": "phone_see", "phone.act": "phone_act",
});

/**
 * The units of an agent with the server `alta` written as its instance's (`RenderInput.alta`): an adapter calls it on
 * the units translateTools gives, at agent.render, so an agent's switches name its own instance's Alta server only.
 */
export function altaUnits(units, manifest, alta) {
  const tpl = manifest && manifest.tools ? manifest.tools.mcp : undefined;
  if (!alta || typeof tpl !== "string" || !tpl.includes("{server}") || !tpl.includes("{tool}")) return [...units];
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp("^" + tpl.split(/(\{server\}|\{tool\})/).map(p => (p === "{server}" ? esc(ALTA_SERVER_WORD) : p === "{tool}" ? "([a-z0-9][a-z0-9_-]*)" : esc(p))).join("") + "$");
  return units.map(u => { const m = re.exec(u); return m ? tpl.split("{server}").join(alta).split("{tool}").join(m[1]) : u; });
}

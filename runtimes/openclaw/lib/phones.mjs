// Phones on OpenClaw (alta-runtime §3.3, RFC 0036): the verbs `phones`, `phone.see` and `phone.act`, called by the
// server only (Alta's own MCP server, under a step's lease; the machine's document). A phone is a node of the Gateway
// whose platform or device family is Android; it can be seen and acted on when it declares both `mobile.ui.observe`
// and `mobile.ui.act` (OpenClaw's Android app declares them only while its Accessibility Control is on).
//
//   phones       openclaw nodes status --json                                              read only
//   phone.see    openclaw nodes invoke --node <id> --command mobile.ui.observe --params {}  read only
//   phone.act    openclaw nodes invoke --node <id> --command mobile.ui.act --params <json>  one act on the phone
//
// A constant argv: the JSON is one argument, never a shell. `nodes invoke` answers `{ ok, payload | payloadJSON }`
// (verified with OpenClaw 2026.12.10 and 2026.12.12). Nothing here retries an act.

import { oc } from "./oc.mjs";

export const OBSERVE = "mobile.ui.observe";
export const ACT = "mobile.ui.act";
const NODE = /^[A-Za-z0-9][A-Za-z0-9 ._:-]{0,63}$/;
const iso = ms => (Number.isFinite(ms) && ms > 0 ? new Date(ms).toISOString() : undefined);
const text = (v, n = 64) => (typeof v === "string" && v.trim() ? v.trim().slice(0, n) : undefined);

/** Is a node of `nodes status --json` a phone (Android)? */
export const isPhone = n => /android/i.test(String(n?.platform ?? "")) || /android/i.test(String(n?.deviceFamily ?? ""));

/** The phones of `nodes status --json` (pure): Phone[] of alta-runtime §3.3, by name. */
export function phonesOf(j) {
  const list = Array.isArray(j?.nodes) ? j.nodes : [];
  return list.filter(n => isPhone(n) && typeof n.nodeId === "string" && n.nodeId).map(n => {
    const commands = Array.isArray(n.commands) ? n.commands : [];
    const lastSeen = iso(n.lastSeenAtMs) ?? iso(n.connectedAtMs) ?? iso(n.lastConnectedAtMs);
    const model = text(n.modelIdentifier);
    return {
      id: n.nodeId.slice(0, 128), name: text(n.displayName) ?? n.nodeId.slice(0, 64),
      ...(model ? { model } : {}), connected: n.connected === true,
      accessibility: commands.includes(OBSERVE) && commands.includes(ACT),
      ...(lastSeen ? { lastSeen } : {}),
    };
  }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

/** The argv of one node command (pure). */
export const invokeArgs = (node, command, params) => ["nodes", "invoke", "--node", node, "--command", command, "--params", JSON.stringify(params), "--invoke-timeout", "15000"];

/** The payload of a `nodes invoke` answer (pure): its `payload`, else its `payloadJSON` parsed, else null. */
export function payloadOf(out) {
  let j;
  try { j = JSON.parse(out); } catch { return null; }
  if (!j || typeof j !== "object" || j.ok === false) return null;
  if (j.payload && typeof j.payload === "object") return j.payload;
  if (typeof j.payloadJSON === "string") { try { return JSON.parse(j.payloadJSON); } catch { return null; } }
  return null;
}

/** `phones {}`: the phones paired to the Gateway, or "unknown" when OpenClaw does not answer. */
export async function phones(_i, ctx = {}) {
  const r = await oc(["nodes", "status", "--json"], { timeout: 20000, signal: ctx.signal });
  let j = null;
  try { j = r.ok ? JSON.parse(r.out) : null; } catch { /* not JSON: status unknown */ }
  return j ? { phones: phonesOf(j) } : { phones: "unknown" };
}

const bad = node => typeof node !== "string" || !NODE.test(node);

/** `phone.see { node }`: the screen, or { error, code }. */
export async function see(i, ctx = {}) {
  if (bad(i?.node)) return { error: "node: the phone's id or name", code: "BadInput" };
  const r = await oc(invokeArgs(i.node, OBSERVE, {}), { timeout: 30000, signal: ctx.signal });
  const p = r.ok ? payloadOf(r.out) : null;
  if (!p || typeof p.snapshotId !== "string") return { error: "the phone did not answer the look", code: "PhoneUnreachable" };
  return { snapshotId: p.snapshotId, package: typeof p.package === "string" ? p.package : null, windowTitle: typeof p.windowTitle === "string" ? p.windowTitle : null, nodes: Array.isArray(p.nodes) ? p.nodes : [] };
}

/** `phone.act { node, snapshotId, action }`: the phone's outcome { code, message? }, or { error, code }. */
export async function act(i, ctx = {}) {
  if (bad(i?.node) || typeof i?.snapshotId !== "string" || !i.action || typeof i.action !== "object") return { error: "node, snapshotId and action", code: "BadInput" };
  const r = await oc(invokeArgs(i.node, ACT, { snapshotId: i.snapshotId, action: i.action }), { timeout: 30000, signal: ctx.signal });
  const p = r.ok ? payloadOf(r.out) : null;
  if (!p || typeof p.code !== "string") return { error: "the phone did not answer the act", code: "PhoneUnreachable" };
  return { code: p.code.slice(0, 64), ...(typeof p.message === "string" && p.message ? { message: p.message.slice(0, 300) } : {}) };
}

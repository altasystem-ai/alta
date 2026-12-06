// permission { name }: the OpenClaw app of this Mac has a macOS permission. Read only: `openclaw nodes status --json`
// (OpenClaw 2026.12.2, shape read on the owner's Mac), the node of the Mac app (`clientId: "openclaw-macos"` or
// `deviceFamily: "Mac"`; the connected one first), and its `permissions.<key>`:
//   microphone → microphone, speech → speechRecognition, accessibility → accessibility, screen → screenRecording,
//   notifications → notifications, camera → camera, location → location
// Run once for every permission check of a round (cached 5 s). The result never carries a node id or a device name.

import { run } from "../../../server/checks/run.mjs";

export const KEYS = { microphone: "microphone", speech: "speechRecognition", accessibility: "accessibility", screen: "screenRecording", notifications: "notifications", camera: "camera", location: "location" };
const WORDS = { microphone: "the microphone", speech: "speech recognition", accessibility: "accessibility", screen: "screen recording", notifications: "notifications", camera: "the camera", location: "location" };

let memo = { at: 0, p: null };
async function nodes(openclaw) {
  if (memo.p && Date.now() - memo.at < 5000) return memo.p;
  memo = { at: Date.now(), p: run(openclaw, ["nodes", "status", "--json"], 20000).then(r => { try { return r.ok ? JSON.parse(r.out) : null; } catch { return null; } }) };
  return memo.p;
}
export const forget = () => { memo = { at: 0, p: null }; };

/** The node of the Mac app in `nodes status --json`, or null (pure: tested on its own). */
export function macNode(j) {
  const list = Array.isArray(j?.nodes) ? j.nodes : [];
  const macs = list.filter(n => n?.clientId === "openclaw-macos" || n?.deviceFamily === "Mac");
  return macs.find(n => n.connected && n.nodeId === j.activeNodeId) ?? macs.find(n => n.connected) ?? macs[0] ?? null;
}

export default async function permission(k, env, via = "") {
  const key = KEYS[k.name];
  if (!key) return { status: "unverifiable", detail: `permission check needs one of ${Object.keys(KEYS).join(", ")}` };
  const j = await nodes(env.openclaw);
  if (!j) return { status: "unverifiable", detail: `openclaw nodes status did not answer${via}` };
  const node = macNode(j);
  if (!node) return { status: "fail", detail: `the OpenClaw app is not connected on this Mac${via}` };
  if (typeof node.permissions?.[key] !== "boolean") return { status: "unverifiable", detail: `the OpenClaw app does not report ${WORDS[k.name]}${via}` };
  return node.permissions[key]
    ? { status: "pass", detail: `the OpenClaw app may use ${WORDS[k.name]}${via}` }
    : { status: "fail", detail: `the OpenClaw app may not use ${WORDS[k.name]} yet${via}` };
}

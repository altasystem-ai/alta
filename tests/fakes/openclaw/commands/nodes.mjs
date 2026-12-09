// Fake `openclaw nodes status --json`, in the shape of OpenClaw 2026.12.2 (read on the owner's Mac): `{ ts,
// activeNodeId, nodes: [{ nodeId, displayName, platform, clientId: "openclaw-macos", deviceFamily: "Mac", connected,
// active, paired, permissions: { microphone, speechRecognition, accessibility, screenRecording, notifications, camera,
// location, … } }] }`. FAKE_OPENCLAW_PERMISSIONS: the permissions granted (comma list of those keys; default
// "microphone", as on the owner's Mac), else $ALTA_USER_HOME/.fake-openclaw-permissions.json (a JSON list of those keys:
// what a test writes when the player said yes in macOS's own window). FAKE_OPENCLAW_NODES: the whole answer (JSON).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
const KEYS = ["accessibility", "camera", "cameraEnabled", "canvas", "computerControl", "eventPosting", "location", "microphone", "notifications", "screenRecording", "speechRecognition"];

export default async ({ argv, env }) => {
  if (argv[0] !== "status") return { code: 2, stderr: "only `nodes status` is faked\n" };
  if (env.FAKE_OPENCLAW_NODES) return { stdout: env.FAKE_OPENCLAW_NODES + "\n" };
  const file = env.ALTA_USER_HOME ? join(env.ALTA_USER_HOME, ".fake-openclaw-permissions.json") : null;
  const saved = file && existsSync(file) ? JSON.parse(readFileSync(file, "utf8")).join(",") : null;
  const granted = new Set(String(env.FAKE_OPENCLAW_PERMISSIONS ?? saved ?? "microphone").split(",").filter(Boolean));
  const node = {
    nodeId: "fake-node-1", displayName: "Fake Mac", platform: "macOS 27.2.1", clientId: "openclaw-macos", clientMode: "node", deviceFamily: "Mac",
    permissions: Object.fromEntries(KEYS.map(k => [k, granted.has(k)])), paired: true, connected: true, active: true,
  };
  return { stdout: JSON.stringify({ ts: Date.now(), activeNodeId: node.nodeId, nodes: [node] }) + "\n" };
};

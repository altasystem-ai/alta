// Fake `openclaw nodes status --json`, in the shape of OpenClaw 2026.12.2 (read on the owner's Mac): `{ ts,
// activeNodeId, nodes: [{ nodeId, displayName, platform, clientId: "openclaw-macos", deviceFamily: "Mac", connected,
// active, paired, permissions: { microphone, speechRecognition, accessibility, screenRecording, notifications, camera,
// location, … } }] }`. FAKE_OPENCLAW_PERMISSIONS: the permissions granted (comma list of those keys; default
// "microphone", as on the owner's Mac), else $ALTA_USER_HOME/.fake-openclaw-permissions.json (a JSON list of those keys:
// what a test writes when the player said yes in macOS's own window). FAKE_OPENCLAW_NODES: the whole answer (JSON).
//
// Phones (alta-runtime §3.3): FAKE_OPENCLAW_PHONE adds an Android node `fake-phone-1` ("Fake Pixel", platform
// "Android 15 (SDK 35)"): `1` with Accessibility Control on (it declares mobile.ui.observe and mobile.ui.act), `off`
// without, `gone` paired but not connected. `nodes invoke --node <id> --command mobile.ui.observe|mobile.ui.act
// --params <json>` drives the fake phone of ../lib/phone.mjs and answers as OpenClaw does: { ok, nodeId, command,
// payload, payloadJSON }. Any other command, or another node, fails as an unknown node does.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { act, observe } from "../lib/phone.mjs";

export const PHONE_ID = "fake-phone-1";
const flag = (argv, name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };

function phoneNode(env) {
  const mode = env.FAKE_OPENCLAW_PHONE;
  if (!mode) return null;
  const on = mode === "1" || mode === "gone";
  return {
    nodeId: PHONE_ID, displayName: "Fake Pixel", platform: "Android 15 (SDK 35)", deviceFamily: "Android", modelIdentifier: "Pixel 9",
    clientId: "openclaw-android", clientMode: "node", caps: ["device", "screen"],
    commands: ["device.info", "location.get", ...(on ? ["mobile.ui.observe", "mobile.ui.act"] : [])],
    paired: true, connected: mode !== "gone", lastSeenAtMs: Date.parse("2026-12-15T09:00:00Z"),
  };
}

function invoke(argv, env) {
  const node = flag(argv, "--node"), command = flag(argv, "--command");
  let params = {};
  try { params = JSON.parse(flag(argv, "--params") ?? "{}"); } catch { return { code: 1, stderr: "--params must be valid JSON.\n" }; }
  const phone = phoneNode(env);
  if (!phone || (node !== PHONE_ID && node !== phone.displayName)) return { code: 1, stderr: `unknown node: ${node}\n` };
  if (!phone.connected) return { code: 1, stderr: "node not connected\n" };
  if (!phone.commands.includes(command)) return { code: 1, stderr: `node does not declare ${command}\n` };
  const payload = command === "mobile.ui.observe" ? observe(env) : act(env, params);
  return { stdout: JSON.stringify({ ok: true, nodeId: PHONE_ID, command, payload: null, payloadJSON: JSON.stringify(payload) }) + "\n" };
}
const KEYS = ["accessibility", "camera", "cameraEnabled", "canvas", "computerControl", "eventPosting", "location", "microphone", "notifications", "screenRecording", "speechRecognition"];

export default async ({ argv, env }) => {
  if (argv[0] === "invoke") return invoke(argv.slice(1), env);
  if (argv[0] !== "status") return { code: 2, stderr: "only `nodes status` and `nodes invoke` are faked\n" };
  if (env.FAKE_OPENCLAW_NODES) return { stdout: env.FAKE_OPENCLAW_NODES + "\n" };
  const file = env.ALTA_USER_HOME ? join(env.ALTA_USER_HOME, ".fake-openclaw-permissions.json") : null;
  const saved = file && existsSync(file) ? JSON.parse(readFileSync(file, "utf8")).join(",") : null;
  const granted = new Set(String(env.FAKE_OPENCLAW_PERMISSIONS ?? saved ?? "microphone").split(",").filter(Boolean));
  const node = {
    nodeId: "fake-node-1", displayName: "Fake Mac", platform: "macOS 27.2.1", clientId: "openclaw-macos", clientMode: "node", deviceFamily: "Mac",
    permissions: Object.fromEntries(KEYS.map(k => [k, granted.has(k)])), paired: true, connected: true, active: true,
  };
  const phone = phoneNode(env);
  return { stdout: JSON.stringify({ ts: Date.now(), activeNodeId: node.nodeId, nodes: [node, ...(phone ? [phone] : [])]}) + "\n" };
};

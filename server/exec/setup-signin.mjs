// Executors setup.claude-signin and setup.openai-signin: point the runtime at the mind the player signed in to, through
// the bound runtime's verb `bind { kind: "mind", provider: "claude"|"codex" }` (alta-runtime §4). The adapter opens a
// Terminal window with the runtime's own command (it asks its questions there); the card, the argv and the texts are
// the adapter's. Capability `setup`, plan card, agreement. Proof: the `model` check, read only.

import { routed } from "../runtimes/route.mjs";

const MINDS = { "setup.claude-signin": "claude", "setup.openai-signin": "codex" };

// One file, two executors: the engine takes the one asked for from `byId`.
export default {
  ids: Object.keys(MINDS),
  byId: Object.fromEntries(Object.entries(MINDS).map(([id, provider]) => [id, routed(id, "bind", () => ({ kind: "mind", provider }))])),
};

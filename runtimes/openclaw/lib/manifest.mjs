// The adapter's manifest (runtime.json), read once: the verbs answer `describe` with it, and agent.render turns Alta
// tools into OpenClaw's own names with its `tools` map.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const manifest = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "runtime.json"), "utf8"));

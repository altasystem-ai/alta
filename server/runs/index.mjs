// The server's one run engine, with this server's capabilities, host and journal.

import { join } from "node:path";
import { CAPS } from "../lib/caps.mjs";
import { describeHost, HOSTED, PUBLIC_ORIGIN } from "../lib/mode.mjs";
import { SAVE_DIR } from "../lib/paths.mjs";
import { createEngine } from "./engine.mjs";

// `https`: a secret typed in the page is taken in a hosted world only when the world's public origin is HTTPS.
export const engine = createEngine({ caps: CAPS, host: describeHost(), https: !HOSTED || PUBLIC_ORIGIN.startsWith("https:"), journal: join(SAVE_DIR, "logs", "runs.jsonl") });

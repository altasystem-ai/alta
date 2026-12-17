// The server's one run engine, with this server's capabilities, host and journal.

import { join } from "node:path";
import { CAPS } from "../lib/caps.mjs";
import { describeHost, HOSTED, PUBLIC_ORIGIN } from "../lib/mode.mjs";
import { SAVE_DIR } from "../lib/paths.mjs";
import { createEngine } from "./engine.mjs";
import { refreshSoon } from "../system/refresh.mjs";
import { noteSignedIn } from "../system/signins.mjs";
import { partEnded, partStarted, undoEnded } from "../charts/conditions.mjs";

// `https`: a secret typed in the page is taken on a hosted machine only when the machine's public origin is HTTPS.
export const engine = createEngine({ caps: CAPS, host: describeHost(), https: !HOSTED || PUBLIC_ORIGIN.startsWith("https:"), journal: join(SAVE_DIR, "logs", "runs.jsonl"),
  // A run that wrote (a chart's part, a repair the owner ran, an automation turned on or off): the machine's document
  // is computed again (RFC 0004 §4), once for a burst of runs ending within a second.
  // A run of a chart's part step (its tag, server/routes/runs.mjs) writes the part's condition into the release record
  // (alta-chart §14): Running as it starts, then Ready, Failed or Unknown (server/charts/conditions.mjs).
  onStart: r => partStarted(r.tag),
  // A run that wrote also drops the results of the checks: the proof read next sees what it wrote.
  // A sign-in that ended well is a new sign-in: its reading says "since" from now, even if it was already signed in.
  onEnd: r => { if (r.state === "ok" && r.args) noteSignedIn(r.executor, r.args); if (r.writes) { refreshSoon(); import("../game.mjs").then(g => g.freshen(true), () => {}); } if (r.tag?.undo) undoEnded(r.tag, r); else if (r.tag) partEnded(r.tag, r).catch(() => {}); } });

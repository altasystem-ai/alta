// The server's one run engine, with this server's capabilities, host and journal.

import { join } from "node:path";
import { CAPS } from "../lib/caps.mjs";
import { describeHost, HOSTED, PUBLIC_ORIGIN } from "../lib/mode.mjs";
import { SAVE_DIR } from "../lib/paths.mjs";
import { createEngine } from "./engine.mjs";
import { refreshSignedIn, refreshSoon } from "../system/refresh.mjs";
import { noteSignedIn } from "../system/signins.mjs";
import { partEnded, partStarted, undoEnded } from "../charts/conditions.mjs";
import { DEMO } from "../lib/args.mjs";

/** A part is in place: a chart that is Ready with it opens its conversation (alta-chart §9a), with --allow-ask. */
const partDone = () => { if (CAPS.ask && !DEMO) void import("../charts/personalize.mjs").then(p => p.openWaiting()); };

// `https`: a secret typed in the page is taken on a hosted machine only when the machine's public origin is HTTPS.
export const engine = createEngine({ caps: CAPS, host: describeHost(), https: !HOSTED || PUBLIC_ORIGIN.startsWith("https:"), journal: join(SAVE_DIR, "logs", "runs.jsonl"),
  // A run that wrote (a chart's part, a repair the owner ran, an automation turned on or off): the machine's document
  // is computed again (RFC 0004 §4), once for a burst of runs ending within a second.
  // A run of a chart's part step (its tag, server/routes/runs.mjs) writes the part's condition into the release record
  // (alta-chart §14): Running as it starts, then Ready, Failed or Unknown (server/charts/conditions.mjs).
  onStart: r => partStarted(r.tag),
  // A run that wrote also drops the results of the checks: the proof read next sees what it wrote.
  // A sign-in that ended well is a new sign-in: its reading says "since" from now, even if it was already signed in.
  // A sign-in or a connection that ended well: its own proofs are read at once (with the checks' results dropped
  // first), so that what it connected shows as connected before every other proof is read again.
  onEnd: r => {
    const signed = r.state === "ok" && r.args;
    if (signed) noteSignedIn(r.executor, r.args);
    // Dropped before a part's proof is read below: that proof must see what the run wrote, never an answer kept from
    // before it (the skills of a module just installed).
    const fresh = r.writes ? import("../game.mjs").then(g => g.freshen(true), () => {}) : Promise.resolve();
    if (r.writes) {
      if (signed) void fresh.then(() => refreshSignedIn(r.executor, r.args)); else refreshSoon();
    }
    if (r.tag?.undo) undoEnded(r.tag, r); else if (r.tag) void fresh.then(() => partEnded(r.tag, r)).then(partDone, () => {});
  } });

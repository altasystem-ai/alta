// The owner's decisions on a paired device (alta-devices-0.1 §6): the queue as the page has it, what one review shows,
// and its answer. Only a review of a flow is answered here: every other decision is read, and answered on the page.
//
// `seen` ties an answer to what was shown: a digest of the review's instance and of every file it reads. Files that
// changed since are refused (`Changed`), and a yes is refused when a part could not be shown on the device (`Unseen`:
// a file that is not text, or cut). A no is always taken.

import { createHash } from "node:crypto";
import { existsSync, lstatSync, readFileSync, statSync } from "node:fs";
import { basename, join } from "node:path";
import { CAPS, turnedOff } from "../lib/caps.mjs";

export const MAX_SHOWN = 20;
const HASHED = 8 * 1024 * 1024;
const refuse = (status, error, reason) => ({ status, body: { error, ...(reason ? { reason } : {}) } });

// Loaded when first asked: these modules import the server's http.mjs, which imports the devices.
let loaded = null;
const parts = () => (loaded ??= (async () => {
  const [build, store, exec, flows] = await Promise.all([import("../decisions/build.mjs"), import("../flows/store.mjs"), import("../flows/execute.mjs"), import("../routes/flows.mjs")]);
  return { ...build, ...store, R: exec.R, safeFile: flows.safeFile, answerStep: flows.answerStep };
})());

async function queue() {
  const { readQueue, buildNow, Q } = await parts();
  let q = readQueue();
  if (q && Q.checkDecisions(q).length) q = await buildNow();
  return q ?? null;
}

export async function listDecisions() {
  const q = await queue();
  return q ? { status: 200, body: { at: q.at, open: q.open, waiting: q.waiting } } : refuse(404, "no queue yet", "NoQueue");
}

/** What a review shows: the texts given at start and the files of the folders its step reads. */
async function shown(d) {
  const { R, loadRun, runDir, runFlow, listFiles, safeFile } = await parts();
  const run = loadRun(d.ref.run);
  let flow = null;
  try { flow = runFlow(d.ref.run).flow; } catch { /* the run is gone */ }
  const r = run?.steps?.[d.ref.key];
  if (!flow || r?.state !== "asking" || R.heldForBlocks(r)) return null;
  const root = runDir(run.id), shows = [];
  const hash = createHash("sha256").update(JSON.stringify([run.id, d.ref.key, r.startedAt ?? null, r.round ?? null, r.tries ?? null]));
  let whole = true;
  const one = v => { if (shows.length < MAX_SHOWN) shows.push(v); else whole = false; };
  for (const [name, at] of Object.entries(R.ioOf(flow, run, d.ref.key).reads)) {
    const input = flow.inputs?.[name];
    if (input) {
      hash.update(JSON.stringify([name, at]));
      if (input.kind === "text" || input.kind === "choice") one({ name, text: String(at) });
      else { whole = false; for (const f of [at].flat()) one({ name, path: basename(String(f)), binary: true }); }
      continue;
    }
    for (const folder of typeof at === "string" ? [at] : Object.values(at)) {
      const dir = join(root, folder);
      if (!existsSync(dir) || lstatSync(dir).isSymbolicLink()) { whole = false; continue; }
      for (const f of listFiles(dir)) {
        const path = `${folder}/${f}`, view = safeFile(root, path, { prefixes: ["work"] });
        if (!view) { whole = false; continue; }
        const st = statSync(join(root, path));
        hash.update(JSON.stringify([path, st.size, st.size <= HASHED ? createHash("sha256").update(readFileSync(join(root, path))).digest("hex") : st.mtimeMs]));
        if (view.binary || view.truncated) whole = false;
        one({ name, ...view });
      }
    }
  }
  return { shows, whole, seen: hash.digest("hex") };
}

const reviewOf = (q, id) => q?.open.find(d => d.id === id && d.kind === "step");

export async function showDecision(id) {
  const d = reviewOf(await queue(), id);
  if (!d || d.ask !== "review") return refuse(404, "no review to answer here under this id");
  const s = await shown(d);
  return s ? { status: 200, body: { decision: d, ...s } } : refuse(404, "no review to answer here under this id");
}

export async function answerReview(input) {
  if (!CAPS.flows) return { status: 403, body: turnedOff("flows") };
  const { id, decision, comment, seen, ...rest } = input ?? {};
  if (Object.keys(rest).length || typeof id !== "string" || !["yes", "no"].includes(decision) || typeof seen !== "string" || (comment !== undefined && (typeof comment !== "string" || comment.length > 4000)))
    return refuse(400, "{ id, decision: yes | no, seen, comment? }");
  const { answerStep } = await parts();
  const d = reviewOf(await queue(), id);
  if (!d || d.ask !== "review") return refuse(409, "this decision waits no more", "NotOpen");
  const s = await shown(d);
  if (!s) return refuse(409, "this decision waits no more", "NotOpen");
  if (s.seen !== seen) return refuse(409, "what is shown changed since: read it again", "Changed");
  if (decision === "yes" && !s.whole) return refuse(409, "a part cannot be shown on a device: answer on the page", "Unseen");
  const r = await answerStep(d.ref.run, d.ref.key, { decision, ...(comment !== undefined ? { comment } : {}) }, "owner");
  // The run's own summary stays on the machine's page: a device hears that its answer was taken.
  return r.status === 200 ? { status: 200, body: { ok: true, id, decision } } : r;
}

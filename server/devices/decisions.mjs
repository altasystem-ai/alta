// The owner's decisions on a paired device (alta-devices-0.1 §6): the queue as the page has it, what one review shows,
// and its answer. Only a review of a flow is answered here: every other decision is read, and answered on the page.
//
// `seen` ties an answer to what was shown: a digest of the review's instance and of every file it reads. Files that
// changed since are refused (`Changed`), and a yes is refused when a part could not be shown on the device (`Unseen`:
// a file that is neither text nor a picture, or cut). A no is always taken.

import { createHash } from "node:crypto";
import { closeSync, constants, existsSync, fstatSync, lstatSync, openSync, readSync, statSync } from "node:fs";
import { basename, join } from "node:path";
import { CAPS, turnedOff } from "../lib/caps.mjs";
import { core } from "../lib/core.mjs";

const { untilNextHuman } = await core("flows/flow.ts");
const { netTools } = await core("runtimes/tools.ts");

export const MAX_SHOWN = 20;
const HASHED = 8 * 1024 * 1024;
export const MAX_IMAGE = HASHED;

/** The kind of a picture, from its first bytes, never from its name; SVG is a document and stays out. */
export function imageType(b) {
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 12 && b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "image/webp";
  return null;
}
/** The bytes of a file no link stands for, or null past `max`. */
function bytesOf(path, max) {
  let fd;
  try { fd = openSync(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0)); } catch { return null; }
  try {
    const st = fstatSync(fd);
    if (!st.isFile() || st.size > max) return null;
    const buf = Buffer.alloc(st.size);
    let at = 0;
    while (at < buf.length) { const n = readSync(fd, buf, at, buf.length - at, at); if (!n) return null; at += n; }
    return buf;
  } finally { closeSync(fd); }
}
/**
 * When the device asks for its owner again (a fingerprint, the phone's code) before a yes: `each` when the run goes on,
 * before the next person, into a step that may send something out or spend, or that does not say; else `open`.
 */
export const unlockFor = (flow, step) => (untilNextHuman(flow, step).some(s => s.service || s.spends || s.phone || (s.by === "agent" && (!Array.isArray(s.tools) || s.tools.some(t => netTools().includes(t))))) ? "each" : "open");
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
async function shown(d, want) {
  const { R, loadRun, runDir, runFlow, listFiles, safeFile } = await parts();
  const run = loadRun(d.ref.run);
  let flow = null;
  try { flow = runFlow(d.ref.run).flow; } catch { /* the run is gone */ }
  const r = run?.steps?.[d.ref.key];
  if (!flow || r?.state !== "asking" || R.heldForBlocks(r)) return null;
  const root = runDir(run.id), shows = [];
  const hash = createHash("sha256").update(JSON.stringify([run.id, d.ref.key, r.startedAt ?? null, r.round ?? null, r.tries ?? null]));
  let whole = true, picture = null;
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
        const bytes = bytesOf(join(root, path), HASHED);
        hash.update(JSON.stringify([path, view.size, bytes ? createHash("sha256").update(bytes).digest("hex") : statSync(join(root, path)).mtimeMs]));
        const image = view.binary && bytes ? imageType(bytes) : null;
        if ((view.binary && !image) || view.truncated) whole = false;
        one({ name, ...view, ...(image ? { image } : {}) });
        if (image && path === want) picture = { type: image, bytes };
      }
    }
  }
  return { view: { shows, whole, seen: hash.digest("hex"), unlock: unlockFor(flow, r.step) }, picture };
}

const reviewOf = (q, id) => q?.open.find(d => d.id === id && d.kind === "step");

export async function showDecision(id) {
  const d = reviewOf(await queue(), id);
  if (!d || d.ask !== "review") return refuse(404, "no review to answer here under this id");
  const s = await shown(d);
  return s ? { status: 200, body: { decision: d, ...s.view } } : refuse(404, "no review to answer here under this id");
}

/** One picture of a review, as `shows` named it, while the review is still what `seen` says. */
export async function decisionPicture(id, path, seen) {
  const d = reviewOf(await queue(), id);
  const s = d?.ask === "review" ? await shown(d, path) : null;
  if (!s) return refuse(404, "no review to answer here under this id");
  if (s.view.seen !== seen) return refuse(409, "what is shown changed since: read it again", "Changed");
  return s.picture ? { status: 200, body: s.picture.bytes, type: s.picture.type } : refuse(404, "no picture under this path");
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
  if (s.view.seen !== seen) return refuse(409, "what is shown changed since: read it again", "Changed");
  if (decision === "yes" && !s.view.whole) return refuse(409, "a part cannot be shown on a device: answer on the page", "Unseen");
  const r = await answerStep(d.ref.run, d.ref.key, { decision, ...(comment !== undefined ? { comment } : {}) }, "owner");
  // The run's own summary stays on the machine's page: a device hears that its answer was taken.
  return r.status === 200 ? { status: 200, body: { ok: true, id, decision } } : r;
}

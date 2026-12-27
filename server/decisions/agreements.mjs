// The owner's standing agreements on this machine (alta.agreements/0.1, docs/standards/alta-decisions-0.1.md §3):
// `~/.config/alta/agreements.json`, written only here, after the owner's gesture. The rules are core's
// (core/decisions/agreements.ts): this module reads the file and the flows of the machine, gives, takes back, pauses,
// and says what each agreement answered in its window. It never answers a step itself: the build does (build.mjs).
//
// A file whose shape fails `agreementsProblems` is never used (every step is asked) and never written over (409):
// the owner repairs or removes it, as for grants. An agreement whose flow changed is void on its own; the others stay.

import { createHash, randomInt } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { core } from "../lib/core.mjs";
import { HOME } from "../lib/paths.mjs";
import { flowKey, libraryDir, listFiles, readFlowFolder, scriptDigests, unapproved } from "../flows/store.mjs";
import { agreementsPath, journal, journalLines, writePrivate } from "./store.mjs";

const A = await core("decisions/agreements.ts");
export { A };

const EMPTY = () => ({ schema: A.AGREEMENTS_SCHEMA, paused: false, agreements: [] });
const sha256 = buf => createHash("sha256").update(buf).digest("hex");

/**
 * The digest of a flow's approval as it stands (alta-decisions-0.1 §3): the sha256 of `approvalText` of the files the
 * owner approved (alta-flow-0.1 §7). A flow that needs no approval (no script, no `on`) is covered by every file of its
 * folder, so a new version still changes it. Null while a file of the flow waits for the owner's approval.
 */
export function flowDigest(dir, flow) {
  if (unapproved(dir, flow).length) return null;
  let files = scriptDigests(dir, flow);
  if (!Object.keys(files).length) files = Object.fromEntries(listFiles(dir).map(f => [f, sha256(readFileSync(join(dir, f)))]));
  return sha256(A.approvalText(files));
}

/**
 * The flow of an instance on this machine and its digest now; undefined when the flow is not on the machine or another
 * chart ships it. A flow of a space other than default is that space's own (RFC 0020 §7), never the machine's of the
 * same id.
 */
export function flowOf(space, chart, id) {
  const dir = libraryDir(flowKey(id, space));
  if (!dir) return undefined;
  try {
    const { flow } = readFlowFolder(dir);
    if (flow?.chart !== chart) return undefined;
    const digest = flowDigest(dir, flow);
    return digest ? { flow, digest, dir } : undefined;
  } catch { return undefined; }
}

/** The file and whether it may be used: `{ doc, problems }` (no file: none given, nothing wrong). */
export function readAgreements(home = HOME) {
  const p = agreementsPath(home);
  if (!existsSync(p)) return { doc: EMPTY(), problems: [] };
  let doc;
  try { doc = JSON.parse(readFileSync(p, "utf8")); } catch { return { doc: EMPTY(), problems: ["agreements.json cannot be read (agreements.schema)"] }; }
  const problems = A.checkAgreements(doc);
  return problems.length ? { doc: EMPTY(), problems } : { doc, problems: [] };
}

/** When an agreement answered (its `used` lines). */
export const usesOf = (id, lines) => lines.filter(l => l.agreement === id && l.result === "used").map(l => l.at);

/** Each agreement with what it answered in its window, and whether it is void (the flow changed or is gone) or ended. */
export function agreementsView(now = new Date().toISOString(), home = HOME) {
  const { doc, problems } = readAgreements(home);
  const lines = journalLines(home);
  const agreements = doc.agreements.map(a => {
    const here = flowOf(a.space, a.chart, a.flow);
    const used = A.usedInWindow(a, usesOf(a.id, lines), now);
    return { ...a, used, ...(!here || here.digest !== a.digest ? { void: true } : {}), ...(Date.parse(now) > Date.parse(a.until) ? { ended: true } : {}) };
  });
  return { paused: doc.paused, agreements, ...(problems.length ? { problems } : {}) };
}

/**
 * What an agreement on this step would be (`GET /api/agreements/offer`): the digest a give sends back, and why it may
 * not be given (agreementProblems at the give).
 * @param {{ space?: string, chart: string, flow: string, step: string }} at
 */
export function offerOf({ space, chart, flow, step }) {
  const here = flowOf(space, chart, flow);
  if (!here) return { problems: [`no flow ${flow} of the chart ${chart} on this machine, approved as it is`] };
  const problems = A.agreementProblems({ agreement: { space, chart, flow, step, answer: "yes" }, item: { kind: "step", space, chart, flow, step }, flow: here.flow });
  return { digest: here.digest, problems };
}

const ID_CHARS = "abcdefghijklmnopqrstuvwxyz0123456789";
const newId = () => `a_${Array.from({ length: 8 }, () => ID_CHARS[randomInt(ID_CHARS.length)]).join("")}`;
const fail = (status, body) => ({ status, body });

/**
 * The owner gives an agreement (`POST /api/agreements/give`): `{ space?, chart, flow, step, limits, until, digest }`.
 * 400 for a malformed body, 409 `{ problems }` when it may not be given or the file is broken, 409
 * `{ error: "changed", digest }` when the flow's approval changed since it was shown; 200 `{ agreement }`.
 */
export function give(body, now = new Date().toISOString(), home = HOME) {
  const { doc, problems: broken } = readAgreements(home);
  if (broken.length) return fail(409, { error: "the agreements file is not valid: repair or remove it", problems: broken });
  const b = body && typeof body === "object" && !Array.isArray(body) ? body : {};
  const extra = Object.keys(b).filter(k => !["space", "chart", "flow", "step", "limits", "until", "digest"].includes(k));
  if (extra.length) return fail(400, { error: "bad input", problems: extra.map(k => `${k}: unknown key (an agreement answers yes only, set by the server)`) });
  const a = { id: newId(), ...(b.space !== undefined ? { space: b.space } : {}), chart: b.chart, flow: b.flow, step: b.step, answer: "yes", limits: b.limits, until: b.until, digest: b.digest, givenAt: now };
  if (typeof a.until === "string" && !Number.isNaN(Date.parse(a.until))) a.until = new Date(Date.parse(a.until)).toISOString();
  const shape = A.checkAgreements({ schema: A.AGREEMENTS_SCHEMA, paused: false, agreements: [a] }).map(p => p.replace(/^agreements\[0\]\./, ""));
  if (shape.length) return fail(400, { error: "bad input", problems: shape });
  const offer = offerOf(a);
  if (!offer.digest) return fail(409, { problems: offer.problems });
  if (offer.digest !== a.digest) return fail(409, { error: "changed", digest: offer.digest });
  if (offer.problems.length) return fail(409, { problems: offer.problems });
  if (doc.agreements.some(x => (x.space ?? undefined) === (a.space ?? undefined) && x.chart === a.chart && x.flow === a.flow && x.step === a.step))
    return fail(409, { problems: ["an agreement on this step already exists: take it back first"] });
  writePrivate(agreementsPath(home), { ...doc, agreements: [...doc.agreements, a] });
  journal("given", a, { at: now }, home);
  return { status: 200, body: { agreement: a } };
}

/** Takes one back (`POST /api/agreements/revoke { id }`): 404 for an unknown id. Nothing it answered is undone. */
export function revoke(id, now = new Date().toISOString(), home = HOME) {
  const { doc, problems } = readAgreements(home);
  if (problems.length) return fail(409, { error: "the agreements file is not valid: repair or remove it", problems });
  const a = doc.agreements.find(x => x.id === id);
  if (!a) return fail(404, { error: `no agreement ${id}` });
  writePrivate(agreementsPath(home), { ...doc, agreements: doc.agreements.filter(x => x.id !== id) });
  journal("revoked", a, { at: now }, home);
  return { status: 200, body: { revoked: id } };
}

/**
 * A removed instance loses its agreements (alta-decisions-0.1 §3): each agreement of the instance `space`/`chart`
 * (`space` absent or `machine` for the machine scope) leaves the file, journaled `ended`. Returns how many ended; a
 * file that is not valid is left as it is (its agreements are never used anyway).
 */
export function endInstance(space, chart, now = new Date().toISOString(), home = HOME) {
  const { doc, problems } = readAgreements(home);
  if (problems.length || !Array.isArray(doc?.agreements)) return 0;
  const sp = space === "machine" ? undefined : space ?? undefined;
  const gone = doc.agreements.filter(x => (x.space ?? undefined) === sp && x.chart === chart);
  if (!gone.length) return 0;
  writePrivate(agreementsPath(home), { ...doc, agreements: doc.agreements.filter(x => !gone.includes(x)) });
  for (const a of gone) journal("ended", a, { at: now }, home);
  return gone.length;
}

/**
 * A removed space loses its agreements (RFC 0020 §10, alta-decisions-0.1 §3): each agreement of an instance of that
 * space leaves the file, journaled `ended`, even one whose instance's own removal did not end it. Returns how many.
 */
export function endSpace(space, now = new Date().toISOString(), home = HOME) {
  if (typeof space !== "string" || !space || space === "machine") return 0;
  const { doc, problems } = readAgreements(home);
  if (problems.length || !Array.isArray(doc?.agreements)) return 0;
  const gone = doc.agreements.filter(x => x.space === space);
  if (!gone.length) return 0;
  writePrivate(agreementsPath(home), { ...doc, agreements: doc.agreements.filter(x => !gone.includes(x)) });
  for (const a of gone) journal("ended", a, { at: now }, home);
  return gone.length;
}

/** Stops them all at once, or lets them answer again. */
export function setPaused(paused, home = HOME) {
  const { doc, problems } = readAgreements(home);
  if (problems.length) return fail(409, { error: "the agreements file is not valid: repair or remove it", problems });
  writePrivate(agreementsPath(home), { ...doc, paused });
  return { status: 200, body: { paused } };
}

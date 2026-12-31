// The sign-ins of the machine's connections, read (RFC 0038 §3): each installed instance's sign-ins (its bound
// providers' rows, its chart's own `signins`, the sites of its browser needs bound to the agent's own browser) and
// their proofs, read read-only and kept with when they were read and since when they are so, in
// ~/.local/state/alta/signins.json (mode 600). The machine's document lists them under its connections
// (core/system/signins.ts). A proof is read at most once every READ_EVERY_MS, unless the owner asks
// (`POST /api/system/signins/check`); the same check of one space is read once for every instance that asks it.
//
//   signinReleases(releases)        the releases as the core's `withSignins` reads them
//   signinTargets(releases, carries) [{ key, check, chart, space }] every sign-in with its proof (the accounts' once)
//   storedReadings()                the readings kept, by key
//   readSignins(releases, { force?, only?, now?, check? })   reads the stale ones (all with force, those `only`
//                                   keeps otherwise), keeps them, returns all
//   signinsOfRun(executor, args)    the machine's sign-ins a sign-in or connect run stands for, as an `only`

import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { randomBytes } from "node:crypto";
import { HOME } from "../lib/paths.mjs";
import { core } from "../lib/core.mjs";

const N = await core("charts/needs.ts");
const A = await core("charts/asked.ts");
const V = await core("charts/values.ts");
const SI = await core("system/signins.ts");
const S = await core("system/document.ts");

export const READ_EVERY_MS = 30 * 60 * 1000;
export const signinsPath = (home = HOME) => join(home, ".local/state/alta/signins.json");
const readJson = f => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };
const isText = t => t && typeof t === "object" && typeof t.en === "string" && t.en.trim() && typeof t.fr === "string" && t.fr.trim();

/** The scope of a release as the document names it: its space (or `machine`), and its project. */
function whereOf({ record, raw, chart }) {
  const project = typeof record.project === "string" ? record.project : undefined;
  return { space: project ? record.space : S.releaseScope(raw ?? chart, record), ...(project ? { project } : {}) };
}

/** The releases of the machine as `withSignins` reads them (core/system/signins.ts SigninRelease). */
export function signinReleases(releases) {
  return releases.filter(r => r.record && (r.raw ?? r.chart)).map(r => {
    const c = A.withAsked(r.raw ?? r.chart);
    const chosen = r.chosen ?? {};
    const bindings = Object.fromEntries(Object.entries(r.record.bindings ?? {}).filter(([, v]) => typeof v === "string" && N.provider(v)));
    const signins = Object.entries(c.signins ?? {}).filter(([, s]) => s && typeof s.use === "string" && V.holds(s.when, chosen))
      .map(([id, s]) => ({ id, use: s.use, args: s.args && typeof s.args === "object" ? s.args : {}, ...(s.proof ? { proof: s.proof } : {}) }));
    const sites = Object.entries(N.needsOf(c)).filter(([, n]) => n.kind === "browser").map(([need, n]) => ({ need, sites: N.sitesOf(n) })).filter(x => x.sites.length);
    const talk = r.record.talk && typeof r.record.talk === "object" ? Object.fromEntries(Object.entries(r.record.talk).filter(([, v]) => typeof v === "string")) : null;
    return { chart: r.record.chart, ...whereOf(r), ...(c.connects ? { connector: true } : {}), ...(talk && Object.keys(talk).length ? { talk } : {}), ...(isText(c.title) ? { title: { en: c.title.en, fr: c.title.fr } } : {}), bindings, signins, sites };
  });
}

/**
 * Every sign-in with the proof that says whether it holds: each account's once for the machine (used or not, RFC 0038
 * §5), the sign-in that connects each channel once for the machine too, and each instance's channels, own sign-ins and
 * sites.
 */
export function signinTargets(rels, carries) {
  const out = [...SI.accountSignins(carries), ...SI.channelSignins(carries)].map(a => ({ key: SI.accountSigninKey(a.provider, a.step), check: a.proof, chart: "", space: "machine" }));
  for (const r of rels) {
    const env = { chart: r.chart, space: r.space };
    for (const p of new Set(Object.values(r.bindings))) {
      if (N.providerConnection(p) !== "channel") continue;
      for (const s of SI.providerSignins(r, p)) if (s.proof) out.push({ key: SI.signinKey(r, `signin-${s.id}`), check: s.proof, ...env });
    }
    for (const s of r.signins) if (s.proof && typeof s.proof === "object") out.push({ key: SI.signinKey(r, `signin-${s.id}`), check: s.proof, ...env });
    for (const n of r.sites) {
      if (r.bindings[n.need] !== N.SIGNIN_BROWSER) continue;
      n.sites.forEach((site, i) => out.push({ key: SI.signinKey(r, `signin-need-${n.need}-site-${i + 1}`), check: { type: "browser", site }, ...env }));
    }
  }
  return out;
}

/**
 * The proof a sign-in run stands for, as `{ type, tool | service }`: the account it signed in. Only the executors
 * that sign an account in on their own; another run says nothing of a sign-in.
 */
export function signedProofOf(executor, args) {
  if (executor === "signin.cli" && typeof args?.tool === "string") return { type: "signin", tool: args.tool };
  if (executor === "llm.signin" && typeof args?.mind === "string") return { type: "signin", tool: args.mind };
  if (executor === "connector.connect" && typeof args?.id === "string") return { type: "account", service: args.id };
  return null;
}
const signedKey = p => `${p.type}:${p.tool ?? p.service}`;
/** The key of a check, as `signedProofOf` names it (a signin check may name its tool `mind`). */
const checkKey = c => (c?.type === "signin" ? `signin:${c.tool ?? c.mind}` : c?.type === "account" ? `account:${c.service}` : null);

/**
 * The executors that connect something or sign in, and those that change the runtime every channel answers through
 * (`runtime.link`, `runtime.update`, …): what was read before one of their runs says nothing any more.
 */
const SIGNS = /^((channel|signin|llm|connector|browser|runtime)\.|flow\.secret$)/;
/**
 * Notes that a run that signs in, connects or changes the runtime ended well now (the owner's or the guard's): every reading made before it is read again at the next
 * document, whatever its age (`changed`), and the next reading that passes for the account it signed in dates from it.
 */
export function noteSignedIn(executor, args, { now = Date.now(), home = HOME } = {}) {
  if (!SIGNS.test(String(executor))) return;
  const p = signedProofOf(executor, args), at = new Date(now).toISOString();
  const d = readJson(signinsPath(home)) ?? {};
  const refused = { ...(d.refused ?? {}) };
  if (p) delete refused[signedKey(p)];
  try { keep(d.readings ?? {}, home, { signed: { ...(d.signed ?? {}), ...(p ? { [signedKey(p)]: at } : {}) }, changed: at, refused }); } catch { /* said again by the next sign-in */ }
}

/**
 * The accounts their provider refuses (`refused`, by the tool that keeps them): since when, and when it was last asked.
 * A tool's own status goes on saying "signed in" for an account whose token was revoked: once the provider refused it,
 * the check `signin` fails until it answers again or the owner signs in again (server/checks/signin.mjs).
 * @returns {{ at: string, askedAt: string } | null}
 */
export function refusedOf(tool, home = HOME) {
  const r = storedRefused(home)[refusedKey(tool)];
  return r && typeof r.at === "string" && typeof r.askedAt === "string" ? r : null;
}
/** How an account is named there: by the tool that keeps it, or as its check names it ("account:google"). */
const refusedKey = tool => (tool.includes(":") ? tool : `signin:${tool}`);
/** Keeps what the provider just said of the account a tool keeps: refused, or not. */
export function noteRefused(tool, refused, { now = Date.now(), home = HOME } = {}) {
  const before = refusedOf(tool, home);
  if (!refused && !before) return;
  const at = new Date(now).toISOString(), all = { ...storedRefused(home) };
  if (refused) all[refusedKey(tool)] = { at: before?.at ?? at, askedAt: at }; else delete all[refusedKey(tool)];
  try { keep(storedReadings(home), home, { refused: all }); } catch { /* asked again at the next reading */ }
}
/**
 * The machine's own sign-ins a run that signs in or connects stands for, as a filter of `signinTargets`: a channel's
 * (`channel.*` with its `channel`), every channel's (`runtime.*`), the secret of a flow (`flow.secret`), a site
 * of a browser (`browser.signin`), or the account `signedProofOf` names, whoever asks for it (the machine or a chart). Null for any other run. What the System
 * pages show as connected is read from these alone, so they are read at once after the run (refresh.mjs
 * refreshSignedIn), before the slower reading of every other one.
 */
export function signinsOfRun(executor, args) {
  if (!SIGNS.test(String(executor))) return null;
  if (String(executor).startsWith("runtime.")) return tg => tg.space === "machine" && !tg.chart && tg.check?.type === "channel";
  // A secret of a flow: every chart of its space that asks it.
  if (executor === "flow.secret") return tg => tg.check?.type === "flow-secret" && tg.check.name === args?.name && (tg.space === "machine" ? "default" : tg.space) === (args?.space ?? "default");
  // A site of an agent's browser: each chart of its space that asks it.
  if (executor === "browser.signin") return tg => tg.check?.type === "browser" && tg.check.site === args?.site && (tg.space === "machine" ? "default" : tg.space) === (args?.space ?? "default");
  const channel = String(executor).startsWith("channel.") && typeof args?.channel === "string" ? args.channel : null;
  const p = channel ? null : signedProofOf(executor, args);
  if (!channel && !p) return null;
  const key = p ? signedKey(p) : null;
  // An account is one for the machine: a chart that asks for it itself (the Google chart) shows it signed in too.
  return tg => (channel ? tg.space === "machine" && !tg.chart && tg.check?.type === "channel" && tg.check.id === channel : checkKey(tg.check) === key);
}
const storedSigned = home => { const d = readJson(signinsPath(home)); return d?.signed && typeof d.signed === "object" ? d.signed : {}; };
const storedRefused = home => { const d = readJson(signinsPath(home)); return d?.refused && typeof d.refused === "object" ? d.refused : {}; };
const storedChanged = home => { const d = readJson(signinsPath(home)); return typeof d?.changed === "string" ? d.changed : undefined; };

export function storedReadings(home = HOME) {
  const d = readJson(signinsPath(home));
  return d && typeof d === "object" && d.readings && typeof d.readings === "object" ? d.readings : {};
}

function keep(readings, home, { signed = storedSigned(home), changed = storedChanged(home), refused = storedRefused(home) } = {}) {
  const path = signinsPath(home);
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const tmp = `${path}.${randomBytes(3).toString("hex")}`;
  writeFileSync(tmp, JSON.stringify({ readings, ...(Object.keys(signed).length ? { signed } : {}), ...(changed ? { changed } : {}), ...(Object.keys(refused).length ? { refused } : {}) }) + "\n", { mode: 0o600 });
  renameSync(tmp, path);
}

/**
 * Reads the proofs not read for READ_EVERY_MS, or not since the last sign-in run (every one with `force`), keeps the readings (those of sign-ins no
 * longer on the machine are dropped) and returns them. Two readings may overlap (the document's, slow, and the one a
 * sign-in just asked for): what the later one read is never written over by the one that began before it. `check(k, env)`: how one check is run (the server's runCheck).
 * Never throws: a check that throws is `unverifiable`.
 */
/**
 * @param {any[]} releases
 * @param {{ force?: boolean, only?: (tg: { key: string, check: any, chart: string, space: string }) => boolean, now?: number, check?: (k: any, env: any) => Promise<any>, home?: string, carries?: (p: any) => boolean }} [opts]
 */
export async function readSignins(releases, { force = false, only, now = Date.now(), check, home = HOME, carries } = {}) {
  const run = check ?? (await import("../checks/index.mjs")).runCheck;
  const targets = signinTargets(signinReleases(releases), carries);
  const before = storedReadings(home);
  const signed = storedSigned(home), changed = storedChanged(home);
  const at = new Date(now).toISOString();
  const shared = new Map();
  const next = {};
  for (const tg of targets) {
    const old = before[tg.key];
    const fresh = old && typeof old.readAt === "string" && now - Date.parse(old.readAt) < READ_EVERY_MS && !(changed && old.readAt <= changed);
    // `only`: those targets read now, every other one kept as it was read.
    if (only && !only(tg)) { if (old) next[tg.key] = old; continue; }
    if (!only && !force && fresh) { next[tg.key] = old; continue; }
    const same = `${tg.space}|${JSON.stringify(tg.check)}`;
    if (!shared.has(same)) {
      shared.set(same, (async () => {
        try { return await run(tg.check, { home, map: null, bridges: null, ...(tg.chart ? { chart: tg.chart } : {}), ...(tg.space !== "default" && tg.space !== "machine" ? { space: tg.space } : {}) }); }
        catch { return { status: "unverifiable" }; }
      })());
    }
    const res = await shared.get(same);
    // A channel that stopped is still signed in: it is started again (channel.reconnect), never signed in to again.
    const status = res?.status === "fail" && res.reason === "stopped" ? "pass" : ["pass", "fail", "unverifiable"].includes(res?.status) ? res.status : "unverifiable";
    // An unverifiable reading keeps what was known: a sign-in is not said lost because a program did not answer.
    // Read before a run that changed it (a runtime that restarts does not answer yet): it is read again at the next document.
    if (status === "unverifiable" && old) { next[tg.key] = { ...old, readAt: changed && old.readAt <= changed ? old.readAt : at }; continue; }
    // Signed in again since the last reading (a renewal that ended well): it holds since then, not since before.
    const again = status === "pass" && typeof signed[checkKey(tg.check)] === "string" && signed[checkKey(tg.check)] > (old?.since ?? "") ? signed[checkKey(tg.check)] : null;
    const since = again ?? (old?.status === status && old.since ? old.since : at);
    const grants = status === "pass" && Array.isArray(res?.grants) ? res.grants.filter(g => N.DIRECTIONS.includes(g)) : null;
    next[tg.key] = { status, readAt: at, since, ...(grants ? { grants } : {}), ...(typeof res?.expires === "string" && !Number.isNaN(Date.parse(res.expires)) ? { expires: res.expires } : {}) };
  }
  const meanwhile = storedReadings(home);
  for (const tg of targets) {
    const other = meanwhile[tg.key];
    if (other && other.readAt !== before[tg.key]?.readAt && other.readAt > (next[tg.key]?.readAt ?? "")) next[tg.key] = other;
  }
  try { keep(next, home); } catch { /* the readings are kept next time */ }
  return next;
}

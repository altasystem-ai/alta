// The tokens of Alta's own MCP server, one per instance (RFC 0020 §2, §6). A token is 32 random bytes, made by
// alta.connect, given once to the runtime's secret store (never written by Alta, never logged, never in an argument);
// the server keeps only its sha256, in the instance's folder:
//
//   <instance folder>/alta-token.json     { "hash": "sha256:<64 hex>", "at": "<ISO date>" }, mode 600
//
// A call's token tells the server the space and the chart: they come from the folder the matching record is in, never
// from the record's text or from the call. A space no longer in the spaces file has no token that works; a record taken
// away (alta.disconnect, an undo) stops its token at once.

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { HOME } from "../lib/paths.mjs";
import { listSpaces, spaceState } from "../spaces/paths.mjs";
import { CHART_ID, MACHINE, SCOPE, instanceDir } from "./instance.mjs";

export const TOKEN_FILE = "alta-token.json";
const HASH = /^sha256:[0-9a-f]{64}$/;

/** The record's hash of a token (a Buffer or a string). */
export const hashOf = token => `sha256:${createHash("sha256").update(token).digest("hex")}`;
export const tokenPath = (scope, chart, home = HOME) => join(instanceDir(scope, chart, home), TOKEN_FILE);

/**
 * A new token: { token, hash }. The token is a Buffer for the runtime's secret store (the receiver zeroes it once
 * written); the hash is what keepToken keeps once the runtime holds the token.
 */
export function newToken() {
  const token = Buffer.from(randomBytes(32).toString("base64url"), "utf8");
  return { token, hash: hashOf(token) };
}

/** Keeps the hash of an instance's token, replacing the one before (whose token stops working). */
export function keepToken(scope, chart, hash, { home = HOME, now = new Date() } = {}) {
  if (!SCOPE.test(String(scope)) || !CHART_ID.test(String(chart)) || !HASH.test(String(hash))) throw new Error("no instance or no hash");
  const dir = instanceDir(scope, chart, home);
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const p = join(dir, TOKEN_FILE), tmp = `${p}.alta-tmp`;
  writeFileSync(tmp, JSON.stringify({ hash, at: now.toISOString() }) + "\n", { mode: 0o600 });
  renameSync(tmp, p);
}

/** Takes an instance's token away: its token stops working at once. True when there was one. */
export function dropToken(scope, chart, home = HOME) {
  if (!SCOPE.test(String(scope)) || !CHART_ID.test(String(chart))) return false;
  const p = tokenPath(scope, chart, home);
  const had = readRecord(p) !== null;
  rmSync(p, { force: true });
  return had;
}

function readRecord(p) {
  try { const r = JSON.parse(readFileSync(p, "utf8")); return r && typeof r.hash === "string" && HASH.test(r.hash) ? r : null; } catch { return null; }
}

/** Does the server hold a token for this instance (the check alta-mcp)? Reads the record's shape only. */
export const hasToken = (scope, chart, home = HOME) => readRecord(tokenPath(scope, chart, home)) !== null;

/** The scopes whose instances may hold a token: the machine scope and each space of the spaces file. */
const scopes = home => [MACHINE, ...listSpaces(home).map(s => s.id).filter(id => SCOPE.test(String(id)) && id !== MACHINE)];
const chartsIn = (scope, home) => {
  const dir = scope === MACHINE ? join(home, ".local/state/alta/charts") : join(spaceState(scope, home), "charts");
  try { return readdirSync(dir).filter(id => CHART_ID.test(id)); } catch { return []; }
};

/**
 * The instance a token names: { space, chart, scope } (space null for the machine scope), or null. Every record is
 * compared in constant time; the token itself is never kept.
 */
export function instanceOfToken(token, home = HOME) {
  if (typeof token !== "string" || token.length < 32 || token.length > 128) return null;
  const want = Buffer.from(hashOf(token));
  let found = null;
  for (const scope of scopes(home)) for (const chart of chartsIn(scope, home)) {
    const r = readRecord(tokenPath(scope, chart, home));
    if (!r) continue;
    const got = Buffer.from(r.hash);
    if (got.length === want.length && timingSafeEqual(got, want) && !found) found = { scope, chart, space: scope === MACHINE ? null : scope };
  }
  return found;
}

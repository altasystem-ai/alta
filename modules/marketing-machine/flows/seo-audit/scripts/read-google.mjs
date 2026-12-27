// Reads the site's figures from Google, read only, through the machine's own Google connection (the program
// alta-google of the chart google-tools, on gog): Search Console for the property the block site names (the last 28
// days and the 28 before: queries, pages, clicks, impressions, positions; the generative AI report when Google
// answers it), and, when the block names one, the visits of the Google Analytics property by source. Writes them in
// the folder `google` as CSV files and source.json, for read-site to lay out beside the site's pages.
//
// It never fails the run for Google: not installed, not connected, Search Console not allowed, a property it cannot
// read, Google out of reach: source.json says so (`used: "none"`, `why`) and the audit says why and asks the owner for
// the one thing that unblocks it (allow Search Console on the connection, name the property), never for an export.
// It runs alta-google with a constant argv, never a write command; no token passes through it.
import { spawnSync } from "node:child_process";
import { accessSync, constants, writeFileSync } from "node:fs";
import { delimiter, join } from "node:path";
import { done, fileIn, folder, readJson, step, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.google);
const PROPERTY = /^(sc-domain:[a-z0-9.-]{1,253}|https?:\/\/[^\s"'<>]{1,300})$/;
const GA_PROPERTY = /^(properties\/)?[0-9]{1,20}$/;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const clean = s => String(s ?? "").replace(EMAIL, "•••").replace(/\s+/g, " ").trim().slice(0, 240);

/** alta-google on the PATH, else where its install links it (~/.local/bin). */
function program() {
  const dirs = [...String(process.env.PATH ?? "").split(delimiter), join(process.env.HOME ?? "", ".local/bin")];
  for (const d of dirs.filter(Boolean)) {
    const p = join(d, "alta-google");
    try { accessSync(p, constants.X_OK); return p; } catch {}
  }
  return null;
}

/** One read-only call: { code, json, error }. Exit 3 is "not connected", 4 "connected without that service". */
function ag(bin, args) {
  const r = spawnSync(bin, [...args, "--json"], { encoding: "utf8", timeout: 120_000, maxBuffer: 16 * 1024 * 1024, env: process.env });
  if (r.error) return { code: 127, json: null, error: `alta-google did not start (${r.error.code ?? r.error.message})` };
  let json = null;
  try { json = JSON.parse((r.stdout ?? "").trim().split("\n").pop() ?? ""); } catch {}
  const error = json && json.event === "error" ? clean(json.error) : r.status ? clean(r.stderr || r.stdout) : null;
  return { code: r.status ?? 1, json: error ? null : json, error };
}

const csvCell = v => { const s = String(v ?? ""); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
function writeCsv(name, header, rows) { writeFileSync(join(out, name), [header, ...rows].map(r => r.map(csvCell).join(",")).join("\n") + "\n"); }
const day = (iso, n) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/** Joins a period and the one before on their key: [key, clicks, impressions, ctr, position, the same before]. */
function joined(now, before, key) {
  const was = new Map(before.map(r => [r[key], r]));
  return now.map(r => { const b = was.get(r[key]); return [r[key], r.clicks, r.impressions, r.ctr, r.position, b?.clicks ?? "", b?.impressions ?? "", b?.position ?? ""]; });
}
const totals = q => { const r = q?.rows?.[0]; return r ? { clicks: r.clicks, impressions: r.impressions, ctr: r.ctr, position: r.position } : null; };

const source = { used: "none", readAt: new Date().toISOString() };
const finish = (en, fr) => { writeJson(join(out, "source.json"), source); done(en, fr); };

const tf = fileIn(input.reads.target, "target.json");
const target = tf ? (() => { try { return readJson(tf); } catch { return {}; } })() : {};
const bin = program();
if (!bin) { source.why = "no-module"; finish("Google not read: the Google tools are not installed on this machine", "Google n'a pas été lu : les outils Google ne sont pas installés sur cette machine"); }

const st = ag(bin, ["status"]);
const services = st.json?.services ?? {};
if (!st.json?.connected) { source.why = "not-connected"; finish("Google not read: no Google account is connected", "Google n'a pas été lu : aucun compte Google n'est connecté"); }
if (services.search_console !== true) { source.why = "no-search-console"; finish("Google not read: Search Console is not allowed on the Google connection", "Google n'a pas été lu : la connexion Google ne donne pas accès à Search Console"); }

// The property: the one the block names, else the only property of the account that matches the site's address.
let property = typeof target.property === "string" && PROPERTY.test(target.property.trim()) ? target.property.trim() : null;
if (!property) {
  const sites = ag(bin, ["searchconsole", "sites"]);
  const host = (() => { try { return new URL(String(target.address)).hostname.replace(/^www\./, ""); } catch { return null; } })();
  const match = host ? (sites.json ?? []).map(s => s.property).filter(p => p === `sc-domain:${host}` || (() => { try { return new URL(p).hostname.replace(/^www\./, "") === host; } catch { return false; } })()) : [];
  if (match.length !== 1) { source.why = "no-property"; source.detail = host ? `${match.length} properties of the account match ${host}` : "the block site names no property and no address"; finish("Google not read: the block site names no Search Console property", "Google n'a pas été lu : le bloc site ne nomme aucune propriété Search Console"); }
  property = match[0];
  source.propertyFrom = "address";
}
source.property = property;

const sc = (end, scope, dims) => ag(bin, ["searchconsole", "query", "--property", property, "--days", "28", ...(end ? ["--end", end] : []), "--scope", scope, "--dimensions", dims, "--max", "1000"]);
const first = sc(null, "web", "query");
if (first.error) { source.why = first.code === 4 ? "no-search-console" : "property-unreadable"; source.detail = first.error; finish(`Google not read: Search Console did not answer for ${property}`, `Google n'a pas été lu : Search Console n'a pas répondu pour ${property}`); }
const now = { from: first.json.from, to: first.json.to };
const beforeEnd = day(now.from, -1);
const before = { from: day(beforeEnd, -27), to: beforeEnd };
const q0 = sc(beforeEnd, "web", "query"), p1 = sc(null, "web", "page"), p0 = sc(beforeEnd, "web", "page"), t1 = sc(null, "web", ""), t0 = sc(beforeEnd, "web", "");
const failed = [q0, p1, p0, t1, t0].find(r => r.error);
if (failed) { source.why = "property-unreadable"; source.detail = failed.error; finish(`Google not read: Search Console did not answer for ${property}`, `Google n'a pas été lu : Search Console n'a pas répondu pour ${property}`); }

source.used = "search-console";
source.periods = { now, before };
source.totals = { now: totals(t1.json), before: totals(t0.json) };
writeCsv("queries.csv", ["query", "clicks", "impressions", "ctr", "position", "clicks_before", "impressions_before", "position_before"], joined(first.json.rows, q0.json.rows, "query"));
writeCsv("pages.csv", ["page", "clicks", "impressions", "ctr", "position", "clicks_before", "impressions_before", "position_before"], joined(p1.json.rows, p0.json.rows, "page"));

// The 16 months Search Console keeps, day by day: each audit holds the whole history, so nothing is asked of the
// owner to keep what came before the first reading. Missing it never fails the reading.
const h = ag(bin, ["searchconsole", "query", "--property", property, "--days", "480", "--scope", "web", "--dimensions", "date", "--max", "500"]);
if (h.error) source.history = { state: "unavailable", detail: h.error };
else {
  const days = [...(h.json.rows ?? [])].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  source.history = { state: "read", from: h.json.from, to: h.json.to, days: days.length };
  writeCsv("history.csv", ["date", "clicks", "impressions", "ctr", "position"], days.map(r => [r.date, r.clicks, r.impressions, r.ctr, r.position]));
}

// The generative AI report (AI Overviews, AI Mode): Google answers it only for some properties and search types.
const g1 = sc(null, "generative-ai", ""), g0 = sc(beforeEnd, "generative-ai", ""), gp1 = sc(null, "generative-ai", "page"), gp0 = sc(beforeEnd, "generative-ai", "page");
const gFail = [g1, g0, gp1, gp0].find(r => r.error);
if (gFail) source.generativeAi = { state: "unavailable", detail: gFail.error };
else if (!g1.json.rows.length && !gp1.json.rows.length) source.generativeAi = { state: "empty" };
else {
  source.generativeAi = { state: "read", totals: { now: totals(g1.json), before: totals(g0.json) } };
  writeCsv("generative-ai.csv", ["page", "clicks", "impressions", "ctr", "position", "clicks_before", "impressions_before", "position_before"], joined(gp1.json.rows, gp0.json.rows, "page"));
}

// Google Analytics: the visits by source, AI assistants marked, when the block names a GA4 property.
const ga = typeof target.analytics === "string" ? target.analytics.trim() : "";
if (!ga) source.analytics = { state: "not-asked" };
else if (!GA_PROPERTY.test(ga)) source.analytics = { state: "failed", detail: "the block site names no GA4 property id (digits)" };
else if (services.analytics !== true) source.analytics = { state: "not-allowed" };
else {
  const a1 = ag(bin, ["analytics", "sources", "--property", ga, "--days", "28"]);
  const a0 = a1.error ? a1 : ag(bin, ["analytics", "sources", "--property", ga, "--days", "28", "--end", day(a1.json.from, -1)]);
  if (a1.error || a0.error) source.analytics = { state: "failed", detail: (a1.error || a0.error) };
  else {
    const key = r => `${r.source} / ${r.medium}`;
    const was = new Map(a0.json.rows.map(r => [key(r), r]));
    const sum = (rows, k) => rows.filter(r => r.ai).reduce((n, r) => n + (Number(r[k]) || 0), 0);
    source.analytics = { state: "read", property: a1.json.property, periods: { now: { from: a1.json.from, to: a1.json.to }, before: { from: a0.json.from, to: a0.json.to } },
      ai: { now: { sessions: sum(a1.json.rows, "sessions"), key_events: sum(a1.json.rows, "key_events") }, before: { sessions: sum(a0.json.rows, "sessions"), key_events: sum(a0.json.rows, "key_events") } } };
    writeCsv("sources.csv", ["source", "medium", "ai", "sessions", "engaged_sessions", "key_events", "sessions_before", "key_events_before"],
      a1.json.rows.map(r => [r.source, r.medium, r.ai ? "yes" : "no", r.sessions, r.engaged_sessions, r.key_events, was.get(key(r))?.sessions ?? "", was.get(key(r))?.key_events ?? ""]));
  }
}

const t = source.totals.now;
finish(`Search Console read for ${property}: ${t?.clicks ?? 0} clicks, ${t?.impressions ?? 0} impressions (${now.from} to ${now.to})`
  + `${source.generativeAi.state === "read" ? ", generative AI report read" : ""}${source.analytics.state === "read" ? ", Analytics read" : ""}`, `Search Console lue pour ${property} : ${t?.clicks ?? 0} clics, ${t?.impressions ?? 0} impressions (${now.from} au ${now.to})`
  + `${source.generativeAi.state === "read" ? ", rapport sur l'IA générative lu" : ""}${source.analytics.state === "read" ? ", Analytics lu" : ""}`);

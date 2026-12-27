#!/usr/bin/env node
// tools/check-pr.mjs: what a pull request may change in this charts repository, and by whom (REVIEWING.md).
//
// It compares two folders, the base branch and the pull request (no git needed), and refuses:
//   pr.generated          any change to index.json, index.json.sig or archives/ (written by CI on main only)
//   pr.moderators-only    a change outside charts/, sources/<id>.json and publishers/ by someone who is not a moderator
//   pr.path               a path under charts/ or sources/ that is not charts/<id>/… or sources/<id>.json
//   pr.both               a chart both kept here (charts/<id>/) and pointed at (sources/<id>.json)
//   pr.delete             a chart or a pointer removed (a chart is withdrawn through moderation.json, never deleted)
//   pr.chart              no readable chart.json or plugin.json (for a pointer: no checkout of it at its commit)
//   pr.base-unread        a pointer whose version of the base branch cannot be fetched any more, changed by its publisher:
//                         nothing says its version moved up, so a moderator looks at it
//   pr.id                 its name (in chart.json, or in plugin.json for a plugin alone) differs from its folder or file name
//   pr.reserved-id        a new chart or publisher id with a reserved prefix or name
//   pr.taken              a new chart id that moderation.json already knows (ids stay reserved after a withdrawal)
//   pr.owner              a change to a chart whose owner is someone else
//   pr.owner-unknown      a change to a chart no CODEOWNERS line or publisher file ties to anyone
//   pr.publisher-unknown  a chart whose publisher has no publishers/<id>.json
//   pr.publisher-login    a chart whose publisher file names another login than the pull request's author
//   pr.publisher-change   a chart that changes publisher
//   pr.publisher-file     a publisher file added for someone else, with a tier other than community, or whose id,
//                         login or tier is changed by its publisher
//   pr.version            a chart whose files changed but whose version did not move up
//   pr.changes            a new version of a listed chart that does not say what changed, in English and in French
//                         (the index build refuses it after the merge)
//   pr.shareable          a chart that is not "privacy": "shareable" (a chart of content, a pack and a plugin alone have none)
//   pr.origin             a chart that says it is of another origin than community
//   pr.official           a chart of an official publisher (Alta) that is not a pointer to modules/<id> of Alta's own
//                         repository (modules/<chart>/plugins/<id> for a plugin alone), a chart that does not say
//                         "origin": "alta" there, or one proposed by someone who is not a moderator
//   pr.bundle-member      a bundle (a pack, "kind": "bundle") whose member is not a chart of this repository, is
//                         withdrawn, is another bundle, or has no version in the range the bundle gives
// Moderators (the logins on CODEOWNERS' /publishers/ line, and --moderators) may change the repository's own files
// and act for a publisher; nobody may touch what CI generates.
//
// usage: node tools/check-pr.mjs --base <dir> --head <dir> --author <login> [--checkouts <dir>]
//          [--base-checkouts <dir>] [--moderators a,b] [--stage <dir>] [--dirs-out <file>] [--json]
//   --checkouts       the pull request's pointers, each cloned at its commit into <dir>/<id>/ (tools/checkout-sources.mjs)
//   --base-checkouts  the same for the base branch's version of the pointers the pull request changes
//   --stage           writes a folder holding only what changed (base repo.json, the pull request's publishers,
//                     the changed charts and pointers), for `alta repo index` to lint and check digests
//   --dirs-out        writes the folder of every changed chart, one per line, for `alta lint` and the audit
// exit 0: allowed; 1: refused (the list says why); 64: usage. --author falls back to $PR_AUTHOR, --moderators to
// $CHARTS_MODERATORS.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, lstatSync, writeFileSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { readChart } from "./read-chart.mjs";

export const CHART_ID = /^[a-z][a-z0-9-]{1,40}$/;
export const PUBLISHER_ID = /^[a-z0-9][a-z0-9-]{1,38}$/;
export const RESERVED_PREFIXES = ["alta-", "core-", "openclaw-", "claude-", "official-"];
export const RESERVED_NAMES = ["alta", "alta-system", "altasystem", "openclaw", "anthropic", "claude", "official", "moderators", "tests", "docs", "index"];
/** Alta's own repository: the only source of the charts of an official publisher. */
export const ALTA_GIT = "https://github.com/altasystem-ai/alta";
export const GENERATED = [/^index\.json$/, /^index\.json\.sig$/, /^archives(\/|$)/];
const PRIVACY_KINDS = ["agent", "team", "module", "package", "skill"];
const SKIP = new Set([".git", "node_modules", ".DS_Store"]);
/** What CI writes at the root of the repository. The same name inside a chart is the chart's own, and is checked. */
const SKIP_AT_ROOT = new Set(["checkouts", "site"]);

const readJson = (p) => { try { return JSON.parse(readFileSync(p, "utf8")); } catch { return undefined; } };
const ENGINE = "ai.altasystem.engine", STORE = "ai.altasystem.store";
/** What an extension of a chart says (alta.chart/0.2, extensions). */
const extension = (chart, id) => chart?.extensions?.[id] ?? {};
/** Whether a chart says what its version changed, in English and in French. */
export const saysChanges = (chart) => bothTexts(extension(chart, STORE).changes);
export const bothTexts = (c) => ["en", "fr"].every((l) => typeof c?.[l] === "string" && c[l].trim() !== "");
const reserved = (id) => RESERVED_NAMES.includes(id) || RESERVED_PREFIXES.some((p) => id.startsWith(p));

/** Every file under a folder, as posix paths, without version control, dependencies and CI output. */
export function listFiles(root) {
  const out = new Map();
  const go = (d) => {
    if (!existsSync(d)) return;
    for (const name of readdirSync(d).sort()) {
      if (SKIP.has(name) || (d === root && SKIP_AT_ROOT.has(name))) continue;
      const p = join(d, name);
      const st = lstatSync(p);
      if (st.isDirectory()) go(p);
      else out.set(relative(root, p).split(sep).join("/"), st.isSymbolicLink() ? Buffer.from(`link:${p}`) : readFileSync(p));
    }
  };
  go(root);
  return out;
}

/** The files that differ between base and head: [{ path, status: "added" | "modified" | "deleted" }]. */
export function changedFiles(base, head) {
  const a = listFiles(base), b = listFiles(head);
  const out = [];
  for (const [p, bytes] of b) {
    if (!a.has(p)) out.push({ path: p, status: "added" });
    else if (!a.get(p).equals(bytes)) out.push({ path: p, status: "modified" });
  }
  for (const p of a.keys()) if (!b.has(p)) out.push({ path: p, status: "deleted" });
  return out.sort((x, y) => (x.path < y.path ? -1 : 1));
}

/** CODEOWNERS as [{ pattern, owners: ["login" | "org/team"] }] (owners without the @). */
export function readCodeowners(root) {
  const file = ["CODEOWNERS", ".github/CODEOWNERS", "docs/CODEOWNERS"].map((f) => join(root, f)).find((f) => existsSync(f));
  if (!file) return [];
  return readFileSync(file, "utf8").split("\n").map((l) => l.replace(/#.*/, "").trim()).filter(Boolean).map((l) => {
    const [pattern, ...owners] = l.split(/\s+/);
    return { pattern, owners: owners.filter((o) => o.startsWith("@")).map((o) => o.slice(1).toLowerCase()) };
  });
}
const logins = (owners) => owners.filter((o) => !o.includes("/"));

/** The publisher id of a chart: its author's name as an id (as `alta repo index` reads it). */
export function publisherOf(chart) {
  return String(chart?.author?.name ?? "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
}

/**
 * Is a version in a range (the extensions of Alta to the Agent Chart, "Requires"): comparators separated by a space,
 * all of which hold (`>=`, `>`, `<=`, `<`, `=`, `^x.y.z` same major, `~x.y.z` same minor).
 */
export function inRange(v, range) {
  return String(range).trim().split(/\s+/).every((c) => {
    const m = /^(\^|~|>=|<=|>|<|=)?(.+)$/.exec(c);
    if (!m) return false;
    const [op = "=", w] = [m[1], m[2]];
    const d = compareVersions(v, w), [maj, min] = String(w).split(".").map(Number), [vmaj, vmin] = String(v).split(".").map(Number);
    switch (op ?? "=") {
      case "^": return d >= 0 && (maj === 0 ? vmaj === 0 && vmin === min : vmaj === maj);
      case "~": return d >= 0 && vmaj === maj && vmin === min;
      case ">=": return d >= 0; case ">": return d > 0; case "<=": return d <= 0; case "<": return d < 0;
      default: return d === 0;
    }
  });
}

/** Semver order: <0, 0, >0. Pre-releases sort before their release. */
export function compareVersions(a, b) {
  const parse = (v) => { const [core, pre] = String(v).split("+")[0].split(/-(.*)/s); return { n: core.split(".").map(Number), pre: pre ? pre.split(".") : [] }; };
  const x = parse(a), y = parse(b);
  for (let i = 0; i < 3; i++) if ((x.n[i] ?? 0) !== (y.n[i] ?? 0)) return (x.n[i] ?? 0) - (y.n[i] ?? 0);
  if (!x.pre.length || !y.pre.length) return y.pre.length - x.pre.length;
  for (let i = 0; i < Math.max(x.pre.length, y.pre.length); i++) {
    const p = x.pre[i], q = y.pre[i];
    if (p === undefined) return -1;
    if (q === undefined) return 1;
    if (p === q) continue;
    const pn = /^\d+$/.test(p), qn = /^\d+$/.test(q);
    if (pn && qn) return Number(p) - Number(q);
    if (pn !== qn) return pn ? -1 : 1;
    return p < q ? -1 : 1;
  }
  return 0;
}

/**
 * Checks a pull request. Returns { ok, author, moderator, charts: [{ id, where, dir, version, publisher }],
 * publishers: [ids], problems: [{ path, rule, msg }] }.
 */
export function checkPr({ base, head, author, checkouts, baseCheckouts, moderators = [] }) {
  const problems = [];
  const say = (path, rule, msg) => problems.push({ path, rule, msg });
  const who = String(author ?? "").toLowerCase();
  const owners = readCodeowners(base);
  const mods = new Set([...logins(owners.find((o) => o.pattern === "/publishers/")?.owners ?? []), ...moderators.map((m) => m.toLowerCase())]);
  const moderator = mods.has(who);
  const changes = changedFiles(base, head);
  const chartIds = new Map(); // id -> Set of "charts" | "sources"
  const publisherFiles = [];

  for (const c of changes) {
    const p = c.path;
    if (GENERATED.some((re) => re.test(p))) { say(p, "pr.generated", "written by CI on the main branch only; a pull request never changes it"); continue; }
    let m;
    if ((m = p.match(/^charts\/([^/]+)\/.+/))) {
      if (!CHART_ID.test(m[1])) { say(p, "pr.path", `charts/${m[1]}: a chart id is lower case letters, digits and dashes, 2 to 41 characters`); continue; }
      if (!chartIds.has(m[1])) chartIds.set(m[1], new Set());
      chartIds.get(m[1]).add("charts");
    } else if (p.startsWith("charts/")) {
      say(p, "pr.path", "only chart folders go in charts/ (charts/<id>/chart.json and its files)");
    } else if ((m = p.match(/^sources\/([^/]+)\.json$/))) {
      if (!CHART_ID.test(m[1])) { say(p, "pr.path", `sources/${m[1]}.json: a chart id is lower case letters, digits and dashes, 2 to 41 characters`); continue; }
      if (!chartIds.has(m[1])) chartIds.set(m[1], new Set());
      chartIds.get(m[1]).add("sources");
    } else if (p.startsWith("sources/") && p !== "sources/README.md") {
      say(p, "pr.path", "only pointers go in sources/ (sources/<id>.json)");
    } else if ((m = p.match(/^publishers\/([^/]+)\.json$/))) {
      publisherFiles.push({ id: m[1], ...c });
    } else if (!moderator) {
      say(p, "pr.moderators-only", "only a moderator changes the repository's own files; a publisher changes charts/<id>/, sources/<id>.json and publishers/<own id>.json");
    }
  }

  const headPublisher = (pid) => readJson(join(head, "publishers", `${pid}.json`));
  const basePublisher = (pid) => readJson(join(base, "publishers", `${pid}.json`));
  const baseModeration = readJson(join(base, "moderation.json")) ?? {};
  const known = new Set(Object.keys(baseModeration).map((k) => k.split("@")[0]));
  const charts = [];

  for (const [id, kinds] of chartIds) {
    const inBase = { charts: existsSync(join(base, "charts", id)), sources: existsSync(join(base, "sources", `${id}.json`)) };
    const inHead = { charts: existsSync(join(head, "charts", id, "chart.json")) || existsSync(join(head, "charts", id)), sources: existsSync(join(head, "sources", `${id}.json`)) };
    const where = inHead.charts ? `charts/${id}/` : `sources/${id}.json`;
    if (inHead.charts && inHead.sources) { say(where, "pr.both", `${id} is both kept here and pointed at: keep one`); continue; }
    if (!inHead.charts && !inHead.sources) {
      if (!moderator) say(inBase.charts ? `charts/${id}/` : `sources/${id}.json`, "pr.delete", "a chart is withdrawn by a moderator in moderation.json, never deleted");
      continue;
    }
    const existed = inBase.charts || inBase.sources;
    // Who owns it: CODEOWNERS' line for it, and the publisher file of the base chart kept here.
    const line = owners.find((o) => o.pattern === `/charts/${id}/` || o.pattern === `/sources/${id}.json`);
    const ownerLogins = new Set(logins(line?.owners ?? []));
    const baseDir = inBase.charts ? join(base, "charts", id) : baseCheckouts ? join(baseCheckouts, id) : undefined;
    const baseChart = baseDir ? readChart(baseDir) : undefined;
    const basePub = baseChart ? publisherOf(baseChart) : undefined;
    if (basePub) { const g = basePublisher(basePub)?.github; if (typeof g === "string") ownerLogins.add(g.toLowerCase()); }
    if (existed && !baseChart && !moderator) say(where, "pr.base-unread", `the version listed now cannot be read, so nothing says this one comes after it: a moderator makes the change`);
    if (existed && !moderator) {
      if (!ownerLogins.size) say(where, "pr.owner-unknown", `nothing ties ${id} to a publisher yet: a moderator adds its CODEOWNERS line first`);
      else if (!ownerLogins.has(who)) say(where, "pr.owner", `${id} belongs to another publisher; only its publisher or a moderator changes it`);
    }
    const dir = inHead.charts ? join(head, "charts", id) : checkouts ? join(checkouts, id) : undefined;
    const chart = dir ? readChart(dir) : undefined;
    // Alta's own chart: its publisher is official, which only a moderator can write in publishers/<id>.json.
    const official = !!chart && headPublisher(publisherOf(chart))?.tier === "official";
    if (!existed) {
      if (!official && reserved(id)) say(where, "pr.reserved-id", `${id} is reserved (${RESERVED_PREFIXES.join(", ")} and a few names)`);
      if (known.has(id)) say(where, "pr.taken", `${id} was listed before; an id stays reserved after a withdrawal`);
    }
    if (!chart) { say(where, "pr.chart", inHead.charts ? "no readable chart.json or plugin.json" : "no checkout of the pointer at its commit (tools/checkout-sources.mjs)"); continue; }
    if (chart.name !== id) say(where, "pr.id", `${chart.plugin ? "plugin.json" : "chart.json"} says ${JSON.stringify(chart.name)}, the ${inHead.charts ? "folder" : "file"} says ${id}`);
    const pub = publisherOf(chart);
    const pubFile = headPublisher(pub);
    if (!pub || !pubFile) say(where, "pr.publisher-unknown", `its publisher ${pub || "(none)"} has no file publishers/${pub || "<id>"}.json`);
    else if (!moderator && String(pubFile.github ?? "").toLowerCase() !== who) say(where, "pr.publisher-login", `publishers/${pub}.json names another login than the author of this pull request`);
    if (basePub && pub !== basePub && !moderator) say(where, "pr.publisher-change", `the publisher was ${basePub}; a chart changes publisher only through a moderator`);
    if (baseChart && typeof chart.version === "string" && typeof baseChart.version === "string" && compareVersions(chart.version, baseChart.version) <= 0) {
      say(where, "pr.version", `its files changed but its version did not move up from ${baseChart.version}: a published version never changes`);
    }
    // A plugin alone has no field for it: its pointer says what changed.
    const ptr = inHead.sources ? readJson(join(head, "sources", `${id}.json`)) : undefined;
    if (baseChart && !(chart.plugin ? bothTexts(ptr?.changes) : saysChanges(chart))) say(where, "pr.changes", `version ${chart.version} does not say what changed: "changes": { "en": "…", "fr": "…" } in ${chart.plugin ? `sources/${id}.json` : `extensions["${STORE}"]`}`);
    if (baseModeration[`${id}@${chart.version}`] && (!baseChart || baseChart.version !== chart.version)) {
      say(where, "pr.version", `${id}@${chart.version} was already reviewed: a published version never changes`);
    }
    const engine = extension(chart, ENGINE);
    if (official) {
      if (!moderator) say(where, "pr.official", "only a moderator lists a chart of Alta");
      const placed = chart.plugin ? new RegExp(`^modules/[a-z0-9-]+/plugins/${id}$`).test(ptr?.path ?? "") : ptr?.path === `modules/${id}`;
      if (ptr?.git !== ALTA_GIT || !placed) say(where, "pr.official", `${chart.plugin ? "a plugin" : "a chart"} of Alta is a pointer to ${chart.plugin ? `modules/<chart>/plugins/${id}` : `modules/${id}`} of ${ALTA_GIT} (tools/point-alta.mjs writes it)`);
      if (!chart.plugin && engine.origin !== "alta") say(where, "pr.official", `a chart of Alta says "origin": "alta" in extensions["${ENGINE}"]`);
    } else {
      if (!chart.plugin && (engine.kind === undefined || PRIVACY_KINDS.includes(engine.kind)) && extension(chart, STORE).privacy !== "shareable") say(where, "pr.shareable", `a chart in a public repository says "privacy": "shareable" in extensions["${STORE}"], so that the privacy check reads its files`);
      if (engine.origin !== undefined && engine.origin !== "community") say(where, "pr.origin", "a chart here never says it is of another origin (the badge comes from the review)");
    }
    if (engine.kind === "bundle") for (const m of Array.isArray(engine.requires?.charts) ? engine.requires.charts : []) {
      const mid = String(m?.id ?? "");
      const mc = readChart(join(head, "charts", mid)) ?? (checkouts && existsSync(join(head, "sources", `${mid}.json`)) ? readChart(join(checkouts, mid)) : undefined);
      const listed = mc || existsSync(join(head, "sources", `${mid}.json`));
      if (!listed) say(where, "pr.bundle-member", `${mid} is not a chart of this repository: a bundle lists published charts only`);
      else if (Object.entries(baseModeration).some(([k, v]) => v?.withdrawn && (mc ? k === `${mid}@${mc.version}` : k.split("@")[0] === mid))) say(where, "pr.bundle-member", `${mid} was withdrawn`);
      else if (extension(mc, ENGINE).kind === "bundle") say(where, "pr.bundle-member", `${mid} is a bundle: a bundle never lists another`);
      else if (mc && typeof m.version === "string" && !inRange(mc.version, m.version)) say(where, "pr.bundle-member", `${mid} is at ${mc.version} here, outside ${m.version}`);
    }
    charts.push({ id, where, dir, version: chart.version, publisher: pub, kinds: [...kinds] });
  }

  for (const f of publisherFiles) {
    const path = `publishers/${f.id}.json`;
    if (f.status === "deleted") { if (!moderator) say(path, "pr.publisher-file", "a publisher file is removed by a moderator only"); continue; }
    const now = headPublisher(f.id), before = f.status === "modified" ? basePublisher(f.id) : undefined;
    if (!now) { say(path, "pr.publisher-file", "not JSON"); continue; }
    if (moderator) continue;
    if (f.status === "added") {
      if (!PUBLISHER_ID.test(f.id) || now.id !== f.id) say(path, "pr.publisher-file", "its id is its file name: lower case letters, digits and dashes, 2 to 39 characters");
      if (reserved(f.id)) say(path, "pr.reserved-id", `${f.id} is reserved`);
      if (String(now.github ?? "").toLowerCase() !== who) say(path, "pr.publisher-file", "a publisher adds their own file: its github login is the author of the pull request");
      if (now.tier !== undefined && now.tier !== "community") say(path, "pr.publisher-file", "a new publisher is community; a moderator sets verified after checking who they are");
    } else {
      if (String(before?.github ?? "").toLowerCase() !== who) say(path, "pr.publisher-file", "only the publisher it names (or a moderator) changes this file");
      for (const k of ["id", "github", "tier"]) if (JSON.stringify(before?.[k]) !== JSON.stringify(now[k])) say(path, "pr.publisher-file", `${k} is changed by a moderator only`);
    }
  }
  return { ok: problems.length === 0, author: who, moderator, charts, publishers: publisherFiles.map((f) => f.id), changes: changes.length, problems };
}

/** A folder holding only what the pull request changed, for `alta repo index` (lint and digests). */
export function stage(result, { base, head }, out) {
  mkdirSync(join(out, "publishers"), { recursive: true });
  mkdirSync(join(out, "charts"), { recursive: true });
  mkdirSync(join(out, "sources"), { recursive: true });
  cpSync(join(base, "repo.json"), join(out, "repo.json"));
  writeFileSync(join(out, "moderation.json"), "{}\n");
  if (existsSync(join(head, "publishers"))) cpSync(join(head, "publishers"), join(out, "publishers"), { recursive: true });
  for (const c of result.charts) {
    if (c.where.startsWith("charts/")) cpSync(join(head, "charts", c.id), join(out, "charts", c.id), { recursive: true });
    else cpSync(join(head, "sources", `${c.id}.json`), join(out, "sources", `${c.id}.json`));
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const args = process.argv.slice(2);
  const opt = (name) => { const i = args.indexOf(name); return i < 0 ? undefined : args[i + 1]; };
  const base = opt("--base"), head = opt("--head");
  const author = opt("--author") ?? process.env.PR_AUTHOR;
  if (!base || !head || !author) {
    console.error("usage: node tools/check-pr.mjs --base <dir> --head <dir> --author <login> [--checkouts <dir>] [--base-checkouts <dir>] [--moderators a,b] [--stage <dir>] [--dirs-out <file>] [--json]");
    process.exit(64);
  }
  const moderators = String(opt("--moderators") ?? process.env.CHARTS_MODERATORS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const abs = (p) => (p ? resolve(p) : undefined);
  const r = checkPr({ base: resolve(base), head: resolve(head), author, checkouts: abs(opt("--checkouts")), baseCheckouts: abs(opt("--base-checkouts")), moderators });
  if (r.ok && opt("--stage")) stage(r, { base: resolve(base), head: resolve(head) }, resolve(opt("--stage")));
  if (opt("--dirs-out")) writeFileSync(resolve(opt("--dirs-out")), r.charts.filter((c) => c.dir).map((c) => c.dir).join("\n") + (r.charts.length ? "\n" : ""));
  if (args.includes("--json")) console.log(JSON.stringify({ schema: "alta.check-pr/1", ...r }, null, 2));
  else {
    console.log(`${r.changes} file(s) changed by ${r.author}${r.moderator ? " (moderator)" : ""}; charts: ${r.charts.map((c) => `${c.id}@${c.version}`).join(", ") || "none"}`);
    for (const p of r.problems) console.log(`  ${p.rule} ${p.path}: ${p.msg}`);
    console.log(r.ok ? "Allowed." : `Refused: ${r.problems.length} problem(s).`);
  }
  process.exit(r.ok ? 0 : 1);
}

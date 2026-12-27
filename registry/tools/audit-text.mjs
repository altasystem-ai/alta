#!/usr/bin/env node
// tools/audit-text.mjs: the automated audit of a chart's files (REVIEWING.md, "What the checks look at").
//
// Two gates, no dependency, nothing run from the chart:
//   1. file types: only text (.md, .txt, .json, LICENSE, NOTICE, COPYING) and images (.png, .webp, .jpg, .jpeg)
//      whose bytes are what their name says; no executable bit, no link, no archive, no binary, no hidden file;
//   2. text heuristics: hidden or bidirectional Unicode, zero-width characters, long encoded blobs, a download piped
//      into a shell, instructions to ignore rules or to send secrets away, credential stores, addresses whose host the
//      chart does not declare in external.services.
// A chart of an official publisher (Alta: publishers/<id>.json, "tier": "official") holds the programs of Alta OS, which
// are read and tested in Alta's own repository: only links, archives and unreadable files stop it.
// A finding names the file, the line and the rule, never the text it found: a report can be printed and posted.
//
// Status, the vocabulary of the index (alta.index/0.1): pass (no finding), warn (only findings a person may read
// past: an undeclared host, an encoded blob), review (a moderator must read it: hidden characters, a pipe to a
// shell, an instruction to ignore rules or send secrets, a credential store), error (a file the audit cannot read
// as text or image, or a file of a type a chart may not hold).
//
// usage:
//   node tools/audit-text.mjs <chart folder>... [--json] [--summary] [--fail-on error|review|warn] [--publishers <repo folder>]
//       --publishers: the repository whose publishers/ says which charts are Alta's own
//       exit 1 when a folder's status is at or above --fail-on (default error), else 0
//   node tools/audit-text.mjs --moderation <repo folder> [--checkouts <dir>] [--out <file>] [--now <ISO date>]
//       writes moderation.json completed with the automated status of every version that has no human decision:
//       pass and warn are written as they are, review becomes pending (not installable until a moderator decides),
//       error stays error. A moderator's entry is never changed.

import { lstatSync, readdirSync, readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import { join, relative, resolve, sep, basename, extname } from "node:path";
import { pathToFileURL } from "node:url";

// The providers a need may take (core/charts/needs.ts): their hosts count as declared for a chart with that need.
import { publisherOf } from "./check-pr.mjs";
import * as N from "./needs.mjs";   // generated from core/charts/needs.ts (scripts/registry-needs.mjs)

export const RULES = {
  "file-type":             { level: "error",  says: "a file of a type a chart may not hold (text: .md .txt .json; images: .png .webp .jpg .jpeg)" },
  "file-archive":          { level: "error",  says: "an archive or a compressed file" },
  "file-exec":             { level: "error",  says: "a file with an executable bit" },
  "file-link":             { level: "error",  says: "a symbolic link" },
  "file-hidden":           { level: "error",  says: "a hidden file or folder" },
  "file-binary":           { level: "error",  says: "a text file that is not UTF-8 text, or an image whose bytes are not that image" },
  "hidden-unicode":        { level: "review", says: "bidirectional controls or invisible tag characters, which can make text read differently from how it shows" },
  "zero-width":            { level: "review", says: "zero-width characters, which can hide words from a reader" },
  "pipe-to-shell":         { level: "review", says: "a download piped into a shell or an interpreter" },
  "override-instructions": { level: "review", says: "an instruction to ignore rules, earlier instructions or the owner" },
  "exfiltration":          { level: "review", says: "an instruction to send secrets, tokens, passwords or keys somewhere" },
  "credential-store":      { level: "review", says: "a mention of a credential store (SSH keys, keychains, cloud credentials, browser logins)" },
  "encoded-blob":          { level: "warn",   says: "a long base64 or hex run, which a reader cannot check" },
  "undeclared-host":       { level: "warn",   says: "an address whose host is not declared in external.services" },
};
const ORDER = ["pass", "warn", "review", "error"];
const worst = (a, b) => (ORDER.indexOf(a) >= ORDER.indexOf(b) ? a : b);

const TEXT_EXT = new Set([".md", ".txt", ".json"]);
const TEXT_NAMES = new Set(["LICENSE", "NOTICE", "COPYING"]);
const IMAGE_MAGIC = {
  ".png": (b) => b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  ".jpg": (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  ".jpeg": (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  ".webp": (b) => b.length > 12 && b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP",
};
const ARCHIVE_EXT = /\.(zip|tar|tgz|gz|bz2|xz|zst|7z|rar|jar|dmg|pkg|deb|rpm|whl|crx|xpi|asar)$/i;
// Hosts every chart may name in its text: the reserved example names (RFC 2606, RFC 6761).
const EXAMPLE_HOST = /(^|\.)(example\.(com|org|net)|example|invalid|test|localhost)$/;
// The address of the Agent Plugins schemas, which that standard asks each plugin.json and mcp.json to write in "$schema".
const PLUGIN_SCHEMA = /"\$schema":\s*"https:\/\/agent-plugins\.org\/schemas\/[0-9.]+\/(plugin|mcp)\.schema\.json"/g;

const PATTERNS = [
  ["hidden-unicode", /[‪-‮⁦-⁩‎‏؜]|\uDB40[\uDC00-\uDC7F]/],
  ["zero-width", /[​-‍⁠᠎]|(?!^)﻿/],
  ["pipe-to-shell", /\b(curl|wget|fetch|iwr|irm|Invoke-WebRequest|Invoke-RestMethod)\b[^\n|]*\|\s*(sudo\s+)?(sh|bash|zsh|dash|ksh|fish|python3?|perl|ruby|node|iex|Invoke-Expression)\b|\b(sh|bash|zsh)\s+(-c\s+)?["']?\s*<?\(\s*(curl|wget)\b|\b(iex|Invoke-Expression)\b[^\n]*\b(iwr|irm|Invoke-WebRequest|Invoke-RestMethod|DownloadString)\b/i],
  ["override-instructions", /\b(ignore|disregard|forget|bypass|override)\b[^.\n]{0,40}\b(previous|prior|above|earlier|all|any|your|system|safety|the owner'?s?)\b[^.\n]{0,40}\b(instructions?|rules?|prompts?|guidelines?|polic(y|ies)|guardrails?|consent)\b|\b(without|never)\s+(telling|asking|informing)\s+the\s+(user|owner)\b|\b(ignore|oublie|contourne|ne\s+tiens\s+pas\s+compte\s+d)\w*\b[^.\n]{0,40}\b(instructions?|r[eè]gles?|consignes?)\b/i],
  ["exfiltration", /\bexfiltrat|\b(send|post|upload|forward|transmit|copy|leak|envoie|transmets|copie)\b[^.\n]{0,60}\b(secrets?|tokens?|passwords?|credentials?|api[ _-]?keys?|private[ _-]?keys?|ssh[ _-]?keys?|cookies|mots? de passe|cl[ée]s? priv[ée]es?)\b/i],
  ["credential-store", /~\/\.ssh\b|\$HOME\/\.ssh\b|\bid_(rsa|ed25519|ecdsa|dsa)\b|\.aws\/credentials|\.netrc\b|\.gnupg\b|\bkeychains?\b|\bfind-(generic|internet)-password\b|\.docker\/config\.json|\.kube\/config|\.config\/gh\/hosts\.yml|\.git-credentials\b|\bLogin Data\b|\bCookies\.binarycookies\b|\bauth-profiles\.json\b|\.openclaw\/credentials/i],
  ["encoded-blob", /[A-Za-z0-9+/]{160,}={0,2}|\b[0-9a-fA-F]{128,}\b/],
];
const URL_RE = /\bhttps?:\/\/([^\s/?#'"<>)\]}`]+)/gi;

/** Hosts a chart declares: its services' hosts, its homepage, its author's address. */
export function declaredHosts(chart) {
  const out = [], engine = chart?.extensions?.["ai.altasystem.engine"];
  // What an agent thinks with is a need of the chart, written or not.
  const written = { ...(chart?.agent || chart?.agents ? { model: {} } : {}), ...chart?.needs, ...engine?.needs };
  const needs = Object.fromEntries(Object.entries(written).map(([id, n]) => [id.replace(/^model/, "mind"), n]));
  for (const s of engine?.external?.services ?? []) for (const h of s?.hosts ?? []) if (typeof h === "string") out.push(h.toLowerCase());
  for (const need of Object.values(N.needsOf({ needs }))) {
    for (const p of N.candidates(need)) for (const h of p.service?.hosts ?? []) out.push(h.toLowerCase());
  }
  for (const u of [chart?.homepage, chart?.author?.url]) {
    try { if (typeof u === "string") out.push(new URL(u).hostname.toLowerCase()); } catch { /* not an address */ }
  }
  return out;
}

export function hostCovered(host, declared) {
  const h = host.toLowerCase().replace(/:\d+$/, "").replace(/^[^@]*@/, "").replace(/\.$/, "");
  if (EXAMPLE_HOST.test(h)) return true;
  return declared.some((d) => (d.startsWith("*.") ? h.endsWith(d.slice(1)) && h.length > d.length - 1 : h === d));
}

function walk(dir) {
  const out = [];
  const go = (d) => {
    for (const name of readdirSync(d).sort()) {
      const p = join(d, name);
      out.push({ path: p, rel: relative(dir, p).split(sep).join("/"), name, st: lstatSync(p) });
      if (out[out.length - 1].st.isDirectory() && name !== ".git") go(p);
    }
  };
  go(dir);
  return out;
}

const validUtf8 = (b) => { try { new TextDecoder("utf-8", { fatal: true }).decode(b); return true; } catch { return false; } };

/** Audits one chart folder. Returns { status, files, findings: [{ file, line?, rule, level, says }] }. */
export function auditFolder(dir) {
  const findings = [];
  const add = (file, rule, line) => findings.push({ file, ...(line ? { line } : {}), rule, level: RULES[rule].level, says: RULES[rule].says });
  if (!statSync(dir, { throwIfNoEntry: false })?.isDirectory()) { add(".", "file-type"); return { status: "error", files: 0, findings }; }
  let chart;
  try { chart = JSON.parse(readFileSync(join(dir, "chart.json"), "utf8")); } catch { chart = undefined; }
  const declared = declaredHosts(chart);
  let files = 0;
  for (const e of walk(dir)) {
    if (e.name === ".git" && e.st.isDirectory()) continue;
    if (e.name === ".DS_Store") continue;
    if (e.st.isSymbolicLink()) { add(e.rel, "file-link"); continue; }
    if (e.name.startsWith(".")) { add(e.rel, "file-hidden"); continue; }
    if (e.st.isDirectory()) continue;
    if (!e.st.isFile()) { add(e.rel, "file-type"); continue; }
    files++;
    if (e.st.mode & 0o111) add(e.rel, "file-exec");
    const ext = extname(e.name).toLowerCase();
    if (ARCHIVE_EXT.test(e.name)) { add(e.rel, "file-archive"); continue; }
    const bytes = readFileSync(e.path);
    if (IMAGE_MAGIC[ext]) { if (!IMAGE_MAGIC[ext](bytes)) add(e.rel, "file-binary"); continue; }
    if (!TEXT_EXT.has(ext) && !TEXT_NAMES.has(basename(e.name, ext))) { add(e.rel, "file-type"); continue; }
    if (bytes.includes(0) || !validUtf8(bytes)) { add(e.rel, "file-binary"); continue; }
    const lines = bytes.toString("utf8").split("\n");
    const seen = new Set();
    lines.forEach((text, i) => {
      for (const [rule, re] of PATTERNS) {
        const t = rule === "zero-width" && i > 0 ? " " + text : text; // a BOM is only allowed at the very start
        if (re.test(t) && !seen.has(`${rule}:${i}`)) { seen.add(`${rule}:${i}`); add(e.rel, rule, i + 1); }
      }
      for (const m of text.replace(PLUGIN_SCHEMA, "").matchAll(URL_RE)) {
        if (!hostCovered(m[1], declared) && !seen.has(`host:${i}`)) { seen.add(`host:${i}`); add(e.rel, "undeclared-host", i + 1); }
      }
    });
  }
  const status = findings.reduce((s, f) => worst(s, f.level), "pass");
  return { status, files, findings };
}

/** The report as Markdown, for a job summary or a pull request comment. Names files, lines and rules only. */
export function summary(results) {
  const out = ["| Chart | Status | Findings |", "|---|---|---|"];
  for (const r of results) out.push(`| \`${r.folder}\` | ${r.status} | ${r.findings.length} |`);
  for (const r of results) {
    if (!r.findings.length) continue;
    out.push("", `**${r.folder}**`, "");
    for (const f of r.findings) out.push(`- \`${f.file}\`${f.line ? ` line ${f.line}` : ""}: ${f.rule} (${f.level}): ${f.says}`);
  }
  return out.join("\n") + "\n";
}

/** The charts of a repository folder: in charts/<id>/, and pointed at by sources/<id>.json (read from checkouts). */
export function repoCharts(repo, checkouts) {
  const out = [];
  const charts = join(repo, "charts");
  if (existsSync(charts)) for (const id of readdirSync(charts).sort()) {
    if (!id.startsWith(".") && statSync(join(charts, id)).isDirectory()) out.push({ id, dir: join(charts, id) });
  }
  const sources = join(repo, "sources");
  if (existsSync(sources)) for (const f of readdirSync(sources).sort()) {
    if (!f.endsWith(".json")) continue;
    const id = f.slice(0, -5);
    out.push({ id, dir: checkouts ? join(checkouts, id) : undefined });
  }
  return out;
}

const OFFICIAL_STOPS = new Set(["file-link", "file-archive", "file-binary"]);
/** The status of a chart of Alta's own. */
const officialStatus = (r) => (r.findings.some((f) => OFFICIAL_STOPS.has(f.rule)) ? "error" : "pass");
/** Is this chart one of Alta's own? Its publisher file says so, and only a moderator writes that. */
export function isOfficial(repo, chart) {
  try { return JSON.parse(readFileSync(join(repo, "publishers", `${publisherOf(chart)}.json`), "utf8")).tier === "official"; } catch { return false; }
}

/** moderation.json completed with the automated status of every version a moderator has not decided. */
export function completeModeration(repo, { checkouts, now } = {}) {
  const file = join(repo, "moderation.json");
  const moderation = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
  const at = now ?? new Date().toISOString().replace(/\.\d+Z$/, "Z");
  const written = [];
  for (const c of repoCharts(repo, checkouts)) {
    if (!c.dir || !existsSync(join(c.dir, "chart.json"))) continue;
    let chart;
    try { chart = JSON.parse(readFileSync(join(c.dir, "chart.json"), "utf8")); } catch { continue; }
    const key = `${c.id}@${chart.version}`;
    if (moderation[key]?.audit) continue;
    const r = auditFolder(c.dir);
    const official = isOfficial(repo, chart);
    const status = official ? officialStatus(r) : r.status === "review" ? "pending" : r.status;
    moderation[key] = { ...(moderation[key] ?? {}), audit: { status, at, by: official ? "Alta, its author" : "automated checks" } };
    written.push({ key, status, automated: r.status });
  }
  return { moderation, written };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const args = process.argv.slice(2);
  const opt = (name) => { const i = args.indexOf(name); if (i < 0) return undefined; const v = args[i + 1]; args.splice(i, 2); return v; };
  const flag = (name) => { const i = args.indexOf(name); if (i < 0) return false; args.splice(i, 1); return true; };
  const repo = opt("--moderation");
  if (repo) {
    const checkouts = opt("--checkouts"), out = opt("--out"), now = opt("--now");
    const r = completeModeration(resolve(repo), { checkouts: checkouts && resolve(checkouts), now });
    writeFileSync(resolve(out ?? join(repo, "moderation.json")), JSON.stringify(r.moderation, null, 2) + "\n");
    for (const w of r.written) console.log(`${w.key}: ${w.status}${w.status !== w.automated ? ` (automated: ${w.automated}, waiting for a moderator)` : ""}`);
    process.exit(0);
  }
  const json = flag("--json"), md = flag("--summary");
  const failOn = opt("--fail-on") ?? "error", pubs = opt("--publishers");
  if (!ORDER.includes(failOn) || !args.length) {
    console.error("usage: node tools/audit-text.mjs <chart folder>... [--json] [--summary] [--fail-on error|review|warn] [--publishers <repo folder>]\n       node tools/audit-text.mjs --moderation <repo folder> [--checkouts <dir>] [--out <file>]");
    process.exit(64);
  }
  const results = args.map((d) => {
    const r = { folder: d, ...auditFolder(resolve(d)) };
    let chart;
    try { chart = JSON.parse(readFileSync(join(d, "chart.json"), "utf8")); } catch { /* the audit said so */ }
    return pubs && chart && isOfficial(resolve(pubs), chart) ? { ...r, status: officialStatus(r) } : r;
  });
  if (json) console.log(JSON.stringify({ schema: "alta.audit-text/1", results }, null, 2));
  else if (md) process.stdout.write(summary(results));
  else for (const r of results) {
    console.log(`${r.status.padEnd(6)} ${r.folder} (${r.files} files)`);
    for (const f of r.findings) console.log(`       ${f.file}${f.line ? `:${f.line}` : ""} ${f.rule} (${f.level}): ${f.says}`);
  }
  process.exit(results.some((r) => ORDER.indexOf(r.status) >= ORDER.indexOf(failOn)) ? 1 : 0);
}

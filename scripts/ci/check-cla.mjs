#!/usr/bin/env node
// scripts/ci/check-cla.mjs: every commit of a pull request is by someone who signed the CLA (CLA.md).
//
// usage: node scripts/ci/check-cla.mjs <base-sha> <head-sha> [--signatures <file>]
//        node scripts/ci/check-cla.mjs --hash <e-mail>      prints the email_sha256 value of an entry
// Signatures: .github/cla/signatures.json, a list of { login, email_sha256, kind: "individual"|"corporate", version,
// date }. Only the sha256 of the lower-case e-mail is stored, never the address. Merge commits and commits by GitHub
// Apps ("...[bot]@users.noreply.github.com") are skipped. Exit 0 when every commit passes, 1 otherwise. No network,
// no secret, no token: the file is read from the checked-out tree (a new entry is reviewed like any other change).

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { readCommits } from "./check-dco.mjs";

export const SIGNATURES = ".github/cla/signatures.json";
export const CLA_VERSION = "1.0";
export const emailHash = (email) => createHash("sha256").update(String(email).trim().toLowerCase()).digest("hex");

/** Problems of the signatures file (a list of entries). */
export function signatureProblems(list) {
  if (!Array.isArray(list)) return ["the file must hold a list"];
  const p = [];
  list.forEach((s, i) => {
    const at = `entry ${i + 1}`;
    if (!s || typeof s !== "object") return p.push(`${at}: not an object`);
    if (typeof s.login !== "string" || !/^[A-Za-z0-9-]{1,39}$/.test(s.login)) p.push(`${at}: login malformed`);
    if (typeof s.email_sha256 !== "string" || !/^[0-9a-f]{64}$/.test(s.email_sha256)) p.push(`${at}: email_sha256 must be 64 hex (never the address)`);
    if (!["individual", "corporate"].includes(s.kind)) p.push(`${at}: kind is individual or corporate`);
    if (typeof s.version !== "string" || !/^\d+\.\d+$/.test(s.version)) p.push(`${at}: version of CLA.md, such as 1.0`);
    if (typeof s.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s.date)) p.push(`${at}: date YYYY-MM-DD`);
    for (const k of Object.keys(s)) if (!["login", "email_sha256", "kind", "version", "date", "company"].includes(k)) p.push(`${at}: unknown field ${k}`);
    if (Object.values(s).some((v) => typeof v === "string" && /@/.test(v))) p.push(`${at}: an e-mail address is never stored`);
  });
  return p;
}

/** commits: [{ sha, author, email, parents }], signatures: entries -> [{ sha, author, reason }] */
export function claFailures(commits, signatures) {
  const signed = new Set((signatures ?? []).map((s) => s.email_sha256));
  const bad = [];
  for (const c of commits) {
    if (c.parents > 1) continue;
    if (/\[bot\]@users\.noreply\.github\.com$/i.test(c.email)) continue;
    if (!signed.has(emailHash(c.email))) bad.push({ sha: c.sha, author: c.author, reason: "the author's e-mail has not signed the CLA" });
  }
  return bad;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const args = process.argv.slice(2);
  if (args[0] === "--hash" && args[1]) { console.log(emailHash(args[1])); process.exit(0); }
  const [base, head] = args;
  const fi = args.indexOf("--signatures");
  const file = fi >= 0 ? args[fi + 1] : SIGNATURES;
  if (!/^[0-9a-f]{7,40}$/i.test(base ?? "") || !/^[0-9a-f]{7,40}$/i.test(head ?? "")) {
    console.error("usage: node scripts/ci/check-cla.mjs <base-sha> <head-sha> [--signatures <file>] | --hash <e-mail>");
    process.exit(64);
  }
  let list;
  try { list = JSON.parse(readFileSync(file, "utf8")); } catch { console.log(`::error title=CLA::${file} is missing or not JSON`); process.exit(1); }
  const problems = signatureProblems(list);
  if (problems.length) { for (const p of problems) console.log(`::error title=CLA signatures::${p}`); process.exit(1); }
  const commits = readCommits(base, head);
  const bad = claFailures(commits, list);
  if (bad.length === 0) { console.log(`CLA: ${commits.length} commit(s) checked, every author signed.`); process.exit(0); }
  for (const b of bad) console.log(`::error title=CLA not signed::${b.sha.slice(0, 12)} by ${b.author}: ${b.reason}`);
  console.log("\nSign once: read CLA.md and add your entry to .github/cla/signatures.json in this pull request.");
  process.exit(1);
}

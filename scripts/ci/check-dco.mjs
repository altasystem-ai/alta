#!/usr/bin/env node
// scripts/ci/check-dco.mjs: every commit of a pull request carries a Developer Certificate of Origin sign-off.
//
// usage: node scripts/ci/check-dco.mjs <base-sha> <head-sha>
// A commit passes when its message has a line "Signed-off-by: Name <email>" with the commit author's e-mail (case
// ignored). Merge commits are skipped (the merge queue squashes anyway); so are commits by GitHub Apps
// ("...[bot]@users.noreply.github.com"). Exit 0 when every commit passes, 1 otherwise, with the list and the fix.
// The text of https://developercertificate.org/ is what a sign-off agrees to.

import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const SEP = "\u0001", END = "\u0002";

/** commits: [{ sha, author, email, parents, body }] -> [{ sha, author, reason }] */
export function dcoFailures(commits) {
  const bad = [];
  for (const c of commits) {
    if (c.parents > 1) continue;
    if (/\[bot\]@users\.noreply\.github\.com$/i.test(c.email)) continue;
    const signoffs = [...c.body.matchAll(/^Signed-off-by:\s*(.+?)\s*<([^>]+)>\s*$/gim)].map((m) => m[2].toLowerCase());
    if (signoffs.length === 0) bad.push({ sha: c.sha, author: c.author, reason: "no Signed-off-by line" });
    else if (!signoffs.includes(c.email.toLowerCase())) bad.push({ sha: c.sha, author: c.author, reason: `no Signed-off-by with the author's e-mail <${c.email}>` });
  }
  return bad;
}

export function readCommits(base, head, cwd = process.cwd()) {
  const fmt = ["%H", "%an", "%ae", "%P", "%B"].join(SEP) + END;
  const out = execFileSync("git", ["log", `--format=${fmt}`, `${base}..${head}`], { cwd, encoding: "utf8", maxBuffer: 64 << 20 });
  return out.split(END).map((s) => s.replace(/^\n/, "")).filter(Boolean).map((rec) => {
    const [sha, author, email, parents, body] = rec.split(SEP);
    return { sha, author, email, parents: parents.trim() ? parents.trim().split(" ").length : 0, body };
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [base, head] = process.argv.slice(2);
  if (!/^[0-9a-f]{7,40}$/i.test(base ?? "") || !/^[0-9a-f]{7,40}$/i.test(head ?? "")) {
    console.error("usage: node scripts/ci/check-dco.mjs <base-sha> <head-sha>");
    process.exit(64);
  }
  const commits = readCommits(base, head);
  const bad = dcoFailures(commits);
  if (bad.length === 0) {
    console.log(`DCO: ${commits.length} commit(s) checked, every one is signed off.`);
    process.exit(0);
  }
  for (const b of bad) console.log(`::error title=DCO sign-off missing::${b.sha.slice(0, 12)} by ${b.author}: ${b.reason}`);
  console.log([
    "",
    "Every commit needs a sign-off line: it says you have the right to submit the change (https://developercertificate.org/).",
    "Fix: git rebase --signoff origin/main && git push --force-with-lease   (or: git commit --amend --signoff for the last commit)",
  ].join("\n"));
  process.exit(1);
}

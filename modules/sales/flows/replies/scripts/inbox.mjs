// Reads the replies to the emails this space sent, read only, through the machine's own Google connection (the
// program alta-google of the chart google-tools, on gog, with a constant argv; no token passes through here): the
// messages of the last 3 days from the addresses written to in the last 60 days, and the delivery failures. Each one
// is marked here, never by an agent: `stop` when it asks for no more email, `bounce` when the address does not exist.
// Both end every email to that address. Writes `inbox`: replies.json, and items.json with one item when there is
// something new to sort (none otherwise, and the step sort does not run).
import { spawnSync } from "node:child_process";
import { accessSync, constants } from "node:fs";
import { delimiter, join } from "node:path";
import { address, daysSince, done, folder, history, step, writeJson } from "./lib.mjs";

export const STOP = /\b(stop|unsubscribe|remove me|opt[ -]?out|d[ée]sinscri\w*|d[ée]sabonne\w*|ne plus (me |nous )?(contacter|[ée]crire)|retirez[- ]moi|plus d'emails?|no more emails?)\b/i;
const BOUNCE_FROM = /mailer-daemon|postmaster|mail delivery/i;
const EMAILS = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

const input = step();
const out = folder(input.writes.inbox);
const h = history(input.dir, { space: input.space });
const finish = (replies, why) => {
  writeJson(join(out, "replies.json"), { at: new Date().toISOString(), replies, ...(why ? { why } : {}) });
  writeJson(join(out, "items.json"), { items: replies.length ? [{ id: "today", title: `${replies.length} new repl${replies.length === 1 ? "y" : "ies"}` }] : [] });
  done(why ? `Replies not read: ${why}` : `${replies.length} new repl${replies.length === 1 ? "y" : "ies"}`);
};

const recent = [...new Set(h.sent.filter(s => daysSince(s.at) < 60).map(s => s.to))];
if (!recent.length) finish([], null);

function program() {
  const dirs = [...String(process.env.PATH ?? "").split(delimiter), join(process.env.HOME ?? "", ".local/bin")];
  for (const d of dirs.filter(Boolean)) {
    const p = join(d, "alta-google");
    try { accessSync(p, constants.X_OK); return p; } catch {}
  }
  return null;
}
const bin = program();
if (!bin) finish([], "the Google tools are not installed on this machine (the chart google)");
function mail(query) {
  const r = spawnSync(bin, ["mail", "--query", query, "--max", "25", "--json"], { encoding: "utf8", timeout: 120_000, maxBuffer: 8 * 1024 * 1024, env: process.env });
  if (r.error) return { error: "alta-google did not start" };
  if (r.status === 3) return { error: "Google is not connected" };
  try { const j = JSON.parse((r.stdout ?? "").trim().split("\n").pop() ?? ""); return Array.isArray(j) ? { list: j } : { error: "Google could not be read" }; }
  catch { return { error: "Google could not be read" }; }
}

const seen = new Set(h.replies.map(r => r.id));
const sentTo = new Set(recent);
const replies = [];
for (let i = 0; i < recent.length; i += 15) {
  const r = mail(`newer_than:3d -in:sent {${recent.slice(i, i + 15).map(a => `from:${a}`).join(" ")}}`);
  if (r.error) finish([], r.error);
  for (const m of r.list) {
    const from = address(String(m.from ?? "").match(EMAILS)?.[0]);
    if (!m.id || seen.has(m.id) || !from || !sentTo.has(from)) continue;
    seen.add(m.id);
    const text = `${m.subject ?? ""} ${m.snippet ?? ""}`;
    replies.push({ id: String(m.id), from, at: m.date || new Date().toISOString(), subject: String(m.subject ?? "").slice(0, 200), snippet: String(m.snippet ?? "").slice(0, 200), stop: STOP.test(text), bounce: false });
  }
}
const b = mail("newer_than:3d {from:mailer-daemon from:postmaster}");
for (const m of b.error ? [] : b.list) {
  if (!m.id || seen.has(m.id) || !BOUNCE_FROM.test(String(m.from ?? ""))) continue;
  const to = (String(m.snippet ?? "").match(EMAILS) ?? []).map(address).find(a => a && sentTo.has(a));
  if (!to) continue;
  seen.add(m.id);
  replies.push({ id: String(m.id), from: to, at: m.date || new Date().toISOString(), subject: String(m.subject ?? "").slice(0, 200), snippet: "", stop: false, bounce: true });
}
finish(replies, null);

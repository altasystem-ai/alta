// The public skills OpenClaw can reach, on ClawHub, for the verbs `skill.find` and `skill.read` (docs/standards/
// alta-runtime-0.1.md §3.10). Nothing is installed: the words of a skill are read, with what ClawHub's own check says
// of it, and Alta decides what becomes of them.
//
//   find { words }   openclaw skills search <words> --limit <n> --json
//   read { ref }     openclaw skills verify <ref> --agent main --json     its version, its files, what the check says
//                    GET https://clawhub.ai/api/v1/skills/<slug>/file      each file of text, of that version, its digest
//                                                                          compared with the one the check read

import { createHash } from "node:crypto";
import { REF } from "../exec/skill-install.mjs";
import { ocJson } from "./oc.mjs";

const HUB = process.env.ALTA_SANDBOX === "1" && process.env.ALTA_CLAWHUB || "https://clawhub.ai";
const MAX_FOUND = 8, MAX_FILES = 40, MAX_BYTES = 512 * 1024;
const TEXT = /\.(md|txt|json|ya?ml|csv)$/i;
/** A file inside the skill's own folder: its path is written on this machine later on. */
const INSIDE = p => /^[^/\\\0]+(\/[^/\\\0]+)*$/.test(p) && !p.split("/").some(s => s === "." || s === "..") && !/^[a-z]:/i.test(p);
const line = (s, n) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);

export async function find(i) {
  const words = line(i?.words, 80);
  if (!words || words.startsWith("-")) return { error: "words: what to look for", code: "Refused" };
  const r = await ocJson(["skills", "search", words, "--limit", String(MAX_FOUND), "--json"], { timeout: 40000 });
  const rows = Array.isArray(r.json) ? r.json : r.json?.results;
  if (!r.ok || !Array.isArray(rows)) return { error: "ClawHub did not answer", code: "Unreachable" };
  return { from: "ClawHub", skills: rows.flatMap(h => {
    const ref = `@${h?.native?.ownerHandle ?? h?.ownerHandle}/${h?.native?.skill?.slug ?? h?.slug}`;
    return REF.test(ref) ? [{ ref, title: line(h.native?.skill?.displayName ?? h.displayName ?? ref.split("/")[1], 80), summary: line(h.native?.skill?.summary ?? h.summary, 300) }] : [];
  }) };
}

export async function read(i) {
  const ref = String(i?.ref ?? "");
  if (!REF.test(ref)) return { error: "ref: @owner/slug", code: "Refused" };
  const r = await ocJson(["skills", "verify", ref, "--agent", "main", "--json"], { timeout: 40000 });
  const v = r.json;
  // The command answers what it found also when its own decision is "fail": only an answer with no version is none.
  if (typeof v?.version !== "string") return { error: `ClawHub did not say what ${ref} is`, code: "Unreachable" };
  const listed = (Array.isArray(v.artifact?.files) ? v.artifact.files : []).filter(f => typeof f?.path === "string");
  if (!listed.every(f => INSIDE(f.path))) return { error: `${ref} names a file outside its own folder`, code: "Refused" };
  const out = { ref, version: v.version, by: line(v.publisherDisplayName ?? ref.slice(1).split("/")[0], 80), page: `${HUB}/${ref.slice(1)}`,
    check: { ok: v.decision === "pass" && v.security?.status === "clean", words: line(v.security?.summary, 400) },
    files: listed.map(f => f.path).slice(0, 200) };
  const texts = listed.filter(f => TEXT.test(f.path));
  if (!texts.length || texts.length > MAX_FILES) return out;
  const [owner, slug] = ref.slice(1).split("/"), got = [];
  let bytes = 0;
  for (const f of texts) {
    let body;
    try {
      const a = await fetch(`${HUB}/api/v1/skills/${slug}/file?${new URLSearchParams({ path: f.path, owner, version: v.version })}`, { signal: AbortSignal.timeout(20000) });
      if (!a.ok) throw new Error(String(a.status));
      if (Number(a.headers.get("content-length")) > MAX_BYTES) return out;
      body = Buffer.from(await a.arrayBuffer());
    } catch { return { error: `ClawHub did not give ${f.path} of ${ref}`, code: "Unreachable" }; }
    if ((bytes += body.length) > MAX_BYTES) return out;
    if (typeof f.sha256 === "string" && createHash("sha256").update(body).digest("hex") !== f.sha256) return { error: `${f.path} of ${ref} is not the file ClawHub checked`, code: "Refused" };
    got.push({ path: f.path, text: body.toString("utf8") });
  }
  return { ...out, texts: got };
}

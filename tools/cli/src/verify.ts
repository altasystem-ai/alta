// `alta verify <chart folder | archive | index.json> [--attestation <file>] [--key <public key file> | --repo <name>] [--json]`
// (docs/standards/alta-attestation-0.1.md §5): recomputes the tree digest, checks it equals the attestation's subject,
// checks the signature against the key given or the keys of a repository added on this machine (the publisher's keys
// of its cached index, and the repository's own key; a revoked key is refused), and prints who signed what. Offline:
// it reads files and the cached index, never the network. Exit 0 verified, 1 not, 2 bad usage.

import { existsSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { verifyEnvelope, type TrustedKey, type Verdict } from "../../../core/charts/attest";
import { INDEX_SCHEMA } from "../../../core/charts/index-format";
import { riskOf, type Risk } from "../../../core/charts/risk";
import type { Chart } from "../../../core/charts/chart";
import { checkPackFiles, ruleInfo, ruleUrl, sha256, treeDigest, unpack, type PackFile } from "../../../packages/sdk/src/index";
import { chartWithPlugins, readTree } from "../../../packages/sdk/src/node";
import { edVerify } from "./ed25519";
import { check, formatCheck } from "./check";
import { publisherOf } from "./index-build";
import { cached, readPublicKey, readRepos } from "./repos";

export interface VerifyIO { out: (s: string) => void; err: (s: string) => void; cwd: string }

export interface ChartSubject { id: string; version: string; kind?: string; publisher?: string; tree: string; chart: Chart; where: string }

/** The chart of a folder or an archive, and its tree digest (alta.tree/1), as `alta package` computes it. */
export async function subjectOf(path: string, o: { cwd: string; lint?: boolean }): Promise<ChartSubject | { problem: string }> {
  let files: PackFile[];
  let st;
  try { st = statSync(path); } catch { return { problem: `${path}: no such file or folder` }; }
  if (st.isDirectory()) {
    if (!existsSync(join(path, "chart.json"))) return { problem: `${path} holds no chart.json` };
    files = readTree(path);
  } else {
    try { files = unpack(new Uint8Array(readFileSync(path))); } catch { return { problem: `${path} is neither a chart folder nor an archive of \`alta package\`` }; }
    const bad = checkPackFiles(files);
    if (bad.length || !files.length) return { problem: `${path}: the archive holds paths that are not plain and relative` };
  }
  const cj = files.find(f => f.path === "chart.json");
  let chart: Chart;
  try { chart = chartWithPlugins(JSON.parse(new TextDecoder().decode(cj!.bytes)), files); } catch { return { problem: `${path}: no readable chart.json` }; }
  if (typeof chart?.id !== "string" || typeof chart?.version !== "string") return { problem: `${path}: chart.json has no id or version` };
  if (o.lint && st.isDirectory()) {
    const r = await check([path], { cwd: o.cwd });
    if (!r.ok) return { problem: `${path} does not pass alta lint:\n${formatCheck(r)}` };
  }
  const publisher = publisherOf(chart as never);
  return { id: chart.id, version: chart.version, kind: chart.kind, ...(publisher ? { publisher } : {}), tree: treeDigest(files), chart, where: path };
}

/** The keys a repository added here trusts for a chart: its publisher's (from the cached index) and the repository's own. */
export function repoKeys(name: string, chartId?: string): { keys: TrustedKey[]; problem?: string; indexDigest?: (version: string) => string | undefined } {
  let entry;
  try { entry = readRepos().repos.find(r => r.name === name); } catch (e) { return { keys: [], problem: (e as Error).message }; }
  if (!entry) return { keys: [], problem: `no repository named ${name} (alta repo list)` };
  const { index } = cached(name);
  const keys: TrustedKey[] = [];
  const pubId = chartId ? index?.charts?.[chartId]?.publisher : undefined;
  if (pubId) for (const k of index?.publishers?.[pubId]?.keys ?? []) keys.push({ id: k.id, public: k.public, ...(k.revoked ? { revoked: k.revoked } : {}), who: `${index!.publishers[pubId].name}, publisher in ${name}` });
  if (entry.key) keys.push({ id: `repository ${name}`, public: entry.key.public, who: `the key of ${name}` });
  return {
    keys, ...(keys.length ? {} : { problem: `${name} gives no key for ${chartId ?? "this"}: ${index ? "its publisher lists none" : "its index is not cached (alta repo update)"}, and it was added without --key` }),
    indexDigest: v => (chartId ? index?.charts?.[chartId]?.versions?.find(x => x.version === v)?.digest : undefined),
  };
}

export interface VerifyOptions { attestation?: string; key?: string; repo?: string; json?: boolean }

export async function verify(path: string | undefined, o: VerifyOptions, io: VerifyIO): Promise<number> {
  if (!path) { io.err("usage: alta verify <chart folder | archive | index.json> [--attestation <file>] [--key <public key file> | --repo <name>] [--json]"); return 2; }
  if (!!o.key === !!o.repo) { io.err("alta verify: give the key to trust: --key <public key file> or --repo <name> (one of them)"); return 2; }
  const at = resolve(io.cwd, path);

  // An index: its detached signature.
  if (at.endsWith(".json") && existsSync(at) && statSync(at).isFile()) {
    let bytes: Uint8Array, doc: { schema?: string };
    try { bytes = new Uint8Array(readFileSync(at)); doc = JSON.parse(new TextDecoder().decode(bytes)); } catch { io.err(`alta verify: ${path} is not JSON`); return 1; }
    if (doc?.schema !== INDEX_SCHEMA) { io.err(`alta verify: ${path} is a JSON file but not an ${INDEX_SCHEMA} index; give a chart folder or an archive`); return 2; }
    const sigFile = resolve(io.cwd, o.attestation ?? `${at}.sig`);
    const keys = keysFrom(o, io, undefined);
    if (typeof keys === "string") { io.err(`alta verify: ${keys}`); return keys.startsWith("--key") ? 2 : 1; }
    const env = readJson(sigFile);
    if (env === undefined) { io.err(`alta verify: no signature at ${sigFile} (give --attestation <file>)`); return 1; }
    const v = verifyEnvelope(env, { name: "index.json", sha256: sha256(bytes), type: "index" }, keys.keys, edVerify);
    return report({ subject: "index.json", digest: sha256(bytes), file: sigFile, v }, o, io);
  }

  const s = await subjectOf(at, { cwd: io.cwd });
  if ("problem" in s) { io.err(`alta verify: ${s.problem}`); return 1; }
  const near = dirname(at);
  const candidates = o.attestation ? [resolve(io.cwd, o.attestation)]
    : [...new Set([near, io.cwd])].flatMap(d => ["publish", "review"].map(t => join(d, `${s.id}-${s.version}.${t}.intoto.json`)));
  const file = candidates.find(f => existsSync(f));
  if (!file) { io.err(`alta verify: no attestation found for ${s.id}@${s.version} (looked for ${candidates.map(c => basename(c)).filter((x, i, a) => a.indexOf(x) === i).join(", ")} next to it and here); give --attestation <file>`); return 1; }
  const env = readJson(file);
  if (env === undefined) { io.err(`alta verify: ${file} is not JSON`); return 1; }
  const keys = keysFrom(o, io, s.id);
  if (typeof keys === "string") { io.err(`alta verify: ${keys}`); return keys.startsWith("--key") ? 2 : 1; }
  const v = verifyEnvelope(env, { name: `${s.id}@${s.version}`, sha256: s.tree }, keys.keys, edVerify);
  const listed = keys.indexDigest?.(s.version);
  if (v.ok && listed && listed !== s.tree) { v.ok = false; v.problems.push(`the index of ${o.repo} lists ${s.id}@${s.version} with the digest ${listed}, not ${s.tree}`); }
  return report({ subject: `${s.id}@${s.version}`, digest: s.tree, file, v, risk: riskOf(s.chart) }, o, io);
}

const readJson = (f: string): unknown => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return undefined; } };

function keysFrom(o: VerifyOptions, io: VerifyIO, chartId: string | undefined): { keys: TrustedKey[]; indexDigest?: (v: string) => string | undefined } | string {
  if (o.key) {
    const pub = readPublicKey(resolve(io.cwd, o.key));
    if (!pub) return `--key: ${o.key} is not an Ed25519 public key (32 bytes in base64, or a PEM "PUBLIC KEY")`;
    return { keys: [{ id: "the key given", public: pub, who: o.key }] };
  }
  const r = repoKeys(o.repo!, chartId);
  return r.problem ? r.problem : r;
}

function report(r: { subject: string; digest: string; file: string; v: Verdict; risk?: Risk }, o: VerifyOptions, io: VerifyIO): number {
  const { v } = r;
  if (o.json) {
    io.out(JSON.stringify({
      schema: "alta.verify/1", ok: v.ok, subject: r.subject, digest: r.digest, attestation: r.file, ...(v.type ? { type: v.type } : {}),
      ...(v.signer ? { signer: { id: v.signer.id, who: v.signer.who } } : {}), ...(v.statement ? { predicate: v.statement.predicate } : {}),
      ...(r.risk ? { risk: r.risk } : {}), problems: v.problems,
    }, null, 2));
    return v.ok ? 0 : 1;
  }
  if (!v.ok) { io.err(`not verified: ${r.subject}\n  ${v.problems.flatMap(withFix).join("\n  ")}`); return 1; }
  io.out([
    `verified: ${r.subject}`,
    `  digest: ${r.digest} (recomputed from the files)`,
    `  ${v.type} attestation ${r.file}`,
    `  signed by ${v.signer!.id}${v.signer!.who ? ` (${v.signer!.who})` : ""}`,
    ...(r.risk ? [`  risk: ${r.risk.level}${r.risk.reasons.length ? `: ${r.risk.reasons.map(x => x.en.replace(/\.$/, "")).join("; ")}` : ""}`] : []),
    "  this says who signed these exact files; it does not say they are harmless",
  ].join("\n"));
  return 0;
}

/** A problem, then the fix of its rule and the page that explains it. */
function withFix(p: string): string[] {
  const id = /\((attest\.[a-z-]+)\)$/.exec(p)?.[1];
  const r = id ? ruleInfo(id) : undefined;
  return r ? [p, `  fix: ${r.fix}`, `  see ${ruleUrl(r.id)}`] : [p];
}

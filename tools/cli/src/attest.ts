// `alta attest <dir|archive> --key <private key file> --type publish|review` and `alta repo sign <index.json> --key <file>`
// (docs/standards/alta-attestation-0.1.md): for publishers and repository maintainers. Ed25519 with node:crypto only.
//
// The private key is read from a file path (`--key`, or ALTA_SIGNING_KEY_FILE), never from an argument value; the
// file must be readable by its owner only. Its content is never printed, logged or written anywhere else.

import { sign as edSign } from "node:crypto";
import { readFileSync, statSync, writeFileSync } from "node:fs";
import { resolve, sep } from "node:path";
import { chartStatement, envelopeOf, indexStatement, type AttestationType } from "../../../core/charts/attest";
import { AUDIT_STATUSES, INDEX_SCHEMA, TIERS } from "../../../core/charts/index-format";
import { sha256 } from "../../../packages/sdk/src/index";
import { keyIdOf, readPrivateKey } from "./ed25519";
import { subjectOf } from "./verify";

export interface AttestIO { out: (s: string) => void; err: (s: string) => void; cwd: string }

const keyFileOf = (given: string | undefined, io: AttestIO): string | undefined => {
  const f = given ?? process.env.ALTA_SIGNING_KEY_FILE;
  return f ? resolve(io.cwd, f) : undefined;
};

export interface AttestOptions { key?: string; type?: string; out?: string; audit?: string; tier?: string; json?: boolean }

/** `alta attest`: signs a statement about a chart folder or archive; writes `<id>-<version>.<type>.intoto.json`. */
export async function attest(path: string | undefined, o: AttestOptions, io: AttestIO): Promise<number> {
  if (!path) { io.err("usage: alta attest <dir|archive> --key <private key file> --type publish|review [--out <file>]"); return 2; }
  const type = (o.type ?? "publish") as AttestationType;
  if (type !== "publish" && type !== "review") { io.err(`--type: publish or review (provenance comes from a CI build, later)`); return 2; }
  if (type === "review" && (!(AUDIT_STATUSES as readonly string[]).includes(o.audit ?? "") || !(TIERS as readonly string[]).includes(o.tier ?? ""))) {
    io.err(`--type review needs --audit (${AUDIT_STATUSES.join(", ")}) and --tier (${TIERS.join(", ")})`); return 2;
  }
  if (type === "publish" && (o.audit || o.tier)) { io.err("--audit and --tier are for --type review"); return 2; }
  const keyFile = keyFileOf(o.key, io);
  if (!keyFile) { io.err("give the private key file with --key <file> or ALTA_SIGNING_KEY_FILE (never the key itself)"); return 2; }
  const k = readPrivateKey(keyFile);
  if (typeof k === "string") { io.err(`alta attest: ${k}`); return 1; }
  const s = await subjectOf(resolve(io.cwd, path), { cwd: io.cwd, lint: true });
  if ("problem" in s) { io.err(`alta attest: ${s.problem}`); return 1; }
  const keyid = keyIdOf(k.pub);
  const now = new Date().toISOString().replace(/\.\d+Z$/, "Z");
  const predicate = type === "publish"
    ? { chart: s.id, version: s.version, kind: s.kind, ...(s.publisher ? { publisher: s.publisher } : {}), created: now }
    : { chart: s.id, version: s.version, tier: o.tier, audit: { status: o.audit, at: now } };
  const env = envelopeOf(chartStatement({ id: s.id, version: s.version, tree: s.tree, type, predicate }), m => new Uint8Array(edSign(null, m, k.key)), keyid);
  const out = resolve(io.cwd, o.out ?? `${s.id}-${s.version}.${type}.intoto.json`);
  const signed = resolve(io.cwd, path);
  if (statSync(signed, { throwIfNoEntry: false })?.isDirectory() && out.startsWith(signed + sep)) {
    io.err(`alta attest: ${out} is inside the chart folder, whose files are what is signed: give a file outside it with --out (../${s.id}-${s.version}.${type}.intoto.json)`); return 2;
  }
  writeFileSync(out, JSON.stringify(env, null, 2) + "\n");
  io.out(o.json ? JSON.stringify({ schema: "alta.attest/1", out, type, subject: `${s.id}@${s.version}`, tree: s.tree, keyid }, null, 2) : [
    `signed a ${type} attestation of ${s.id}@${s.version} into ${out}`,
    `  tree digest: ${s.tree}`,
    `  key: ${keyid} (its public half goes in your publisher file, keys[].public)`,
    `next: alta verify ${path} --attestation ${out} --key <public key file>`,
  ].join("\n"));
  return 0;
}

/** `alta repo sign <index.json> --key <file> [--out <file>]`: writes the index's detached signature (`index.json.sig`). */
export function repoSign(file: string | undefined, o: { key?: string; out?: string }, io: AttestIO): number {
  if (!file) { io.err("usage: alta repo sign <index.json> --key <private key file> [--out <file>]"); return 2; }
  const at = resolve(io.cwd, file);
  let bytes: Uint8Array, doc: { schema?: string; repo?: { id?: string }; generatedAt?: string };
  try { bytes = readFileSync(at); doc = JSON.parse(new TextDecoder().decode(bytes)); } catch { io.err(`alta repo sign: ${file} is not a JSON file`); return 1; }
  if (doc?.schema !== INDEX_SCHEMA) { io.err(`alta repo sign: ${file} is not an ${INDEX_SCHEMA} index`); return 1; }
  const keyFile = keyFileOf(o.key, io);
  if (!keyFile) { io.err("give the private key file with --key <file> or ALTA_SIGNING_KEY_FILE (never the key itself)"); return 2; }
  const k = readPrivateKey(keyFile);
  if (typeof k === "string") { io.err(`alta repo sign: ${k}`); return 1; }
  const env = envelopeOf(indexStatement({ sha256: sha256(bytes), repo: doc.repo?.id, generatedAt: doc.generatedAt }), m => new Uint8Array(edSign(null, m, k.key)), keyIdOf(k.pub));
  const out = resolve(io.cwd, o.out ?? `${at}.sig`);
  writeFileSync(out, JSON.stringify(env, null, 2) + "\n");
  io.out(`signed ${file} (sha256 ${sha256(bytes)}) into ${out}\n  key: ${keyIdOf(k.pub)}; machines check it with the public key given to alta repo add --key`);
  return 0;
}

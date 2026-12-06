#!/usr/bin/env node
// tools/sign-index.mjs: writes index.json.sig, a DSSE envelope over index.json signed with Ed25519
// (https://github.com/secure-systems-lab/dsse). Runs only in .github/workflows/index.yml, on the main branch.
//
// usage: node tools/sign-index.mjs <index.json> --key-file <private key file> --keyid <id> [--out <file>]
//        node tools/sign-index.mjs <index.json> --verify <index.json.sig> --public <base64 public key>
// The private key is a PKCS#8 PEM file (openssl genpkey -algorithm ed25519). It is read from a file path, never from
// an argument value; ALTA_SIGNING_KEY_FILE may name the file instead of --key-file. The key's public half is what
// the repository publishes: `--print-public` prints it as base64 (the raw 32 bytes), for repo.json's README and for
// `alta repo add --key`.

import { createPrivateKey, createPublicKey, sign, verify } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const PAYLOAD_TYPE = "application/vnd.alta.index+json";

/** DSSE pre-authentication encoding. */
export function pae(type, body) {
  const t = Buffer.from(type, "utf8");
  return Buffer.concat([Buffer.from(`DSSEv1 ${t.length} `), t, Buffer.from(` ${body.length} `), body]);
}

const SPKI_ED25519 = Buffer.from("302a300506032b6570032100", "hex");
export const publicRaw = (keyObject) => createPublicKey(keyObject).export({ format: "der", type: "spki" }).subarray(SPKI_ED25519.length);
export const publicFromRaw = (b64) => createPublicKey({ key: Buffer.concat([SPKI_ED25519, Buffer.from(b64, "base64")]), format: "der", type: "spki" });

export function signIndex(indexBytes, privatePem, keyid) {
  const key = createPrivateKey(privatePem);
  if (key.asymmetricKeyType !== "ed25519") throw new Error("the key is not an Ed25519 key");
  const sig = sign(null, pae(PAYLOAD_TYPE, indexBytes), key);
  return { payloadType: PAYLOAD_TYPE, payload: indexBytes.toString("base64"), signatures: [{ keyid, sig: sig.toString("base64") }] };
}

/** True when the envelope carries this index and one of its signatures verifies with the public key. */
export function verifyIndex(indexBytes, envelope, publicB64) {
  if (envelope?.payloadType !== PAYLOAD_TYPE) return false;
  const body = Buffer.from(String(envelope.payload ?? ""), "base64");
  if (!body.equals(indexBytes)) return false;
  const key = publicFromRaw(publicB64);
  return (envelope.signatures ?? []).some((s) => { try { return verify(null, pae(PAYLOAD_TYPE, body), key, Buffer.from(String(s.sig), "base64")); } catch { return false; } });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const args = process.argv.slice(2);
  const opt = (name) => { const i = args.indexOf(name); return i < 0 ? undefined : args[i + 1]; };
  const keyFile = opt("--key-file") ?? process.env.ALTA_SIGNING_KEY_FILE;
  if (args.includes("--print-public")) {
    if (!keyFile) { console.error("--print-public needs --key-file or ALTA_SIGNING_KEY_FILE"); process.exit(64); }
    console.log(publicRaw(createPrivateKey(readFileSync(resolve(keyFile)))).toString("base64"));
    process.exit(0);
  }
  const file = args[0];
  if (!file || file.startsWith("--")) { console.error("usage: node tools/sign-index.mjs <index.json> --key-file <file> --keyid <id> [--out <file>] | --verify <sig> --public <base64>"); process.exit(64); }
  const bytes = readFileSync(resolve(file));
  if (opt("--verify")) {
    const ok = verifyIndex(bytes, JSON.parse(readFileSync(resolve(opt("--verify")), "utf8")), String(opt("--public") ?? ""));
    console.log(ok ? "verified" : "not verified");
    process.exit(ok ? 0 : 1);
  }
  const keyid = opt("--keyid");
  if (!keyFile || !keyid) { console.error("signing needs --key-file (or ALTA_SIGNING_KEY_FILE) and --keyid"); process.exit(64); }
  const env = signIndex(bytes, readFileSync(resolve(keyFile)), keyid);
  const out = resolve(opt("--out") ?? `${file}.sig`);
  writeFileSync(out, JSON.stringify(env, null, 2) + "\n");
  console.log(`wrote ${out}`);
}

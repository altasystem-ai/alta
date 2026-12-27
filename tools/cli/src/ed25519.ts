// Ed25519 for `alta`, with node:crypto only (no dependency): verification over a raw 32-byte public key, and the
// reading of a private key file (docs/standards/alta-attestation-0.1.md §6). A private key is read from a file path,
// never from an argument value; its content is never printed, logged or copied.

import { createPrivateKey, createPublicKey, verify as edVerifyRaw } from "node:crypto";

/** A node:crypto key (Node's modules are typed loosely here: no @types/node). */
type KeyObject = { asymmetricKeyType?: string };
import { readFileSync, statSync } from "node:fs";
import type { Ed25519Verify } from "../../../core/charts/attest";
import { sha256 } from "../../../packages/sdk/src/index";

// SPKI DER of an Ed25519 public key: this 12-byte header, then the 32 raw bytes.
export const SPKI_ED25519 = [0x30, 0x2a, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x03, 0x21, 0x00];
/** The SPKI DER of a raw 32-byte Ed25519 public key. */
export const spkiOf = (pub: Uint8Array): Uint8Array => Uint8Array.from([...SPKI_ED25519, ...pub]);

/** Ed25519 verification with node:crypto, over a raw 32-byte public key. */
export const edVerify: Ed25519Verify = (pub, message, signature) =>
  edVerifyRaw(null, message, createPublicKey({ key: spkiOf(pub), format: "der", type: "spki" }), signature);

/** The raw 32 bytes of a key's public half. */
export const rawPublic = (k: KeyObject): Uint8Array => new Uint8Array(createPublicKey(k).export({ format: "der", type: "spki" })).slice(12);
/** A key's id: the first 16 hex characters of the sha256 of its raw public key (what `keyid` says when none is given). */
export const keyIdOf = (pub: Uint8Array): string => `ed25519:${sha256(pub).slice(0, 16)}`;

/** Reads an Ed25519 private key (PEM, PKCS#8) from a file only its owner can read. Errors never quote the file. */
export function readPrivateKey(file: string): { key: KeyObject; pub: Uint8Array } | string {
  let st;
  try { st = statSync(file); } catch { return `${file}: no such file`; }
  if (!st.isFile()) return `${file}: not a file`;
  if (process.platform !== "win32" && (st.mode & 0o077) !== 0) return `${file} can be read by other users of this machine: run chmod 600 on it first`;
  let key: KeyObject;
  try { key = createPrivateKey(readFileSync(file)); } catch { return `${file}: not a private key (an Ed25519 key in PEM, "PRIVATE KEY")`; }
  if (key.asymmetricKeyType !== "ed25519") return `${file}: not an Ed25519 key`;
  return { key, pub: rawPublic(key) };
}

// The seal of what the owner confirmed (alta-knowledge-0.1 §6): `hs256:` and the HMAC-SHA256, in hex, of what was
// confirmed (the space, the block's key or the document's id, the revision, the text, the time), with a key the owner's
// server keeps on the machine. Pure: no disk, no keychain, no crypto library. The key is given by the caller (the
// server reads it from the owner's keychain).

import { sha256Bytes } from "../platform/sha256";

/** What a seal says: `hs256:` and 64 hex digits. */
export const SEAL = /^hs256:[0-9a-f]{64}$/;

const utf8 = (s: string) => new TextEncoder().encode(s);
const hex = (b: Uint8Array) => Array.from(b, x => x.toString(16).padStart(2, "0")).join("");

/** HMAC-SHA256 (RFC 2104) of a message with a key, in hex. */
export function hmacSha256(key: Uint8Array | string, message: Uint8Array | string): string {
  let k = typeof key === "string" ? utf8(key) : key;
  if (k.length > 64) k = sha256Bytes(k);
  const block = new Uint8Array(64);
  block.set(k);
  const inner = new Uint8Array(64), outer = new Uint8Array(64);
  for (let i = 0; i < 64; i++) { inner[i] = block[i] ^ 0x36; outer[i] = block[i] ^ 0x5c; }
  const m = typeof message === "string" ? utf8(message) : message;
  const ih = sha256Bytes(concat(inner, m));
  return hex(sha256Bytes(concat(outer, ih)));
}
const concat = (a: Uint8Array, b: Uint8Array) => { const o = new Uint8Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; };

/** What is sealed: the space, the block's key (or the document's id), its revision, its text, when it was confirmed. */
export interface Sealed { space: string; key: string; rev: number; text: string; at: string }

/** The message a seal is made of: the five fields, in this order, as one JSON array (no field can run into another). */
export const sealMessage = (s: Sealed): string => JSON.stringify([s.space, s.key, s.rev, s.text, s.at]);

/** The seal of what the owner confirmed, with the server's key. */
export const sealOf = (secret: Uint8Array | string, s: Sealed): string => `hs256:${hmacSha256(secret, sealMessage(s))}`;

/** Does this seal say exactly this, with this key? Compared in constant time over the hex digits. */
export function sealHolds(secret: Uint8Array | string, s: Sealed, seal: unknown): boolean {
  if (typeof seal !== "string" || !SEAL.test(seal)) return false;
  const want = sealOf(secret, s);
  let diff = 0;
  for (let i = 0; i < want.length; i++) diff |= want.charCodeAt(i) ^ seal.charCodeAt(i);
  return diff === 0;
}

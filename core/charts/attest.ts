// Attestations of a chart (alta.attestation/0.1, docs/standards/alta-attestation-0.1.md): a DSSE envelope
// (the "secure-systems-lab/dsse" specification) around an in-toto Statement v1 (https://in-toto.io, "in-toto/attestation")
// whose subject is `<chart id>@<version>` and its tree digest (alta.tree/1). The signature is Ed25519 over the DSSE
// pre-authentication encoding (PAE). The same envelope, with the subject `index.json`, signs a repository index
// (`index.json.sig`).
//
// Pure: no disk, no network, no crypto library. The caller gives the Ed25519 verification (`node:crypto` in the CLI),
// so that this file runs anywhere the core runs.

export const ATTESTATION_SCHEMA = "alta.attestation/0.1";
export const DSSE_PAYLOAD_TYPE = "application/vnd.in-toto+json";
export const STATEMENT_TYPE = "https://in-toto.io/Statement/v1";
export const PREDICATES = {
  publish: "https://altasystem.ai/attestations/chart-publish/v0.1",
  review: "https://altasystem.ai/attestations/chart-review/v0.1",
  provenance: "https://slsa.dev/provenance/v1",
  index: "https://altasystem.ai/attestations/index/v0.1",
} as const;
export type AttestationType = keyof typeof PREDICATES;
/** The types `alta attest` writes for a chart (provenance comes from a CI, later; index is `alta repo sign`). */
export const CHART_ATTESTATION_TYPES: readonly AttestationType[] = ["publish", "review"];

export interface Subject { name: string; digest: { sha256: string } }
export interface Statement { _type: typeof STATEMENT_TYPE; subject: Subject[]; predicateType: string; predicate: Record<string, unknown> }
export interface Envelope { payloadType: string; payload: string; signatures: { keyid?: string; sig: string }[] }
/** A public key that may have signed: its id, the 32 raw bytes in base64, and when it was revoked (if it was). */
export interface TrustedKey { id: string; public: string; revoked?: string; who?: string }
/** Ed25519 verification, given by the caller: raw 32-byte public key, message, signature. */
export type Ed25519Verify = (publicKey: Uint8Array, message: Uint8Array, signature: Uint8Array) => boolean;

const SHA256 = /^[0-9a-f]{64}$/;
const enc = new TextEncoder();
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);

// ---------------------------------------------------------------- base64

export function toBase64(b: Uint8Array): string {
  let s = "";
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}
/** Standard or URL-safe base64 (DSSE accepts both), with or without padding; undefined when malformed. */
export function fromBase64(s: unknown): Uint8Array | undefined {
  if (typeof s !== "string" || !/^[A-Za-z0-9+/_-]*={0,2}$/.test(s)) return undefined;
  const bare = s.replace(/=+$/, "").replace(/-/g, "+").replace(/_/g, "/");
  if (bare.length % 4 === 1) return undefined;
  try { return Uint8Array.from(atob(bare + "=".repeat((4 - (bare.length % 4)) % 4)), ch => ch.charCodeAt(0)); } catch { return undefined; }
}

// ---------------------------------------------------------------- DSSE

/**
 * The DSSE v1 pre-authentication encoding: "DSSEv1" SP LEN(type) SP type SP LEN(body) SP body, where LEN is the byte
 * length in ASCII decimal. This, not the payload alone, is what is signed.
 */
export function pae(payloadType: string, payload: Uint8Array): Uint8Array {
  const type = enc.encode(payloadType);
  const head = enc.encode(`DSSEv1 ${type.length} ${payloadType} ${payload.length} `);
  const out = new Uint8Array(head.length + payload.length);
  out.set(head);
  out.set(payload, head.length);
  return out;
}

/** The statement of a chart version. */
export function chartStatement(o: { id: string; version: string; tree: string; type: AttestationType; predicate?: Record<string, unknown> }): Statement {
  return { _type: STATEMENT_TYPE, subject: [{ name: `${o.id}@${o.version}`, digest: { sha256: o.tree } }], predicateType: PREDICATES[o.type], predicate: o.predicate ?? {} };
}
/** The statement of a repository index: its bytes' sha256. */
export function indexStatement(o: { sha256: string; repo?: string; generatedAt?: string }): Statement {
  return { _type: STATEMENT_TYPE, subject: [{ name: "index.json", digest: { sha256: o.sha256 } }], predicateType: PREDICATES.index, predicate: { ...(o.repo ? { repo: o.repo } : {}), ...(o.generatedAt ? { generatedAt: o.generatedAt } : {}) } };
}

/** The bytes to sign for a statement, and the envelope once signed (`sign` is the caller's Ed25519). */
export function envelopeOf(statement: Statement, sign: (message: Uint8Array) => Uint8Array, keyid: string): Envelope {
  const payload = enc.encode(JSON.stringify(statement));
  return { payloadType: DSSE_PAYLOAD_TYPE, payload: toBase64(payload), signatures: [{ keyid, sig: toBase64(sign(pae(DSSE_PAYLOAD_TYPE, payload))) }] };
}

/** Problems of an envelope's shape and of the statement it carries (empty = readable). */
export function readEnvelope(x: unknown): { statement?: Statement; payload?: Uint8Array; problems: string[] } {
  if (!isObj(x)) return { problems: ["not a DSSE envelope (a JSON object with payloadType, payload, signatures) (attest.envelope)"] };
  if (x.payloadType !== DSSE_PAYLOAD_TYPE) return { problems: [`payloadType must be ${DSSE_PAYLOAD_TYPE} (attest.envelope)`] };
  const payload = fromBase64(x.payload);
  if (!payload) return { problems: ["payload is not base64 (attest.envelope)"] };
  if (!Array.isArray(x.signatures) || !x.signatures.length) return { problems: ["no signature (attest.envelope)"] };
  for (const s of x.signatures) if (!isObj(s) || !fromBase64(s.sig) || (s.keyid !== undefined && typeof s.keyid !== "string")) return { problems: ["a signature is { keyid?, sig: base64 } (attest.envelope)"] };
  let st: Statement;
  try { st = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(payload)); } catch { return { problems: ["the payload is not JSON (attest.statement)"] }; }
  const p: string[] = [];
  if (!isObj(st) || st._type !== STATEMENT_TYPE) p.push(`the payload is not an in-toto Statement v1 (_type ${STATEMENT_TYPE}) (attest.statement)`);
  else {
    if (!Array.isArray(st.subject) || !st.subject.length || !st.subject.every(s => isObj(s) && typeof s.name === "string" && isObj(s.digest) && SHA256.test(String(s.digest.sha256)))) p.push("subject must list { name, digest: { sha256 } } (attest.statement)");
    if (!(Object.values(PREDICATES) as string[]).includes(st.predicateType)) p.push(`predicateType ${String(st.predicateType)} is not one this version knows (attest.statement)`);
    if (!isObj(st.predicate)) p.push("predicate must be an object (attest.statement)");
  }
  return p.length ? { problems: p } : { statement: st, payload, problems: [] };
}

/** The attestation type of a statement (undefined: unknown). */
export const typeOf = (s: Statement): AttestationType | undefined => (Object.entries(PREDICATES).find(([, v]) => v === s.predicateType)?.[0] as AttestationType | undefined);

export interface Verdict {
  ok: boolean;
  statement?: Statement;
  type?: AttestationType;
  /** The key that verified the signature. */
  signer?: TrustedKey;
  problems: string[];
}

/**
 * Checks an envelope: its shape, that its subject is `name` with the digest `sha256`, and that one of its signatures
 * verifies under one of the keys. A signature by a revoked key is refused and named; a signature no key verifies is
 * refused. Never says more than what was checked.
 */
export function verifyEnvelope(x: unknown, want: { name: string; sha256: string; type?: AttestationType }, keys: readonly TrustedKey[], verify: Ed25519Verify): Verdict {
  const r = readEnvelope(x);
  if (!r.statement || !r.payload) return { ok: false, problems: r.problems };
  const st = r.statement;
  const type = typeOf(st);
  const sub = st.subject.find(s => s.name === want.name);
  if (!sub) return { ok: false, statement: st, type, problems: [`the attestation is about ${st.subject.map(s => s.name).join(", ")}, not ${want.name} (attest.subject)`] };
  if (sub.digest.sha256 !== want.sha256) return { ok: false, statement: st, type, problems: [`digest mismatch: the files' digest is ${want.sha256}, the attestation signed ${sub.digest.sha256}: the files are not the ones that were signed (attest.digest)`] };
  if (want.type && type !== want.type) return { ok: false, statement: st, type, problems: [`the attestation is of type ${type}, not ${want.type} (attest.subject)`] };
  if (!keys.length) return { ok: false, statement: st, type, problems: ["no key to check the signature against (attest.key)"] };
  const message = pae(DSSE_PAYLOAD_TYPE, r.payload);
  const revoked: string[] = [];
  for (const s of (x as Envelope).signatures) {
    const sig = fromBase64(s.sig)!;
    for (const k of keys) {
      const pub = fromBase64(k.public);
      if (!pub || pub.length !== 32 || sig.length !== 64) continue;
      let good = false;
      try { good = verify(pub, message, sig); } catch { good = false; }
      if (!good) continue;
      if (k.revoked) { revoked.push(`${k.id}${k.who ? ` (${k.who})` : ""}, revoked on ${k.revoked}`); continue; }
      return { ok: true, statement: st, type, signer: k, problems: [] };
    }
  }
  return { ok: false, statement: st, type, problems: [revoked.length ? `signed by a revoked key: ${revoked.join("; ")} (attest.revoked)` : "bad signature: no trusted key verifies it (attest.signature)"] };
}

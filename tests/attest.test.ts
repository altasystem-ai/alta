// Attestations (core/charts/attest.ts, docs/standards/alta-attestation-0.1.md): the DSSE pre-authentication encoding,
// the in-toto statement, and the verification of an envelope. Keys are generated here, in memory, for each run.
import { generateKeyPairSync, sign } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  chartStatement, DSSE_PAYLOAD_TYPE, envelopeOf, fromBase64, indexStatement, pae, PREDICATES, readEnvelope, STATEMENT_TYPE, toBase64, verifyEnvelope, type TrustedKey,
} from "../core/charts/attest";
import { edVerify, keyIdOf, rawPublic } from "../tools/cli/src/ed25519";

const dec = new TextDecoder();
const hex = (h: string) => Uint8Array.from(h.match(/../g)!.map(b => parseInt(b, 16)));
const TREE = "a".repeat(64);

function keyPair() {
  const { privateKey } = generateKeyPairSync("ed25519");
  const pub = rawPublic(privateKey);
  return { signer: (m: Uint8Array) => new Uint8Array(sign(null, m, privateKey)), pub, trusted: (more: Partial<TrustedKey> = {}): TrustedKey => ({ id: keyIdOf(pub), public: toBase64(pub), ...more }) };
}

describe("DSSE", () => {
  it("PAE matches the test vector of the DSSE specification", () => {
    // https://github.com/secure-systems-lab/dsse/blob/master/protocol.md, "Test cases":
    // PAE("http://example.com/HelloWorld", "hello world") = "DSSEv1 29 http://example.com/HelloWorld 11 hello world"
    expect(dec.decode(pae("http://example.com/HelloWorld", new TextEncoder().encode("hello world")))).toBe("DSSEv1 29 http://example.com/HelloWorld 11 hello world");
    // Lengths are bytes, not characters.
    expect(dec.decode(pae("t", new TextEncoder().encode("é")))).toBe("DSSEv1 1 t 2 é");
    expect(dec.decode(pae("", new Uint8Array()))).toBe("DSSEv1 0  0 ");
  });

  it("base64: standard and URL-safe, with or without padding; malformed is refused", () => {
    const b = Uint8Array.from([0xfb, 0xff, 0x01, 0x02]);
    expect(toBase64(b)).toBe("+/8BAg==");
    expect(fromBase64("+/8BAg==")).toEqual(b);
    expect(fromBase64("-_8BAg")).toEqual(b);
    expect(fromBase64("not base64!")).toBeUndefined();
    expect(fromBase64("A")).toBeUndefined();
    expect(fromBase64(42)).toBeUndefined();
  });

  it("Ed25519 through node:crypto matches RFC 8032, test 1", () => {
    // https://www.rfc-editor.org/rfc/rfc8032#section-7.1, TEST 1 (empty message).
    const pub = hex("d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a");
    const sig = hex("e5564300c360ac729086e2cc806e828a84877f1eb8e5d974d873e065224901555fb8821590a33bacc61e39701cf9b46bd25bf5f0595bbe24655141438e7a100b");
    expect(edVerify(pub, new Uint8Array(), sig)).toBe(true);
    sig[0] ^= 1;
    expect(edVerify(pub, new Uint8Array(), sig)).toBe(false);
  });
});

describe("statements and envelopes", () => {
  it("a chart statement is an in-toto Statement v1 about <id>@<version> and its tree digest", () => {
    const s = chartStatement({ id: "night-reading", version: "1.0.0", tree: TREE, type: "publish", predicate: { chart: "night-reading" } });
    expect(s).toEqual({ _type: STATEMENT_TYPE, subject: [{ name: "night-reading@1.0.0", digest: { sha256: TREE } }], predicateType: PREDICATES.publish, predicate: { chart: "night-reading" } });
    expect(PREDICATES.review).toBe("https://altasystem.ai/attestations/chart-review/v0.1");
    expect(PREDICATES.provenance).toBe("https://slsa.dev/provenance/v1");
    expect(indexStatement({ sha256: TREE, repo: "demo" }).subject).toEqual([{ name: "index.json", digest: { sha256: TREE } }]);
  });

  it("round trip: signed over the PAE, verified by the same key, with the signer named", () => {
    const k = keyPair();
    const env = envelopeOf(chartStatement({ id: "x-chart", version: "0.1.0", tree: TREE, type: "publish" }), k.signer, keyIdOf(k.pub));
    expect(env.payloadType).toBe(DSSE_PAYLOAD_TYPE);
    expect(env.signatures[0].keyid).toMatch(/^ed25519:[0-9a-f]{16}$/);
    // The signature is over PAE(type, payload), not over the payload alone.
    expect(edVerify(k.pub, pae(DSSE_PAYLOAD_TYPE, fromBase64(env.payload)!), fromBase64(env.signatures[0].sig)!)).toBe(true);
    expect(edVerify(k.pub, fromBase64(env.payload)!, fromBase64(env.signatures[0].sig)!)).toBe(false);
    const v = verifyEnvelope(env, { name: "x-chart@0.1.0", sha256: TREE }, [k.trusted({ who: "Quiet Lab" })], edVerify);
    expect(v).toMatchObject({ ok: true, type: "publish", signer: { who: "Quiet Lab" }, problems: [] });
  });

  it("refuses: another digest, another subject, another type, another key, a revoked key, a changed payload", () => {
    const k = keyPair(), other = keyPair();
    const env = envelopeOf(chartStatement({ id: "x-chart", version: "0.1.0", tree: TREE, type: "publish" }), k.signer, "k");
    const want = { name: "x-chart@0.1.0", sha256: TREE };
    expect(verifyEnvelope(env, { ...want, sha256: "b".repeat(64) }, [k.trusted()], edVerify).problems[0]).toMatch(/^digest mismatch/);
    expect(verifyEnvelope(env, { ...want, name: "x-chart@0.2.0" }, [k.trusted()], edVerify).problems[0]).toMatch(/not x-chart@0\.2\.0/);
    expect(verifyEnvelope(env, { ...want, type: "review" }, [k.trusted()], edVerify).problems[0]).toMatch(/type publish, not review/);
    expect(verifyEnvelope(env, want, [other.trusted()], edVerify).problems[0]).toMatch(/bad signature/);
    expect(verifyEnvelope(env, want, [], edVerify).problems[0]).toMatch(/no key/);
    const rv = verifyEnvelope(env, want, [k.trusted({ id: "k1", revoked: "2026-12-01", who: "Quiet Lab" })], edVerify);
    expect(rv.ok).toBe(false);
    expect(rv.problems[0]).toBe("signed by a revoked key: k1 (Quiet Lab), revoked on 2026-12-01 (attest.revoked)");
    // A good key next to a revoked one still verifies.
    expect(verifyEnvelope(env, want, [other.trusted(), k.trusted()], edVerify).ok).toBe(true);
    // The payload changed after signing (the digest inside rewritten): the signature no longer holds.
    const st = JSON.parse(dec.decode(fromBase64(env.payload)!));
    st.subject[0].digest.sha256 = "c".repeat(64);
    const forged = { ...env, payload: toBase64(new TextEncoder().encode(JSON.stringify(st))) };
    expect(verifyEnvelope(forged, { ...want, sha256: "c".repeat(64) }, [k.trusted()], edVerify).problems[0]).toMatch(/bad signature/);
  });

  it("malformed envelopes are named, never verified", () => {
    expect(readEnvelope(null).problems[0]).toMatch(/not a DSSE envelope/);
    expect(readEnvelope({ payloadType: "text/plain", payload: "", signatures: [] }).problems[0]).toMatch(/payloadType/);
    expect(readEnvelope({ payloadType: DSSE_PAYLOAD_TYPE, payload: "", signatures: [] }).problems[0]).toBe("no signature (attest.envelope)");
    expect(readEnvelope({ payloadType: DSSE_PAYLOAD_TYPE, payload: toBase64(new TextEncoder().encode("{}")), signatures: [{ sig: "AA==" }] }).problems[0]).toMatch(/in-toto Statement v1/);
    const odd = { _type: STATEMENT_TYPE, subject: [{ name: "x", digest: { sha256: "short" } }], predicateType: "https://example.org/other", predicate: {} };
    expect(readEnvelope({ payloadType: DSSE_PAYLOAD_TYPE, payload: toBase64(new TextEncoder().encode(JSON.stringify(odd))), signatures: [{ sig: "AA==" }] }).problems).toEqual([
      "subject must list { name, digest: { sha256 } } (attest.statement)", "predicateType https://example.org/other is not one this version knows (attest.statement)",
    ]);
  });
});
